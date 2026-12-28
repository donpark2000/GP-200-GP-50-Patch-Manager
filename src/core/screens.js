// What the designed UI's screens say, worked out without the DOM so it can be
// tested in Node: range parsing in the "12-A" style, the summaries next to
// each button, and the restore/template "After" view of the patch list.
// The UI (src/ui/app.js) only renders what these return.
//
// Stage 4: for either pedal. `kind` is the pedal worked on (pedals.js
// KINDS; the GP-200's by default, so the GP-200's texts are as before);
// a Template plan carries its own (plan.kind).

import { GP200_KIND } from "./gp200-pedal.js";
import { reportLine } from "./pedal-files.js";
import { safeFilename } from "./prst.js";

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** One slot box: blank allowed (gives `blank`), else a slot or an error. */
function parseBox(text, what, blank, kind, example = kind.example) {
  const t = String(text ?? "").trim();
  if (!t) return { slot: blank };
  try {
    const slot = kind.parseLabel(t);
    if (slot >= 0 && slot < kind.count) return { slot };
  } catch { /* the error below */ }
  return { error: `${what} isn't a slot (e.g. ${example})` };
}

/**
 * From/To boxes -> the slots between them. A blank From means the first
 * patch (1-A), a blank To the last (64-D), as the test page and
 * slotsBetween do, so both blank is all of them.
 * @returns {{slots: number[]} | {error: string}}
 */
export function parseRange(fromText, toText, kind = GP200_KIND) {
  const a = parseBox(fromText, "From", 0, kind);
  if (a.error) return a;
  const b = parseBox(toText, "To", kind.count - 1, kind);
  if (b.error) return b;
  if (a.slot > b.slot) return { error: `${kind.displayLabel(a.slot)} comes after ${kind.displayLabel(b.slot)}` };
  return { slots: Array.from({ length: b.slot - a.slot + 1 }, (_, i) => a.slot + i) };
}

/** The Restore screen's start box; blank is an error here (no sensible default). */
export function parseStart(text, kind = GP200_KIND) {
  if (!String(text ?? "").trim()) return { error: `Enter a start slot (e.g. ${kind.startExample})` };
  const r = parseBox(text, "Start", null, kind, kind.startExample);
  return r.error ? { error: `Start isn't a slot (e.g. ${kind.startExample})` } : r;
}

/** "slot 75" or "slots 75 to 86": a slot is a numbered place (developer, 2026-12-08). */
const slotsText = (slots, kind) => (slots.length === 1 ? `slot ${kind.displayLabel(slots[0])}` : `slots ${rangeText(slots, kind)}`);
const rangeText = (slots, kind) => `${kind.displayLabel(slots[0])} to ${kind.displayLabel(slots[slots.length - 1])}`;

/** File the backup will save, as the pedal's backup will name it. One
 *  patch's name comes from the read, so the list's name is the best guess
 *  beforehand. */
export function backupFileName(slots, nameOf, kind = GP200_KIND) {
  if (slots.length > 1) return kind.zipName(slots);
  const name = nameOf(slots[0]);
  return name == null ? `${kind.label(slots[0])}_<name>.prst` : kind.patchFileName(slots[0], name);
}

/** "3 patches: 12-A to 12-C, saved as gp200_12A_to_12C.zip" */
export function backupSummary(slots, nameOf, kind = GP200_KIND) {
  const what = slots.length === kind.count ? `All ${kind.count} patches` : plural(slots.length, "patch", "patches");
  return `${what}: ${rangeText(slots, kind)}, saved as ${backupFileName(slots, nameOf, kind)}`;
}

/** Counts of what a restore or template write replaces, from the list's names. */
export function replaceCounts(slots, nameOf, kind = GP200_KIND) {
  let yours = 0;
  let empty = 0;
  let unknown = 0;
  for (const s of slots) {
    const n = nameOf(s);
    if (n == null) unknown++;
    else if (kind.isEmpty(n)) empty++;
    else yours++;
  }
  return { yours, empty, unknown };
}

function replacingText({ yours, empty, unknown }) {
  const parts = [];
  if (yours) parts.push(`${yours} of your patches`);
  if (empty) parts.push(plural(empty, "empty slot"));
  if (unknown) parts.push(`${plural(unknown, "slot")} not read`);
  return parts.length ? parts.join(", ") : "nothing";
}

/**
 * The Restore screen's summary line for an upload.js plan.
 * @returns {{text: string, overflowText: string|null}}
 */
export function restoreSummary(plan, nameOf, kind = GP200_KIND) {
  const slots = plan.items.map((it) => it.slot);
  if (!slots.length) return { text: "Nothing to write.", overflowText: overflowText(plan, kind) };
  const counts = replaceCounts(slots, nameOf, kind);
  return {
    text: `${plural(slots.length, "file")} go to ${rangeText(slots, kind)}, replacing ${replacingText(counts)}. ` +
      "Hover a slot to see which file goes there.",
    overflowText: overflowText(plan, kind),
  };
}

function overflowText(plan, kind) {
  const n = plan.overflow.length;
  return n ? `${plural(n, "file")} ${n === 1 ? "doesn't" : "don't"} fit after ${kind.displayLabel(kind.count - 1)} and won't be written.` : null;
}

/** Confirmation text for a restore; `from`: the source pedal's kind when
 *  converted. No backup reminder (developer, 2026-12-08: the dialog's "This
 *  can't be undone except by restoring a backup" says enough; no more words
 *  than Valeton's own software). */
export function restoreConfirmText(plan, nameOf, kind = GP200_KIND, from = null) {
  const slots = plan.items.map((it) => it.slot);
  const counts = replaceCounts(slots, nameOf, kind);
  return (from ? `${conversionNotice(slots.length, from, kind)} ` : "") + `This replaces ${replacingText(counts)}.`;
}

/** A converted write's confirmation opens with this (developer, 2026-12-12). */
function conversionNotice(patches, from, to) {
  const [these, copies] = patches === 1 ? ["This patch is", "The copy is"] : ["These patches are", "The copies are"];
  return `${these} from the ${from.kind} and will be converted for the ${to.kind}. ${copies} close, not exact.`;
}

/**
 * The write confirmation's title names the pedal (journal 2026-12-07,
 * "Stage 4 draft, first comments"): "Restore 10 patches to the GP-200?",
 * "Restore 12 converted patches to the GP-50?".
 */
export function restoreConfirmTitle(plan, kind = GP200_KIND) {
  const n = plan.items.length;
  const converted = plan.items.some((it) => it.report) ? " converted" : "";
  return `Restore ${n}${converted} patch${n === 1 ? "" : "es"} to ${slotsText(plan.items.map((it) => it.slot), kind)} on the ${kind.kind}?`;
}

/** "Write Clean.prst to 4 slots on the GP-50?" (a slot is a place, developer 2026-12-08) */
export function templateConfirmTitle(plan) {
  const n = plan.items.length;
  return `Write ${plan.fileName} to ${n} slot${n === 1 ? "" : "s"} on the ${plan.kind.kind}?`;
}

/** Template summary for the screen (display labels; templateSummary in
 *  template.js is the log's version). */
export function templateScreenSummary(plan) {
  const c = plan.counts;
  const kind = plan.kind;
  const parts = [];
  if (c.empty) parts.push(`${c.empty} empty`);
  if (c.users) parts.push(`${c.users} of your patches`);
  if (plan.unread.length) parts.push(`${plan.unread.length} not read`);
  let text = `${plural(c.slots, "slot")}, ${rangeText(plan.slots, kind)} (${parts.join(", ")}). `;
  if (!c.write) return { text: text + "Nothing to write.", yoursWritten: 0 };
  const yoursWritten = plan.items.filter((it) => it.replaces !== null && !kind.isEmpty(it.replaces)).length;
  text += `Writes ${c.write}` + (yoursWritten ? `, ${yoursWritten} of them your own patches` : "") + ".";
  if (c.keep) {
    const shown = plan.kept.slice(0, 6).map((k) => `${kind.displayLabel(k.slot)} ${k.name ?? "(not read)"}`);
    text += ` Keeps ${c.keep}: ${shown.join(", ")}${c.keep > 6 ? `, and ${c.keep - 6} more` : ""}.`;
  }
  return { text, yoursWritten };
}

/** Confirmation text for a template write; `from`: the source pedal's kind when converted. */
export function templateConfirmText(plan, from = null) {
  const { yoursWritten } = templateScreenSummary(plan);
  const kind = plan.kind;
  const text = slotsText(plan.slots, kind);
  return (from ? `${conversionNotice(1, from, kind)} ` : "") + // one file, so one patch
    `${text[0].toUpperCase()}${text.slice(1)}: writes ${plan.items.length}` +
    (yoursWritten ? `, ${yoursWritten} of them your own patches` : "") +
    (plan.counts.keep ? `, keeps ${plan.counts.keep}` : "") + ".";
}

/** Template's button: a converted file says so, as Restore's button does. */
export function templateButtonText(plan, converted) {
  const n = plan?.items.length ?? 0;
  return converted && n ? `Write 1 converted patch to ${plural(n, "slot")}` : "Write to range";
}

/** slot -> name each written slot will have afterwards ("After" view). */
export function afterNames(items) {
  return new Map(items.map((it) => [it.slot, it.patchName]));
}

/** The designed UI's screens, by their #address; home is the welcome panel. */
export const SCREENS = ["home", "backup", "restore", "template", "convert", "help"];

/**
 * The screen to show once a pedal is connected: Home (developer,
 * 2026-12-07: stay on the connect screen). The scan and Connect buttons are on the
 * welcome panel, which Back up, Restore and Template also show until a
 * pedal is connected; from one of those, the address goes to #home too,
 * rather than the screen appearing as if by a jump. Help has no Connect
 * button and stays. Replaces the jump to Back up of 2026-10-02.
 * @param {string} current the screen the address names ("home", "backup", ...)
 */
export function screenAfterConnect(current) {
  return current === "help" ? "help" : "home";
}

/**
 * The home page: each pedal found by a scan (developer, 2026-12-27) or
 * connected, its drawing, caption and own Connect / Disconnect button; once
 * one is connected, which pedal is worked on. Several pedals may be
 * connected, one worked on at a time, picked by its drawing or its name in
 * the header (developer, 2026-12-07, journal "Both pedals again, each with
 * Connect / Disconnect"). Only a connected pedal is ever shown as worked on:
 * a `working` that isn't connected counts as none (the first draft showed
 * one: journal "Two Connect buttons").
 * @param {string[]} connected the connected pedals ("GP-200", "GP-50")
 * @param {string|null} working the pedal worked on
 * @param {string[]} all every pedal the app knows, in the order shown
 * @param {string[]} found the pedals the last scan found that are still plugged in (findPedals)
 * @returns {{head: string|null, line: string|null,
 *   pedals: Record<string, {state: "working"|"connected"|"absent", shown: boolean, caption: string, button: string}>}}
 */
export function homeView(connected, working, all, found) {
  const have = new Set(connected.filter((k) => all.includes(k)));
  const worked = have.has(working) ? working : null;
  const pedals = Object.fromEntries(all.map((k) => {
    const state = !have.has(k) ? "absent" : k === worked ? "working" : "connected";
    const caption = `${k}: ${{ working: "working on it", connected: "connected, click to work on it", absent: "not connected" }[state]}`;
    return [k, { state, shown: have.has(k) || found.includes(k), caption, button: `${have.has(k) ? "Disconnect" : "Connect"} ${k}` }];
  }));
  if (!worked) return { head: null, line: null, pedals };
  const others = all.filter((k) => have.has(k) && k !== worked);
  if (others.length) {
    return {
      head: `Working on the ${worked}.`,
      line: others.length === 1
        ? `Both pedals are connected. To work on the ${others[0]}, click its drawing or its name at the top.`
        : `${have.size} pedals are connected. To work on another, click its drawing or its name at the top.`,
      pedals,
    };
  }
  const next = all.find((k) => found.includes(k) && !have.has(k));
  return {
    head: `Connected to the ${worked}.`,
    line: next ? `To work on the ${next} too, press “Connect ${next}”.`
      : have.size < all.length ? `To work on another pedal too, plug it in and press “${SCAN}”.` : null,
    pedals,
  };
}

/** Home's scan button (developer, 2026-12-27). */
export const SCAN = "Scan for Connected Pedals";

/**
 * Under the drawings after a pedal went away: what happened, and what to do.
 * Unplugged, it takes a scan to show again (developer, 2026-12-28); one that
 * only stopped answering is still shown, with its button (`found`).
 */
export const goneText = (k, msg, found) =>
  `${msg} ${found ? `Press “Connect ${k}”.` : `Plug it back in and turn it on, then press “${SCAN}”.`}`;

const theList = (kinds) => {
  const the = kinds.map((k) => `the ${k}`);
  return the.length < 2 ? the.join("") : `${the.slice(0, -1).join(", ")} and ${the.at(-1)}`;
};
const sentence = (s) => s[0].toUpperCase() + s.slice(1);

/**
 * What a scan found, under its button: pedals to connect, pedals whose ports
 * aren't clear, GP pedals the app doesn't work with; and the manual port
 * picker, offered while ports are left over that could be a pedal not found.
 * @param {ReturnType<import("./pedals.js").findPedals>|null} ports null: not scanned yet
 * @param {string[]} connected the connected pedals
 * @param {string[]} all every pedal the app knows, in the order shown
 * @param {boolean} justScanned the button was just pressed: say so if nothing (else) was found
 * @returns {{text: string, picker: string[], open: boolean}} picker: the
 *   pedals its ports may be (empty: no picker); open: show it unfolded,
 *   as the scan couldn't place a pedal by itself
 */
export function scanView(ports, connected, all, justScanned) {
  if (!ports) return { text: "", picker: [], open: false };
  const found = all.filter((k) => ports.found[k] && !connected.includes(k));
  const unclear = all.filter((k) => ports.unclear[k]);
  const canPick = ports.pickable.inputs.length > 0 && ports.pickable.outputs.length > 0;
  const picker = canPick ? all.filter((k) => !ports.found[k] && !connected.includes(k)) : [];
  const nothing = !found.length && !unclear.length;
  const open = picker.length > 0 && (unclear.length > 0 || (nothing && !connected.length));
  const text = [];
  if (found.length) text.push(`Found ${theList(found)}.`);
  for (const k of unclear) text.push(`Couldn't tell which ports are the ${k}'s: ${open ? "pick them below" : "scan again"}.`);
  if (ports.unsupported.length) {
    const one = ports.unsupported.length === 1;
    text.push(`${sentence(theList(ports.unsupported))} ${one ? "is" : "are"} plugged in, but this app doesn't work with ${one ? "it" : "them"}.`);
  }
  if (nothing && justScanned) {
    text.push(`No ${connected.length || ports.unsupported.length ? "other " : ""}pedal found. ` +
      `Connect it by USB and turn it on, then scan again${open ? ", or pick its ports below" : ""}.`);
  }
  return { text: text.join(" "), picker, open };
}

/**
 * The header's pedal buttons, one per pedal, always there (developer,
 * 2026-12-07): the one worked on filled in its colour, a connected one
 * outlined (click to work on it), one not connected faded and not
 * clickable. Only a connected pedal is shown as worked on.
 * @param {string[]} connected the connected pedals
 * @param {string|null} working the pedal worked on
 * @param {string[]} all every pedal the app knows, in the order shown
 * @returns {{kind: string, state: "working"|"connected"|"absent", title: string, clickable: boolean}[]}
 */
export function headerPedals(connected, working, all) {
  const have = new Set(connected);
  return all.map((k) => {
    const state = !have.has(k) ? "absent" : k === working ? "working" : "connected";
    const title = {
      working: `${k}: working on it`,
      connected: `${k}: connected. Click to work on it`,
      absent: `${k}: not connected. Connect it on Home`,
    }[state];
    return { kind: k, state, title, clickable: state === "connected" };
  });
}

// ---- Files for another pedal: the report -------------------------------------
// (journal 2026-12-07, queue item 3, as drafted; DESIGN.md "Files on Restore
// and Template")

const NO_CHANGES = "No changes: every effect and setting carried over.";

/**
 * One row per converted patch for the report panel: where it came from,
 * what it becomes and where it goes, and the lines as reportLine gives them.
 * @param {{name: string, report?: object, problem?: string}[]} ordered
 *   convertFiles' result, in order (each takes the next place from `start`)
 * @param {{from: object, to: object, start?: number}} opts
 * @returns {{src: string, dst: string, lines: string[], count: string, changed: boolean}[]}
 */
export function reportRows(ordered, { from, to, start }) {
  const rows = [];
  ordered.forEach((e, i) => {
    if (!e.report && !e.problem) return; // neither pedal's file: listed with the warnings
    // A patch not converted is named by its file: the converter never read its name.
    const src = e.problem ? e.name : convertedSource(e.name, e.report, from);
    const slot = Number.isInteger(start) ? start + i : null;
    const where = slot === null ? "" : slot < to.count ? `${to.displayLabel(slot)} ` : "";
    if (e.problem) {
      rows.push({ src, dst: "not converted", lines: [e.problem], count: "not converted", changed: true });
      return;
    }
    const lines = e.report.notes.map(reportLine);
    const dst = `${where}${e.report.name}` + (slot !== null && slot >= to.count ? " (doesn't fit)" : "");
    rows.push({
      src, dst, table: e.report.table ?? [],
      lines: lines.length ? lines : [NO_CHANGES],
      count: lines.length ? plural(lines.length, "change") : "no changes",
      changed: lines.length > 0,
    });
  });
  return rows;
}

/** A converted patch's source: "33-A Hard Rock", or the name alone when the file name has no label. */
function convertedSource(fileName, report, from) {
  const n = from.fileSlot(fileName);
  return n === null || n === undefined ? report.source : `${from.displayLabel(n)} ${report.source}`;
}

/** The report panel's heading and line under it. */
export function reportHeading(rows, from, to) {
  const changed = rows.filter((r) => r.changed).length;
  const one = rows.length === 1;
  return {
    title: `Converted: ${one ? `a ${from.kind} patch` : `${from.kind} patches`} for the ${to.kind}`,
    sub: one
      ? `A copy is close, not exact. ${changed ? "Click it to see what changed." : "Nothing changed."}`
      : `A copy is close, not exact. ${changed} of ${rows.length} patches have changes; click one to see them.`,
  };
}

const stem = (name) => name.replace(/\.(zip|prst)$/i, "");

/** One chosen file: its name less .zip/.prst, made safe; several: "gp200_12_files". */
export function sourceStem(source, from) {
  const m = /^(\d+) files$/.exec(source);
  return m ? `${from.filePrefix}_${m[1]}_files` : safeFilename(stem(source));
}

/** A write that didn't finish: where it stopped. `verified` patches passed;
 *  the one being written has no verdict (developer, 2026-12-11). */
function stoppedText({ out, total, labelOf }) {
  const done = out.results.length;
  const rest = done + (out.unconfirmed ? 1 : 0) < total;
  const why = out.stopped ? `: ${out.stopped}` : "";
  const head = done ? `Stopped after ${done} of ${total}, all verified${why}.` : `Stopped${why}.`;
  if (out.unconfirmed) return `${head} ${labelOf(out.unconfirmed.slot)} wasn't confirmed${rest ? "; the rest were not written" : ""}.`;
  return `${head} ${done ? "The rest were not written." : "Nothing was written."}`;
}

/** Patches written but for the expression pedal setting (GP-50). */
const byHand = (results) => results.filter((r) => r.ok && r.pedalByHand);
function byHandText(results, labelOf) {
  const list = byHand(results);
  if (!list.length) return "";
  const where = list.length > 8 ? `${list.length} patches` : list.map((r) => labelOf(r.slot)).join(", ");
  return ` Set the expression pedal by hand on ${where} (the GP-50 doesn't take it from a file; Save notes says what).`;
}

/**
 * The progress line's result of a restore or Template write.
 * @returns {{text: string, kind: "done"|"failed"}}
 */
export function writeResultText({ job, out, total, labelOf, doneText, secs }) {
  const done = out.results.length;
  if (out.failed.length) {
    const early = out.unconfirmed
      ? ` Stopped early: ${out.stopped}. ${labelOf(out.unconfirmed.slot)} wasn't confirmed` +
        `${done + 1 < total ? "; the rest were not written" : ""}.`
      : out.stopped ? ` Stopped early: ${out.stopped}; the rest were not written.` : "";
    return {
      kind: "failed",
      text: `${job === "restore" ? "Restored" : "Wrote"} ${done} of ${total}: ${done - out.failed.length} verified, ` +
        `${out.failed.length} NOT verified (${out.failed.map((r) => labelOf(r.slot)).join(", ")}; marked in red, see Help).` + early +
        byHandText(out.results, labelOf),
    };
  }
  const pedal = byHandText(out.results, labelOf);
  if (out.stopped || out.unconfirmed) return { kind: "failed", text: stoppedText({ out, total, labelOf }) + pedal };
  return { kind: "done", text: `${doneText}, all verified${pedal ? " but the expression pedal" : ""}, in ${secs} s.${pedal}` };
}

/**
 * Notes on a finished restore or Template write (Save notes; developer,
 * 2026-12-07): the result, every patch written and what it replaced, a
 * converted patch's changes, and what wasn't written and why.
 * @param {object} o
 * @param {"restore"|"template"} o.job
 * @param {object} o.to the pedal written (a kind)
 * @param {object|null} [o.from] the source pedal's kind when converted
 * @param {string} o.source the chosen file(s), as the screen names them
 * @param {object} o.plan restore plan {items, skipped, overflow} or Template plan {items, kept, unread}
 * @param {(slot: number) => string|null} o.replaced each patch's name before the write
 * @param {{results: object[], failed: object[], cancelled?: boolean, stopped?: string, unconfirmed?: object}|null} o.out
 *   the write's result; null when the write threw (`error`)
 * @param {string} [o.error]
 * @param {object} [o.templateReport] a converted template's report (the same in every copy)
 * @param {string} [o.version]
 * @param {string} o.when the date and time, as `notesTime` gives it
 */
export function writeNotesText({ job, to, from = null, source, plan, replaced, out, error, templateReport, version, when }) {
  const lab = to.displayLabel;
  const n = plan.items.length;
  const results = out?.results ?? [];
  const failed = new Set((out?.failed ?? []).map((r) => r.slot));
  const done = results.length;
  const unconfirmed = out?.unconfirmed ?? null;
  let result;
  if (!out) {
    result = `Stopped: ${error}. Which patches were written isn't known; back up the range to see what the pedal holds.`;
  } else if (failed.size) {
    result = `${done} of ${n} written: ${done - failed.size} verified, ${failed.size} NOT verified ` +
      `(${results.filter((r) => failed.has(r.slot)).map((r) => lab(r.slot)).join(", ")}).` +
      (unconfirmed ? ` Stopped early; ${lab(unconfirmed.slot)} wasn't confirmed.` : done < n ? " Stopped early; the rest were not written." : "");
  } else if (done < n) {
    result = stoppedText({ out: { ...out, results }, total: n, labelOf: lab });
  } else {
    result = `${n} of ${n} written, all verified.`;
  }
  const pedals = byHand(results).length;
  if (pedals) result += ` The GP-50 didn't take the expression pedal setting of ${plural(pedals, "patch", "patches")}: set it by hand, as below.`;
  const text = [
    `GP-200 & GP-50 Patch Manager: ${job} notes`,
    `Date: ${when}`,
    `Pedal: the ${to.kind}`,
    `From: ${source}` + (from ? ` (${from.kind} ${job === "template" ? "patch" : "patches"}, converted for the ${to.kind})` : ""),
    ...(version ? [`App version: ${version}`] : []),
    "",
    `Result: ${result}`,
  ];
  if (from) text.push("A converted copy is close, not exact. Go through the converted patches and listen to them.");
  const lines = (report) => {
    const ls = report.notes.map(reportLine);
    return ls.length ? ls : [NO_CHANGES];
  };
  if (job === "template" && templateReport) {
    text.push("", `Converted from the ${from.kind}; the changes, the same in every copy:`);
    for (const l of lines(templateReport)) text.push(`  - ${l}`);
  }
  const was = (slot) => {
    const name = replaced(slot);
    return name === null || name === undefined ? "replacing a patch that couldn't be read" : `replacing "${name}"`;
  };
  const written = out ? results : [];
  text.push("", out ? `Written (${written.length}):` : `Planned (${n}); which were written isn't known:`);
  for (const it of out ? written : plan.items) {
    const what = job === "template"
      ? `${lab(it.slot)} ${it.patchName}`
      : `${it.report ? convertedSource(it.fileName, it.report, from) : it.fileName} -> ${lab(it.slot)} ${it.patchName}`;
    text.push(`${what}, ${was(it.slot)}` + (failed.has(it.slot) ? " (NOT verified: see the log)" : ""));
    if (job === "restore" && it.report) for (const l of lines(it.report)) text.push(`  - ${l}`);
    if (it.pedalByHand && !failed.has(it.slot)) text.push(`  - Set the expression pedal on the GP-50: ${it.pedalByHand}`);
  }
  if (!written.length && out) text.push("  none");
  if (unconfirmed) {
    text.push("", "Not confirmed (the write stopped during it; check it on the pedal):",
      job === "template" ? `- ${lab(unconfirmed.slot)}` : `- ${unconfirmed.fileName} -> ${lab(unconfirmed.slot)}`);
  }
  const notWritten = [];
  for (const s of plan.skipped ?? []) notWritten.push(`${s.fileName} -> ${s.label}: ${s.reason}.`);
  if (out) {
    for (const it of plan.items.slice(done + (unconfirmed ? 1 : 0))) {
      notWritten.push(job === "template"
        ? `${lab(it.slot)}: not reached (the write stopped); still holds "${replaced(it.slot) ?? "unread"}".`
        : `${it.fileName} -> ${lab(it.slot)}: not reached (the write stopped).`);
    }
  }
  if (plan.overflow?.length) {
    notWritten.push(`${plural(plan.overflow.length, "file")} didn't fit after ${lab(to.count - 1)}: ${plan.overflow.join(", ")}.`);
  }
  if (notWritten.length) {
    text.push("", "Not written:");
    for (const l of notWritten) text.push(`- ${l}`);
  }
  if (plan.kept?.length) {
    text.push("", "Kept (not empty, so not written):");
    for (const k of plan.kept) text.push(`- ${lab(k.slot)} ${k.name ?? "(not read)"}`);
  }
  return text.join("\n") + "\n";
}

/** "gp50_restore_notes_from_gp200_1A_to_3A.txt", "gp50_template_notes_from_Base.txt" */
export function notesFileName(job, source, to, from = null) {
  return `${to.filePrefix}_${job}_notes_from_${sourceStem(source, from ?? to)}.txt`;
}

/** "2026-12-07 19:40", the computer's own time. */
export function notesTime(date) {
  const p = (x) => String(x).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())} ${p(date.getHours())}:${p(date.getMinutes())}`;
}

/**
 * A click on the patch list for a From/To range: the first click sets both
 * ends to that patch, the second sets the other end, in either direction.
 * @param {number|undefined} from the slot now in From (undefined if none)
 * @param {"from"|"to"} next which end this click sets
 * @param {number} slot the patch clicked
 * @returns {{from: number, to: number, next: "from"|"to"}}
 */
export function clickRange(from, next, slot) {
  if (next === "from" || from === undefined) return { from: slot, to: slot, next: "to" };
  return { from: Math.min(from, slot), to: Math.max(from, slot), next: "from" };
}

/**
 * Dragging across the patch list (developer, 2026-10-05): the range runs
 * from the patch where the drag started to the one under the pointer, in
 * either direction.
 */
export function dragRange(anchor, slot) {
  return { from: Math.min(anchor, slot), to: Math.max(anchor, slot) };
}

/**
 * How the Template screen marks the list (developer, 2026-10-05): the range
 * as on Back up ("sel"); once there is a plan, the slots it will write are
 * "over" (orange, as on Restore) and the kept ones stay "sel".
 * @param {number[]|undefined} slots the range in the From/To boxes
 * @param {{items: {slot: number}[]}|undefined} plan
 * @returns {Map<number, "sel"|"over">}
 */
export function templateMarks(slots, plan) {
  const marks = new Map((slots ?? []).map((s) => [s, "sel"]));
  for (const it of plan?.items ?? []) marks.set(it.slot, "over");
  return marks;
}

/**
 * The files and boxes of a write that was cut off, held for its own pedal
 * until that pedal is worked on again, so the write can be retried
 * (developer, 2026-12-11). Never offered to another pedal: its labels
 * differ, and the files may have been converted for the first one.
 */
export function keptChoices() {
  const held = new Map();
  return {
    hold(kind, choices) { held.set(kind, choices); },
    /** The choices held for `kind`, once; or null. */
    take(kind) {
      const choices = held.get(kind) ?? null;
      held.delete(kind);
      return choices;
    },
    drop(kind) { held.delete(kind); },
  };
}
