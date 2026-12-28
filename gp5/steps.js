// The GP-5 test for its owner (DESIGN.md, "GP-5 support", stage 3): numbered
// steps, each with what it checks and a pass or fail. Reads first; nothing is
// written until the backup has matched Valeton Suite's export, all 100
// patches byte for byte, and the owner has agreed (developer, 2026-12-27).
// Each step must pass before the next can start. No DOM code; gp5/page.js
// shows it. The reads and writes are the app's own (gp5-pedal.js).

import { onlyKnown } from "../gp50/write-steps.js";
import { identicalGroups, readAllSlots, slotRanges } from "../src/core/gp50/backup.js";
import { diffOffsets, KIND_READ, NAME_COUNT, parseFrame, READS } from "../src/core/gp50/protocol.js";
import { fileProblem, leadingNumber, writePatches } from "../src/core/gp50/restore.js";
import { GP5_KIND } from "../src/core/gp5-pedal.js";
import { fittedUrl } from "../src/core/report.js";
import { expandSources } from "../src/core/upload.js";

/** The first write: this slot's patch goes in the last slot, and is taken out again. */
export const ONE_SOURCE = 0;
export const ONE_TARGET = 99;

export const STEPS = Object.freeze([
  { id: "connect", title: "Connect", button: "Connect",
    checks: "this page finds your GP-5, and the pedal answers.",
    how: "Connect the GP-5 to the computer by USB, turn it on and close Valeton Suite. The browser asks to allow MIDI devices: choose Allow." },
  { id: "names", title: "Read the patch names", button: "Read the names",
    checks: "all 100 names come over. Look at a few in the list: they should be the ones on your pedal.",
    how: "Only reads." },
  { id: "backup", title: "Back up every patch, twice", button: "Back up",
    checks: "every patch can be read, and reading it again gives exactly the same.",
    how: "Only reads. Takes about a minute. The backup is saved as gp5_all_patches.zip: keep it." },
  { id: "compare", title: "Compare with Valeton Suite", button: "Compare",
    checks: "this page reads your patches exactly as Valeton's own software does, byte for byte.",
    how: "In Valeton Suite, export all 100 patches (00 to 99), then close it. Choose the exported files here, or a zip of them: they are compared on this computer and sent nowhere. Change nothing on the pedal between step 3 and the export." },
  { id: "agree", title: "Your OK to write",
    checks: "you agree. Until now nothing has been written to your pedal; the steps after this one write to it.",
    how: "The steps below put your own patches in other slots, then put them back. If anything goes wrong, your two backups (step 3's zip and Suite's export) hold every patch. Suite can import its own." },
  { id: "one", title: "Write one patch, then put it back", button: "Write one patch", writes: true,
    checks: `a written patch reads back exactly as sent. Slot ${GP5_KIND.label(ONE_SOURCE)}'s patch goes in slot ${ONE_TARGET}, then slot ${ONE_TARGET}'s own patch goes back.`,
    how: `Select any patch but ${ONE_TARGET} on the pedal first, and don't touch the pedal while it writes.` },
  { id: "move", title: "Move every patch by one", button: "Move them", writes: true,
    checks: "writing all 100 slots works: each slot gets the next one's patch, then all 100 are read and compared.",
    how: "Takes a few minutes. Don't touch or unplug the pedal. Your patches are one slot off until step 8 is done." },
  { id: "back", title: "Put them back", button: "Put them back", writes: true,
    checks: "every patch is back where it was: all 100 are read and compared with your backup from step 3.",
    how: "Use this too if step 6 or 7 failed. If this page was closed in between, connect again and choose gp5_all_patches.zip here first." },
]);

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const hex2 = (b) => (b === undefined ? "--" : b.toString(16).padStart(2, "0"));

/**
 * A set of GP-5 patch files by the number each name starts with ("00-Name"
 * from Valeton Suite, "00_Name" from the app), folders ignored.
 * @returns {{slots: Uint8Array[], count: number}} slots: by slot, with holes
 */
export async function patchSet(files) {
  const { entries } = await expandSources(files);
  const slots = [];
  let count = 0;
  for (const { name, data } of entries) {
    if (/(^|\/)(__MACOSX\/|\._)/.test(name)) continue; // a Mac's zip carries these beside each file
    const slot = leadingNumber(name);
    if (slot === null) throw new Error(`"${name}" doesn't start with its slot's number (00 to 99)`);
    if (slots[slot]) throw new Error(`Two files for slot ${GP5_KIND.label(slot)}`);
    const problem = fileProblem(data, "GP-5");
    if (problem) throw new Error(`${name}: ${problem}`);
    slots[slot] = data;
    count++;
  }
  if (!count) throw new Error("No patch files in there");
  return { slots, count };
}

const missingOf = (slots) => Array.from({ length: NAME_COUNT }, (_, i) => i).filter((i) => !slots[i]);

export class Gp5Test {
  /**
   * @param {object} opts
   * @param {import("../src/core/log.js").Logger} opts.log
   * @param {boolean} [opts.goAhead] an earlier visit's go-ahead for writing (gp5WriteBlock): a
   *   page closed between steps 7 and 8 can still put the patches back
   */
  constructor({ log, goAhead = false }) {
    Object.assign(this, { log, goAhead });
    this.results = {}; // step id -> {pass, text, at}
    this.ped = null;
    this.names = null;
    this.backup = null; // each slot's patch, from step 3 (or its zip, chosen again)
    this.fromFile = false;
    this.matched = 0; // patches that matched Suite's export
    this.agreed = false;
    this.touched = new Set(); // slots a write was begun on
    this.busy = null;
  }

  passed(id) { return this.results[id]?.pass === true; }

  /** Why a step can't be done now, or null. */
  why(id) {
    if (this.busy) return "Wait until the step above is done";
    if (id === "connect") return null;
    if (id !== "agree" && !this.ped) return "Do step 1 first";
    if (id === "names") return null;
    if (id === "backup") return this.passed("names") ? null : "Step 2 must pass first";
    if (id === "compare") return this.passed("backup") ? null : "Step 3 must pass first";
    if (id === "agree") return this.passed("compare") ? null : "Step 4 must pass first";
    if (this.ped.halted) return "Writing stopped. Press Connect in step 1 again first";
    if (id === "back") {
      if (!this.agreed && !this.goAhead) return "Steps 4 and 5 come first";
      if (!this.backup) return "Choose the backup from step 3";
      return this.touched.size || this.fromFile ? null : "Nothing to put back yet";
    }
    if (!this.agreed) return "Step 5 comes first";
    if (id === "one") return null;
    return this.passed("one") ? null : "Step 6 must pass first";
  }

  /** The owner's tick in step 5. */
  agree(yes) {
    if (yes && this.why("agree")) throw new Error(this.why("agree"));
    this.agreed = yes;
    if (yes) this._result("agree", true, "Agreed to writing on this pedal.");
    else {
      this.goAhead = false;
      delete this.results.agree;
      this.log.info("Step 5: not agreed");
    }
  }

  /** Step 3's zip, chosen again after the page was closed. */
  async loadBackup(files) {
    const { slots, count } = await patchSet(files);
    const missing = missingOf(slots);
    if (missing.length) throw new Error(`The backup has ${count} of ${NAME_COUNT} patches; missing ${slotRanges(missing)}`);
    this.backup = slots;
    this.fromFile = true;
    this.log.info(`Backup chosen again: ${count} patches`);
  }

  /**
   * Do a step; it never throws: whatever goes wrong is its fail.
   * @param {string} id
   * @param {object} [arg] connect: {open: () => Gp5Pedal}; compare: {files}
   * @param {(text: string) => void} [progress]
   * @returns {Promise<{pass: boolean, text: string}>}
   */
  async run(id, arg = {}, progress = () => {}) {
    const why = this.why(id);
    if (why) return { pass: false, text: why };
    this.busy = id;
    this._forgetAfter(id);
    this.log.info(`Step ${this._number(id)} begins: ${STEPS[this._number(id) - 1].title}`);
    let r;
    try {
      r = await this[`_${id}`](arg, progress);
    } catch (err) {
      r = { pass: false, text: `${err.message}.`.replace(/\.\.$/, ".") };
    }
    this.busy = null;
    return this._result(id, r.pass, r.text);
  }

  _number(id) { return STEPS.findIndex((s) => s.id === id) + 1; }

  _result(id, pass, text) {
    this.results[id] = { pass, text, at: new Date().toISOString() };
    this.log[pass ? "info" : "error"](`Step ${this._number(id)} ${pass ? "PASS" : "FAIL"}: ${text}`);
    return { pass, text };
  }

  // A read done again makes what was built on it out of date: the comparison
  // and the OK go with the backup they were about.
  _forgetAfter(id) {
    if (id !== "backup" && id !== "compare") return;
    if (this.touched.size) return; // step 8 still needs the backup the patches came from
    this.matched = 0;
    this.agreed = false;
    this.goAhead = false;
    for (const s of id === "backup" ? ["compare", "agree"] : ["agree"]) delete this.results[s];
  }

  async _connect({ open }) {
    this.ped?.close(); // before opening: both use the same port, and closing takes its listener away
    this.ped = null;
    const ped = open();
    try {
      await ped.connect();
    } catch (err) {
      ped.close();
      throw err;
    }
    this.ped = ped;
    return { pass: true, text: `The GP-5 answers. Firmware: ${ped.firmware ?? "couldn't be read (please type it in the box above)"}.` };
  }

  /** The pedal went away (its port closed), or couldn't be reached at all. */
  drop(text) {
    this.ped?.close();
    this.ped = null;
    this._result("connect", false, text);
  }

  _device() {
    if (!this.ped) throw new Error("The GP-5 isn't connected any more. Press Connect again");
    return this.ped.device;
  }

  async _names() {
    this.names = (await this.ped.readNames()).names;
    this.names.forEach((n, i) => this.log.info(`Name ${GP5_KIND.label(i)}: ${JSON.stringify(n)}`));
    const empty = this.names.filter((n) => GP5_KIND.isEmpty(n)).length;
    return { pass: this.names.length === NAME_COUNT, text: `${this.names.length} of ${NAME_COUNT} names read; ${empty} named "${GP5_KIND.emptyName}".` };
  }

  async _readAll(what, progress) {
    const r = await readAllSlots(this._device(), { log: this.log, onProgress: (done, total) => progress(`${what}: ${done} of ${total}`) });
    const bad = [];
    if (r.failed.length) bad.push(`couldn't read slots ${slotRanges(r.failed)}`);
    if (r.wrongName.length) bad.push(`slots ${slotRanges(r.wrongName)} came with a name other than the list's`);
    if (r.selectedAfter !== r.selectedBefore) bad.push(`the pedal went from patch ${r.selectedBefore} to ${r.selectedAfter ?? "unknown"} by itself`);
    if (bad.length) throw new Error(`${what}: ${bad.join("; ")}`);
    return r.entries.map((e) => e.prst);
  }

  async _backup(_, progress) {
    if (this.touched.size) throw new Error("Patches have been written: put them back first (step 8), then reload the page to start again");
    this.backup = null;
    const first = await this._readAll("First read", progress);
    const second = await this._readAll("Second read", progress);
    const diff = this._differences(second, first, "second read", "first");
    if (diff.length) return { pass: false, text: `Two reads of the same patch differ in slots ${slotRanges(diff)}.` };
    this.backup = first;
    this.fromFile = false;
    for (const g of identicalGroups(first.map((prst, slot) => ({ slot, prst })))) this.log.info(`Identical patches: slots ${slotRanges(g)}`);
    return { pass: true, text: `${first.length} patches read twice, the same both times.` };
  }

  /** The backup's files, as the app saves them. */
  backupZip() {
    const entries = this.backup.map((data, slot) => {
      const { patchName } = GP5_KIND.checkFile({ name: GP5_KIND.label(slot), data });
      return { slot, name: patchName, fileName: GP5_KIND.patchFileName(slot, patchName), data };
    });
    return GP5_KIND.backupFile(entries.map((e) => e.slot), { entries });
  }

  async _compare({ files }) {
    if (!files?.length) throw new Error("Choose the files Valeton Suite exported");
    const { slots, count } = await patchSet(files);
    const compared = this.backup.map((_, i) => i).filter((i) => slots[i]);
    const diff = this._differences(compared.map((i) => this.backup[i]), compared.map((i) => slots[i]), "this page", "Suite", compared);
    const missing = missingOf(slots);
    this.matched = count - diff.length;
    const text = [`${count} patches compared: ${this.matched} the same byte for byte${diff.length ? `, ${diff.length} different (slots ${slotRanges(diff)}; the log says where)` : ""}.`];
    if (missing.length) text.push(`Suite's export has no patch for slots ${slotRanges(missing)}: all ${NAME_COUNT} are needed.`);
    return { pass: this.matched === NAME_COUNT, text: text.join(" ") };
  }

  // Slots whose patches differ; each difference goes in the log with both values.
  _differences(got, want, gotName, wantName, slotOf = null) {
    const out = [];
    want.forEach((w, i) => {
      const at = diffOffsets(got[i] ?? [], w);
      if (!at.length) return;
      const slot = slotOf ? slotOf[i] : i;
      out.push(slot);
      this.log.warn(`Slot ${GP5_KIND.label(slot)}: ${plural(at.length, "byte")} differ (${gotName} / ${wantName}): ` +
        at.slice(0, 24).map((o) => `0x${o.toString(16)} ${hex2(got[i]?.[o])}/${hex2(w[o])}`).join(", ") + (at.length > 24 ? ", ..." : ""));
    });
    return out;
  }

  async _write(items, what, progress, guard) {
    const known = onlyKnown(this.backup, this.touched);
    const out = await writePatches(this._device(), items, {
      log: this.log, confirmed: this.agreed || this.goAhead, touched: this.touched,
      guard: (found) => { guard?.(found); known(found); },
      onProgress: (done, total) => progress(`${what}: ${done} of ${total}`),
    });
    if (out.problem) {
      throw new Error(`${what} stopped after ${out.verified.length} of ${items.length}: ${out.problem}. ` +
        (!this.touched.size ? "Nothing was written" : `${!this.ped || this.ped.halted ? "Press Connect again, then do" : "Do"} step 8 to put your patches back`));
    }
    if (out.restarted.length) this.log.warn(`Started again: slots ${slotRanges(out.restarted)}`);
    return out;
  }

  async _checkAll(expected, what, progress) {
    const got = await this._readAll(what, progress);
    const diff = this._differences(got, expected, "the pedal", "sent");
    if (diff.length) throw new Error(`Read back different in ${plural(diff.length, "slot")}: ${slotRanges(diff)}. Do step 8 to put your patches back`);
    return got.length;
  }

  async _one(_, progress) {
    const off = ({ selected }) => {
      if (selected === ONE_TARGET) throw new Error(`The pedal is on patch ${ONE_TARGET}, which this step writes: select another one, then try again`);
    };
    await this._write([{ slot: ONE_TARGET, prst: this.backup[ONE_SOURCE] }], "Writing one patch", progress, off);
    await this._write([{ slot: ONE_TARGET, prst: this.backup[ONE_TARGET] }], "Putting it back", progress, off);
    const n = await this._checkAll(this.backup, "Checking every patch", progress);
    this.touched.clear();
    const same = !diffOffsets(this.backup[ONE_SOURCE], this.backup[ONE_TARGET]).length;
    return { pass: true, text: `Written and put back, each read back exactly; all ${n} patches are as in the backup.` +
      (same ? ` (Slots ${GP5_KIND.label(ONE_SOURCE)} and ${ONE_TARGET} hold the same patch, so this shows less than it should.)` : "") };
  }

  async _move(_, progress) {
    const moved = this.backup.map((_, s) => this.backup[(s + 1) % NAME_COUNT]);
    const changed = moved.filter((p, s) => diffOffsets(p, this.backup[s]).length).length;
    await this._write(moved.map((prst, slot) => ({ slot, prst })), "Moving", progress);
    const n = await this._checkAll(moved, "Checking every patch", progress);
    return { pass: true, text: `${n} slots written and read back exactly; ${changed} of them held another patch before. Now do step 8.` };
  }

  async _back(_, progress) {
    await this._write(this.backup.map((prst, slot) => ({ slot, prst })), "Putting back", progress);
    const n = await this._checkAll(this.backup, "Checking every patch", progress);
    this.touched.clear();
    this.fromFile = false;
    return { pass: true, text: `All ${n} patches are back, exactly as in the backup.` };
  }

  /** What the app needs before it writes to a GP-5 (gp5WriteBlock), or null. */
  goAheadRecord() {
    return this.agreed && this.matched === NAME_COUNT ? { matched: this.matched, agreed: true, when: new Date().toISOString() } : null;
  }
}

// ---- The results: public, so no patch contents ----------------------------------

const HEX_KEPT = 9; // bytes: F0 and a frame's checksum, total, index and length
const HEX_RUN = /\b[0-9a-f]{2}(?: [0-9a-f]{2}){12,}\b/g;
const cut = (hex) => `${hex.split(" ").slice(0, HEX_KEPT).join(" ")} ... (${hex.split(" ").length} bytes, contents left out)`;

/**
 * The log's lines without what's in the patches: the results go in a public
 * issue (developer, 2026-12-28), and the messages hold every patch whole. Only
 * what is known not to be patch data stays complete: requests to read, the
 * replies with the names, the settings and the selected slot, and short
 * messages such as acknowledgements. Of any other a frame's head is kept.
 */
export function withoutPatches(lines) {
  let fn = null; // what the last request asked for
  let total = null; // its reply's number of frames, from the reply's first
  return lines.map((line) => {
    const m = /^(.*? DEBUG (TX|RX) )([0-9a-f ]+)$/.exec(line);
    if (!m) return line.replace(HEX_RUN, cut);
    const f = parseFrame(m[3].split(" ").map((h) => parseInt(h, 16)));
    const start = f.ok && f.index === 0;
    if (m[2] === "TX") {
      total = null;
      fn = start && f.total === 1 && f.payload[0] === KIND_READ ? f.payload[1] : null;
      return fn === null ? m[1] + cut(m[3]) : line;
    }
    if (f.ok && f.total === 1 && f.payload.length <= 8) return line;
    if (start && [READS.names, READS.settings, READS.slot].includes(fn) && f.payload[0] === KIND_READ && f.payload[1] === fn) total = f.total;
    return f.ok && total === f.total ? line : m[1] + cut(m[3]);
  });
}

const tally = (test) => {
  const done = STEPS.filter((s) => test.results[s.id]);
  const failed = done.filter((s) => !test.results[s.id].pass);
  return { done, failed, text: `${done.length} of ${STEPS.length} steps done, ${done.length - failed.length} passed, ${failed.length} failed.` };
};
/** Every step's verdict, "not done" included; each text no longer than `max`. */
const verdicts = (test, max = Infinity) => STEPS.map((s, i) => {
  const r = test.results[s.id];
  const text = r?.text.replace(HEX_RUN, cut);
  return `${i + 1}. ${s.title}: ${!r ? "not done" : `${r.pass ? "PASS" : "FAIL"}. ${text.length > max ? `${text.slice(0, max)}... (the file has it all)` : text}`}`;
});
const typed = (v) => v.trim() || "(not filled in)";

/** The issue's title: the test, and how it went. */
export function resultsTitle(test, simulated = false) {
  const { done, failed } = tally(test);
  const how = failed.length ? `FAILED at step ${failed.map((s) => STEPS.indexOf(s) + 1).join(", ")}`
    : done.length === STEPS.length ? `PASSED, all ${STEPS.length} steps` : `not finished, ${done.length} of ${STEPS.length} steps done, none failed`;
  return `GP-5 test${simulated ? " (SIMULATED pedal)" : ""}: ${how}`;
}

/**
 * GitHub's new-issue form, filled in, as the app's "Report a problem". The
 * tester drags the results file in and presses Create; the page sends nothing.
 * @param {Gp5Test} test
 * @param {{version: string, browser: string, details: [string, string][], file: string, simulated?: boolean}} opts
 */
export function resultsIssueUrl(test, { version, browser, details, file, simulated = false }) {
  return fittedUrl((max) => ({
    title: resultsTitle(test, simulated),
    body: [
      "### Results file",
      `Drag ${file} into this box, then press Create. This issue is public; the file lists your patches' names, and of what's in them only bytes that read differently, if any.`,
      "", "",
      "### Steps",
      tally(test).text,
      "",
      ...verdicts(test, max),
      "",
      "### Details (filled in by the page)",
      `- App version: ${version}`,
      `- Browser: ${browser}`,
      ...details.map(([k, v]) => { const t = typed(v); return `- ${k}: ${t.length > max ? `${t.slice(0, max)}... (the file has it all)` : t}`; }),
      "",
    ].join("\n"),
  }));
}

/**
 * The results file: every step's verdict, what the owner typed, then the log,
 * without what's in the patches.
 * @param {Gp5Test} test
 * @param {{version: string, details: [string, string][], header: string[]}} opts
 */
export function resultsText(test, { version, details, header }) {
  return [
    "GP-5 test results",
    `Saved: ${new Date().toISOString()}`,
    `App version: ${version}`,
    ...details.map(([k, v]) => `${k}: ${typed(v)}`),
    "",
    tally(test).text,
    ...verdicts(test),
    "",
    "----- Log (what's in the patches is left out) -----",
    ...header, "",
    ...withoutPatches(test.log.lines), "",
  ].join("\n");
}
