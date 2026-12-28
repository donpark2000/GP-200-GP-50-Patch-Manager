// The GP-5 (DESIGN.md, "GP-5 support"): its file, its messages, the pedal
// behind the app's interface, and the four conversions. The pedal is
// simulated from what others have seen of one and from Valeton's 50 factory
// patches (journal 2026-12-26 and 2026-12-28); no GP-5 has been seen by us.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FakeGp50 } from "../gp50/fake-gp50.js";
import {
  gp200ToGp5, gp200ToGp50, gp50EmptyPrst, gp50ToGp5, gp5EmptyPrst, gp5ToGp200, gp5ToGp50, readGp200, readGp5, readGp50, writeGp200, writeGp5, writeGp50,
} from "../src/core/gp50/convert.js";
import { isGp5Name, isGp50Name } from "../src/core/gp50/device.js";
import { checkMap, gp5View, GP200_MODULES, GP50_MODULES, hex, outOfScope } from "../src/core/gp50/effect-map.js";
import { crc8, FORMATS, GP50_FORMAT, GP5_FORMAT, parseFrame, READS } from "../src/core/gp50/protocol.js";
import { fileKind, fileProblem } from "../src/core/gp50/restore.js";
import { buildPatchWrite, frameCount } from "../src/core/gp50/write-protocol.js";
import { GP5_KIND } from "../src/core/gp5-pedal.js";
import { Logger } from "../src/core/log.js";
import { convertFiles } from "../src/core/pedal-files.js";
import { KINDS, openPedal, pedalOfFile } from "../src/core/pedals.js";
import { CHECKSUM_OFF, prstChecksum } from "../src/core/prst.js";
import { restoreConfirmTitle, templateConfirmTitle } from "../src/core/screens.js";
import { skeletonBytes } from "../src/core/skeleton.js";
import { planTemplate } from "../src/core/template.js";
import { readZip } from "../src/core/unzip.js";

const map = JSON.parse(readFileSync(new URL("../src/core/gp50/effect-map.json", import.meta.url), "utf8"));
const view = gp5View(map);
const at = (name) => GP50_MODULES.indexOf(name);
const f32 = Math.fround;

const gp5 = (edit = () => {}) => { const p = { ...readGp5(gp5EmptyPrst()), name: "Test" }; edit(p); return writeGp5(p); };
const gp50 = (edit = () => {}) => { const p = { ...readGp50(gp50EmptyPrst()), name: "Test" }; edit(p); return writeGp50(p); };
/** A GP-200 patch from the skeleton, every module off; `raw` changes its bytes. */
function gp200(edit = () => {}, raw = () => {}) {
  const p = readGp200(skeletonBytes());
  for (const m of p.modules) m.on = false;
  p.name = "Test";
  edit(p);
  const out = writeGp200(p);
  raw(out);
  const c = prstChecksum(out);
  out.set([c >> 8, c & 0xff], CHECKSUM_OFF);
  return out;
}
/** An effect by its module and name, set on a patch's module at its defaults, but for `values`. */
const fx = (list, module, name) => Object.entries(list).find(([, e]) => e.name === name && (e.module ?? e.modules[0]) === module);
function put(p, list, module, name, on = true, values = {}) {
  const [code, e] = fx(list, module, name);
  const m = p.modules.find((x) => x.module === module);
  Object.assign(m, { code: Number(code) >>> 0, on, values: m.values.map((_, i) => values[i] ?? e.controls.find((c) => c.pos === i)?.def ?? 0) });
  return m;
}

// ---- The file --------------------------------------------------------------------

test("GP-5 file: an empty patch has the length, records and constants of Valeton's own", () => {
  const p = gp5EmptyPrst();
  assert.equal(p.length, 507);
  assert.equal(String.fromCharCode(...p.subarray(0, 4)), "GP-5");
  assert.equal(p[0x12], 1);
  assert.equal(p[0x14], crc8(p.subarray(0x15)));
  // The bytes every one of the 50 factory patches has, up to the volume, and between the records.
  const hexAt = (from, to) => Buffer.from(p.subarray(from, to)).toString("hex");
  assert.equal(hexAt(0x29, 85), "ff001000010004000100000002000400" + "0a454d51" + "000010000110" + "04000a000000" + "021004000800" + "000001001000");
  assert.equal(hexAt(85, 89), "01200400");
  assert.equal(hexAt(93, 97), "02200400");
  assert.equal(hexAt(101, 109), "0200860101300400");
  assert.equal(hexAt(495, 499), "03000800");
  assert.equal(hexAt(503, 507), "07000000", "the second CTRL mask");
  const e = readGp5(p);
  assert.ok(e.modules.every((m) => !m.on && view.gp5[hex(m.code)]?.module === m.module), "every module off, with an effect the GP-5 has");
  for (const m of e.modules) m.values.forEach((v, i) => assert.ok(v === 0 || view.gp5[hex(m.code)].controls.some((c) => c.pos === i), `${m.module} ${i}`));
});

test("GP-5 file: what is written is what is read", () => {
  const p = readGp5(gp5((q) => {
    Object.assign(q, { name: "Lead 7", volume: 63, tempo: 97, order: [1, 0, 2, 3, 4, 5, 7, 6, 8, 9], ctrlMasks: [0b1010] });
    put(q, view.gp5, "DLY", "Pure", true, { 1: 432, 4: 1 });
  }));
  assert.deepEqual([p.name, p.volume, p.tempo, p.order, p.ctrlMasks], ["Lead 7", 63, 97, [1, 0, 2, 3, 4, 5, 7, 6, 8, 9], [0b1010]]);
  assert.deepEqual([p.modules[at("DLY")].on, p.modules[at("DLY")].values[1], p.modules[at("DLY")].values[4]], [true, 432, 1]);
  assert.equal(p.modules.filter((m) => m.on).length, 1);
});

test("GP-5 file: told from the GP-50's by its content; a damaged or cut one is refused", () => {
  const a = gp5(), b = gp50();
  assert.deepEqual([fileKind(a), fileKind(b), pedalOfFile(a)], ["GP-5", "GP-50", "GP-5"]);
  assert.equal(fileProblem(a, "GP-5"), null);
  assert.match(fileProblem(a), /this is a GP-5 patch, and the pedal is a GP-50/);
  assert.match(fileProblem(b, "GP-5"), /this is a GP-50 patch, and the pedal is a GP-5/);
  const flipped = Uint8Array.from(a);
  flipped[200] ^= 1;
  assert.ok(fileProblem(flipped, "GP-5"), "a wrong checksum");
  assert.ok(fileProblem(a.slice(0, 506), "GP-5"), "cut short");
  assert.throws(() => readGp5(b), /Not a GP-5 patch \(552 bytes\)/);
  assert.throws(() => readGp50(a), /Not a GP-50 patch \(507 bytes\)/);
  const moved = Uint8Array.from(a);
  moved[105] = 9;
  assert.throws(() => readGp5(moved), /GP-5 record 3001 isn't where it is/);
  const twice = Uint8Array.from(a);
  twice[117] = twice[118];
  assert.throws(() => readGp5(twice), /chain order/);
});

test("GP-5 messages: a patch is 26 frames (the GP-50's 29), and holds the file from its name on", () => {
  assert.deepEqual([frameCount(GP5_FORMAT), frameCount(GP50_FORMAT)], [26, 29]);
  assert.deepEqual(Object.keys(FORMATS), ["GP-50", "GP-5"]);
  const p = gp5();
  const frames = buildPatchWrite(12, p, undefined, GP5_FORMAT).map((m) => parseFrame(m));
  assert.ok(frames.every((f, i) => f.ok && f.total === 26 && f.index === i));
  const payload = frames.flatMap((f) => f.payload);
  assert.equal(payload[2], 12, "the slot");
  assert.deepEqual(payload.slice(6), Array.from(p.subarray(0x19)));
  assert.throws(() => buildPatchWrite(12, p), /./, "never as a GP-50 patch");
  assert.throws(() => buildPatchWrite(12, gp50(), undefined, GP5_FORMAT), /./, "nor a GP-50 patch to a GP-5");
});

// ---- The pedal -------------------------------------------------------------------

function connected(opts = {}) {
  const fake = new FakeGp50({ writable: true, later: setImmediate, format: GP5_FORMAT, ...opts });
  const log = new Logger();
  log.debugEnabled = true;
  const ped = openPedal("GP-5", { input: fake.input, output: fake.output, log,
    deviceOptions: { timeoutMs: 400, settleMs: 0, quietMs: 10, ackTimeoutMs: 400, writeSettleMs: 0 } });
  return { fake, log, ped };
}

test("GP-5 kind: 100 patches, its own file names and labels", () => {
  assert.equal(KINDS["GP-5"], GP5_KIND);
  assert.deepEqual([GP5_KIND.count, GP5_KIND.label(7), GP5_KIND.parseLabel("42"), GP5_KIND.filePrefix], [100, "07", 42, "gp5"]);
  assert.equal(GP5_KIND.zipName(Array.from({ length: 100 }, (_, i) => i)), "gp5_all_patches.zip");
  assert.equal(GP5_KIND.zipName([10, 11]), "gp5_10_to_11.zip");
  assert.ok(GP5_KIND.isEmpty("GP-5") && !GP5_KIND.isEmpty("GP-50"));
  assert.ok(GP5_KIND.isPatchFile(gp5()) && !GP5_KIND.isPatchFile(gp50()) && !KINDS["GP-50"].isPatchFile(gp5()));
  assert.throws(() => GP5_KIND.checkFile({ name: "x.prst", data: gp50() }), /x\.prst: this is a GP-50 patch, and the pedal is a GP-5/);
});

test("GP-5 port names: never the GP-50's rule, nor the other way round", () => {
  for (const n of ["GP-5", "Valeton GP-5 Subdevice", "GP-5 MIDI 1"]) assert.deepEqual([isGp5Name(n), isGp50Name(n)], [true, false], n);
  for (const n of ["GP-50", "GP-500", "XGP-5", "GP-55", "", undefined]) assert.equal(isGp5Name(n), false, String(n));
});

test("GP-5 backup: the patches as files that restore; a zip for several", async () => {
  const { fake, ped } = connected();
  await ped.connect();
  assert.equal(ped.firmware, "1.1.0");
  const p = gp5((q) => { q.name = "Clean"; });
  fake.names[4] = "Clean";
  fake.bodies[4] = Array.from(p.subarray(0x29));
  const r = await ped.readPatches([3, 4]);
  assert.deepEqual(r.entries.map((e) => [e.fileName, e.data.length]), [["03_Fake 03.prst", 507], ["04_Clean.prst", 507]]);
  assert.deepEqual(Array.from(r.entries[1].data), Array.from(p), "byte for byte");
  const zip = GP5_KIND.backupFile([3, 4], r);
  assert.equal(zip.fileName, "gp5_03_to_04.zip");
  assert.deepEqual([...(await readZip(zip.bytes)).keys()], ["03_Fake 03.prst", "04_Clean.prst"]);
  assert.deepEqual(fake.refused, []);
});

test("GP-5 names: a number beside a name that isn't its place is logged, not refused, as others saw", async () => {
  const { log, ped } = connected({ listNumber: (i) => (i === 60 ? 61 : i) });
  const { names } = await ped.readNames();
  assert.deepEqual([names.length, names[60]], [100, "Fake 60"]);
  assert.ok(log.lines.some((l) => /WARN .*1 number\(s\) that aren't the name's place in the list.*60 says 61/.test(l)));
});

test("GP-5 connect: settings that can't be read don't stop it; no answer at all does", async () => {
  const odd = connected({ faults: (frames, fn) => (fn === READS.settings ? [] : frames) });
  await odd.ped.connect();
  assert.equal(odd.ped.firmware, null);
  assert.ok(odd.log.lines.some((l) => /its settings couldn't be read/.test(l)));
  const dead = connected({ faults: () => [] });
  await assert.rejects(dead.ped.connect(), /The GP-5 didn't answer/);
});

test("GP-5 Restore and Template: planned, confirmed, written and read back; the other pedals' files refused", async () => {
  const { fake, ped } = connected();
  await ped.connect();
  const a = gp5((q) => { q.name = "One"; }), b = gp5((q) => { q.name = "Two"; q.volume = 41; });
  const { ordered } = GP5_KIND.orderFiles([{ name: "01_Two.prst", data: b }, { name: "00_One.prst", data: a }, { name: "02_x.prst", data: gp50() }]);
  const plan = GP5_KIND.planRestore(ordered, 97);
  assert.deepEqual(plan.items.map((i) => [i.slot, i.patchName]), [[97, "One"], [98, "Two"]]);
  assert.match(plan.skipped[0].reason, /this is a GP-50 patch, and the pedal is a GP-5; this patch is left unchanged/);
  assert.equal(restoreConfirmTitle(plan, GP5_KIND), "Restore 2 patches to slots 97 to 98 on the GP-5?");
  await assert.rejects(ped.write(plan.items), /wasn't confirmed/);
  await assert.rejects(ped.write([{ ...plan.items[0], data: gp50() }], { confirmed: true }), /not every patch is a GP-5 patch/);
  assert.deepEqual(fake.stored, []);
  const out = await ped.write(plan.items, { confirmed: true });
  assert.deepEqual([out.results.map((r) => r.ok), out.failed, out.stopped], [[true, true], [], null]);
  assert.deepEqual(fake.bodies[98], Array.from(b.subarray(0x29)));
  // Template: empty slots only, by the name assumed for them.
  fake.names[50] = "GP-5";
  const { names } = await ped.readNames();
  const t = planTemplate({ name: "One.prst", data: a }, [49, 50, 51], (s) => names[s], "empty", GP5_KIND);
  assert.deepEqual(t.items.map((i) => i.slot), [50]);
  assert.equal(templateConfirmTitle(t), "Write One.prst to 1 slot on the GP-5?");
});

test("GP-5 write: a patch stored different stops the run, also where the GP-50 keeps its pedal settings", async () => {
  // A GP-50 may drop its expression pedal settings; a GP-5 has none, so there any difference counts.
  const { ped } = connected({ storeFault: (slot, data) => (slot === 1 ? data.map((x, i) => (i === 110 ? x ^ 1 : x)) : data) });
  const items = [0, 1, 2].map((slot) => ({ slot, label: String(slot), fileName: `${slot}.prst`, patchName: "Test", data: gp5() }));
  const out = await ped.write(items, { confirmed: true });
  assert.deepEqual([out.results.length, out.failed.map((r) => r.slot)], [2, [1]]);
  assert.match(out.stopped, /Slot 1 read back different/);
});

// ---- The map ----------------------------------------------------------------------

test("GP-5 effects: the GP-50's less three, and less Sync on 21; the map holds together in all four directions", () => {
  assert.deepEqual(checkMap(map), []);
  assert.deepEqual(map.gp5.lacks.map((k) => map.gp50[k].name).sort(), ["AC", "AC Sim", "C-Wah"]);
  assert.equal(map.gp5.noSync.length, 21);
  assert.equal(Object.keys(view.gp5).length, Object.keys(map.gp50).length - 3);
  assert.ok(Object.values(view.gp5).every((e) => !e.controls.some((c) => /sync/i.test(c.name) || c.syncPos !== undefined)), "no Sync left anywhere");
  let entries = 0;
  for (const [dir, target] of [["toGp5", view.gp5], ["gp50ToGp5", view.gp5], ["toGp200", map.gp200], ["gp5ToGp50", map.gp50]]) {
    for (const [k, e] of Object.entries(view[dir])) {
      entries++;
      if (e.to) assert.ok(target[e.to], `${dir} ${k} goes to an effect that pedal has`);
      if (e.why && dir !== "gp50ToGp5" && !/manual/.test(e.why)) assert.doesNotMatch(e.why, /GP-50(?!:)/, `${dir} ${k}: ${e.why}`);
    }
  }
  assert.ok(entries > 800, `${entries} entries checked`);
});

test("GP-5 effects: wahs go to Toucher (developer); acoustic sims to COMP4, off; acoustic cabs to a cab", () => {
  const to = (dir, k) => { const e = view[dir][k]; return [view.gp5[e.to].name, e.match === "stand-in" || Boolean(e.off)]; };
  const wahs = Object.entries(map.gp200).filter(([k, e]) => map.toGp50[k]?.to === "0x05000008" && e);
  assert.ok(wahs.length >= 4, `${wahs.length} wahs`);
  for (const [k, e] of wahs) assert.deepEqual(to("toGp5", k), ["Toucher", false], e.name);
  assert.deepEqual(to("gp50ToGp5", "0x05000008"), ["Toucher", false]);
  assert.deepEqual(to("gp50ToGp5", "0x01000001"), ["COMP4", true]);
  assert.equal(view.gp5[view.gp50ToGp5["0x0A00003C"].to].module, "CAB");
  const sims = Object.keys(map.gp200).filter((k) => map.toGp50[k]?.to === "0x01000001");
  assert.ok(sims.length);
  for (const k of sims) assert.deepEqual(to("toGp5", k), ["COMP4", true], map.gp200[k].name);
});

// ---- GP-5 as the source: its leftovers ---------------------------------------------

/** Every module on, with leftovers as in the factory patches: 50 where the GP-50 has Sync, Trail 50, a second CTRL mask of 7. */
const leftovers = () => gp5((p) => {
  put(p, view.gp5, "MOD", "A-Chorus", true, { 3: 50 });
  put(p, view.gp5, "DLY", "Sweet Echo", true, { 1: 400, 3: 0.5, 4: 50 });
  put(p, view.gp5, "RVB", "N-Star", true, {});
  const trail = view.gp5[fx(view.gp5, "RVB", "N-Star")[0]].controls.find((c) => c.name === "Trail").pos;
  p.modules[at("RVB")].values[trail] = 50;
  p.ctrlMasks = [1 << at("DLY")];
});

test("GP-5 to GP-50 and GP-200: no leftover Sync or Trail, and no CTRL 2 that nobody set", () => {
  const src = leftovers();
  const to50 = gp5ToGp50(src, map), to200 = gp5ToGp200(src, map);
  const p50 = readGp50(to50.prst), p200 = readGp200(to200.prst);
  const read = (p, list, module, name) => { const m = p.modules.find((x) => x.module === module); return m.values[list[hex(m.code)].controls.find((c) => c.name === name).pos]; };
  for (const module of ["MOD", "DLY"]) assert.equal(read(p50, map.gp50, module, "Sync"), 0, `GP-50 ${module} Sync`);
  for (const module of ["DLY", "RVB"]) assert.equal(read(p50, map.gp50, module, "Trail"), 1, `GP-50 ${module} Trail`);
  assert.equal(read(p50, map.gp50, "DLY", "Time"), 400, "a time, not a note length");
  assert.equal(read(p200, map.gp200, "DLY", "Time"), 400);
  for (const p of [p200]) for (const m of p.modules) for (const c of map.gp200[hex(m.code)]?.controls ?? []) {
    if (/^(Sync|Trail)$/.test(c.name)) assert.ok([0, 1].includes(m.values[c.pos]), `${m.module} ${c.name} ${m.values[c.pos]}`);
    if (c.name === "Sync") assert.equal(m.values[c.pos], 0, `${m.module} Sync`);
  }
  assert.deepEqual(p50.ctrlMasks, [1 << at("DLY"), 0]);
  assert.deepEqual(p200.ctrlMasks, [1 << GP200_MODULES.indexOf("DLY"), 0, 0, 0, 0, 0, 0, 0]);
  for (const r of [to50, to200]) {
    assert.equal(r.notes.filter((n) => /Trail was 50, not one of its settings, taken as On/.test(n)).length, 2, r.notes.join("\n"));
    assert.ok(!r.notes.some((n) => /Sync/.test(n)), "a leftover the owner never saw isn't news");
  }
});

test("GP-5 to GP-50 and back: the same patch, its leftovers settled", () => {
  const src = gp5((p) => {
    Object.assign(p, { name: "Round", volume: 44, tempo: 133, order: [2, 1, 0, 3, 4, 5, 6, 8, 7, 9], ctrlMasks: [(1 << at("DLY")) | (1 << at("MOD"))] });
    put(p, view.gp5, "MOD", "A-Chorus", true, { 0: 33 });
    put(p, view.gp5, "DLY", "Pure", true, { 1: 612 });
  });
  const over = gp5ToGp50(src, map);
  assert.deepEqual(over.notes, []);
  assert.deepEqual(Array.from(gp50ToGp5(over.prst, map).prst), Array.from(src));
});

// ---- To the GP-5 ---------------------------------------------------------------------

test("to the GP-5: a synced time goes to its default and is said; an unsynced one is kept", () => {
  const synced = gp50ToGp5(gp50((p) => put(p, map.gp50, "DLY", "Pure", true, { 1: 5, 3: 1 })), map);
  const def = view.gp5[fx(view.gp5, "DLY", "Pure")[0]].controls.find((c) => c.name === "Time").def;
  assert.equal(readGp5(synced.prst).modules[at("DLY")].values[1], def);
  assert.ok(synced.notes.some((n) => n === `DLY: Pure: Time was set by tempo, now ${def}`), synced.notes.join("\n"));
  const plain = gp50ToGp5(gp50((p) => put(p, map.gp50, "DLY", "Pure", true, { 1: 345, 3: 0 })), map);
  assert.equal(readGp5(plain.prst).modules[at("DLY")].values[1], 345);
  assert.deepEqual(plain.notes, []);
  // Two Syncs, one on: only what that one holds.
  const sweep = view.gp5[fx(view.gp5, "DLY", "Sweep Echo")[0]].controls;
  const two = readGp5(gp50ToGp5(gp50((p) => put(p, map.gp50, "DLY", "Sweep Echo", true, { 1: 345, 4: 3, 5: 1, 6: 0 })), map).prst).modules[at("DLY")].values;
  assert.deepEqual([two[1], two[4]], [345, f32(sweep.find((c) => c.name === "S-Rate").def)]);
  assert.ok(two.every((v, i) => v === 0 || sweep.some((c) => c.pos === i)), "nothing where the Syncs were");
});

test("to the GP-5: CTRL 1 only; the second and the expression pedal's setting are reported, the usual volume isn't", () => {
  const r = gp50ToGp5(gp50((p) => { p.ctrlMasks = [1 << at("DLY"), (1 << at("MOD")) | (1 << at("RVB"))]; }), map);
  assert.deepEqual(readGp5(r.prst).ctrlMasks, [1 << at("DLY")]);
  assert.deepEqual(r.notes, ["CTRL 2: MOD + RVB not carried: the GP-5 has one CTRL"]);
  const from200 = gp200ToGp5(gp200((p) => { p.ctrlMasks[0] = 1 << GP200_MODULES.indexOf("DLY"); p.ctrlMasks[1] = 1 << GP200_MODULES.indexOf("MOD"); }), map);
  assert.deepEqual(readGp5(from200.prst).ctrlMasks, [1 << at("DLY")]);
  assert.ok(from200.notes.includes("CTRL 2: MOD not carried: the GP-5 has one CTRL"), from200.notes.join("\n"));
  assert.ok(!from200.notes.some((n) => /GP-50/.test(n)), "never talks of the GP-50");
  const pedal = gp50ToGp5(gp50((p) => { p.pedal = { ...p.pedal, volMin: 20, volMax: 80 }; }), map);
  assert.ok(pedal.notes.some((n) => /^EXP: the pedal's setting \(.*20.*80.*\) not carried: the GP-5 has no expression pedal$/.test(n)), pedal.notes.join("\n"));
});

test("to the GP-5: a wah becomes Toucher; one the expression pedal worked is off, and said", () => {
  const wah = (target) => gp50ToGp5(gp50((p) => { put(p, map.gp50, "PRE", "C-Wah"); p.pedal = { ...p.pedal, target }; p.ctrlMasks = [1 << at("PRE"), 0]; }), map);
  const pre = (r) => { const m = readGp5(r.prst).modules[at("PRE")]; return [view.gp5[hex(m.code)].name, m.on]; };
  const fixed = wah(0);
  assert.deepEqual(pre(fixed), ["Toucher", true]);
  assert.ok(fixed.notes.some((n) => /^PRE: C-Wah -> Toucher.*the GP-5 has no pedal wah/.test(n)), fixed.notes.join("\n"));
  const worked = wah(2); // 2: PRE in the pedal's list
  assert.deepEqual(pre(worked), ["Toucher", false]);
  assert.ok(worked.notes.includes("PRE: Toucher switched off: the expression pedal worked it (the GP-5 has none)"), worked.notes.join("\n"));
  assert.ok(worked.notes.includes("CTRL 1: PRE not carried: Toucher stays off (the expression pedal worked it)"));
  assert.deepEqual(readGp5(worked.prst).ctrlMasks, [0]);
  // From the GP-200: the skeleton's pedal works the wah. With nothing else for the PRE it goes in, off.
  const [odCode, od] = Object.entries(map.gp200).find(([k, e]) => e.modules.includes("PRE") && view.gp5[view.toGp5[k]?.to]?.module === "DST");
  const [wahCode, w] = Object.entries(map.gp200).find(([k]) => map.toGp50[k]?.to === "0x05000008");
  const set = (m, code, e, on) => Object.assign(m, { code: Number(code) >>> 0, on, values: m.values.map((_, i) => e.controls.find((c) => c.pos === i)?.def ?? 0) });
  const make = (raw) => gp200ToGp5(gp200((p) => { set(p.modules[0], odCode, od, false); set(p.modules[1], wahCode, w, true); }, raw), map);
  const viaPedal = make();
  assert.deepEqual(pre(viaPedal), ["Toucher", false]);
  assert.ok(viaPedal.notes.some((n) => /^WAH: Toucher switched off: the expression pedal worked it \(the GP-5 has none\)$/.test(n)), viaPedal.notes.join("\n"));
  const noExp = (out) => { for (let i = 0; i < 9; i++) out[0x3b8 + 16 * i + 5] = 0xff; };
  assert.deepEqual(pre(make(noExp)), ["Toucher", true], "not on the pedal: on");
});

test("to the GP-5: the acoustic simulator's stand-in is off, NAM and user IRs are left out, an unknown effect too, all said", () => {
  const r = gp50ToGp5(gp50((p) => {
    put(p, map.gp50, "PRE", "AC Sim");
    p.modules[at("NAM")].on = true;
    Object.assign(p.modules[at("CAB")], { code: 0x0a100001, on: true });
    Object.assign(p.modules[at("EQ")], { code: 0x030000ee, on: true });
    p.ctrlMasks = [1 << at("PRE"), 0];
    p.name = "A long name 16";
  }), map);
  const p = readGp5(r.prst);
  assert.ok(p.modules.every((m) => !m.on), "nothing on");
  assert.ok(p.modules.every((m) => outOfScope(m.code) || view.gp5[hex(m.code)]), "nothing the GP-5 doesn't know");
  assert.ok(p.name.length <= 10);
  for (const want of [/^PRE: AC Sim -> COMP4/, /^NAM: .* left out/, /^CAB: .* left out/, /^EQ: /, /^CTRL 1: PRE not carried: its stand-in stays off$/, /^Name shortened: "A long name 16"/]) {
    assert.ok(r.notes.some((n) => want.test(n)), `${want} in:\n${r.notes.join("\n")}`);
  }
});

test("every effect of each pedal converts to and from the GP-5 with only values its controls can take", () => {
  const cases = [
    [map.gp200, gp200, gp200ToGp5, readGp5, view.gp5], [map.gp50, gp50, gp50ToGp5, readGp5, view.gp5],
    [view.gp5, gp5, gp5ToGp200, readGp200, map.gp200], [view.gp5, gp5, gp5ToGp50, readGp50, map.gp50],
  ];
  let effects = 0, values = 0;
  for (const [list, make, convert, read, target] of cases) {
    for (const [k, e] of Object.entries(list)) {
      if (outOfScope(Number(k))) continue;
      for (const pick of ["min", "max"]) {
        const module = e.module ?? e.modules[0];
        const p = read(convert(make((q) => {
          const m = q.modules.find((x) => x.module === module);
          if (m) Object.assign(m, { code: Number(k) >>> 0, on: true, values: m.values.map((_, i) => e.controls.find((c) => c.pos === i)?.[pick] ?? 0) });
        }), map).prst);
        for (const m of p.modules) {
          const t = target[hex(m.code)];
          assert.ok(t, `${e.name}: ${m.module} ${hex(m.code)} is one the target has`);
          m.values.forEach((v, i) => {
            const c = t.controls.find((x) => x.pos === i);
            assert.ok(c ? v >= c.min - 1e-4 && v <= c.max + 1e-4 : v === 0, `${e.name} ${pick} -> ${t.name} ${c?.name ?? `position ${i}`} = ${v}`);
            values++;
          });
        }
      }
      effects++;
    }
  }
  assert.ok(effects > 600 && values > 100000, `${effects} effects, ${values} values checked`);
});

test("GP-5 files on another pedal, and theirs on it: converted in order, with the reports", () => {
  const log = new Logger();
  const files = [{ name: "11_B.prst", data: gp5((p) => { p.name = "B"; }) }, { name: "10_A.prst", data: gp5((p) => { p.name = "A"; }) }];
  for (const to of ["GP-200", "GP-50"]) {
    const r = convertFiles(files, { from: "GP-5", to, map, log });
    assert.deepEqual(r.ordered.map((e) => [e.report.name, pedalOfFile(e.data)]), [["A", to], ["B", to]]);
    assert.ok(r.ordered.every((e) => e.report.table.length === 10));
  }
  assert.ok(log.lines.some((l) => /Convert GP-5 "A" -> GP-50 "A": 0 note\(s\); order /.test(l)), "in the debug log");
  // A damaged one keeps its place and says why.
  const bad = Uint8Array.from(files[0].data);
  bad[105] = 9;
  const r = convertFiles([{ name: "00_x.prst", data: bad }], { from: "GP-5", to: "GP-50", map, log });
  assert.match(r.ordered[0].problem, /can't be converted for the GP-50: GP-5 record 3001/);
  assert.ok(gp200ToGp50(gp200(), map).prst.length === 552, "and the GP-50's own conversion is still there");
});
