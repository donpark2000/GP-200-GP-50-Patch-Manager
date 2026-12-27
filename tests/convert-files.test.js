// The Convert screen (src/core/convert-files.js): the names of what it saves,
// that Restore puts the files back in the same order on either pedal, and
// what it says about files left out.

import assert from "node:assert/strict";
import { test } from "node:test";
import { gp50EmptyPrst, readGp50, writeGp50 } from "../src/core/gp50/convert.js";
import { convertedEntries, convertedFileName, convertSummary, convertWarnings, packageConverted } from "../src/core/convert-files.js";
import { Logger } from "../src/core/log.js";
import { convertFiles, loadEffectMap, sortFiles } from "../src/core/pedal-files.js";
import { KINDS, pedalOfFile } from "../src/core/pedals.js";
import { exportPrst } from "../src/core/prst.js";
import { skeletonBytes } from "../src/core/skeleton.js";
import { slotToLabel } from "../src/core/slots.js";
import { expandSources } from "../src/core/upload.js";
import { dumpWithName } from "./helpers/fixtures.js";

const GP200 = KINDS["GP-200"];
const GP50 = KINDS["GP-50"];
const gp200File = (name, patch) => ({ name, data: exportPrst(dumpWithName(patch), skeletonBytes()) });
const gp50File = (name, patch) => ({ name, data: writeGp50({ ...readGp50(gp50EmptyPrst()), name: patch }) });
const convert = async (files, from, to) => convertFiles(files, { from, to, map: await loadEffectMap(), log: new Logger() }).ordered;

/** What Restore on `to` would write from a saved file: the patch names, in slot order. */
async function restored(pkg, to) {
  const { entries } = await expandSources([{ name: pkg.fileName, data: pkg.bytes }]);
  const sort = sortFiles(entries, to.kind);
  assert.deepEqual([sort.pedal, sort.convert], [to.kind, false], "the saved files are the target pedal's, nothing left to convert");
  const plan = to.planRestore(to.orderFiles(entries).ordered, 0);
  assert.deepEqual(plan.skipped, []);
  return plan.items.map((it) => it.patchName);
}

test("Convert GP-200 -> GP-50: a zip Restore reads back in the same order, past 9 to 10 too", async () => {
  // Chosen in no order; as text "10A" sorts before "9D".
  const files = [gp200File("10A_Third.prst", "Third"), gp200File("9C_First.prst", "First"), gp200File("9D_Second.prst", "Second")];
  const ordered = await convert(files, "GP-200", "GP-50");
  const opts = { source: "gp200_9C_to_10A.zip", from: GP200, to: GP50 };
  assert.deepEqual(convertedEntries(ordered, GP50).map((e) => e.name), ["00_First.prst", "01_Second.prst", "02_Third.prst"]);
  const pkg = packageConverted(ordered, opts);
  assert.deepEqual([pkg.fileName, pkg.count], ["gp50_converted_from_gp200_9C_to_10A.zip", 3]);
  assert.deepEqual(await restored(pkg, GP50), ["First", "Second", "Third"]);
  assert.equal(convertSummary(ordered, opts), "3 patches for the GP-50, to be saved as gp50_converted_from_gp200_9C_to_10A.zip");
  assert.deepEqual(convertWarnings(ordered), []);
});

test("Convert GP-50 -> GP-200: labels 1A, 1B..., the order kept past the first bank", async () => {
  const files = Array.from({ length: 41 }, (_, i) => gp50File(`${String(i + 50).padStart(2, "0")}_P${i}.prst`, `P${i}`));
  const ordered = await convert(files, "GP-50", "GP-200");
  const names = convertedEntries(ordered, GP200).map((e) => e.name);
  assert.deepEqual([names[0], names[4], names[40]], ["1A_P0.prst", "2A_P4.prst", "11A_P40.prst"]);
  const pkg = packageConverted(ordered, { source: "41 files", from: GP50, to: GP200 });
  assert.equal(pkg.fileName, "gp200_converted_from_gp50_41_files.zip", "several files chosen: how many, and whose");
  assert.deepEqual(await restored(pkg, GP200), files.map((_, i) => `P${i}`));
});

test("Convert: more patches than the target has slots still keep their order (a full GP-200 backup for the GP-50)", async () => {
  const one = (await convert([gp200File("1A_X.prst", "X")], "GP-200", "GP-50"))[0];
  // 256 converted patches made from one, renamed: the converter itself is tested elsewhere.
  const ordered = Array.from({ length: 256 }, (_, i) => ({
    name: `${slotToLabel(i)}_P${i}.prst`, data: writeGp50({ ...readGp50(one.data), name: `P${i}` }), report: { ...one.report, name: `P${i}` },
  }));
  const names = convertedEntries(ordered, GP50).map((e) => e.name);
  assert.deepEqual([names[0], names[99], names[255]], ["000_P0.prst", "099_P99.prst", "255_P255.prst"]);
  const pkg = packageConverted(ordered, { source: "gp200_all_patches.zip", from: GP200, to: GP50 });
  assert.deepEqual(await restored(pkg, GP50), Array.from({ length: 100 }, (_, i) => `P${i}`), "the first 100, in order");
});

test("Convert: one patch is saved as a .prst under its own name", async () => {
  const ordered = await convert([gp200File("33A_Hard Rock.prst", "AC/DC")], "GP-200", "GP-50");
  const opts = { source: "33A_Hard Rock.prst", from: GP200, to: GP50 };
  const pkg = packageConverted(ordered, opts);
  assert.equal(pkg.fileName, "AC_DC.prst", "a name the file system takes");
  assert.equal(pedalOfFile(pkg.bytes), "GP-50");
  assert.match(convertSummary(ordered, opts), /^1 patch for the GP-50, to be saved as AC_DC\.prst$/);
});

test("Convert: a file left out is named, keeps its number out, and the gap's effect is said; nothing converted saves nothing", async () => {
  const broken = gp200File("1B_Broken.prst", "Broken");
  broken.data[0x3b8] = 0x0d; // an EXP record with the wrong tag: the converter refuses it
  const ordered = await convert([gp200File("1A_One.prst", "One"), broken, gp200File("1C_Three.prst", "Three")], "GP-200", "GP-50");
  assert.deepEqual(convertedEntries(ordered, GP50).map((e) => e.name), ["00_One.prst", "02_Three.prst"]);
  const warnings = convertWarnings(ordered);
  assert.match(warnings[0], /^1B_Broken\.prst: can't be converted for the GP-50: /);
  assert.equal(warnings[1], "1 file left out. Restore fills slots one after another, so the patches after a gap land earlier.");
  assert.equal(convertWarnings(ordered.slice(0, 2)).length, 1, "left out at the end: no gap");
  assert.deepEqual(convertWarnings([{ name: "notes.prst", data: new Uint8Array(9) }]), ["notes.prst: not a patch file."]);
  const none = ordered.slice(1, 2);
  assert.equal(packageConverted(none, { source: "1B_Broken.prst", from: GP200, to: GP50 }), null);
  assert.equal(convertSummary(none, { source: "1B_Broken.prst", from: GP200, to: GP50 }), "");
});
