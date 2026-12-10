// Valeton's "PARM" header at 0x28 in every GP-200 file we make (journal
// 2026-12-10, "Confirmed: the missing PARM header is why Valeton's import
// fails"): without it Valeton's editor crashes on import or writes junk.
// Our restore never sends those bytes, so files with or without it restore
// the same.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { gp50EmptyPrst, gp50ToGp200 } from "../src/core/gp50/convert.js";
import { buildPrstFromDump, CHECKSUM_OFF, exportPrst, hasParmHeader, PARM_HEADER, PARM_HEADER_OFF, prstChecksum } from "../src/core/prst.js";
import { skeletonBytes } from "../src/core/skeleton.js";
import { buildUploadImage } from "../src/core/sysex.js";
import { baseDump } from "./helpers/fixtures.js";

const map = JSON.parse(readFileSync(new URL("../src/core/gp50/effect-map.json", import.meta.url), "utf8"));
const VALETON = [0x4d, 0x52, 0x41, 0x50, 0x94, 0x04]; // "MRAP" 94 04, from Valeton's own exports
const checksumOk = (f) => ((f[CHECKSUM_OFF] << 8) | f[CHECKSUM_OFF + 1]) === prstChecksum(f);

test("PARM header: the bytes are Valeton's, at 0x28", () => {
  assert.equal(PARM_HEADER_OFF, 0x28);
  assert.deepEqual([...PARM_HEADER], VALETON);
});

test("PARM header: a backup of a real dump carries it, with a right checksum (export and raw)", () => {
  const dump = baseDump();
  assert.deepEqual([...dump.subarray(0, 6)], [0, 0, 4, 0, 1, 0], "the test dump starts as a real one");
  for (const [kind, f] of [["export", exportPrst(dump, skeletonBytes())], ["raw", buildPrstFromDump(dump, skeletonBytes())]]) {
    assert.deepEqual([...f.subarray(0x28, 0x2e)], VALETON, kind);
    assert.ok(hasParmHeader(f), kind);
    assert.ok(checksumOk(f), `${kind} checksum`);
  }
});

test("PARM header: the rest of the dump is still laid out from 0x28 on", () => {
  const dump = baseDump();
  dump[6] = 0x77; // first dump byte after the pedal's 6 (file 0x2E)
  dump[0x44 - 0x28] = 0x41; // name[0]
  const f = buildPrstFromDump(dump, skeletonBytes());
  assert.equal(f[0x2e], 0x77);
  assert.equal(f[0x44], 0x41);
});

test("PARM header: an older backup without it is told apart", () => {
  const old = buildPrstFromDump(baseDump(), skeletonBytes());
  old.set([0, 0, 4, 0, 1, 0], 0x28); // as our files were saved before 2026-12-10
  assert.equal(hasParmHeader(old), false);
  assert.equal(hasParmHeader(skeletonBytes()), true);
});

test("PARM header: a file with it and one without restore exactly the same", () => {
  const withIt = exportPrst(baseDump(), skeletonBytes());
  const without = Uint8Array.from(withIt);
  without.set([0, 0, 4, 0, 1, 0], 0x28);
  assert.deepEqual(buildUploadImage(withIt, 133), buildUploadImage(without, 133));
});

test("PARM header: a GP-50 patch converted to the GP-200 carries it", () => {
  const f = gp50ToGp200(gp50EmptyPrst(), map).prst; // built on the skeleton, which has the header
  assert.ok(f instanceof Uint8Array, "the converter returns the file bytes");
  assert.ok(hasParmHeader(f));
  assert.ok(checksumOk(f));
});
