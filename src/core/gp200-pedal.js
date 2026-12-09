// The GP-200 behind the app's pedal interface (stage 4; the interface is
// described in pedals.js). Only wraps what the GP-200 app already does:
// device.js for the MIDI, export.js / upload.js for backup and restore.
// No DOM code.

import { GP200, gp200Variant, WRITE_TIMING } from "./device.js";
import { packageExport, readPatchList, readSlots, exportWarnings, zipFileName } from "./export.js";
import { CONTENT_FILE_START, findIrNamDependencies, isPrst, prstFileName, safeFilename } from "./prst.js";
import { skeletonBytes } from "./skeleton.js";
import { labelToSlot, slotToDisplayLabel, slotToLabel, TOTAL_SLOTS } from "./slots.js";
import { orderEntries, parseLeadingSlotLabel, planUpload, planWarnings, writeSlots } from "./upload.js";

/** What the app needs to know about the GP-200 without talking to it. */
export const GP200_KIND = Object.freeze({
  kind: "GP-200",
  count: TOTAL_SLOTS,
  /** The name a patch has when it holds nothing of the user's (developer). */
  emptyName: "It's GP-200",
  isEmpty: (name) => name === "It's GP-200",
  /** "12A": file names and the log, as the CLI. */
  label: slotToLabel,
  /** "12-A": how Valeton shows it. */
  displayLabel: slotToDisplayLabel,
  /** "12A", "12-A", " 12a " -> slot; RangeError if it isn't one. */
  parseLabel: labelToSlot,
  /** Examples for the boxes and their errors: a range end, a restore's start. */
  example: "12-A",
  startExample: "34-A",
  /** File names lead with it: "gp200_all_patches.zip". */
  filePrefix: "gp200",
  /** What Back up saves: several patches in a zip, one as a .prst (the CLI's names). */
  zipName: zipFileName,
  patchFileName: (slot, name) => `${slotToLabel(slot)}_${safeFilename(name || slotToLabel(slot))}.prst`,
  /** The patch a file name starts with ("33A_Hard Rock.prst" -> 132), or null. */
  fileSlot: parseLeadingSlotLabel,
  /** Starts "TSRP", 1224 bytes (DESIGN.md, "Which pedal a file is for"). */
  isPatchFile: isPrst,
  /** The patch in a file the app will write, or why not (throws). */
  checkFile(file) {
    if (!isPrst(file.data)) throw new Error(`${file.name} is not a valid .prst file.`);
    return { patchName: prstFileName(file.data), irNam: findIrNamDependencies(file.data.subarray(CONTENT_FILE_START)) };
  },
  orderFiles: orderEntries,
  planRestore: planUpload,
  restoreWarnings: planWarnings,
  backupFile: packageExport,
});

/** The GP-200JR's patches (its manual: 255, the first 99 factory). */
export const JR_SLOT_COUNT = 255;

/** A connected GP-200 (or a GP-200LT or GP-200JR taken for one). */
export class Gp200Pedal {
  /**
   * @param {object} opts
   * @param {{onmidimessage: any, id?: string, name?: string}} opts.input
   * @param {{send: (data: Uint8Array) => void, id?: string, name?: string}} opts.output
   * @param {import("./log.js").Logger} opts.log
   * @param {object} [opts.deviceOptions] passed to GP200 (tests: shorter timeouts)
   */
  constructor({ input, output, log, deviceOptions = {} }) {
    Object.assign(this, { input, output, log, kind: GP200_KIND });
    /** "LT", "JR" or null: taken as a GP-200, never tested (developer, 2026-12-09). */
    this.variant = gp200Variant(input?.name) ?? gp200Variant(output?.name);
    /** Patches the pedal has: the JR has 255 (the manual), so 64-D isn't read or written. */
    this.slotCount = this.variant === "JR" ? JR_SLOT_COUNT : TOTAL_SLOTS;
    /** One line for the user when connected, or null. */
    this.notice = this.variant
      ? `The GP-200${this.variant} has never been tested with this app; use at your own risk.` +
        (this.variant === "JR" ? " It has 255 patches, so 64-D is left out." : "")
      : null;
    this.device = new GP200({ input, output, log, ...deviceOptions });
    this.skeleton = skeletonBytes();
  }

  /** The write pacing (the developer's ?dev switch sets it). */
  get timing() { return this.device.timing; }
  set timing(t) { this.device.timing = t ?? WRITE_TIMING; }

  /**
   * Connected only once the pedal answers (2026-12-07, journal "Two Connect
   * buttons"): its identity reply, or, failing that, a read of 1-A (reads
   * don't need the identity query, and another model may not answer it).
   * Otherwise stale ports of an unplugged pedal would count as connected.
   */
  async connect() {
    if (await this.device.connect()) return;
    try {
      await this.device.readDump(0);
      this.log.info("The GP-200 answered a read of 1-A");
    } catch (err) {
      throw new Error(`The GP-200 didn't answer: ${err.message}`);
    }
  }

  close() { this.device.close(); }

  /** The slots this pedal has (a JR has no 64-D); the others are logged and left out. */
  _inRange(slots) {
    const kept = slots.filter((s) => s < this.slotCount);
    if (kept.length < slots.length) this.log.warn(`The GP-200${this.variant} has ${this.slotCount} patches: ${slots.length - kept.length} slot(s) beyond them not read`);
    return kept;
  }

  /** Every patch's name (the list). @returns {{names: (string|null)[], skipped: string[]}} */
  async readNames({ onProgress, isCancelled } = {}) {
    if (this.slotCount < TOTAL_SLOTS) {
      const r = await readSlots(this.device, this._inRange(Array.from({ length: TOTAL_SLOTS }, (_, i) => i)),
        { skeleton: this.skeleton, log: this.log, onProgress, isCancelled });
      const names = new Array(TOTAL_SLOTS).fill(null);
      for (const e of r.entries) names[e.slot] = e.name;
      return { names, skipped: r.skipped };
    }
    const { names, skipped } = await readPatchList(this.device, { skeleton: this.skeleton, log: this.log, onProgress, isCancelled });
    return { names, skipped };
  }

  /** The names of some patches, read now (Template's check before writing). */
  async readNamesOf(slots) {
    const read = await readSlots(this.device, this._inRange(slots), { skeleton: this.skeleton, log: this.log });
    const names = new Map(slots.map((s) => [s, null]));
    for (const e of read.entries) names.set(e.slot, e.name);
    return names;
  }

  /**
   * Back up `slots`. Entries carry the CLI's file names.
   * @returns {{entries: {slot, label, name, fileName, data}[], skipped: string[], warnings: string[], cancelled: boolean, elapsedMs: number}}
   */
  async readPatches(slots, { onProgress, isCancelled } = {}) {
    const result = await readSlots(this.device, this._inRange(slots), { skeleton: this.skeleton, log: this.log, onProgress, isCancelled });
    return { ...result, warnings: exportWarnings(result) };
  }

  /**
   * Write planned items (kind.planRestore's, or Template's) and read each
   * back. Refuses unless the user confirmed in the app.
   * @returns {{results: object[], failed: object[], cancelled: boolean, stopped: string|null}}
   */
  async write(items, { confirmed = false, onProgress, isCancelled, wasHidden } = {}) {
    if (confirmed !== true) throw new Error("Refused: the write wasn't confirmed");
    const beyond = items.filter((it) => it.slot >= this.slotCount);
    if (beyond.length) {
      throw new Error(`Nothing was written: the GP-200${this.variant} has no ${beyond.map((it) => it.label).join(", ")}. ` +
        `Restore only the first ${this.slotCount} patches.`);
    }
    const out = await writeSlots(this.device, items, { skeleton: this.skeleton, log: this.log, onProgress, isCancelled, wasHidden });
    return { ...out, stopped: null };
  }
}
