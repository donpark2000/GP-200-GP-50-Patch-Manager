// tools/make-glitch.js: glitch-test patches (journal 2026-12-09). Each must
// differ from the base in exactly its listed bytes, its name and its checksum;
// offsets an upload can't carry, bad names and bad values are refused.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { main, makeGlitches } from "../tools/make-glitch.js";
import { CHECKSUM_OFF, isPrst, prstChecksum, prstFileName } from "../src/core/prst.js";
import { skeletonBytes } from "../src/core/skeleton.js";
import { readZip } from "../src/core/unzip.js";
import { createZip } from "../src/core/zip.js";

const NAME = [0x44, 0x54];
const inName = (o) => o >= NAME[0] && o < NAME[1];
const diffs = (a, b) => [...a.keys()].filter((i) => a[i] !== b[i]);

test("make-glitch: each patch differs from the base only in its listed bytes, name and checksum", () => {
  const base = skeletonBytes();
  const spec = { start: "63-C", patches: [{ name: "G01 3A=1", set: { "0x3A": 1, "0x465": 7 } }, { name: "G00 control" }] };
  const out = makeGlitches(base, spec);
  assert.deepEqual(out.map((e) => e.name), ["63C_G01 3A=1.prst", "63D_G00 control.prst"]);
  for (const [i, e] of out.entries()) {
    assert.ok(isPrst(e.data));
    assert.equal((e.data[CHECKSUM_OFF] << 8) | e.data[CHECKSUM_OFF + 1], prstChecksum(e.data), "checksum recomputed");
    assert.equal(prstFileName(e.data), spec.patches[i].name);
    const other = diffs(base, e.data).filter((o) => !inName(o) && o !== CHECKSUM_OFF && o !== CHECKSUM_OFF + 1);
    assert.deepEqual(other, i === 0 ? [0x3a, 0x465] : [], `${e.name}: only the listed bytes`);
  }
  assert.equal(out[0].data[0x3a], 1);
  assert.equal(out[0].data[0x465], 7);
});

test("make-glitch: a base from an older backup (no PARM header) comes out with Valeton's header", () => {
  const base = Uint8Array.from(skeletonBytes());
  base.set([0, 0, 4, 0, 1, 0], 0x28);
  const [e] = makeGlitches(base, { start: "63-C", patches: [{ name: "G00 control" }] });
  assert.deepEqual([...e.data.subarray(0x28, 0x2e)], [0x4d, 0x52, 0x41, 0x50, 0x94, 0x04]);
  assert.equal((e.data[CHECKSUM_OFF] << 8) | e.data[CHECKSUM_OFF + 1], prstChecksum(e.data), "checksum recomputed");
});

test("make-glitch refuses what an upload can't carry, the name field, bad values and names, and running past 64-D", () => {
  const base = skeletonBytes();
  const one = (p, start = "60-A") => () => makeGlitches(base, { start, patches: [p] });
  assert.throws(one({ name: "x", set: { "0x35": 1 } }), /0x35 isn't carried by an upload/);
  assert.throws(one({ name: "x", set: { "0x4c6": 1 } }), /0x4c6 isn't carried/);
  assert.throws(one({ name: "x", set: { "0x44": 65 } }), /is the name/);
  assert.throws(one({ name: "x", set: { "0x3A": 256 } }), /isn't a byte/);
  assert.throws(one({ name: "x", set: { "3A": 1 } }), /isn't an offset/);
  assert.throws(one({ name: "seventeen chars!!" }), /1-16 plain ASCII/);
  assert.throws(one({ name: "" }), /1-16 plain ASCII/);
  assert.throws(() => makeGlitches(base, { start: "64-D", patches: [{ name: "a" }, { name: "b" }] }), /run past 64-D/);
  assert.throws(() => makeGlitches(base.subarray(1), { start: "60-A", patches: [{ name: "a" }] }), /isn't a 1224-byte/);
});

test("make-glitch command line: base from a backup zip by --slot, a zip out; errors exit 1", async (t) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "make-glitch-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const f = (n) => path.join(dir, n);
  writeFileSync(f("backup.zip"), createZip([{ name: "1A_Base.prst", data: skeletonBytes() }]));
  writeFileSync(f("spec.json"), JSON.stringify({ start: "60-A", patches: [{ name: "G02 3C=10", set: { "0x3C": 10 } }] }));
  const printed = [];
  assert.equal(await main([f("backup.zip"), "--slot", "1-A", f("spec.json"), f("out.zip")], (l) => printed.push(l)), 0, printed.join("\n"));
  const [[name, data]] = [...(await readZip(new Uint8Array((await import("node:fs")).readFileSync(f("out.zip")))))];
  assert.equal(name, "60A_G02 3C=10.prst");
  assert.equal(data[0x3c], 10);
  assert.match(printed.join("\n"), /60A_G02 3C=10\.prst: 0x3c/);
  assert.equal(await main([f("backup.zip"), f("spec.json"), f("out2.zip")], (l) => printed.push(l)), 1);
  assert.match(printed.at(-1), /needs --slot/);
  assert.equal(await main([f("backup.zip"), "--slot", "2-A", f("spec.json"), f("out3.zip")], (l) => printed.push(l)), 1);
  assert.match(printed.at(-1), /no 2A_\*\.prst/);
});
