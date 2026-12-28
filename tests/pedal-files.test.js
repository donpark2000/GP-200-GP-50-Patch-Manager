// Files chosen on Restore and Template for either pedal (src/core/pedal-files.js):
// which pedal they're for, both pedals refused, conversion in the source
// pedal's order, and the plan each pedal makes from the result.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gp50EmptyPrst, gp5EmptyPrst, readGp200, readGp5, readGp50, writeGp5, writeGp50 } from "../src/core/gp50/convert.js";
import { Logger } from "../src/core/log.js";
import { convertFiles, loadEffectMap, MixedPedalsError, reportLine, sortFiles, targetsFor } from "../src/core/pedal-files.js";
import { KINDS, PEDAL_KINDS, pedalOfFile } from "../src/core/pedals.js";
import { exportPrst } from "../src/core/prst.js";
import { skeletonBytes } from "../src/core/skeleton.js";
import { planTemplate } from "../src/core/template.js";
import { dumpWithName } from "./helpers/fixtures.js";

const gp200File = (fileName, name) => ({ name: fileName, data: exportPrst(dumpWithName(name), skeletonBytes()) });
const gp50File = (fileName, name) => ({ name: fileName, data: writeGp50({ ...readGp50(gp50EmptyPrst()), name }) });
const junk = (fileName) => ({ name: fileName, data: new Uint8Array(100) });
const logger = () => { const log = new Logger(); log.debugEnabled = true; return log; };
const lines = (log) => log.lines;

const gp5File = (name, patch) => ({ name, data: writeGp5({ ...readGp5(gp5EmptyPrst()), name: patch }) });

test("loadEffectMap: the map file, loaded once", async () => {
  const map = await loadEffectMap();
  const file = JSON.parse(readFileSync(new URL("../src/core/gp50/effect-map.json", import.meta.url), "utf8"));
  assert.deepEqual(Object.keys(map), Object.keys(file));
  assert.equal(Object.keys(map.toGp50).length, Object.keys(file.toGp50).length);
  assert.equal(await loadEffectMap(), map, "the same object the second time");
});

test("sortFiles: the files' pedal, by content; convert only for the other pedal", () => {
  const a = [gp200File("gp50-looking name.prst", "Clean"), gp200File("33B_x.prst", "Lead"), junk("notes.prst")];
  const same = sortFiles(a, "GP-200");
  assert.deepEqual({ ...same, lines: undefined }, { pedal: "GP-200", convert: false, count: 2, unknown: ["notes.prst"], lines: undefined });
  const other = sortFiles(a, "GP-50");
  assert.equal(other.pedal, "GP-200");
  assert.equal(other.convert, true);
  assert.equal(other.count, 2);
  assert.match(other.lines.join("\n"), /2 GP-200, 0 GP-50, 0 GP-5, 1 no pedal's[\s\S]*Files are for the GP-200: to be converted for the GP-50/);
  // Neither pedal's: no question; the plan reports them as before.
  assert.deepEqual({ ...sortFiles([junk("a.prst")], "GP-50"), lines: undefined }, { pedal: null, convert: false, count: 0, unknown: ["a.prst"], lines: undefined });
  assert.throws(() => sortFiles([], "GP-100"), /no pedal called "GP-100"/);
});

test("sortFiles: no target yet (Convert): the files' pedal, nothing to convert until one is picked", () => {
  const r = sortFiles([gp50File("14_Britain.prst", "Britain"), junk("x.prst")], null);
  assert.deepEqual({ ...r, lines: undefined }, { pedal: "GP-50", convert: false, count: 1, unknown: ["x.prst"], lines: undefined });
  assert.deepEqual(r.lines, ["Files: 2 (0 GP-200, 1 GP-50, 0 GP-5, 1 no pedal's)"], "no pedal named that isn't picked");
  assert.throws(() => sortFiles([gp200File("a.prst", "A"), gp50File("b.prst", "B")], null), MixedPedalsError);
});

test("targetsFor: each pedal's targets are the others it has a converter for, never itself", async () => {
  assert.deepEqual(targetsFor("GP-200"), ["GP-50", "GP-5"]);
  assert.deepEqual(targetsFor("GP-50"), ["GP-200", "GP-5"]);
  assert.deepEqual(targetsFor("GP-5"), ["GP-200", "GP-50"]);
  assert.deepEqual(targetsFor("GP-100"), []);
  const map = await loadEffectMap();
  const file = { "GP-200": gp200File("1A_X.prst", "X"), "GP-50": gp50File("00_X.prst", "X"), "GP-5": gp5File("00_X.prst", "X") };
  let pairs = 0;
  for (const from of PEDAL_KINDS) {
    for (const to of PEDAL_KINDS) {
      if (!targetsFor(from).includes(to)) {
        assert.throws(() => convertFiles([file[from]], { from, to, map, log: logger() }), /can't convert from/, `${from} to ${to}`);
        continue;
      }
      const r = convertFiles([file[from]], { from, to, map, log: logger() });
      assert.equal(pedalOfFile(r.ordered[0].data), to, `${from} to ${to} gives a ${to} file`);
      pairs++;
    }
  }
  assert.equal(pairs, 6);
});

test("sortFiles: files for both pedals are refused, with each pedal's count and files", () => {
  const files = [gp200File("33A_Rock.prst", "Rock"), gp50File("14_Britain.prst", "Britain"), gp200File("33B_Clean.prst", "Clean"), junk("x.prst")];
  for (const target of ["GP-200", "GP-50"]) {
    assert.throws(() => sortFiles(files, target), (e) => {
      assert.ok(e instanceof MixedPedalsError);
      assert.equal(e.message, "These files hold patches for different pedals: 2 for the GP-200 (33A_Rock.prst, 33B_Clean.prst); " +
        "1 for the GP-50 (14_Britain.prst). Choose each pedal's files separately; nothing was converted or written.");
      assert.deepEqual(e.byPedal["GP-50"].map((f) => f.name), ["14_Britain.prst"]);
      return true;
    });
  }
});

test("convertFiles GP-200 -> GP-50: in GP-200 label order, each with a report; the plan restores them in place", async () => {
  const map = await loadEffectMap();
  const log = logger();
  const broken = gp200File("9C_Broken.prst", "Broken");
  broken.data[0x3b8] = 0x0d; // an EXP record with the wrong tag
  assert.throws(() => readGp200(broken.data), /EXP record 0/);
  // Picked in no useful order; "10A" sorts before "9D" as text, after it as a label.
  const files = [gp200File("10A_Heavy Lead Tone.prst", "Heavy Lead Tone"), junk("9D_notes.prst"), gp200File("9B_Clean.prst", "Clean"), broken];
  const r = convertFiles(files, { from: "GP-200", to: "GP-50", map, log });
  assert.equal(r.orderedBy, "slot label");
  assert.deepEqual(r.ordered.map((e) => e.name), ["9B_Clean.prst", "9C_Broken.prst", "9D_notes.prst", "10A_Heavy Lead Tone.prst"]);
  assert.deepEqual([r.converted, r.failed], [2, 1]);
  const [clean, bad, notes, lead] = r.ordered;
  assert.equal(pedalOfFile(clean.data), "GP-50");
  assert.equal(readGp50(clean.data).name, "Clean");
  assert.deepEqual({ ...lead.report, notes: undefined, table: undefined }, { source: "Heavy Lead Tone", name: "HeavyLDTon", notes: undefined, table: undefined });
  assert.equal(lead.report.table.length, 11, "the module table goes with the report: a row per GP-200 module");
  assert.match(lead.report.notes[0], /^Name shortened: "Heavy Lead Tone" -> "HeavyLDTon"/);
  assert.equal(pedalOfFile(bad.data), "GP-200", "a refused patch keeps its own data");
  assert.match(bad.problem, /^can't be converted for the GP-50: GP-200 EXP record 0/);
  assert.equal(notes, files[1], "a file of neither pedal passed on as it is");

  // The GP-50's plan from patch 97: two written, the refused and the unknown left unchanged, nothing past 99.
  const plan = KINDS["GP-50"].planRestore(r.ordered, 97);
  assert.deepEqual(plan.items.map((it) => [it.label, it.patchName, it.report?.source]), [["97", "Clean", "Clean"]]);
  assert.deepEqual(plan.skipped.map((s) => [s.label, s.fileName]), [["98", "9C_Broken.prst"], ["99", "9D_notes.prst"]]);
  assert.match(plan.skipped[0].reason, /^can't be converted for the GP-50: .*; this patch is left unchanged$/);
  assert.match(plan.skipped[1].reason, /^not a GP-50 patch file/);
  assert.deepEqual(plan.overflow, ["10A_Heavy Lead Tone.prst"]);
  const all = lines(log).join("\n");
  assert.match(all, /9C_Broken\.prst: can't be converted for the GP-50/);
  assert.match(all, /Converted 2 of 3 GP-200 patch\(es\) for the GP-50, in order of slot label; 1 couldn't be converted/);
});

test("convertFiles GP-50 -> GP-200: in GP-50 number order; the GP-200's plan carries the reports", async () => {
  const map = await loadEffectMap();
  const files = [gp50File("14_70 Britain.prst", "70 Britain"), gp50File("07_Clean.prst", "Clean")];
  const r = convertFiles(files, { from: "GP-50", to: "GP-200", map, log: logger() });
  assert.equal(r.orderedBy, "patch number");
  assert.deepEqual(r.ordered.map((e) => e.name), ["07_Clean.prst", "14_70 Britain.prst"]);
  assert.ok(r.ordered.every((e) => pedalOfFile(e.data) === "GP-200" && !e.problem));
  const plan = KINDS["GP-200"].planRestore(r.ordered, KINDS["GP-200"].parseLabel("64C"));
  assert.deepEqual(plan.items.map((it) => [it.label, it.patchName, it.report.source]), [["64C", "Clean", "Clean"], ["64D", "70 Britain", "70 Britain"]]);
  assert.deepEqual([plan.skipped, plan.overflow], [[], []]);
  // A patch the converter refused keeps its place on the GP-200 too.
  const refused = KINDS["GP-200"].planRestore([{ ...r.ordered[0], problem: "can't be converted for the GP-200: why" }, r.ordered[1]], 0);
  assert.deepEqual(refused.skipped, [{ fileName: "07_Clean.prst", label: "1A", reason: "can't be converted for the GP-200: why; this slot is left unchanged" }]);
  assert.deepEqual(refused.items.map((it) => it.label), ["1B"]);
});

test("convertFiles: two names that come out the same are both kept, and each report says so", async () => {
  const map = await loadEffectMap();
  const same = [gp200File("1A_Heavy Lead Tone.prst", "Heavy Lead Tone"), gp200File("1B_Heavy Lead Tones.prst", "Heavy Lead Tones")];
  const s = convertFiles(same, { from: "GP-200", to: "GP-50", map, log: logger() });
  assert.deepEqual(s.ordered.map((e) => e.report.name), ["HeavyLDTon", "HeavyLDTon"]);
  assert.match(s.ordered[0].report.notes.at(-1), /^Name "HeavyLDTon" is also what "Heavy Lead Tones" became$/);
  assert.match(s.ordered[1].report.notes.at(-1), /^Name "HeavyLDTon" is also what "Heavy Lead Tone" became$/);
  assert.throws(() => convertFiles(same, { from: "GP-50", to: "GP-50", map, log: logger() }), /can't convert from "GP-50" to "GP-50"/);
});

test("Template on the GP-50 with a converted GP-200 file: the converted patch is the one planned", async () => {
  const map = await loadEffectMap();
  const r = convertFiles([gp200File("Template.prst", "My Template")], { from: "GP-200", to: "GP-50", map, log: logger() });
  const file = r.ordered[0];
  const names = new Map([[60, "GP-50"], [61, "Song"], [62, "GP-50"]]);
  const plan = planTemplate(file, [60, 61, 62], (s) => names.get(s), "empty", KINDS["GP-50"]);
  assert.equal(plan.patchName, "MyTemplate");
  assert.deepEqual(plan.items.map((it) => it.slot), [60, 62]);
  assert.ok(plan.items.every((it) => it.data === file.data));
});

test("reportLine: drops the notes on where a choice came from, nested brackets too, and keeps the rest", () => {
  const cases = [
    ["MOD: G-Chorus -> A-Chorus, a close match (Developer's rule, 2026-11-23: one chorus is much like another): Volume dropped, Tone set to 50",
      "MOD: G-Chorus -> A-Chorus, a close match: Volume dropped, Tone set to 50"],
    ["PRE: S-Comp -> COMP4, a close match (Developer's rule, 2026-11-23: one compressor is much like another (COMP4: the GP-50's most adjustable)): Threshold dropped",
      "PRE: S-Comp -> COMP4, a close match: Threshold dropped"],
    ["MOD: Ring Mod -> A-Chorus, a stand-in, switched off at its defaults (Developer, 2026-11-23: nothing like it on the GP-50 (a special effect, rarely used), so a chorus, switched off)",
      "MOD: Ring Mod -> A-Chorus, a stand-in, switched off at its defaults"],
    ["AMP: UK 900 -> UK 800, a close match (Marshall JCM900 / JCM800): Gain 50 -> 40 (tuned by ear, -10)",
      "AMP: UK 900 -> UK 800, a close match (Marshall JCM900 / JCM800): Gain 50 -> 40 (tuned by ear, -10)"],
    ["RVB: Plate, a close match (Plate reverb (the GP-50's small plate))", "RVB: Plate, a close match (Plate reverb (the GP-50's small plate))"],
    ["MOD: Tremolo, a close match (Developer's listening, 2026-11-28, MOD bank 33: closest of the three heard (was A-Chorus)): Mode dropped",
      "MOD: Tremolo, a close match: Mode dropped"],
  ];
  for (const [note, want] of cases) assert.equal(reportLine(note), want);
});
