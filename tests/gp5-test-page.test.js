// The GP-5 owner's test (gp5/steps.js), against a simulated GP-5: every step's
// pass, and what each says when something is wrong. It proves nothing about a
// real GP-5; that is what the page is for.

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { FakeGp50 } from "../gp50/fake-gp50.js";
import { Gp5Test, ONE_TARGET, patchSet, resultsIssueUrl, resultsText, resultsTitle, STEPS, withoutPatches } from "../gp5/steps.js";
import { gp5EmptyPrst } from "../src/core/gp50/convert.js";
import { buildPrst, frameToWire, GP5_FORMAT, READ_SLOT_PATCH, READS, toHex } from "../src/core/gp50/protocol.js";
import { gp5WriteBlock } from "../src/core/gp5-pedal.js";
import { Logger } from "../src/core/log.js";
import { openPedal } from "../src/core/pedals.js";
import { MAX_URL, NEW_ISSUE_URL } from "../src/core/report.js";
import { readZip } from "../src/core/unzip.js";
import { createZip } from "../src/core/zip.js";

const BODY = Array.from(gp5EmptyPrst().subarray(0x29));
const body = (volume) => BODY.map((b, i) => (i === 48 ? volume : b));

/** A simulated GP-5 with a different patch in every slot, and the test on it. */
function setUp(opts = {}, testOpts = {}) {
  const fake = new FakeGp50({ writable: true, later: setImmediate, format: GP5_FORMAT, ...opts });
  for (let s = 0; s < 100; s++) fake.bodies[s] = body(s);
  const log = new Logger();
  log.debugEnabled = true;
  const t = new Gp5Test({ log, ...testOpts });
  const open = () => openPedal("GP-5", { input: fake.input, output: fake.output, log,
    deviceOptions: { timeoutMs: 400, settleMs: 0, quietMs: 10, ackTimeoutMs: 400, writeSettleMs: 0 } });
  return { fake, log, t, open, connect: () => t.run("connect", { open }) };
}
/** What Valeton Suite would export: "00-Name.prst". */
const suiteFiles = (fake) => fake.names.map((n, s) => ({ name: `${String(s).padStart(2, "0")}-${n}.prst`, data: buildPrst(n, fake.bodies[s], GP5_FORMAT) }));
const held = (fake) => fake.names.map((n, s) => `${n}|${fake.bodies[s].join()}`);

/** Steps 1-5, all passed. */
async function agreed(opts, testOpts) {
  const s = setUp(opts, testOpts);
  assert.ok((await s.connect()).pass);
  for (const id of ["names", "backup"]) assert.ok((await s.t.run(id)).pass, id);
  assert.ok((await s.t.run("compare", { files: suiteFiles(s.fake) })).pass);
  s.t.agree(true);
  return s;
}

test("GP-5 test: all eight steps pass on a pedal that works, and every patch ends where it began", async () => {
  const s = await agreed();
  const before = held(s.fake);
  assert.deepEqual(s.fake.stored, [], "nothing written in steps 1 to 5");
  const one = await s.t.run("one");
  assert.ok(one.pass, one.text);
  assert.deepEqual(s.fake.stored, [99, 99], "written, and put back");
  assert.deepEqual(held(s.fake), before);
  const move = await s.t.run("move");
  assert.ok(move.pass, move.text);
  assert.match(move.text, /^100 slots written and read back exactly; 100 of them held another patch before/);
  assert.equal(held(s.fake)[0], before[1]);
  assert.equal(held(s.fake)[99], before[0]);
  const back = await s.t.run("back");
  assert.ok(back.pass, back.text);
  assert.deepEqual(held(s.fake), before);
  assert.equal(s.fake.stored.length, 202);
  assert.deepEqual(s.fake.refused, []);
  assert.ok(STEPS.every((x) => s.t.passed(x.id)));
});

test("GP-5 test: no step starts before the one it needs; nothing is written without a match and the owner's OK", async () => {
  const s = setUp();
  for (const { id } of STEPS.slice(1)) assert.ok(s.t.why(id), `${id} waits`);
  assert.throws(() => s.t.agree(true), /Step 4 must pass first/);
  assert.ok((await s.connect()).pass);
  assert.deepEqual(await s.t.run("backup"), { pass: false, text: "Step 2 must pass first" });
  await s.t.run("names");
  await s.t.run("backup");
  assert.throws(() => s.t.agree(true), /Step 4 must pass first/);
  await s.t.run("compare", { files: suiteFiles(s.fake) });
  for (const id of ["one", "move", "back"]) assert.match((await s.t.run(id)).text, /Step 5 comes first|Steps 4 and 5 come first/);
  s.t.agree(true);
  assert.match(s.t.why("move"), /Step 6 must pass first/);
  assert.match(s.t.why("back"), /Nothing to put back/);
  s.t.agree(false);
  assert.match((await s.t.run("one")).text, /Step 5 comes first/, "the OK taken back");
  assert.deepEqual(s.fake.stored, []);
});

test("GP-5 test: one byte different from Suite's export fails, naming the slot, and the byte in the log", async () => {
  const s = setUp();
  await s.connect(); await s.t.run("names"); await s.t.run("backup");
  const files = suiteFiles(s.fake);
  files[37] = { ...files[37], data: buildPrst(s.fake.names[37], body(99), GP5_FORMAT) };
  const r = await s.t.run("compare", { files });
  assert.equal(r.pass, false);
  assert.match(r.text, /^100 patches compared: 99 the same byte for byte, 1 different \(slots 37;/);
  assert.ok(s.log.lines.some((l) => /Slot 37: 2 bytes differ \(this page \/ Suite\): 0x14 .*0x59 25\/63/.test(l)), "the volume and the CRC, both values");
  assert.match(s.t.why("agree"), /Step 4 must pass/);
  assert.equal(s.t.goAheadRecord(), null);
});

test("GP-5 test: an export that isn't all 100 can't pass, and says what's missing; wrong files are refused", async () => {
  const s = setUp();
  await s.connect(); await s.t.run("names"); await s.t.run("backup");
  const files = suiteFiles(s.fake);
  const some = await s.t.run("compare", { files: files.slice(0, 50) });
  assert.equal(some.pass, false);
  assert.match(some.text, /50 patches compared: 50 the same.*no patch for slots 50-99: all 100 are needed/);
  assert.match((await s.t.run("compare", { files: [] })).text, /Choose the files/);
  assert.match((await s.t.run("compare", { files: [{ name: "Lead.prst", data: files[0].data }] })).text, /doesn't start with its slot's number/);
  assert.match((await s.t.run("compare", { files: [files[0], { ...files[1], name: "00-Again.prst" }] })).text, /Two files for slot 00/);
  assert.match((await s.t.run("compare", { files: [{ name: "00-X.prst", data: files[0].data.slice(0, 500) }] })).text, /00-X\.prst: /);
  // A Mac's zip, with a folder and its extra files: all 100 are found.
  const mac = createZip(files.flatMap((f) => [{ name: `Export/${f.name}`, data: f.data }, { name: `__MACOSX/Export/._${f.name}`, data: new Uint8Array(20) }]));
  assert.equal((await patchSet([{ name: "x.zip", data: mac }])).count, 100);
  assert.ok((await s.t.run("compare", { files: [{ name: "x.zip", data: mac }] })).pass);
});

test("GP-5 test: a patch that can't be read, or reads differently the second time, fails the backup", async () => {
  const lost = setUp({ faults: (frames, fn, args) => (fn === READ_SLOT_PATCH && args[0] === 12 ? [] : frames) });
  await lost.connect(); await lost.t.run("names");
  assert.match((await lost.t.run("backup")).text, /couldn't read slots 12/);
  assert.equal(lost.t.backup, null);
  let reads = 0;
  const odd = setUp({ faults: (frames, fn, args) => { if (fn === READ_SLOT_PATCH && args[0] === 5 && ++reads === 1) odd.fake.bodies[5] = body(77); return frames; } });
  await odd.connect(); await odd.t.run("names");
  const r = await odd.t.run("backup");
  assert.deepEqual([r.pass, r.text], [false, "Two reads of the same patch differ in slots 5."]);
});

test("GP-5 test: the first write refuses while the pedal is on the slot it writes", async () => {
  const s = await agreed({ slot: ONE_TARGET });
  const r = await s.t.run("one");
  assert.equal(r.pass, false);
  assert.match(r.text, /The pedal is on patch 99, which this step writes: select another one, then try again\. Nothing was written\./);
  assert.deepEqual(s.fake.stored, []);
  s.fake.slot = 3;
  assert.ok((await s.t.run("one")).pass, "then it works");
});

test("GP-5 test: a patch stored wrong stops the move; after Connect, step 8 puts every patch back", async () => {
  let break40 = false;
  const s = await agreed({ storeFault: (slot, data) => (break40 && slot === 40 ? data.map((b, i) => (i === 100 ? b ^ 1 : b)) : data) });
  const before = held(s.fake);
  assert.ok((await s.t.run("one")).pass);
  break40 = true;
  const r = await s.t.run("move");
  assert.equal(r.pass, false);
  assert.match(r.text, /Moving stopped after 40 of 100: Slot 40 read back different.*Do step 8 to put your patches back/);
  assert.equal(s.fake.stored.at(-1), 40, "nothing after the bad one");
  break40 = false;
  assert.equal(s.t.why("back"), null);
  const back = await s.t.run("back");
  assert.ok(back.pass, back.text);
  assert.deepEqual(held(s.fake), before);
});

test("GP-5 test: a patch that changes after its own read-back passed is found by the read of all 100", async () => {
  let on = false;
  const s = await agreed({ storeFault: (slot, data) => { if (on && slot === 60) s.fake.bodies[10][48] ^= 1; return data; } });
  assert.ok((await s.t.run("one")).pass);
  on = true;
  const r = await s.t.run("move");
  assert.deepEqual([r.pass, r.text], [false, "Read back different in 1 slot: 10. Do step 8 to put your patches back."]);
  on = false;
  assert.ok((await s.t.run("back")).pass);
});

test("GP-5 test: a pedal that stops acknowledging: Connect again, then step 8", async () => {
  let deaf = false;
  const s = await agreed({ ackFaults: (acks) => (deaf ? [] : acks) });
  const before = held(s.fake);
  assert.ok((await s.t.run("one")).pass);
  deaf = true;
  const r = await s.t.run("move");
  assert.match(r.text, /Moving stopped after 0 of 100: .*not acknowledged.*Press Connect again, then do step 8/);
  assert.match(s.t.why("back"), /Press Connect in step 1 again first/);
  deaf = false;
  assert.ok((await s.connect()).pass);
  assert.ok((await s.t.run("back")).pass);
  assert.deepEqual(held(s.fake), before);
});

test("GP-5 test: unplugged in the middle of a step: that step fails and says so", async () => {
  const s = await agreed();
  const run = s.t.run("move", {}, (text) => { if (text.startsWith("Moving: 3 ")) s.t.drop("The GP-5 was disconnected. Press Connect once it's back."); });
  const r = await run;
  assert.equal(r.pass, false);
  assert.match(r.text, /Step 6 must pass first/);
  assert.ok((await s.t.run("one")).pass);
  const cut = await s.t.run("move", {}, (text) => { if (text.startsWith("Moving: 3 ")) s.t.drop("The GP-5 was disconnected. Press Connect once it's back."); });
  assert.match(cut.text, /Moving stopped after 3 of 100: .*closed.*Press Connect again, then do step 8/);
  assert.equal(s.t.results.connect.pass, false);
  assert.match(s.t.why("back"), /Do step 1 first/);
});

test("GP-5 test: the page closed after the move: with the go-ahead kept and step 3's zip, the patches go back", async () => {
  const s = await agreed();
  const before = held(s.fake);
  await s.t.run("one"); await s.t.run("move");
  const zip = s.t.backupZip();
  assert.equal(zip.fileName, "gp5_all_patches.zip");
  assert.equal((await readZip(zip.bytes)).size, 100);
  const again = new Gp5Test({ log: s.log, goAhead: gp5WriteBlock(JSON.stringify(s.t.goAheadRecord())) === null });
  await again.run("connect", { open: s.open });
  assert.match(again.why("back"), /Choose the backup/);
  await assert.rejects(again.loadBackup(suiteFiles(s.fake).slice(1)), /99 of 100 patches; missing 0/);
  await again.loadBackup([{ name: zip.fileName, data: zip.bytes }]);
  assert.ok((await again.run("back")).pass);
  assert.deepEqual(held(s.fake), before);
  // Without the go-ahead, a chosen zip isn't enough.
  const none = new Gp5Test({ log: s.log });
  await none.run("connect", { open: s.open });
  await none.loadBackup([{ name: zip.fileName, data: zip.bytes }]);
  assert.match(none.why("back"), /Steps 4 and 5 come first/);
});

test("GP-5 test: the go-ahead the app needs: 100 matched and agreed; a new backup takes it away", async () => {
  const s = await agreed();
  const record = JSON.stringify(s.t.goAheadRecord());
  assert.equal(gp5WriteBlock(record), null);
  for (const bad of [null, "", "{", "null", "[]", '{"matched":100}', '{"matched":99,"agreed":true}', '{"matched":100,"agreed":"yes"}']) {
    assert.match(gp5WriteBlock(bad), /Writing to a GP-5 is off/, String(bad));
  }
  await s.t.run("backup");
  assert.equal(s.t.goAheadRecord(), null);
  assert.match(s.t.why("one"), /Step 5 comes first/);
  assert.match(s.t.why("agree"), /Step 4 must pass/);
});

test("GP-5 test: the pedal answers but its settings reply can't be read: connected, and the step says so", async () => {
  const s = setUp({ faults: (frames, fn) => (fn === READS.settings ? [] : frames) });
  const r = await s.connect();
  assert.ok(r.pass);
  assert.match(r.text, /Firmware: couldn't be read/);
  const dead = setUp({ faults: () => [] });
  const d = await dead.connect();
  assert.equal(d.pass, false);
  assert.match(d.text, /The GP-5 didn't answer/);
  assert.match(dead.t.why("names"), /Do step 1 first/);
});

test("GP-5 test: the results file has every step, what the owner typed and the log", async () => {
  const s = setUp();
  await s.connect(); await s.t.run("names");
  await s.t.run("backup");
  await s.t.run("compare", { files: suiteFiles(s.fake).slice(0, 3) });
  const text = resultsText(s.t, { version: "9.9.9", details: [["Firmware", "1.0.5"], ["Computer", ""]], header: ["Browser: test"] });
  assert.match(text, /4 of 8 steps done, 3 passed, 1 failed\./);
  assert.match(text, /^1\. Connect: PASS\. The GP-5 answers/m);
  assert.match(text, /^4\. Compare with Valeton Suite: FAIL\. 3 patches compared/m);
  assert.match(text, /^8\. Put them back: not done$/m);
  assert.match(text, /Firmware: 1\.0\.5\nComputer: \(not filled in\)/);
  assert.match(text, /----- Log \(what's in the patches is left out\) -----\nBrowser: test\n[\s\S]*Step 4 FAIL/);
  assert.ok(text.includes(" TX ") && text.includes(" RX "), "the messages too");
});

/** Every run of `n` bytes of the pedal's patches, as a frame splits them: hex, nibbles too. */
function patchPieces(fake, n) {
  const plain = new Set(), wire = new Set();
  for (const b of fake.bodies) for (let i = 0; i + n <= b.length; i++) {
    const p = b.slice(i, i + n);
    if (p.filter(Boolean).length < 5) continue; // zeros, as pad the names too
    plain.add(toHex(p));
    wire.add(toHex(p.flatMap((x) => [x >> 4, x & 15])));
  }
  return { plain, wire };
}
/** The pieces of patches found in a text's runs of hex. */
function piecesIn(text, { plain, wire }, n) {
  let found = 0;
  for (const [run] of text.matchAll(/[0-9a-f]{2}(?: [0-9a-f]{2})+/g)) {
    const h = run.split(" ");
    for (let i = 0; i < h.length; i++) {
      if (plain.has(h.slice(i, i + n).join(" "))) found++;
      if (wire.has(h.slice(i, i + 2 * n).join(" "))) found++;
    }
  }
  return found;
}

test("GP-5 test: the results file has nothing from inside the patches, after reads, writes and a failure", async () => {
  let on = false;
  const s = await agreed({ storeFault: (slot, data) => (on && slot === 30 ? data.map((b, i) => (i === 48 ? 7 : b)) : data) }); // the patches read from the pedal
  // Patches with no two bytes alike, so that any piece of one shows.
  s.fake.bodies.forEach((b, k) => b.forEach((_, i) => { if (i > 100 && i < 400) b[i] = (i * 37 + k * 11 + (i >> 3)) & 255; }));
  for (const id of ["names", "backup"]) assert.ok((await s.t.run(id)).pass, id);
  assert.ok((await s.t.run("compare", { files: suiteFiles(s.fake) })).pass);
  s.t.agree(true);
  const pieces = patchPieces(s.fake, 10);
  assert.ok((await s.t.run("one")).pass);
  on = true;
  assert.equal((await s.t.run("move")).pass, false);
  const text = resultsText(s.t, { version: "9", details: [], header: [] });
  const whole = s.log.lines.join("\n");
  assert.ok(piecesIn(whole, pieces, 10) > 10000, "the log itself holds them: the check can see them");
  assert.equal(piecesIn(text, pieces, 10), 0);
  assert.equal(text.split("\n").filter((l) => / DEBUG [TR]X /.test(l)).length, s.log.lines.filter((l) => / DEBUG [TR]X /.test(l)).length, "every message still has its line");
  assert.match(text, /Name 99: "Fake 99"/);
});

test("GP-5 test: what is cut from the log: patch replies, writes, and hex in any other line; requests, names and acknowledgements stay", () => {
  const line = (dir, total, index, payload) => `[+   1.000s] DEBUG ${dir} ${toHex(frameToWire(total, index, payload))}`;
  const data = Array.from({ length: 19 }, (_, i) => 100 + i);
  const askNames = line("TX", 1, 0, [0x12, READS.names]), askPatch = line("TX", 1, 0, [0x12, READ_SLOT_PATCH, 5, 0, 0, 0]);
  const kept = [askNames, line("RX", 9, 0, [0x12, READS.names, ...data]), line("RX", 9, 1, data), askPatch, line("RX", 1, 0, [0x11, 0x4f, 0, 0])];
  assert.deepEqual(withoutPatches(kept), kept);
  const cutLines = [line("RX", 26, 0, [0x12, READ_SLOT_PATCH, ...data]), line("RX", 26, 1, data), line("TX", 26, 0, [0x11, 0x4f, ...data]), line("TX", 26, 25, data)];
  for (const l of withoutPatches([askPatch, ...cutLines]).slice(1)) assert.match(l, /DEBUG [TR]X f0( [0-9a-f]{2}){8} \.\.\. \(\d+ bytes, contents left out\)$/);
  // The rest of a patch's reply that comes during the next request, and a damaged message.
  assert.match(withoutPatches([askNames, line("RX", 9, 0, [0x12, READS.names, ...data]), cutLines[1]])[2], /left out/);
  assert.match(withoutPatches([askNames, cutLines[1].replace(" f7", "")])[1], /left out/);
  const warn = `[+   1.000s] INFO  The pedal sent this unasked: ${toHex(data)}`;
  assert.equal(withoutPatches([warn])[0], `[+   1.000s] INFO  The pedal sent this unasked: ${toHex(data.slice(0, 9))} ... (19 bytes, contents left out)`);
});

test("GP-5 test: the GitHub form is filled in: pass or fail in the title, public said, never too long", async () => {
  const s = setUp();
  const opts = { version: "9.9.9", browser: "Google Chrome 156 on macOS", details: [["Firmware", "1.0.5"], ["Computer", ""]], file: "gp5_test_results_x.txt" };
  const read = (o = opts) => { const u = new URL(resultsIssueUrl(s.t, o)); return { base: u.origin + u.pathname, title: u.searchParams.get("title"), body: u.searchParams.get("body") }; };
  await s.connect(); await s.t.run("names"); await s.t.run("backup");
  assert.equal(read().title, "GP-5 test: not finished, 3 of 8 steps done, none failed");
  await s.t.run("compare", { files: suiteFiles(s.fake).slice(0, 3) });
  const d = read();
  assert.equal(d.base, NEW_ISSUE_URL);
  assert.equal(d.title, "GP-5 test: FAILED at step 4");
  assert.match(d.body, /Drag gp5_test_results_x\.txt into this box, then press Create\. This issue is public; the file lists your patches' names, and of what's in them only bytes that read differently/);
  assert.match(d.body, /^4\. Compare with Valeton Suite: FAIL\. 3 patches compared: 3 the same/m);
  assert.match(d.body, /- App version: 9\.9\.9\n- Browser: Google Chrome 156 on macOS\n- Firmware: 1\.0\.5\n- Computer: \(not filled in\)/);
  assert.match(read({ ...opts, simulated: true }).title, /^GP-5 test \(SIMULATED pedal\): /);
  const long = resultsIssueUrl(s.t, { ...opts, details: [["Noticed", "é".repeat(20000)]] });
  assert.ok(long.length <= MAX_URL, `${long.length} characters`);
  assert.match(new URL(long).searchParams.get("body"), /é\.\.\. \(the file has it all\)/);
  for (const x of STEPS) s.t.results[x.id] = { pass: true, text: "ok" };
  assert.equal(resultsTitle(s.t), "GP-5 test: PASSED, all 8 steps");
});

test("GP-5 test page: each step says what it checks; ids match; never published", () => {
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  assert.equal(STEPS.length, 8);
  for (const s of STEPS) assert.ok(s.title && s.checks.length > 20 && s.how && (s.button || s.id === "agree"), s.id);
  assert.deepEqual(STEPS.map((s) => Boolean(s.writes)), [false, false, false, false, false, true, true, true], "reads first");
  const html = read("gp5/index.html");
  const js = read("gp5/page.js");
  const made = [...js.matchAll(/id: "([^"]+)"/g)].map((m) => m[1]);
  for (const [, id] of js.matchAll(/\$\("([^"]+)"\)/g)) assert.ok(html.includes(`id="${id}"`) || made.includes(id) || STEPS.some((s) => id === `why-${s.id}`), `#${id} exists`);
  for (const [, file] of html.matchAll(/(?:src|href)="((?!data:)[^"]+)"/g)) assert.ok(existsSync(new URL(`../gp5/${file}`, import.meta.url)), file);
  assert.doesNotMatch(read(".github/workflows/ci.yml"), /gp5/);
  assert.match(html, /GitHub issues are public\./);
  assert.match(html, /names\. What's in your patches is left out, except any bytes that read differently/);
  assert.match(js, /resultsIssueUrl\(test, \{[^\n]*simulated: FAKE/);
  assert.doesNotMatch(html + js + read("gp5/steps.js"), /jadebeer/i, "for any GP-5 owner");
  assert.match(js, /if \(FAKE\) return;[\s\S]*localStorage\.setItem/, "a simulated pedal never gives the go-ahead");
});
