// The Template screen: one .prst written into every slot of a From/To
// range (the CLI's `apply-template`). Two differences from the CLI, both
// agreed with the developer (DESIGN.md, "Designed UI"):
//   - one confirmation for the whole range instead of a y/N per slot;
//   - by default only EMPTY slots (patch name "It's GP-200") are written,
//     every other patch is kept; "every slot" writes them all, as the CLI
//     with --force does.
// The CLI reads each slot's name right before writing it. Here the plan
// comes from the patch list read on connect, and `recheckTemplate` re-reads
// the range just before the write starts, so a patch saved on the pedal in
// the meantime is never overwritten as "empty". The write itself is the
// restore's (upload.js writeSlots): same verify, same pacing.
//
// Stage 4: for either pedal. `kind` is the pedal's (pedals.js KINDS; the
// GP-200's by default); the GP-50's empty patch is named "GP-50"
// (developer, 2026-12-07, queue item 5).

import { GP200_KIND } from "./gp200-pedal.js";
import { resetBadStyle, styleResetNote } from "./prst.js";

/** The name a slot has when it holds no patch of the user's. Only this
 *  name counts as empty: no other name says a slot is free (developer). */
export const EMPTY_PATCH_NAME = GP200_KIND.emptyName;

export const isEmptyPatchName = GP200_KIND.isEmpty;

/**
 * A zip was chosen (even one holding a single patch): say what Template needs
 * instead of "not a valid .prst file" (developer, 2026-12-12). By content.
 * @returns {string|null}
 */
export function templateFileProblem(data) {
  const zip = data[0] === 0x50 && data[1] === 0x4b && (data[2] === 0x03 || data[2] === 0x05);
  return zip ? "That's a zip. Template needs one .prst file; unzip it and choose one." : null;
}

/**
 * Which slots of `slots` get the template, and which are kept.
 * @param {{name: string, data: Uint8Array}} file the picked .prst
 * @param {number[]} slots the range, in order
 * @param {(slot: number) => string|null|undefined} nameOf current patch name;
 *   null/undefined if it couldn't be read
 * @param {"empty"|"all"} mode
 * @param {object} [kind] the pedal's (pedals.js KINDS)
 */
export function planTemplate(file, slots, nameOf, mode = "empty", kind = GP200_KIND) {
  if (mode !== "empty" && mode !== "all") throw new RangeError(`unknown template mode "${mode}"`);
  const { patchName, irNam } = kind.checkFile(file);
  // GP-200 only: a Style past Valeton's list is written as 0 (prst.js).
  const { data, style: styleReset } = kind === GP200_KIND ? resetBadStyle(file.data) : { data: file.data, style: null };
  const items = [];
  const kept = [];
  const unread = [];
  let empty = 0;
  for (const slot of slots) {
    const label = kind.label(slot);
    const current = nameOf(slot) ?? null;
    if (current === null) unread.push(label);
    else if (kind.isEmpty(current)) empty++;
    // A slot whose name couldn't be read isn't known to be empty, so the
    // default mode keeps it; "every slot" writes it, as the CLI does.
    const write = mode === "all" || kind.isEmpty(current);
    if (write) items.push({ fileName: file.name, data, slot, label, patchName, irNam, replaces: current });
    else kept.push({ slot, label, name: current });
  }
  return {
    fileName: file.name, patchName, irNam, styleReset, mode, slots: [...slots], items, kept, unread, kind,
    counts: { slots: slots.length, empty, users: slots.length - empty - unread.length, write: items.length, keep: kept.length },
  };
}

/** One-line summary for the confirmation and the log. */
export function templateSummary(plan) {
  const c = plan.counts;
  const range = `${plan.kind.label(plan.slots[0])} to ${plan.kind.label(plan.slots[plan.slots.length - 1])}`;
  const what = `"${plan.patchName}" (${plan.fileName}) into ${range}: ${c.slots} slot(s), ` +
    `${c.empty} empty, ${c.users} with your patches` + (plan.unread.length ? `, ${plan.unread.length} unread` : "");
  if (plan.mode === "all") return `${what}. Every slot in the range: writes ${c.write}.`;
  return `${what}. Empty slots only: writes ${c.write}, keeps ${c.keep}` +
    (c.keep ? ` (${plan.kept.map((k) => k.name === null ? `${k.label} (not read)` : `${k.label} ${k.name}`).join(", ")})` : "") + ".";
}

/** Plain-language warnings to show with the plan, before anything is written. */
export function templateWarnings(plan) {
  const out = [];
  if (!plan.items.length) out.push("Nothing to write: no slot in this range is empty. Choose \"Every slot in the range\" to overwrite them.");
  if (plan.unread.length) {
    out.push(`${plan.unread.length} slot(s) couldn't be read, so it isn't known what they hold: ${plan.unread.join(", ")}. ` +
      (plan.mode === "all" ? "\"Every slot\" overwrites them anyway." : "They are kept."));
  }
  if (plan.styleReset !== null && plan.items.length) out.push(styleResetNote(plan.styleReset));
  if (plan.irNam.length && plan.items.length) {
    out.push(`This patch uses User-IR/SnapTone (NAM) slots (${plan.irNam.join(", ")}). A patch only stores the slot ` +
      "NUMBER, so it will sound right only if the same IR/NAM is loaded in that same slot on this pedal.");
  }
  return out;
}

/**
 * Re-read the range just before writing and check the plan still holds:
 * every slot to be written must still have the name it was planned with,
 * and in the default mode every kept slot must still not be empty. On a
 * change, nothing should be written; the UI re-plans with the fresh names
 * and asks again.
 * @param {{readNamesOf: (slots: number[]) => Promise<Map<number, string|null>>}} pedal a connection (pedals.js openPedal)
 * @returns {Promise<{ok: boolean, names: Map<number, string|null>, changed: {label: string, was: string|null, now: string|null}[]}>}
 */
export async function recheckTemplate(pedal, plan, { log }) {
  log.info(`Template: re-reading ${plan.slots.length} slot(s) before writing`);
  const names = await pedal.readNamesOf(plan.slots);
  const changed = [];
  for (const it of plan.items) {
    const now = names.get(it.slot);
    if (now !== it.replaces) changed.push({ label: it.label, was: it.replaces, now });
  }
  if (plan.mode === "empty") {
    for (const k of plan.kept) {
      const now = names.get(k.slot);
      if (plan.kind.isEmpty(now) || (k.name === null && now !== null)) changed.push({ label: k.label, was: k.name, now });
    }
  }
  if (changed.length) {
    log.warn(`Template: the pedal changed since its patches were read; nothing written. ` +
      changed.map((c) => `${c.label}: "${c.was ?? "not read"}" -> "${c.now ?? "not read"}"`).join(", "));
  } else {
    log.info("Template: range unchanged since the plan; writing");
  }
  return { ok: changed.length === 0, names, changed };
}
