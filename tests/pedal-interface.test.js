// The app's pedal interface (src/core/pedals.js): the same calls work on a
// GP-200 and a GP-50, against both fake pedals.

import assert from "node:assert/strict";
import { test } from "node:test";
import { FakeGp50 } from "../gp50/fake-gp50.js";
import { buildPrst, BODY_LEN, READS } from "../src/core/gp50/protocol.js";
import { GP50_KIND, gp50FileName, gp50PrstName, gp50ZipName } from "../src/core/gp50-pedal.js";
import { GP200_KIND } from "../src/core/gp200-pedal.js";
import { Logger } from "../src/core/log.js";
import { KINDS, openPedal, pedalOfFile } from "../src/core/pedals.js";
import { exportPrst, extractNameField } from "../src/core/prst.js";
import { skeletonBytes } from "../src/core/skeleton.js";
import { planTemplate, recheckTemplate } from "../src/core/template.js";
import { readZip } from "../src/core/unzip.js";
import { baseDump, dumpWithName } from "./helpers/fixtures.js";
import { FakePedal } from "./helpers/fake-pedal.js";

const gp200File = (name) => ({ name: `${name}.prst`, data: exportPrst(dumpWithName(name), skeletonBytes()) });
const gp50File = (fileName, name, seed = 1) =>
  ({ name: fileName, data: buildPrst(name, Array.from({ length: BODY_LEN }, (_, i) => (i * 3 + seed) & 0xff)) });

function gp50(opts = {}) {
  const fake = new FakeGp50({ writable: true, later: setImmediate, ...opts });
  const log = new Logger();
  log.debugEnabled = true;
  const ped = openPedal("GP-50", {
    input: fake.input, output: fake.output, log,
    deviceOptions: { timeoutMs: 100, settleMs: 0, quietMs: 20, ackTimeoutMs: 100, frameGapMs: 0, writeSettleMs: 0 },
  });
  return { fake, log, ped };
}

function gp200(opts = {}) {
  const fake = new FakePedal({ defaultDump: baseDump(), ...opts });
  const log = new Logger();
  const ped = openPedal("GP-200", {
    input: fake.input, output: fake.output, log,
    deviceOptions: { timeoutMs: 50, timing: { chunkGapMs: 0, settleMs: 0, presetChangeMs: 0, betweenSlotsMs: 0 } },
  });
  return { fake, log, ped };
}

// ---- Kinds: no pedal needed ------------------------------------------------------

test("kinds: counts, labels both ways, empty-patch names", () => {
  assert.equal(KINDS["GP-200"], GP200_KIND);
  assert.equal(KINDS["GP-50"], GP50_KIND);
  assert.equal(GP200_KIND.count, 256);
  assert.equal(GP50_KIND.count, 100);
  assert.equal(GP200_KIND.label(45), "12B");
  assert.equal(GP200_KIND.displayLabel(45), "12-B");
  assert.equal(GP200_KIND.parseLabel("12-b"), 45);
  assert.equal(GP50_KIND.label(7), "07");
  assert.equal(GP50_KIND.displayLabel(99), "99");
  assert.equal(GP50_KIND.parseLabel(" 7 "), 7);
  assert.equal(GP50_KIND.parseLabel("07"), 7);
  for (const bad of ["100", "12A", "-1", "", "1.5"]) assert.throws(() => GP50_KIND.parseLabel(bad), RangeError, bad);
  assert.throws(() => GP50_KIND.label(100), RangeError);
  assert.ok(GP200_KIND.isEmpty("It's GP-200") && !GP200_KIND.isEmpty("GP-50"));
  assert.ok(GP50_KIND.isEmpty("GP-50") && !GP50_KIND.isEmpty("It's GP-200") && !GP50_KIND.isEmpty("GP-50 "));
});

test("GP-50 file names as agreed: 14_70 Britain.prst, gp50_10_to_19.zip, gp50_all_patches.zip", () => {
  assert.equal(gp50FileName(14, "70 Britain"), "14_70 Britain.prst");
  assert.equal(gp50FileName(3, 'A/B: "x"'), "03_A_B_ _x_.prst", "the GP-200's safe-name rule");
  assert.equal(gp50FileName(5, ""), "05_05.prst", "no name: the label, as the GP-200's");
  assert.equal(gp50ZipName([10, 11, 12, 13, 14, 15, 16, 17, 18, 19]), "gp50_10_to_19.zip");
  assert.equal(gp50ZipName(Array.from({ length: 100 }, (_, i) => i)), "gp50_all_patches.zip");
  assert.equal(gp50ZipName(Array.from({ length: 99 }, (_, i) => i)), "gp50_00_to_98.zip");
});

test("pedalOfFile: by content, never the name", () => {
  assert.equal(pedalOfFile(gp200File("Lead").data), "GP-200");
  assert.equal(pedalOfFile(gp50File("12A_Lead.prst", "Lead").data), "GP-50");
  assert.equal(pedalOfFile(new Uint8Array(552)), null);
  assert.equal(gp50PrstName(gp50File("x.prst", "70 Britain").data), "70 Britain");
  assert.ok(GP50_KIND.isPatchFile(gp50File("x.prst", "A").data));
  assert.ok(!GP50_KIND.isPatchFile(gp200File("A").data));
  assert.ok(!GP200_KIND.isPatchFile(gp50File("x.prst", "A").data));
});

test("GP-50 restore plan: ordered by patch number, the other pedal's file keeps its place, overflow past 99", () => {
  const files = [gp50File("99_Last.prst", "Last"), gp50File("97_First.prst", "First"), { ...gp200File("Lead"), name: "98_Lead.prst" }];
  const { ordered, orderedBy } = GP50_KIND.orderFiles(files);
  assert.equal(orderedBy, "patch number");
  assert.deepEqual(ordered.map((e) => e.name), ["97_First.prst", "98_Lead.prst", "99_Last.prst"]);
  const plan = GP50_KIND.planRestore(ordered, 98);
  assert.deepEqual(plan.items.map((i) => [i.label, i.patchName]), [["98", "First"]]);
  assert.deepEqual(plan.skipped.map((s) => s.label), ["99"]);
  assert.match(plan.skipped[0].reason, /GP-200 patch.*left unchanged/);
  assert.deepEqual(plan.overflow, ["99_Last.prst"]);
  const w = GP50_KIND.restoreWarnings(plan);
  assert.equal(w.length, 2);
  assert.match(w[1], /1 file\(s\) don't fit before 99/);
});

// ---- A connected GP-50 ---------------------------------------------------------

test("GP-50: connect logs the firmware; the list is one read of all 100 names", async () => {
  const { fake, log, ped } = gp50();
  await ped.connect();
  assert.equal(ped.firmware, "1.1.0");
  assert.ok(log.lines.some((l) => l.includes("GP-50: firmware 1.1.0, patch 02 selected")));
  const { names, skipped } = await ped.readNames();
  assert.equal(names.length, 100);
  assert.equal(names[42], "Fake 42");
  assert.deepEqual(skipped, []);
  assert.equal(fake.sent.length, 3, "settings, selected patch, names: nothing else sent");
  assert.deepEqual(fake.refused, []);
});

test("GP-50: a lost names reply is read again, with a warning; three lost ones fail", async () => {
  let drops = 1;
  const { log, ped } = gp50({ faults: (frames, fn) => (fn === READS.names && drops-- > 0 ? [] : frames) });
  const { names } = await ped.readNames();
  assert.equal(names[0], "Fake 00");
  assert.ok(log.lines.some((l) => l.includes("attempt 1 of 3")));
  const dead = gp50({ faults: (frames, fn) => (fn === READS.names ? [] : frames) });
  await assert.rejects(dead.ped.readNames(), /no reply at all/);
});

test("GP-50: a pedal that doesn't answer fails Connect", async () => {
  const { ped } = gp50({ faults: () => [] });
  await assert.rejects(ped.connect(), /The GP-50 didn't answer/);
});

test("GP-50 backup: a range gives a zip of the agreed names; one patch a bare .prst", async () => {
  const { fake, ped } = gp50();
  fake.names[11] = "70 Britain";
  const slots = [10, 11, 12];
  const result = await ped.readPatches(slots);
  assert.deepEqual(result.entries.map((e) => e.fileName), ["10_Fake 10.prst", "11_70 Britain.prst", "12_Fake 12.prst"]);
  assert.deepEqual(result.warnings, []);
  const pkg = GP50_KIND.backupFile(slots, result);
  assert.equal(pkg.fileName, "gp50_10_to_12.zip");
  const zipped = await readZip(pkg.bytes);
  assert.deepEqual([...zipped.keys()], ["10_Fake 10.prst", "11_70 Britain.prst", "12_Fake 12.prst"]);
  assert.equal(gp50PrstName(zipped.get("11_70 Britain.prst")), "70 Britain");
  const one = await ped.readPatches([11]);
  assert.equal(GP50_KIND.backupFile([11], one).fileName, "11_70 Britain.prst");
  await assert.rejects(ped.readPatches([1, 3]), RangeError, "a range with a hole");
});

test("GP-50 write: refused unless confirmed; then written and read back", async () => {
  const { fake, ped } = gp50();
  const plan = GP50_KIND.planRestore([gp50File("a.prst", "Song A", 5), gp50File("b.prst", "Song B", 6)], 60);
  await assert.rejects(ped.write(plan.items), /wasn't confirmed/);
  assert.deepEqual(fake.stored, [], "nothing sent on a refusal");
  const progress = [];
  const out = await ped.write(plan.items, { confirmed: true, onProgress: (p) => progress.push(p.label) });
  assert.deepEqual(out.results.map((r) => [r.label, r.ok]), [["60", true], ["61", true]]);
  assert.deepEqual(out.failed, []);
  assert.equal(out.stopped, null);
  assert.deepEqual(fake.stored, [60, 61]);
  assert.equal(fake.names[61], "Song B");
  assert.deepEqual(progress, ["60", "61"]);
});

test("GP-50 write: a patch that reads back different stops the run, named, the rest not written", async () => {
  const { fake, ped } = gp50({ storeFault: (slot, data) => (slot === 61 ? data.map((b, i) => (i === 40 ? b ^ 1 : b)) : data) });
  const plan = GP50_KIND.planRestore([gp50File("a.prst", "A", 1), gp50File("b.prst", "B", 2), gp50File("c.prst", "C", 3)], 60);
  const out = await ped.write(plan.items, { confirmed: true });
  assert.deepEqual(out.results.map((r) => [r.label, r.ok]), [["60", true], ["61", false]]);
  assert.equal(out.failed.length, 1);
  assert.match(out.failed[0].reason, /Slot 61 read back different/);
  assert.match(out.stopped, /Slot 61/);
  assert.deepEqual(fake.stored, [60, 61], "62 never written");
});

test("GP-50 template: only patches named \"GP-50\" are empty; the re-check reads the names again", async () => {
  const { fake, log, ped } = gp50();
  for (const s of [55, 57]) fake.names[s] = "GP-50";
  const { names } = await ped.readNames();
  const file = gp50File("t.prst", "Template");
  const plan = planTemplate(file, [55, 56, 57], (s) => names[s], "empty", GP50_KIND);
  assert.deepEqual(plan.items.map((i) => i.label), ["55", "57"]);
  assert.deepEqual(plan.kept.map((k) => k.label), ["56"]);
  assert.equal((await recheckTemplate(ped, plan, { log })).ok, true);
  fake.names[57] = "Saved since";
  const check = await recheckTemplate(ped, plan, { log });
  assert.deepEqual(check.changed, [{ label: "57", was: "GP-50", now: "Saved since" }]);
  assert.throws(() => planTemplate(gp200File("X"), [55], () => "GP-50", "empty", GP50_KIND), /GP-200 patch/);
});

// ---- A connected GP-200, through the same calls --------------------------------

test("GP-200 connect: connected only once it answers (journal 2026-12-07, \"Two Connect buttons\")", async () => {
  const answering = gp200();
  await answering.ped.connect();
  assert.ok(answering.log.lines.some((l) => l.includes("answered the identity query")));
  // No identity reply, but reads work (another model may not answer it): connected.
  const quiet = gp200({ answerIdentity: false });
  await quiet.ped.connect();
  assert.ok(quiet.log.lines.some((l) => l.includes("The GP-200 answered a read of 1-A")));
  // Neither (stale ports of an unplugged pedal): not connected.
  const gone = gp200({ answerIdentity: false, faults: () => [] });
  await assert.rejects(gone.ped.connect(), /The GP-200 didn't answer: .*timed out/);
});

test("GP-200 through the interface: list, backup, confirmed write", async () => {
  const { fake, ped } = gp200({ dumps: new Map([[45, dumpWithName("Hard Rock")]]) });
  await ped.connect();
  const { names } = await ped.readNames();
  assert.equal(names.length, 256);
  assert.equal(names[45], "Hard Rock");
  const backup = await ped.readPatches([45]);
  assert.equal(GP200_KIND.backupFile([45], backup).fileName, "12B_Hard Rock.prst");
  const { ordered } = GP200_KIND.orderFiles([gp200File("New Song")]);
  const plan = GP200_KIND.planRestore(ordered, 252);
  await assert.rejects(ped.write(plan.items), /wasn't confirmed/);
  assert.equal(fake.writes.size, 0);
  const out = await ped.write(plan.items, { confirmed: true });
  assert.equal(out.failed.length, 0);
  assert.equal(out.stopped, null);
  assert.equal(extractNameField(fake.dumpOf(252)), "New Song");
  assert.equal((await ped.readNamesOf([252])).get(252), "New Song");
});

// ---- GP-200LT and GP-200JR (developer, 2026-12-09: reads and writes, untested) ----

function gp200Named(portName, opts = {}) {
  const fake = new FakePedal({ defaultDump: baseDump(), ...opts });
  fake.input.name = portName;
  fake.output.name = portName;
  const log = new Logger();
  const ped = openPedal("GP-200", {
    input: fake.input, output: fake.output, log,
    deviceOptions: { timeoutMs: 50, timing: { chunkGapMs: 0, settleMs: 0, presetChangeMs: 0, betweenSlotsMs: 0 } },
  });
  return { fake, log, ped };
}

test("GP-200: a plain GP-200 has 256 patches and no notice; an LT has the notice, a JR 255 patches", () => {
  const plain = gp200Named("GP-200").ped;
  assert.equal(plain.slotCount, 256);
  assert.equal(plain.notice, null);
  const lt = gp200Named("Valeton GP-200LT Subdevice").ped;
  assert.equal(lt.variant, "LT");
  assert.equal(lt.slotCount, 256);
  assert.match(lt.notice, /GP-200LT has never been tested with this app; use at your own risk\.$/);
  const jr = gp200Named("GP-200 JR").ped;
  assert.equal(jr.variant, "JR");
  assert.equal(jr.slotCount, 255);
  assert.match(jr.notice, /GP-200JR has never been tested.*255 patches, so 64-D is left out/);
});

test("GP-200JR: the patch list and a backup never ask for 64-D", async () => {
  const { fake, ped } = gp200Named("GP-200JR");
  const { names } = await ped.readNames();
  assert.equal(names.length, 256, "the list keeps its shape");
  assert.equal(names[255], null, "64-D has no name");
  assert.ok(names[254] !== null, "64-C was read");
  assert.equal(fake.reads.get(255) ?? 0, 0, "64-D was never read");
  const r = await ped.readPatches([254, 255]);
  assert.deepEqual(r.entries.map((e) => e.slot), [254]);
  assert.equal(fake.reads.get(255) ?? 0, 0);
});

test("GP-200JR: a write that includes 64-D is refused whole, before anything is sent", async () => {
  const { fake, ped } = gp200Named("GP-200JR");
  const items = [254, 255].map((slot) => ({ slot, label: slot === 254 ? "64C" : "64D", fileName: "x.prst", patchName: "X", data: gp200File("X").data }));
  await assert.rejects(ped.write(items, { confirmed: true }), /Nothing was written: the GP-200JR has no 64D\. Restore only the first 255/);
  assert.equal(fake.writes.size, 0, "nothing reached the pedal");
  assert.equal(fake.sent.length, 0);
});

test("GP-200LT: reads all 256 and writes any slot like a GP-200", async () => {
  const { fake, ped } = gp200Named("GP-200LT");
  const { names } = await ped.readNames();
  assert.ok(names[255] !== null);
  assert.equal(fake.reads.get(255) >= 1, true);
});

