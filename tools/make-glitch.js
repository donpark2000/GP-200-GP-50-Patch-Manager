#!/usr/bin/env node
// Make glitch-test patches (journal 2026-12-09, "Glitch test planned"): copies
// of one GP-200 patch, each with a few bytes changed, named for the change,
// checksums recomputed, in one zip ready for gp200-restore. A developer tool,
// never published; it writes nothing to a pedal.
//
//   node tools/make-glitch.js <base.prst | backup.zip --slot 1-A> <spec.json> <out.zip>
//
// spec.json: { "start": "60-A", "patches": [ { "name": "G01 3A=1", "set": { "0x3A": 1 } }, ... ] }
// Patch n goes to slot start + n, file "60A_G01 3A=1.prst". Refused: offsets
// the upload doesn't carry (below 0x36: the upload's header; the checksum and
// after), the name field (set by "name"), values outside 0-255, names over 16
// characters or not plain ASCII, and more patches than slots left.

import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { CHECKSUM_OFF, isPrst, PARM_HEADER, PARM_HEADER_OFF, prstChecksum, safeFilename } from "../src/core/prst.js";
import { labelToSlot, slotToLabel, TOTAL_SLOTS } from "../src/core/slots.js";
import { readZip } from "../src/core/unzip.js";
import { createZip } from "../src/core/zip.js";

export const FIRST_GLITCHABLE = 0x36; // 0x28-0x35 are the upload's own header
const NAME_OFF = 0x44;
const NAME_LEN = 16;

/** Parse "0x3A" or "58" as a file offset. */
function parseOffset(key) {
  const n = /^0x[0-9a-f]+$/i.test(key) ? parseInt(key, 16) : /^\d+$/.test(key) ? Number(key) : NaN;
  if (!Number.isInteger(n)) throw new Error(`"${key}" isn't an offset (e.g. 0x3A)`);
  return n;
}

/**
 * @param {Uint8Array} base a 1224-byte GP-200 .prst
 * @param {{start: string, patches: {name: string, set: Record<string, number>}[]}} spec
 * @returns {{name: string, data: Uint8Array, changed: number[]}[]} zip entries, in slot order
 */
export function makeGlitches(base, spec) {
  if (!isPrst(base)) throw new Error("the base isn't a 1224-byte GP-200 .prst");
  const start = labelToSlot(spec.start);
  const patches = spec.patches ?? [];
  if (!patches.length) throw new Error("the spec has no patches");
  if (start + patches.length > TOTAL_SLOTS) throw new Error(`${patches.length} patches from ${spec.start} run past 64-D`);
  return patches.map((p, i) => {
    const name = String(p.name ?? "");
    if (!name || name.length > NAME_LEN || !/^[\x20-\x7e]+$/.test(name)) {
      throw new Error(`patch ${i + 1}: name "${name}" must be 1-${NAME_LEN} plain ASCII characters`);
    }
    const out = Uint8Array.from(base);
    out.fill(0, NAME_OFF, NAME_OFF + NAME_LEN);
    for (let k = 0; k < name.length; k++) out[NAME_OFF + k] = name.charCodeAt(k);
    const changed = [];
    for (const [key, value] of Object.entries(p.set ?? {})) {
      const off = parseOffset(key);
      if (off < FIRST_GLITCHABLE || off >= CHECKSUM_OFF) {
        throw new Error(`${name}: offset 0x${off.toString(16)} isn't carried by an upload (0x${FIRST_GLITCHABLE.toString(16)}-0x${(CHECKSUM_OFF - 1).toString(16)} only)`);
      }
      if (off >= NAME_OFF && off < NAME_OFF + NAME_LEN) throw new Error(`${name}: offset 0x${off.toString(16)} is the name; use "name"`);
      if (!Number.isInteger(value) || value < 0 || value > 255) throw new Error(`${name}: value ${value} at 0x${off.toString(16)} isn't a byte`);
      out[off] = value;
      changed.push(off);
    }
    out.set(PARM_HEADER, PARM_HEADER_OFF); // Valeton's header, so its editor can import the file too
    const c = prstChecksum(out);
    out[CHECKSUM_OFF] = c >> 8;
    out[CHECKSUM_OFF + 1] = c & 0xff;
    return { name: `${slotToLabel(start + i)}_${safeFilename(name)}.prst`, data: out, changed };
  });
}

/** The base patch: a .prst file, or one slot's entry in a backup zip. */
async function loadBase(file, slotLabel) {
  const bytes = new Uint8Array(readFileSync(file));
  if (!file.toLowerCase().endsWith(".zip")) return bytes;
  if (!slotLabel) throw new Error("a zip base needs --slot (e.g. --slot 1-A)");
  const want = slotToLabel(labelToSlot(slotLabel));
  const hit = [...(await readZip(bytes))].find(([n]) => n.startsWith(`${want}_`) && n.toLowerCase().endsWith(".prst"));
  if (!hit) throw new Error(`no ${want}_*.prst in ${file}`);
  return hit[1];
}

export async function main(argv, print = console.log) {
  try {
    const si = argv.indexOf("--slot");
    const slot = si >= 0 ? argv.splice(si, 2)[1] : null;
    const [baseFile, specFile, outFile] = argv;
    if (!outFile) throw new Error("usage: make-glitch.js <base.prst | backup.zip --slot 1-A> <spec.json> <out.zip>");
    const entries = makeGlitches(await loadBase(baseFile, slot), JSON.parse(readFileSync(specFile, "utf8")));
    writeFileSync(outFile, createZip(entries.map(({ name, data }) => ({ name, data }))));
    for (const e of entries) print(`${e.name}: ${e.changed.map((o) => `0x${o.toString(16)}`).join(" ") || "(no change)"}`);
    print(`Wrote ${entries.length} patches to ${outFile}`);
    return 0;
  } catch (e) {
    print(`Error: ${e.message}`);
    return 1;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) process.exitCode = await main(process.argv.slice(2));
