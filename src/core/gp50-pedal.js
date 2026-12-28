// The GP-50 behind the app's pedal interface (stage 4; the interface is
// described in pedals.js), and what the GP-5 shares with it: smallKind() and
// Gp50Pedal's `kind` (gp5-pedal.js has the rest). Wraps the GP-50 code proven in stages 1-3:
// gp50/writer.js (reads and writes, each write read back),
// gp50/backup.js and gp50/restore.js. No DOM code.
//
// Names agreed with the developer (journal 2026-12-07, queue item 2):
// patches 00-99; one patch "14_70 Britain.prst" (the patch number first, as
// Restore reads it); several "gp50_10_to_19.zip"; all "gp50_all_patches.zip".

import { CLOSED } from "./device.js";
import { readAllSlots } from "./gp50/backup.js";
import { FORMATS, NAME_COUNT } from "./gp50/protocol.js";
import { fileKind, fileProblem, leadingNumber, orderPatches, writePatches } from "./gp50/restore.js";
import { Gp50Writer } from "./gp50/writer.js";
import { pedalSettingText } from "./gp50/convert.js";
import { safeFilename } from "./prst.js";
import { createZip } from "./zip.js";

const NAME_AT = 0x19; // the patch name in a GP-50 .prst, 16 bytes, NUL-padded
const NAME_LEN = 16;
export const NAMES_ATTEMPTS = 3;

const label = (slot) => {
  if (!Number.isInteger(slot) || slot < 0 || slot >= NAME_COUNT) throw new RangeError(`patch ${slot} out of range 00-${NAME_COUNT - 1}`);
  return String(slot).padStart(2, "0");
};

/** The patch name stored in a GP-50 or GP-5 .prst. */
export function gp50PrstName(data) {
  const bytes = data.subarray(NAME_AT, NAME_AT + NAME_LEN);
  const end = bytes.indexOf(0);
  return String.fromCharCode(...(end < 0 ? bytes : bytes.subarray(0, end)));
}

/** "14_70 Britain.prst": the GP-200's rule (patch label, "_", the CLI's safe name). */
export const gp50FileName = (slot, name) => `${label(slot)}_${safeFilename(name || label(slot))}.prst`;

function zipName(prefix, slots) {
  const isAll = slots.length === NAME_COUNT && slots.every((s, i) => s === i);
  return isAll ? `${prefix}_all_patches.zip` : `${prefix}_${label(slots[0])}_to_${label(slots.at(-1))}.zip`;
}
export const gp50ZipName = (slots) => zipName("gp50", slots);

function planRestore(kind, ordered, startSlot) {
  const items = [];
  const skipped = [];
  const overflow = [];
  ordered.forEach((e, i) => {
    const slot = startSlot + i;
    if (slot >= NAME_COUNT) {
      overflow.push(e.name);
      return;
    }
    const problem = e.problem ?? fileProblem(e.data, kind); // e.problem: a patch the converter refused
    if (problem) {
      skipped.push({ fileName: e.name, label: label(slot), reason: `${problem}; this patch is left unchanged` });
      return;
    }
    items.push({ fileName: e.name, data: e.data, slot, label: label(slot), patchName: gp50PrstName(e.data), irNam: [], ...(e.report ? { report: e.report } : {}) });
  });
  return { items, skipped, overflow };
}

function restoreWarnings(plan) {
  const out = plan.skipped.map((s) => `${s.fileName} -> ${s.label}: ${s.reason}.`);
  if (plan.overflow.length) {
    out.push(`${plan.overflow.length} file(s) don't fit before ${label(NAME_COUNT - 1)} and won't be written: ${plan.overflow.join(", ")}.`);
  }
  return out;
}

function backupFile(prefix, slots, result) {
  if (result.entries.length === 0) return null;
  if (slots.length === 1) return { fileName: result.entries[0].fileName, bytes: result.entries[0].data };
  return { fileName: zipName(prefix, slots), bytes: createZip(result.entries.map((e) => ({ name: e.fileName, data: e.data }))) };
}

/**
 * What the app needs to know about a GP-50 or GP-5 without talking to it.
 * @param {{kind: string, filePrefix: string, emptyName: string}} own what differs
 */
export const smallKind = ({ kind, filePrefix, emptyName }) => Object.freeze({
  kind,
  count: NAME_COUNT,
  emptyName,
  isEmpty: (name) => name === emptyName,
  label,
  displayLabel: label,
  /** "14", "7", " 07 " -> slot; RangeError if it isn't one. */
  parseLabel(text) {
    const s = String(text).trim();
    if (!/^\d{1,2}$/.test(s)) throw new RangeError(`invalid patch "${text}"; expected a number from 00 to ${NAME_COUNT - 1}`);
    return Number(s);
  },
  example: "14",
  startExample: "50",
  filePrefix,
  zipName: (slots) => zipName(filePrefix, slots),
  patchFileName: gp50FileName,
  /** The patch a file name starts with ("14_70 Britain.prst" or "14-70 Britain.prst" -> 14), or null. */
  fileSlot: leadingNumber,
  /** Starts with the pedal's name, 552 bytes (GP-5: 507) (DESIGN.md, "Which pedal a file is for"). */
  isPatchFile: (data) => fileKind(data) === kind && fileProblem(data, kind) === null,
  checkFile(file) {
    const problem = fileProblem(file.data, kind);
    if (problem) throw new Error(`${file.name}: ${problem}.`);
    return { patchName: gp50PrstName(file.data), irNam: [] };
  },
  orderFiles: orderPatches,
  planRestore: (ordered, startSlot) => planRestore(kind, ordered, startSlot),
  restoreWarnings,
  backupFile: (slots, result) => backupFile(filePrefix, slots, result),
});

/** Patches 55-99 came from the factory as empty patches named "GP-50" (developer, 2026-12-07, queue item 5). */
export const GP50_KIND = smallKind({ kind: "GP-50", filePrefix: "gp50", emptyName: "GP-50" });

/** A connected GP-50, or a GP-5 (Gp5Pedal). */
export class Gp50Pedal {
  /**
   * @param {object} opts
   * @param {{onmidimessage: any, id?: string, name?: string}} opts.input
   * @param {{send: (data: Uint8Array) => void, id?: string, name?: string}} opts.output
   * @param {import("./log.js").Logger} opts.log
   * @param {object} [opts.deviceOptions] passed to Gp50Writer (tests: shorter timeouts)
   * @param {object} [kind] a smallKind
   */
  constructor({ input, output, log, deviceOptions = {} }, kind = GP50_KIND) {
    Object.assign(this, { input, output, log, kind });
    this.device = new Gp50Writer(input, output, log, { ...deviceOptions, format: FORMATS[kind.kind] });
    this.firmware = null;
  }

  /** The GP-200's pacing switch has no counterpart here. */
  get timing() { return null; }
  set timing(_) {}

  /** Why writing stopped until the next Connect, or null. */
  get halted() { return this.device.halted; }

  /** The firmware version and the selected patch, for the log; throws if the pedal doesn't answer. */
  async connect() {
    try {
      this.firmware = await this._readFirmware();
      const selected = await this.device.readSlot();
      this.log.info(`${this.kind.kind}: firmware ${this.firmware ?? "not in the reply"}, patch ${label(selected)} selected`);
    } catch (err) {
      throw new Error(`The ${this.kind.kind} didn't answer: ${err.message}`);
    }
  }

  async _readFirmware() { return (await this.device.readSettings()).firmware; }

  close() { this.device.close(); }

  /** Every patch's name: one read for all 100, tried up to NAMES_ATTEMPTS times. */
  async readNames({ onProgress = () => {} } = {}) {
    for (let attempt = 1; ; attempt++) {
      try {
        const names = await this.device.readNames();
        onProgress({ done: NAME_COUNT, total: NAME_COUNT });
        return { names, skipped: [] };
      } catch (err) {
        if (attempt === NAMES_ATTEMPTS) throw err;
        this.log.warn(`Reading the patch names, attempt ${attempt} of ${NAMES_ATTEMPTS}: ${err.message}`);
      }
    }
  }

  async readNamesOf(slots) {
    const { names } = await this.readNames();
    return new Map(slots.map((s) => [s, names[s] ?? null]));
  }

  /**
   * Back up `slots` (one run of consecutive patches, as the screens choose).
   * @returns {{entries: {slot, label, name, fileName, data}[], skipped: string[], warnings: string[], cancelled: boolean, elapsedMs: number}}
   */
  async readPatches(slots, { onProgress = () => {}, isCancelled } = {}) {
    if (!slots.length || slots.some((s, i) => s !== slots[0] + i)) throw new RangeError(`the ${this.kind.kind} backs up one run of consecutive patches`);
    const from = slots[0];
    const started = performance.now();
    const r = await readAllSlots(this.device, {
      log: this.log, from, count: slots.at(-1) + 1, isCancelled,
      onProgress: (done, total) => onProgress({ done, total, label: label(from + done - 1), name: null }),
    });
    const entries = r.entries.map(({ slot, name, prst }) => ({ slot, label: label(slot), name, fileName: gp50FileName(slot, name), data: prst }));
    const skipped = r.failed.map(label);
    const warnings = [];
    if (skipped.length) {
      warnings.push(`${skipped.length} patch(es) couldn't be read and are NOT in this backup: ${skipped.join(", ")}. ` +
        "Restoring a zip fills patches one after another, so a gap is not kept: every patch after it would land " +
        "one patch earlier than where it came from. Back up again to fill the gap before using this backup to restore.");
    }
    if (r.wrongName.length) {
      warnings.push(`${r.wrongName.length} patch(es) read with a name other than the pedal's list shows: ` +
        `${r.wrongName.map(label).join(", ")}. Back them up again.`);
    }
    const elapsedMs = performance.now() - started;
    this.log.info(`Read ${entries.length} of ${slots.length} ${this.kind.kind} patches in ${(elapsedMs / 1000).toFixed(1)} s; ` +
      `${r.retries} retries, ${skipped.length} not read`);
    return { entries, skipped, warnings, cancelled: r.cancelled, elapsedMs };
  }

  /**
   * Write planned items and read each back; the first problem stops the run
   * (DESIGN.md, "GP-50 writes"). Refuses unless the user confirmed in the app.
   * A patch cut off by the connection closing is `unconfirmed`, not in `results`.
   * @returns {{results: object[], failed: object[], cancelled: boolean, stopped: string|null, unconfirmed: object|null}}
   */
  async write(items, { confirmed = false, onProgress = () => {}, isCancelled } = {}) {
    if (confirmed !== true) throw new Error("Refused: the write wasn't confirmed");
    if (!items.every((it) => this.kind.isPatchFile(it.data))) throw new Error(`Refused: not every patch is a ${this.kind.kind} patch`);
    for (const it of items) this.log.info(`${it.fileName} -> ${it.label}: writing "${it.patchName}"`);
    const out = await writePatches(this.device, items.map((it) => ({ slot: it.slot, prst: it.data })), {
      log: this.log, confirmed, isCancelled, selectedEach: false,
      onProgress: (done, total) => onProgress({ done, total, label: items[done - 1].label, ok: true }),
    });
    const verified = new Set(out.verified);
    // Closed (unplugged) mid-patch: that patch isn't a failed check, it has no verdict.
    const cut = this.device.closed && out.problem !== null;
    const cutSlot = cut ? out.written.find((s) => !verified.has(s)) : undefined;
    const unconfirmed = items.find((it) => it.slot === cutSlot) ?? null;
    const stopped = cut ? CLOSED : out.problem;
    // What to set by hand where the pedal didn't take it; the effect map (for
    // the knob's name) is only fetched then.
    const dropped = new Set(out.pedalDropped);
    const map = dropped.size ? await import("./gp50/effect-map.json", { with: { type: "json" } }).then((m) => m.default, () => null) : null;
    const results = items.filter((it) => out.written.includes(it.slot) && it.slot !== cutSlot)
      .map((it) => {
        if (!verified.has(it.slot)) return { ...it, ok: false, reason: out.problem ?? "not verified" };
        return dropped.has(it.slot) ? { ...it, ok: true, pedalByHand: pedalSettingText(it.data, map) } : { ...it, ok: true };
      });
    const failed = results.filter((r) => !r.ok);
    this.log.info(`Wrote ${results.length} of ${items.length} ${this.kind.kind} patch(es): ${out.verified.length} verified` +
      (out.restarted.length ? `; started again: ${out.restarted.map(label).join(", ")}` : "") +
      (unconfirmed ? `; ${unconfirmed.label} not confirmed` : "") +
      (out.problem ? `; stopped: ${out.problem}` : ""));
    return { results, failed, cancelled: out.cancelled, stopped, unconfirmed };
  }
}
