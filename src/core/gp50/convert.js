// Copying patches between the GP-200, the GP-50 and the GP-5 (stage 3,
// DESIGN.md "Both pedals", "Converter rules"; the GP-5: "GP-5 support"). The
// GP-50 and GP-5 share their modules and almost all their effects, so each is a
// description (SMALL) for the same code. No DOM. Each conversion returns the new .prst
// and a report of everything substituted, dropped or limited; a patch that
// can't be converted throws an Error saying why.
//
// Layouts (DEV_JOURNAL.md, 2026-11-23, "Stage 3: patch layouts"), read from
// the 2026-09-30 GP-200 backup and the GP-50's 100 factory patches:
// GP-200 .prst (1224 bytes):
//   0x36 u16 tempo (BPM), 0x38 u16 patch volume, 0x44 name (16)
//   0x3A the built-in pedal's starting mode: 0 = Mode A, 1 = Mode B
//                (confirmed on patch 4-A, developer 2026-12-13)
//   0x94-0x9E chain order: the 11 module numbers in playing order
//   0xA0 + 72*m: module m's block: 14 00 44 00, m, on (0/1), 0F 00, u32 code,
//                15 float32 values
//   0x3B8 + 16*i: 9 EXP records 0C 00 0C 00, id, module (FF none), control, 00,
//                f32 max, f32 min (ids 00-02: the pedal's Mode A, up to three
//                settings; 10-12: Mode B, chosen by the switch under the toe;
//                20-22 unused in every patch seen)
//   0x448 + 8*i: 3 records 10 00 04 00, n, module (FF none), v, 00: not CTRL
//                (read as CTRL until 2026-11-24); meaning unknown, kept as is
//   0x460 + 12*i: 8 CTRL records 0F 00 08 00, n, 00 00 00, u32: CTRL n+1,
//                bit m = module m switched (bits 0-10); bits 11-15 unknown
// GP-50 .prst (552 bytes): records [u16 tag, u16 length, value] from 0x29, at
// the same offsets in every patch seen:
//   tag 1 { 2001 u8 patch volume, 2002 u32 tempo, then the external
//   expression pedal (DEV_JOURNAL.md 2026-12-13, Q19): 2004, 2005 u32 the
//   knob's min and max; 2007, 2008 u8 the volume's min and max; 2009 u8 what
//   it works (0 volume; 1-10 NR, PRE, DST, NAM, AMP, CAB, EQ, MOD, DLY, RVB,
//   whatever the chain order); 200A u8 the knob's number, as in the effect
//   map; 2003 and 2006 not known }, tag 2 { 3001 u32 on/off, a bit per module;
//   3002 10 bytes chain order; 3003 10 x u32 codes; 3004 10 x 8 float32 },
//   tag 3 { CTRL 1 u32, CTRL 2 u32: a bit per module switched, bit m for
//   module m (NR, PRE, DST, ...); then a state byte per CTRL, worked out from
//   the patch: 6 when that CTRL has modules and all of them are on, else 5
//   (VLTN Tone Studio, from Valeton Suite 2.1.0; DEV_JOURNAL.md 2026-12-11,
//   Q22; written so by the converter, developer 2026-12-11) }.
// CTRL on the GP-50 confirmed 2026-11-24 (DEV_JOURNAL.md, "CTRL confirmed"):
// the developer changed patch 99 from PRE/DST (2/4) to NR/EQ (1/32), nothing
// else changed. GP-200 CTRL confirmed 2026-11-24 (journal, "GP-200 CTRL: eight
// masks"): the developer read CTRL 1-8 of 1-C, 3-B and 7-B off the pedal.
// GP-5 .prst (507 bytes, from Valeton's 50 factory patches, DEV_JOURNAL.md
// 2026-12-26; no GP-5 seen by us): the GP-50's records in the same order, less
// the expression pedal's (2003-200A) and the two CTRL state bytes. 2001, the
// volume, is a u32. Tag 3 still holds two CTRL masks, but the pedal has one
// footswitch, and the second is 7 in all 50 patches: not read, and written as 7.
// Where the GP-50 has a Sync switch the GP-5 has none, and its place holds
// leftovers (50, 0.5); a Trail switch (0-1) can hold 50 too.
// Not yet confirmed on the pedal: which 3001 bit is which module (taken in
// module order, as CTRL's are), the GP-50's tempo and volume fields.

import { buildPrst, BODY_LEN, GP5_FORMAT, GP50_FORMAT, PRST_LEN as GP50_LEN } from "./protocol.js";
import { gp5View, GP200_MODULES, GP50_MODULES, GP200_VALUES, GP50_VALUES, hex, outOfScope } from "./effect-map.js";
import { skeletonBytes } from "../skeleton.js";
import { CHECKSUM_OFF, PRST_LEN as GP200_LEN, prstChecksum } from "../prst.js";

export const GP50_NAME_LEN = 10;

// ---------------------------------------------------------------- names

const SMALL_WORDS = new Set(["of", "the", "a", "and", "in"]);
const SHORT_WORDS = { lead: "LD", clean: "CL" };

/**
 * A name for the GP-50 (10 characters), Valeton style (developer,
 * 2026-11-23): a name that fits is kept; otherwise, stopping once it fits:
 * keep a 1-2 digit number at the end, Lead -> LD and Clean -> CL, drop small
 * words, run the words together (brackets dropped), then cut.
 */
export function shortenName(name, max = GP50_NAME_LEN) {
  const s = String(name).trim();
  if (s.length <= max) return s;
  // "Wu Shizheng3" keeps its 3; "Friedman BE100" has no patch number.
  const m = s.match(/^(.*[^\d\s])\s?(\d{1,2})$/);
  const base = m ? m[1] : s, tail = m ? m[2] : "";
  const room = max - tail.length;
  const fits = (t) => t.length <= room;
  let words = base.split(/\s+/).map((w) => SHORT_WORDS[w.toLowerCase()] ?? w);
  if (fits(words.join(" "))) return words.join(" ") + tail;
  const kept = words.filter((w, i) => i === 0 || !SMALL_WORDS.has(w.toLowerCase()));
  if (kept.length) words = kept;
  if (fits(words.join(" "))) return words.join(" ") + tail;
  const joined = words.map((w) => w.replace(/[()[\]{}]/g, "")).filter(Boolean)
    .map((w, i) => (i ? w[0].toUpperCase() + w.slice(1) : w)).join("");
  return joined.slice(0, room) + tail;
}

// ---------------------------------------------------------------- GP-200 file

const u16 = (d, i) => d[i] | (d[i + 1] << 8);
const u32 = (d, i) => (d[i] | (d[i + 1] << 8) | (d[i + 2] << 16) | (d[i + 3] << 24)) >>> 0;
const f32 = (d, i) => new DataView(d.buffer, d.byteOffset + i, 4).getFloat32(0, true);
const put16 = (d, i, v) => { d[i] = v & 0xff; d[i + 1] = (v >> 8) & 0xff; };
const put32 = (d, i, v) => { for (let k = 0; k < 4; k++) d[i + k] = (v >>> (8 * k)) & 0xff; };
const putF32 = (d, i, v) => new DataView(d.buffer, d.byteOffset + i, 4).setFloat32(0, v, true);
const text = (d, a, b) => { let s = ""; for (let i = a; i < b && d[i]; i++) s += String.fromCharCode(d[i]); return s; };
const same = (d, i, bytes) => bytes.every((b, k) => d[i + k] === b);

const GP200_ORDER = 0x94;
const GP200_BLOCK = (m) => 0xa0 + 72 * m;
const GP200_EXP = (i) => 0x3b8 + 16 * i;
const GP200_REC448 = (i) => 0x448 + 8 * i;
const GP200_CTRL = (i) => 0x460 + 12 * i;
export const GP200_CTRLS = 8;
export const GP50_CTRL_MAX = 3; // modules one GP-50 CTRL can switch (developer, 2026-11-24)
// Which GP-200 modules a GP-50 CTRL keeps when more than 3 could go over, most
// important first (developer, 2026-11-24).
export const CTRL_RANK = ["DST", "EQ", "DLY", "MOD", "RVB", "PRE", "CAB", "AMP", "NR", "VOL", "WAH"];
const EXP_IDS = [0x00, 0x01, 0x02, 0x10, 0x11, 0x12, 0x20, 0x21, 0x22];
const NO_MODULE = 0xff;
const GP200_MODE = 0x3a; // the pedal's starting mode: 0 A, anything else B

function repairOrder(list, n) {
  const out = [];
  for (const x of list) if (Number.isInteger(x) && x >= 0 && x < n && !out.includes(x)) out.push(x);
  for (let x = 0; x < n; x++) if (!out.includes(x)) out.push(x);
  return out;
}

function isPermutation(list, n) {
  return list.length === n && new Set(list).size === n && list.every((x) => Number.isInteger(x) && x >= 0 && x < n);
}

/** The parts of a GP-200 .prst the converter uses; throws if the layout isn't the one known. */
export function readGp200(prst) {
  if (prst.length !== GP200_LEN || !same(prst, 0, [0x54, 0x53, 0x52, 0x50])) throw new Error(`Not a GP-200 patch (${prst.length} bytes)`);
  // Only what the converter reads must be sound (developer, 2026-12-08: patches
  // made elsewhere will surface cases Valeton's never did). A chain order that
  // isn't each module once is repaired: first use of each module kept, the
  // missing ones added in module order.
  const rawOrder = [...prst.slice(GP200_ORDER, GP200_ORDER + 11)];
  const order = repairOrder(rawOrder, 11);
  const orderRepaired = isPermutation(rawOrder, 11) ? null : rawOrder.join(",");
  const modules = GP200_MODULES.map((module, m) => {
    const o = GP200_BLOCK(m);
    if (!same(prst, o, [0x14, 0x00, 0x44, 0x00])) throw new Error(`GP-200 module ${module}'s block isn't laid out as expected`);
    // On = any value but 0: the pedal stores 2 as 1 and plays it on (glitch
    // test, journal 2026-12-09).
    return { module, index: m, on: prst[o + 5] !== 0, code: u32(prst, o + 8), values: Array.from({ length: GP200_VALUES }, (_, k) => f32(prst, o + 12 + 4 * k)) };
  });
  const exp = EXP_IDS.map((id, i) => {
    const o = GP200_EXP(i);
    if (!same(prst, o, [0x0c, 0x00, 0x0c, 0x00])) throw new Error(`GP-200 EXP record ${i} isn't laid out as expected`);
    return { id, module: prst[o + 5], control: prst[o + 6], a: f32(prst, o + 8), b: f32(prst, o + 12) };
  });
  // The three records at 0x448 aren't read, so they aren't checked.
  // A CTRL record is known by its first five bytes (tag, size, number). The
  // three after them were 0 in all 256 patches of the backup, but a patch
  // made elsewhere (Glasgow_Kiss_JP_ESP_GP200, CTRL 2: 01) has one set;
  // what it means isn't known, so it isn't carried, and it doesn't make the
  // patch unconvertible (developer's report, 2026-12-08).
  const ctrlExtra = [];
  const ctrlMasks = Array.from({ length: GP200_CTRLS }, (_, n) => {
    const o = GP200_CTRL(n);
    if (!same(prst, o, [0x0f, 0x00, 0x08, 0x00])) throw new Error(`GP-200 CTRL ${n + 1}'s record isn't laid out as expected`);
    ctrlExtra.push(prst[o + 5] | (prst[o + 6] << 8) | (prst[o + 7] << 16));
    return u32(prst, o + 8);
  });
  return { name: text(prst, 0x44, 0x54), tempo: u16(prst, 0x36), volume: u16(prst, 0x38), order, modules, exp, startB: prst[GP200_MODE] !== 0, ctrlMasks, ctrlExtra, orderRepaired };
}

// What every GP-200 patch seen has (250 and 256 of 256): EXP 1 on the volume
// module (Mode A), Mode B on the wah's control 3, nothing else; the 0x448 record 2 on 0B.
const GP200_DEFAULT_EXP = { 0x00: [10, 0], 0x10: [1, 3] };

/** A GP-200 .prst from the parts readGp200 returns (the skeleton supplies the rest). */
export function writeGp200(p) {
  const out = skeletonBytes();
  if (out.length !== GP200_LEN) throw new Error("GP-200 skeleton has the wrong length");
  out.fill(0, 0x44, 0x54);
  for (let i = 0; i < Math.min(p.name.length, 16); i++) out[0x44 + i] = p.name.charCodeAt(i) & 0x7f;
  put16(out, 0x36, p.tempo);
  put16(out, 0x38, p.volume);
  out.set(p.order, GP200_ORDER);
  if (p.startB !== undefined) out[GP200_MODE] = p.startB ? 1 : 0;
  for (const m of p.modules) {
    const o = GP200_BLOCK(m.index);
    out[o + 5] = m.on ? 1 : 0;
    put32(out, o + 8, m.code);
    m.values.forEach((v, k) => putF32(out, o + 12 + 4 * k, v));
  }
  // CTRL 1-8: the whole u32 as given (the 0x448 records stay the skeleton's).
  if (p.ctrlMasks) p.ctrlMasks.forEach((mask, n) => put32(out, GP200_CTRL(n) + 8, mask));
  if (p.exp) p.exp.forEach((e, i) => {
    const o = GP200_EXP(i);
    out[o + 5] = e.module;
    out[o + 6] = e.control;
    putF32(out, o + 8, e.a);
    putF32(out, o + 12, e.b);
  });
  const c = prstChecksum(out);
  out[CHECKSUM_OFF] = c >> 8;
  out[CHECKSUM_OFF + 1] = c & 0xff;
  return out;
}

// ---------------------------------------------------------------- GP-50 file

// Offsets of each record's value in a GP-50 .prst (all 102 files seen).
const GP50_AT = { 0x2001: 85, 0x2002: 90, 0x2003: 98, 0x2004: 103, 0x2005: 111, 0x2006: 119, 0x2007: 124, 0x2008: 129, 0x2009: 134, 0x200a: 139, 0x3001: 148, 0x3002: 156, 0x3003: 170, 0x3004: 214, 3: 538 };
const GP50_LEN_OF = { 0x2001: 1, 0x2002: 4, 0x2003: 1, 0x2004: 4, 0x2005: 4, 0x2006: 1, 0x2007: 1, 0x2008: 1, 0x2009: 1, 0x200a: 1, 0x3001: 4, 0x3002: 10, 0x3003: 40, 0x3004: 320, 3: 10 };
const EXP_TAGS = [0x2003, 0x2004, 0x2005, 0x2006, 0x2007, 0x2008, 0x2009, 0x200a];

function checkLayout(prst, kind, offsets, lengths) {
  for (const [tag, at] of Object.entries(offsets)) {
    if (u16(prst, at) !== Number(tag) || u16(prst, at + 2) !== lengths[tag]) throw new Error(`${kind} record ${Number(tag).toString(16)} isn't where it is in every patch seen`);
  }
}
const gp50Layout = (prst) => checkLayout(prst, "GP-50", GP50_AT, GP50_LEN_OF);
const val = (tag) => GP50_AT[tag] + 4;

/** The chain order and modules (3001-3004), the same records on the GP-50 and GP-5; `val`: where a record's value is. */
function readModules(prst, val, kind) {
  const order = [...prst.slice(val(0x3002), val(0x3002) + 10)];
  if (!isPermutation(order, 10)) throw new Error(`${kind} chain order ${order.join(",")} isn't the 10 modules once each`);
  const mask = u32(prst, val(0x3001));
  const modules = GP50_MODULES.map((module, m) => ({
    module, index: m, on: ((mask >>> m) & 1) === 1, code: u32(prst, val(0x3003) + 4 * m),
    values: Array.from({ length: GP50_VALUES }, (_, k) => f32(prst, val(0x3004) + 32 * m + 4 * k)),
  }));
  return { order, modules };
}

/** Writes them; returns the on/off mask. */
function writeModules(out, val, { order, modules }) {
  const onMask = modules.reduce((mask, m) => (m.on ? mask | (1 << m.index) : mask), 0) >>> 0;
  put32(out, val(0x3001), onMask);
  out.set(order, val(0x3002));
  for (const m of modules) {
    put32(out, val(0x3003) + 4 * m.index, m.code);
    m.values.forEach((v, k) => putF32(out, val(0x3004) + 32 * m.index + 4 * k, v));
  }
  return onMask;
}

/** A GP-50 CTRL's state byte (Q22): 6 when it switches modules and all of them are on, else 5. */
export const gp50CtrlState = (onMask, ctrlMask) => (ctrlMask !== 0 && ((onMask & ctrlMask) >>> 0) === ctrlMask >>> 0 ? 6 : 5);

/** The parts of a GP-50 .prst the converter uses; throws if the layout isn't the one known. */
export function readGp50(prst) {
  if (prst.length !== GP50_LEN || !same(prst, 0, [0x47, 0x50, 0x2d, 0x35, 0x30, 0])) throw new Error(`Not a GP-50 patch (${prst.length} bytes)`);
  gp50Layout(prst);
  const { order, modules } = readModules(prst, val, "GP-50");
  const ctrl = [...prst.slice(val(3), val(3) + 10)];
  const ctrlMasks = [u32(prst, val(3)), u32(prst, val(3) + 4)];
  const exp = EXP_TAGS.map((t) => [...prst.slice(val(t), val(t) + GP50_LEN_OF[t])]);
  const pedal = {
    target: prst[val(0x2009)], knob: prst[val(0x200a)],
    min: u32(prst, val(0x2004)), max: u32(prst, val(0x2005)),
    volMin: prst[val(0x2007)], volMax: prst[val(0x2008)],
  };
  return { name: text(prst, 0x19, 0x29), volume: prst[val(0x2001)], tempo: u32(prst, val(0x2002)), order, modules, ctrl, ctrlMasks, exp, pedal };
}

/**
 * A GP-50 patch's pedal setting in words, to set on the pedal by hand. `map`:
 * the effect map, for the effect's and knob's names; without it, numbers.
 */
export function pedalSettingText(prst, map) {
  const { pedal: { target, knob, min, max, volMin, volMax }, modules } = readGp50(prst);
  if (!target) return `volume, ${volMin} to ${volMax}`;
  const m = modules[GP50_DEFAULT_ORDER[target - 1]];
  if (!m) return `target ${target}, knob ${knob}, ${min} to ${max}`;
  const fx = map?.gp50[hex(m.code)];
  return `${m.module}${fx ? ` ${fx.name}` : ""}, ${fx?.controls.find((x) => x.pos === knob)?.name ?? `knob ${knob}`}, ${min} to ${max}`;
}

// The GP-50's empty patch ("GP-50", patches 55-99 as they came), from 0x29
// on: every module off. A converted patch starts from it.
const GP50_EMPTY_BODY_B64 =
  "/wAQAAEABAABAAAAAgAEAEdQNTAAABAAARAEAAoAAAACEAQACAAAAAEAOwABIAEAMgIgBAB4AAAAAyABAAAEIAQAAAAAAAUgBABk" +
  "AAAABiABAAAHIAEAAAggAQBkCSABAAAKIAEAAAIAhgEBMAQAAAAAAAIwCgAAAQIJAwQFBgcIAzAoABsAAAAAAAAAAAAAAwEAAAcB" +
  "AAAKNQAAAQAAAAQAAAALCwAADAAAAA8EMEABAACgQQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKBBAABIQgAAAAAAAAAA" +
  "AAAAAAAAAAAAAAAAAAAAAAAAIEIAAIxCAABIQgAAAAAAAAAAAAAAAAAAAAAAAAAAAADwQQAASEIAAEhCAAAAAAAAAAAAAAAAAAAA" +
  "AAAAAAAAAEhCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABIQgAAAAAAAAAAAABIQgAA" +
  "AD8AAEhCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKBBAAD6QwAA8EEAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8EEAAAAAAABIQgAAAAAA" +
  "AAAAAAAAAAAAAAAAAAAAAABIQgAASEIAAEhCAABIQgAASEIAAAAAAAAAAAAAAAADAAoAAAAAAAAAAAAFBQ==";

export function gp50EmptyPrst() {
  const bin = atob(GP50_EMPTY_BODY_B64);
  const body = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  if (body.length !== BODY_LEN) throw new Error(`GP-50 empty patch body is ${body.length} bytes, expected ${BODY_LEN}`);
  return buildPrst("GP-50", body);
}

/** A GP-50 .prst from the parts readGp50 returns (the empty patch supplies the rest). */
export function writeGp50(p) {
  const out = gp50EmptyPrst();
  gp50Layout(out);
  out[val(0x2001)] = p.volume;
  put32(out, val(0x2002), p.tempo);
  if (p.pedal) {
    out[val(0x2009)] = p.pedal.target;
    out[val(0x200a)] = p.pedal.knob;
    put32(out, val(0x2004), p.pedal.min);
    put32(out, val(0x2005), p.pedal.max);
    out[val(0x2007)] = p.pedal.volMin;
    out[val(0x2008)] = p.pedal.volMax;
  }
  const onMask = writeModules(out, val, p);
  if (p.ctrlMasks) p.ctrlMasks.forEach((mask, n) => put32(out, val(3) + 4 * n, mask));
  // Each CTRL's state byte from its mask and the on/off mask, as Suite writes it.
  for (let n = 0; n < 2; n++) out[val(3) + 8 + n] = gp50CtrlState(onMask, u32(out, val(3) + 4 * n));
  // Header, CRC and name are rebuilt around the body.
  return buildPrst(p.name, out.slice(0x29));
}

// ---------------------------------------------------------------- GP-5 file

const GP5_LEN = GP5_FORMAT.prstLen;
const GP5_AT = { 0x2001: 85, 0x2002: 93, 0x3001: 105, 0x3002: 113, 0x3003: 127, 0x3004: 171, 3: 495 };
const GP5_LEN_OF = { 0x2001: 4, 0x2002: 4, 0x3001: 4, 0x3002: 10, 0x3003: 40, 0x3004: 320, 3: 8 };
const val5 = (tag) => GP5_AT[tag] + 4;
/** The second CTRL mask of every GP-5 patch seen; the pedal has one footswitch. */
const GP5_CTRL_2 = 7;

/** The parts of a GP-5 .prst the converter uses, as readGp50 gives them (one CTRL, no pedal); throws if the layout isn't the one known. */
export function readGp5(prst) {
  if (prst.length !== GP5_LEN || !same(prst, 0, [0x47, 0x50, 0x2d, 0x35, 0])) throw new Error(`Not a GP-5 patch (${prst.length} bytes)`);
  checkLayout(prst, "GP-5", GP5_AT, GP5_LEN_OF);
  return { name: text(prst, 0x19, 0x29), volume: u32(prst, val5(0x2001)), tempo: u32(prst, val5(0x2002)), ...readModules(prst, val5, "GP-5"), ctrlMasks: [u32(prst, val5(3))] };
}

/**
 * An empty GP-5 patch: every module off, with the effects of the GP-50's
 * empty patch (the GP-5 has them all). Made here, not copied from a pedal: no
 * GP-5's own empty patch has been seen. The rest is what every factory patch has.
 */
export function gp5EmptyPrst() {
  const from = gp50EmptyPrst();
  const out = new Uint8Array(GP5_LEN);
  out.set(from.subarray(0x29, GP5_AT[0x2001]), 0x29);
  out.set([0x0a, 0x45, 0x4d, 0x51], 57); // record 1's second value, "GP50" on the GP-50
  put16(out, 83, 16); // tag 1's length: two u32 records
  put16(out, 101, 2);
  put16(out, 103, 0x186); // tag 2's length, as on the GP-50
  for (const [tag, at] of Object.entries(GP5_AT)) { put16(out, at, Number(tag)); put16(out, at + 2, GP5_LEN_OF[tag]); }
  put32(out, val5(0x2001), from[val(0x2001)]);
  put32(out, val5(0x2002), u32(from, val(0x2002)));
  for (const tag of [0x3001, 0x3002, 0x3003, 0x3004]) out.set(from.subarray(val(tag), val(tag) + GP5_LEN_OF[tag]), val5(tag));
  put32(out, val5(3) + 4, GP5_CTRL_2);
  return buildPrst("GP-5", out.slice(0x29), GP5_FORMAT);
}

/** A GP-5 .prst from the parts readGp5 returns (the empty patch supplies the rest). */
export function writeGp5(p) {
  const out = gp5EmptyPrst();
  put32(out, val5(0x2001), p.volume);
  put32(out, val5(0x2002), p.tempo);
  writeModules(out, val5, p);
  put32(out, val5(3), p.ctrlMasks?.[0] ?? 0);
  return buildPrst(p.name, out.slice(0x29), GP5_FORMAT);
}

/** The two small pedals: what the converter needs to know of each. */
const SMALL = {
  "GP-50": {
    kind: "GP-50", read: readGp50, write: writeGp50, empty: gp50EmptyPrst, ctrls: 2, ctrlText: "has CTRL 1 and 2 only", pedal: true,
    effects: (map) => map.gp50, toGp200: (map) => map.toGp200, fromGp200: (map) => map.toGp50, to: (map) => gp5View(map).gp50ToGp5,
  },
  "GP-5": {
    kind: "GP-5", read: readGp5, write: writeGp5, empty: gp5EmptyPrst, ctrls: 1, ctrlText: "has one CTRL", pedal: false,
    effects: (map) => gp5View(map).gp5, toGp200: (map) => gp5View(map).toGp200, fromGp200: (map) => gp5View(map).toGp5, to: (map) => gp5View(map).gp5ToGp50,
  },
};

/**
 * A GP-5 patch's leftover values, settled before a conversion: one at a place
 * its effect has no control becomes 0 (where the other pedals have Sync), one
 * out of its control's range is limited to it, and said.
 */
function settleValues(modules, effects, noteFor) {
  for (const m of modules) {
    const fx = effects[hex(m.code)];
    if (!fx || outOfScope(m.code)) continue;
    m.values = m.values.map((v, pos) => {
      const c = fx.controls.find((x) => x.pos === pos);
      if (!c) return 0;
      const to = Math.min(c.max, Math.max(c.min, v));
      if (Math.abs(to - v) < 1e-4) return v;
      noteFor(m)(`${m.module}: ${fx.name} ${c.name} was ${round(v)}, not one of its settings, taken as ${c.menu?.[to] ?? round(to)}`);
      return to;
    });
  }
}

// ---------------------------------------------------------------- effects

const SYNC = /sync/i;
const SYNCED = /^(time|rate)/i;

/**
 * One module's effect on the other pedal: its values, with a note of what
 * changed. A Time or Rate whose effect has a Sync switch on holds a note
 * length, not a time (DEV_JOURNAL.md 2026-11-23, "GP-50 stage 2"), so it is
 * carried as it is when the target is synced too, and set to the target's
 * default when not.
 */
function convertEffect(src, srcFx, entry, target, note, fxName, offAnyway = false) { // offAnyway: off for another reason, said elsewhere
  const values = new Array(target.width).fill(0);
  for (const c of target.effect.controls) values[c.pos] = c.def;
  if (entry.match === "stand-in") {
    note(`${src.module}: ${fxName} -> ${target.effect.name}, a stand-in, switched off at its defaults (${entry.why})`);
    return { values };
  }
  if (entry.match === "unknown") {
    note(`${src.module}: ${fxName} -> ${target.effect.name}, the ${target.pedal}'s default for ${src.module}, switched off at its defaults`);
    return { values, off: true };
  }
  const isSync = (c) => c && SYNC.test(c.name) && c.max === 1;
  const synced = srcFx.controls.some((c) => isSync(c) && src.values[c.pos] === 1);
  const syncCarried = synced && entry.moves.some((mv) => isSync(srcFx.controls.find((c) => c.pos === mv.from)) && src.values[mv.from] === 1);
  const changes = [];
  // The GP-5 lacks the Sync itself (gp5View): what it says holds a note length.
  const lost = (entry.syncLost ?? []).filter((s) => src.values[s.pos] === 1);
  const byTempo = (mv) => (entry.syncLost ? lost.some((s) => s.holds.includes(mv.from)) : synced && SYNCED.test(mv.name));
  for (const mv of entry.moves) {
    let v = src.values[mv.from];
    if (byTempo(mv)) {
      if (syncCarried) { values[mv.to] = v; continue; }
      const def = target.effect.controls.find((c) => c.pos === mv.to)?.def;
      changes.push(`${mv.name} was set by tempo, now ${round(def)}`);
      values[mv.to] = def;
      continue;
    }
    if (mv.clamp && (v < mv.clamp[0] || v > mv.clamp[1])) {
      const was = v;
      v = Math.min(mv.clamp[1], Math.max(mv.clamp[0], v));
      changes.push(`${mv.name} limited ${round(was)} -> ${round(v)}`);
    }
    values[mv.to] = v;
  }
  for (const s of lost) if (!s.holds.length) changes.push(`${s.name} dropped`);
  const chosen = applyChosen(values, entry.set);
  const tuned = applyOffsets(values, entry.offsets, (o) => synced && SYNCED.test(o.name)); // a synced one holds a note length
  for (const mv of entry.moves) {
    const t = tuned.get(mv.to);
    if (t) changes.push(`${target.effect.controls.find((c) => c.pos === mv.to).name} ${round(t.was)} -> ${round(values[mv.to])} (tuned by ear, ${t.by > 0 ? "+" : ""}${t.by})`);
  }
  const ruled = applyRule(entry, srcFx, src.values, target.effect, values);
  if (ruled) {
    changes.unshift(...ruled.changes);
    if (ruled.off && src.on && !offAnyway) changes.push(`switched off (${ruled.off})`);
  }
  const close = entry.match === "close";
  // A cab's Low Cut or High Cut at its off end (19 / 20001 Hz) cuts nothing:
  // dropped or set there silently (developer, 2026-11-25, decision 4). One
  // that is set is noted with its value. A setting a rule carried isn't
  // dropped; one a rule set is in the rule's own text.
  const srcCtl = (pos) => srcFx.controls.find((c) => c.pos === pos);
  const dropped = (entry.dropped ?? []).filter((d) => !atOffEnd(srcCtl(d.pos), src.values[d.pos]) && !ruled?.uses.includes(d.name));
  const filled = (entry.filled ?? []).filter((f) => !atOffEnd(target.effect.controls.find((c) => c.pos === f.pos), f.def) && !ruled?.set.has(f.pos));
  for (const d of dropped) changes.push(CUT.test(d.name) ? `${d.name} (${round(src.values[d.pos])} Hz) dropped` : `${d.name} dropped`);
  // Same or renamed: the effect is the one it was; a control the source lacks
  // starts at its default, which changes nothing worth telling.
  const label = (f) => { const c = target.effect.controls.find((x) => x.pos === f.pos); return chosen.has(f.pos) ? `${c.menu?.[values[f.pos]] ?? round(values[f.pos])} (chosen by ear)` : `${round(values[f.pos])}${tuned.has(f.pos) ? " (tuned by ear)" : ""}`; };
  if (close) for (const f of filled) changes.push(`${f.name} set to ${label(f)}`);
  // A close match only for cut filters at their off ends, with no reason given:
  // the same effect in this patch, so said no more than a rename.
  const onlyCutsOff = close && !entry.why && (entry.dropped?.length || entry.filled?.length) && !dropped.length && !filled.length
    && [...(entry.dropped ?? []), ...(entry.filled ?? [])].every((c) => CUT.test(c.name));
  // Same or renamed is the same effect under the other pedal's name: nothing
  // substituted, nothing to tell. Nor a close match that loses nothing in this
  // patch, keeps its name and has no reason to give (a range this patch stays
  // inside).
  if (changes.length || (close && !onlyCutsOff && (target.effect.name !== fxName || entry.why))) {
    const head = target.effect.name !== fxName ? `${fxName} -> ${target.effect.name}` : fxName;
    const why = close && entry.why ? ` (${entry.why})` : "";
    note(`${src.module}: ${head}${close ? ", a close match" : ""}${why}${changes.length ? `: ${changes.join(", ")}` : ""}`);
  }
  return { values, off: ruled?.off };
}

/** Why a rule switches this module's copy off, or undefined (the rule's verdict alone, before the conversion). */
function ruleOff(entry, srcFx, src, targetFx) {
  if (!entry.rule) return undefined;
  return applyRule(entry, srcFx, src.values, targetFx, new Array(GP50_VALUES).fill(0)).off;
}
const round = (v) => Math.round(v * 100) / 100;

/**
 * Tweaks heard in the sound tests (developer, 2026-11-27): each offset is
 * added to the value its control already has in `values` (the patch's own,
 * or the default for one the source lacks), taking the knobs as linear. An
 * offset stops at 5 and 95 (developer: settings can misbehave at the ends)
 * but never moves a value the other way: a patch's own 0 or 100 stays.
 * Changes `values`; returns pos -> { was, by } for each value changed.
 */
export function applyOffsets(values, offsets = [], skip = () => false) {
  const tuned = new Map();
  for (const o of offsets) {
    if (skip(o)) continue;
    const v = values[o.pos];
    const nv = o.by > 0 ? Math.max(v, Math.min(95, v + o.by)) : Math.min(v, Math.max(5, v + o.by));
    if (nv !== v) { values[o.pos] = nv; tuned.set(o.pos, { was: v, by: o.by }); }
  }
  return tuned;
}
/**
 * A switch or menu the source effect lacks takes the setting the developer
 * chose by ear in the sound tests, not the target's default (developer,
 * 2026-12-06). Changes `values`; returns the positions set.
 */
export function applyChosen(values, set = []) {
  for (const s of set) values[s.pos] = s.value;
  return new Set(set.map((s) => s.pos));
}
/**
 * Effects whose settings carry by a rule of the developer's, not by name
 * (GP-200 to GP-50; the map names the rule, effect-map.js RULE_NAMES).
 * Each gets `get(name)` (the source's setting), `label(name)` (a menu's
 * entry, or the number), `set(name, v)` (the target's setting) and the map
 * entry, sets what it carries, and returns { changes (report text, naming
 * the source's settings), uses (source settings it carried, so not
 * reported as dropped), off (why the copy is switched off, if it is) }.
 * Applied after the settings are moved and before the report is written.
 */
const PITCH_VOICE = { up: { pitch: "High", vol: "H-VOL" }, down: { pitch: "Low", vol: "L-VOL" } };
const signed = (n) => (n > 0 ? `+${n}` : `${n}`);
const roundAway = (x) => Math.sign(x) * Math.round(Math.abs(x)); // no -0, and -2.5 -> -3 like 2.5 -> 3
// Harmonizer intervals a fixed pitch can follow (developer, 2026-12-05):
// octaves, 5ths and 4ths, as semitones; 3rds, 2nds, 6ths and 7ths can't be.
const FIXED_INTERVALS = { "-Oct": -12, "-5th": -7, "-4th": -5, "+4th": 5, "+5th": 7, "+Oct": 12 };
export const EFFECT_RULES = {
  // G-Phase -> O-Phase (developer, 2026-11-28, MOD bank 39): always switched off.
  "always off": ({ entry }) => ({ changes: [], uses: [], off: entry.ruleWhy }),
  // Hammy -> Pitch (developer, 2026-12-05, PRE bank 36). Position sets the
  // shift: one-way ranges 0 = none, 100 = the full range; +/- ranges 50 =
  // none, 0 = full down, 100 = full up. One voice gets the shift, the other is
  // muted; Hammy's Volume is that voice's volume; Harmony off -> no dry.
  hammy: ({ get, label, set }) => {
    const r = label("Range"), pos = get("Position");
    const m = String(r).match(/^([+-]|\+\/-)\s?(\d)\s?Oct$/i);
    if (!m) throw new Error(`Hammy: Range ${r} isn't one the rule knows`);
    const semis = 12 * Number(m[2]);
    const shift = roundAway(m[1] === "+/-" ? (semis * (pos - 50)) / 50 : (m[1] === "-" ? -1 : 1) * (semis * pos) / 100);
    const uses = ["Range", "Position", "Volume", "Harmony"];
    const dry = get("Harmony") === 0 ? 0 : undefined;
    if (dry !== undefined) set("Dry", dry);
    const dryText = dry === 0 ? "Harmony off -> Dry 0" : "Harmony on -> Dry kept";
    if (!shift) return { changes: [`Range ${r} at Position ${round(pos)}: no shift`], uses, off: `no shift at Range ${r}, Position ${round(pos)}` };
    const v = PITCH_VOICE[shift > 0 ? "up" : "down"], other = PITCH_VOICE[shift > 0 ? "down" : "up"];
    set(v.pitch, shift);
    set(v.vol, get("Volume"));
    set(other.vol, 0);
    return { changes: [`Range ${r} at Position ${round(pos)} -> ${v.pitch} ${signed(shift)} semitones at Volume ${round(get("Volume"))} (${v.vol}), ${other.pitch} muted (${other.vol} 0), ${dryText}; the glide between notes is lost`], uses };
  },
  // Harmonizer 1/2 -> Pitch (developer, 2026-12-05, PRE banks 37-38). The
  // harmonizers follow Key and Mode; Pitch is a fixed interval, so only
  // octaves, 5ths and 4ths carry, each on the voice of its direction; a voice
  // with none is muted; no interval that carries -> switched off.
  harmonizer: ({ get, label, set, fx }) => {
    const names = fx.controls.filter((c) => /^Interval/.test(c.name)).map((c) => c.name);
    const taken = {}, changes = [], lost = [];
    for (const n of names) {
      const iv = label(n), semis = FIXED_INTERVALS[iv];
      if (semis === undefined) { lost.push(`${n} ${iv}`); continue; }
      const dir = semis > 0 ? "up" : "down";
      if (taken[dir]) { changes.push(`${n} ${iv} dropped (the ${PITCH_VOICE[dir].pitch} voice has ${taken[dir]})`); continue; }
      taken[dir] = `${n} ${iv}`;
      set(PITCH_VOICE[dir].pitch, semis);
      changes.push(`${n} ${iv} -> ${PITCH_VOICE[dir].pitch} ${signed(semis)} semitones`);
    }
    if (lost.length) changes.push(`${lost.join(", ")} can't be carried (a fixed pitch follows only octaves, 5ths and 4ths)`);
    if (!taken.up && !taken.down) return { changes, uses: names, off: `no interval a fixed pitch can follow (${lost.join(", ")})` };
    for (const dir of ["up", "down"]) if (!taken[dir]) { set(PITCH_VOICE[dir].vol, 0); changes.push(`${PITCH_VOICE[dir].pitch} muted (${PITCH_VOICE[dir].vol} 0)`); }
    return { changes, uses: names };
  },
  // P-Bend -> Pitch (developer, 2026-12-06, option A, from PRE bank 35:
  // Range 50 with Hi Pitch 12 heard as about a 5th up). Range scales each
  // voice's pitch ratio: ratio = 1 + (2^(pitch/12) - 1) x Range/100, so Range
  // 50 at an octave is 1.5, a 5th; Range 100 the full pitch, 0 none. Both
  // voices at 0 -> the copy is switched off.
  "p-bend": ({ get, set }) => {
    const range = get("Range");
    const bent = (p) => roundAway(12 * Math.log2(1 + (2 ** (p / 12) - 1) * (range / 100)));
    const hi = bent(get("Hi Pitch")), lo = bent(get("Low Pitch"));
    set("High", hi);
    set("Low", lo);
    const changes = [`Hi Pitch ${signed(round(get("Hi Pitch")))}, Low Pitch ${signed(round(get("Low Pitch")))} at Range ${round(range)} -> High ${signed(hi)}, Low ${signed(lo)} semitones (Range scales the pitch)`];
    const uses = ["Hi Pitch", "Low Pitch", "Range"];
    if (!hi && !lo) return { changes, uses, off: `no shift at Range ${round(range)}` };
    return { changes, uses };
  },
};

/**
 * The map entry's rule, if any, on `values` (the target's, changed in
 * place): what EFFECT_RULES[rule] returns plus `set` (the target positions
 * it set), or null for an entry with no rule.
 */
export function applyRule(entry, srcFx, srcValues, targetFx, values) {
  if (!entry.rule) return null;
  const f = EFFECT_RULES[entry.rule];
  if (!f) throw new Error(`${srcFx.name}: rule "${entry.rule}" has no code in the converter`);
  const ctl = (fx, name) => { const c = fx.controls.find((x) => x.name === name); if (!c) throw new Error(`${entry.rule} rule: ${fx.name} has no ${name}`); return c; };
  const get = (name) => srcValues[ctl(srcFx, name).pos];
  const label = (name) => { const c = ctl(srcFx, name); return c.menu?.[Math.round(srcValues[c.pos])] ?? round(srcValues[c.pos]); };
  const setPos = new Set();
  const set = (name, v) => { const c = ctl(targetFx, name); values[c.pos] = Math.min(c.max, Math.max(c.min, v)); setPos.add(c.pos); };
  return { ...f({ get, label, set, entry, fx: srcFx }), set: setPos };
}

const CUT = /^(low|high) cut$/i;
/** A Low Cut at its lowest or a High Cut at its highest: the filter cuts nothing. */
const atOffEnd = (c, v) => !!c && CUT.test(c.name) && v === (/^low/i.test(c.name) ? c.min : c.max);

/**
 * Who gets a target module when several want it: one that will be on on the
 * target pedal before one that won't (developer, 2026-11-25, decision 3: a
 * stand-in, or a wah or pitch effect the pedal worked going to the GP-50, is off
 * there whatever it was), then the one the target's pedal is to work
 * (developer, 2026-12-13), then one coming from the module of the same name,
 * then the earlier in the chain. `onThere`: on, on the target.
 */
function place(wants, chainPos) {
  const won = new Map(), lost = [];
  const rank = (w) => [w.onThere ? 0 : 1, w.pedalTarget ? 0 : 1, w.natural ? 0 : 1, chainPos(w.src)];
  const sorted = [...wants].sort((a, b) => { const x = rank(a), y = rank(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; });
  for (const w of sorted) {
    const free = w.places.find((p) => !won.has(p));
    if (free === undefined) lost.push(w); else won.set(free, { ...w, at: free });
  }
  return { won, lost };
}

/**
 * Chain order on the target: modules in the order their sources play, and
 * each module with no source after the one before it in the target's own
 * default order.
 */
function chainOrder(srcOrder, placed, defaultOrder) {
  const out = [];
  for (const s of srcOrder) for (const [t, w] of placed) if (w.src.index === s) out.push(t);
  for (const t of defaultOrder) {
    if (out.includes(t)) continue;
    const before = defaultOrder.slice(0, defaultOrder.indexOf(t)).reverse().find((x) => out.includes(x));
    out.splice(before === undefined ? 0 : out.indexOf(before) + 1, 0, t);
  }
  return out;
}

// ---------------------------------------------------------------- expression pedal

/** A pedal range's end: a whole number, 0-100. */
const pedalEnd = (v) => Math.round(Math.min(100, Math.max(0, v))) || 0;
const rangeText = (min, max) => (min === 0 && max === 100 ? "" : ` (${min}-${max})`);
const MODE_A = 0, MODE_B = 3; // each mode's first EXP record; three per mode
// Pitch effects: like a wah, what they play depends on where the pedal is.
// (Hammy is a WAH-module effect, so it counts as a wah.)
const PITCH_FX = /^(pitch|p-bend|harmonizer)/i;

/** Mode B left as every new patch has it: the wah's Position alone, 0-100. */
function untouchedModeB(exp) {
  const [first, ...rest] = exp.slice(MODE_B, MODE_B + 3);
  return first.module === GP200_MODULES.indexOf("WAH") && first.control === 3 && first.a === 100 && first.b === 0
    && rest.every((e) => e.module === NO_MODULE);
}

/**
 * The GP-200 pedal's assignments that can go to the GP-50's one, best first
 * (developer, 2026-12-13): Mode B's when the patch starts in it or it was
 * changed from the default, then Mode A's.
 */
function pedalCandidates(p) {
  const mode = (at) => p.exp.slice(at, at + 3).filter((e) => e.module !== NO_MODULE);
  return [...(p.startB || !untouchedModeB(p.exp) ? mode(MODE_B) : []), ...mode(MODE_A)];
}

/**
 * The target's knob for a source knob the pedal works, or null. Only a 0-100
 * knob on both effects (the one kind whose stored range is confirmed on the
 * GP-50), and not one holding a note length (a synced Time or Rate).
 */
function movedKnob(w, from) {
  const mv = w.entry.moves.find((x) => x.from === from);
  if (!mv) return null;
  const plain = (fx, pos) => { const c = fx.controls.find((x) => x.pos === pos); return c && c.min === 0 && c.max === 100 ? c : null; };
  const synced = w.fx.controls.some((c) => SYNC.test(c.name) && c.max === 1 && w.src.values[c.pos] === 1);
  const to = plain(w.target, mv.to);
  return to && plain(w.fx, mv.from) && !(synced && SYNCED.test(mv.name)) ? { to: mv.to, name: to.name } : null;
}

// ---------------------------------------------------------------- GP-200 -> GP-50

const GP50_DEFAULT_ORDER = [0, 1, 2, 9, 3, 4, 5, 6, 7, 8];
const GP200_DEFAULT_ORDER = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** Notes kept with a sort key, so the report reads in playing order. */
function noteList() {
  const list = [];
  return {
    at: (key) => (t) => list.push([key, list.length, t]),
    sorted: () => [...list].sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]),
  };
}
const FIRST = -1, LAST = 100;

/** Source module name -> target module name, for each effect that went over (gp50/roundtrip.js reads it). */
/** How a left-out effect was: off, or on but to be off on the target (and why); nothing when it would have been on. */
const wasState = (w, pedal) => (!w.on ? " (was off)" : w.onThere ? "" : ` (on, but would be off on the ${pedal}, ${w.entry.match === "stand-in" ? "a stand-in" : w.entry.match === "unknown" ? "its effect isn't known" : w.pedalOff ? "the expression pedal worked it" : w.offByRule})`);

/** What the report calls an effect code the map doesn't know (newer firmware). */
const UNKNOWN_FX = "an effect this app doesn't know (newer firmware?)";

/**
 * The report's table (developer, 2026-12-08: a row per module, source to
 * target): one row per source module, in playing order: its effect and
 * whether it was on, and the target module, effect and on/off it became,
 * or null when left out.
 */
function moduleTable(p, won, modules, targetModules, effects, skip = () => false) {
  const rows = [];
  for (const index of p.order) {
    const m = p.modules.find((x) => x.index === index);
    if (!m || skip(m)) continue;
    const k = hex(m.code);
    const name = effects[k]?.name ?? (outOfScope(m.code) ? "NAM/SnapTone/user IR" : "unknown effect");
    const hit = [...won].find(([, w]) => w.src.index === m.index);
    rows.push({
      module: m.module, effect: name, on: m.on,
      to: hit ? { module: targetModules[hit[0]], effect: hit[1].entry.match === "unknown" ? `${hit[1].target.name} (default)` : hit[1].target.name, on: modules[hit[0]].on } : null,
    });
  }
  return rows;
}

const placedModules = (won, targetModules) => Object.fromEntries([...won].map(([at, w]) => [w.src.module, targetModules[at]]));

/**
 * An effect code the map doesn't know (newer firmware; Q24, developer
 * 2026-12-06 and 2026-12-07, option A): every patch still gets a copy, so
 * the module keeps its place in the chain, holding the target pedal's own
 * default effect for that module (the one in its empty patch), switched off
 * at its defaults. The report says "an effect this app doesn't know", not
 * its code (developer, 2026-12-08: the code doesn't help). Like a stand-in, no CTRL
 * switches it on. Null when the target has no such module (the GP-200's WAH
 * on the GP-50): the caller says it's left out.
 */
function unknownWant(m, k, { pedal, modules, defaults, effects }) {
  const at = modules.indexOf(m.module);
  if (at < 0) return null;
  const to = hex(defaults[at].code);
  const target = effects[to];
  if (!target) throw new Error(`${pedal} default effect ${to} for ${m.module} isn't in the effect map`);
  const fx = { name: UNKNOWN_FX, modules: [m.module], controls: [] };
  const entry = { match: "unknown", off: true, moves: [] };
  return { src: m, entry, to, target, fx, on: m.on, pedalOff: false, offByRule: undefined, onThere: false, natural: true, places: [at] };
}

/**
 * A GP-200 .prst as a GP-50 (or GP-5) .prst. Returns { prst, name, source, notes,
 * placed } (source: the name it had): notes say what was substituted,
 * dropped or limited, in playing order; placed: each source module whose
 * effect went over -> the target module it went to. Throws with the reason
 * if the patch can't be converted.
 */
export const gp200ToGp50 = (prst, map, opts) => fromGp200(prst, map, SMALL["GP-50"], opts);
export const gp200ToGp5 = (prst, map, opts) => fromGp200(prst, map, SMALL["GP-5"], opts);

function fromGp200(prst, map, small, { log = () => {} } = {}) {
  const { kind } = small;
  const effects = small.effects(map);
  const p = readGp200(prst);
  if (p.orderRepaired) log(`GP-200 chain order ${p.orderRepaired} isn't the 11 modules once each; repaired (first use kept, missing ones added)`);
  const notes = noteList();
  const pos = (m) => p.order.indexOf(m.index);
  const name = shortenName(p.name);
  if (name !== p.name.trim()) notes.at(FIRST)(`Name shortened: "${p.name.trim()}" -> "${name}" (the ${kind} takes 10 characters)`);
  const onExp = new Set(p.exp.filter((e) => e.module !== NO_MODULE).map((e) => e.module));
  const empty = small.read(small.empty());
  const wants = [];
  for (const m of p.modules) {
    if (m.module === "VOL") continue; // a volume pedal: neither small pedal has such a module, or a pedal of its own
    const note = notes.at(pos(m));
    const k = hex(m.code);
    const fx = map.gp200[k];
    if (outOfScope(m.code)) { note(`${m.module}: ${fx?.name ?? "a user IR or SnapTone"} left out (NAM/SnapTone and user IRs aren't copied)${m.on ? "" : " (was off)"}`); continue; }
    if (!fx) {
      const w = unknownWant(m, k, { pedal: kind, modules: GP50_MODULES, defaults: empty.modules, effects });
      if (w) wants.push(w);
      else note(`${m.module}: ${UNKNOWN_FX} left out${m.on ? "" : " (was off)"}: the ${kind} has no ${m.module} module`);
      continue;
    }
    const entry = small.fromGp200(map)[k];
    if (!entry) throw new Error(`${m.module}: ${fx.name} (${k}) has no entry in the effect map`);
    if (entry.match === "none") { note(`${m.module}: ${fx.name} left out, the ${kind} has nothing like it${m.on ? "" : " (was off)"}`); continue; }
    if (entry.match === "conflict") throw new Error(`${m.module}: ${fx.name} is marked "conflict" in the effect map (${entry.why}); listen first`);
    const to = entry.inModule?.[m.module]?.to ?? entry.to;
    const target = effects[to];
    if (!target) throw new Error(`${m.module}: ${fx.name} goes to ${to}, which isn't a ${kind} effect`);
    const pedalOff = onExp.has(m.index) && (fx.modules.includes("WAH") || PITCH_FX.test(fx.name));
    // A rule may switch the copy off (G-Phase always; Hammy with no shift): off
    // there. A wah or pitch effect the expression pedal worked is off for
    // that reason first (its Position was the pedal's, so "no shift" would
    // mislead).
    const offByRule = pedalOff ? undefined : ruleOff(entry, fx, m, target);
    wants.push({ src: m, entry, to, target, fx, on: m.on, pedalOff, offByRule, onThere: m.on && entry.match !== "stand-in" && !pedalOff && !offByRule, natural: target.module === m.module, places: [GP50_MODULES.indexOf(target.module)] });
  }
  // The effect the GP-50's pedal is to work, if it isn't the volume. The GP-5 has no pedal.
  const candidates = small.pedal ? pedalCandidates(p) : [];
  const volumeIndex = GP200_MODULES.indexOf("VOL");
  const first = candidates.map((e) => ({ e, w: wants.find((x) => x.src.index === e.module) }))
    .find(({ e, w }) => e.module === volumeIndex || (w && movedKnob(w, e.control)));
  if (first?.w) first.w.pedalTarget = true;
  const { won, lost } = place(wants, pos);
  for (const w of lost) {
    const holder = won.get(w.places[0]);
    notes.at(pos(w.src))(`${w.src.module}: ${w.fx.name} left out${wasState(w, kind)}: the ${kind} has one ${w.target.module} module, taken by ${holder.fx.name} from ${holder.src.module}`);
  }
  // Modules with no source keep the empty patch's effect, off.
  const modules = empty.modules.map((m) => ({ ...m, on: false }));
  for (const [at, w] of won) {
    const note = notes.at(pos(w.src));
    const out = modules[at];
    out.code = Number(w.to) >>> 0;
    const conv = convertEffect(w.src, w.fx, w.entry, { effect: w.target, width: GP50_VALUES, pedal: kind }, note, w.fx.name, w.pedalOff);
    out.values = conv.values;
    out.on = w.on && !w.entry.off && !conv.off;
    // DESIGN.md: a wah or pitch effect worked by the expression pedal is switched off.
    if (out.on && w.pedalOff) {
      out.on = false;
      note(`${w.src.module}: ${w.target.name} switched off: the expression pedal worked it (${small.pedal ? "with no pedal in the GP-50's jack it would sit at one setting" : `the ${kind} has none`})`);
    }
  }
  const order = chainOrder(p.order, won, GP50_DEFAULT_ORDER);
  const last = notes.at(LAST);
  // The GP-50's external pedal works one thing: the first assignment, in the
  // developer's order (pedalCandidates), whose effect is in the GP-50 patch.
  let worked, pedal;
  for (const e of candidates) {
    if (e.module === volumeIndex) { worked = { e }; break; }
    const [at, w] = [...won].find(([, x]) => x.src.index === e.module) ?? [];
    const knob = w && movedKnob(w, e.control);
    if (knob) { worked = { e, at, w, ...knob }; break; }
  }
  const volumeOn = p.exp.find((e) => e.module === volumeIndex);
  if (worked) {
    const min = pedalEnd(worked.e.b), max = pedalEnd(worked.e.a);
    if (!worked.w) pedal = { target: 0, knob: 0, min: 0, max: 100, volMin: min, volMax: max };
    else {
      pedal = { target: GP50_DEFAULT_ORDER.indexOf(worked.at) + 1, knob: worked.to, min, max, volMin: 0, volMax: 100 };
      last(`EXP: the GP-50's pedal setting is ${worked.w.target.name} ${worked.name}${rangeText(min, max)}${volumeOn ? ", not the volume (it drives one thing)" : ""}`);
    }
  }
  // Every GP-200 patch's two assignments (volume, wah) go unsaid when not
  // carried, as does the volume when another line says the pedal left it.
  const usual = (e) => GP200_DEFAULT_EXP[e.id]?.[0] === e.module && GP200_DEFAULT_EXP[e.id]?.[1] === e.control;
  const carried = (e) => worked && e.module === worked.e.module && (!worked.w || e.control === worked.e.control);
  const unsaid = p.exp.filter((e) => e.module !== NO_MODULE && !carried(e) && !usual(e) && !(worked?.w && e.module === volumeIndex));
  for (const m of new Set(unsaid.map((e) => GP200_MODULES[e.module] ?? `module ${e.module}`))) last(`EXP: its assignment to ${m} not carried (${small.pedal ? "the GP-50's pedal drives one thing" : `the ${kind} has no expression pedal`})`);
  // CTRL (DESIGN.md): 1 and 2 only (the GP-50 has two; the GP-5 one), at most 3 modules
  // each: the carried ones highest in the developer's ranking are kept.
  const ctrlMasks = new Array(small.ctrls).fill(0);
  p.ctrlMasks.forEach((raw, n) => {
    if (p.ctrlExtra?.[n]) log(`GP-200 CTRL ${n + 1}: record bytes 5-7 are 0x${p.ctrlExtra[n].toString(16)}, no visible setting in Valeton's editor (developer, 2026-12-08), not carried`);
    if (raw >>> 11) log(`GP-200 CTRL ${n + 1}: bits above the modules set (0x${raw.toString(16)}), meaning unknown, not carried`);
    const mods = GP200_MODULES.map((_, i) => i).filter((i) => (raw >>> i) & 1).sort((a, b) => CTRL_RANK.indexOf(GP200_MODULES[a]) - CTRL_RANK.indexOf(GP200_MODULES[b]));
    if (!mods.length) return;
    if (n >= small.ctrls) { last(`CTRL ${n + 1}: ${mods.map((i) => GP200_MODULES[i]).join(" + ")} not carried: the ${kind} ${small.ctrlText}`); return; }
    const kept = [];
    for (const i of mods) {
      const what = `CTRL ${n + 1}: ${GP200_MODULES[i]}`;
      const hit = [...won].find(([, w]) => w.src.index === i);
      if (!hit) { last(`${what} not carried: that module isn't in the ${kind} patch`); continue; }
      const [at, w] = hit;
      if (w.entry.match === "stand-in") { last(`${what} not carried: its stand-in stays off`); continue; }
      if (w.entry.match === "unknown") { last(`${what} not carried: its effect isn't known, so the module stays off`); continue; }
      // Switched off by a rule: like a stand-in, it stays off, so no CTRL switches it on.
      if (w.offByRule) { last(`${what} not carried: ${w.target.name} stays off (${w.offByRule})`); continue; }
      if (w.on && !modules[at].on) { last(`${what} not carried: ${w.target.name} stays off (the expression pedal worked it)`); continue; }
      if (!kept.includes(at)) {
        if (kept.length === GP50_CTRL_MAX) { last(`${what} not carried: a ${kind} CTRL switches ${GP50_CTRL_MAX} modules at most, and CTRL ${n + 1} has ${kept.map((k) => GP50_MODULES[k]).join(", ")}`); continue; }
        kept.push(at);
      }
      if (GP50_MODULES[at] !== GP200_MODULES[i]) last(`${what} switches the ${kind}'s ${GP50_MODULES[at]} module`);
    }
    ctrlMasks[n] = kept.reduce((m, at) => m | (1 << at), 0);
  });
  const volume = Math.min(100, p.volume);
  if (volume !== p.volume) last(`Patch volume limited ${p.volume} -> ${volume}`);
  const list = notes.sorted();
  log(`Convert GP-200 "${p.name}" -> ${kind} "${name}": ${list.length} note(s); order ${order.map((i) => GP50_MODULES[i]).join(" ")}; on ${modules.filter((m) => m.on).map((m) => m.module).join(" ") || "none"}`);
  return { prst: small.write({ name, volume, tempo: p.tempo, order, modules, ctrlMasks, pedal }), name, source: p.name.trim(), notes: list, placed: placedModules(won, GP50_MODULES), table: moduleTable(p, won, modules, GP50_MODULES, map.gp200) };
}

// ---------------------------------------------------------------- GP-50 or GP-5 -> GP-200

/** A GP-50 (or GP-5) .prst as a GP-200 .prst: { prst, name, source, notes, placed } (as gp200ToGp50), or throws with the reason. */
export const gp50ToGp200 = (prst, map, opts) => toGp200(prst, map, SMALL["GP-50"], opts);
export const gp5ToGp200 = (prst, map, opts) => toGp200(prst, map, SMALL["GP-5"], opts);

function toGp200(prst, map, small, { log = () => {} } = {}) {
  const effects = small.effects(map);
  const p = small.read(prst);
  const notes = noteList();
  const pos = (m) => p.order.indexOf(m.index);
  if (small.kind === "GP-5") settleValues(p.modules, effects, (m) => notes.at(pos(m)));
  const base = readGp200(skeletonBytes());
  const wants = [];
  for (const m of p.modules) {
    const note = notes.at(pos(m));
    const k = hex(m.code);
    const fx = effects[k];
    if (outOfScope(m.code) || m.module === "NAM") { if (m.on) note(`${m.module}: ${fx?.name ?? "a user IR or SnapTone"} left out (NAM/SnapTone and user IRs aren't copied)`); continue; }
    if (!fx) {
      wants.push(unknownWant(m, k, { pedal: "GP-200", modules: GP200_MODULES, defaults: base.modules, effects: map.gp200 }));
      continue;
    }
    const entry = small.toGp200(map)[k];
    if (!entry) throw new Error(`${m.module}: ${fx.name} (${k}) has no entry in the effect map`);
    if (entry.match === "none") { note(`${m.module}: ${fx.name} left out, the GP-200 has nothing like it${m.on ? "" : " (was off)"}`); continue; }
    if (entry.match === "conflict") throw new Error(`${m.module}: ${fx.name} is marked "conflict" in the effect map (${entry.why}); listen first`);
    const to = entry.inModule?.[m.module]?.to ?? entry.to;
    const target = map.gp200[to];
    if (!target) throw new Error(`${m.module}: ${fx.name} goes to ${to}, which isn't a GP-200 effect`);
    const mods = target.modules.filter((x) => GP200_MODULES.includes(x) && x !== "VOL");
    const natural = mods.includes(m.module);
    const places = (natural ? [m.module, ...mods.filter((x) => x !== m.module)] : mods).map((x) => GP200_MODULES.indexOf(x));
    wants.push({ src: m, entry, to, target, fx, on: m.on, onThere: m.on && entry.match !== "stand-in", natural, places });
  }
  const { won, lost } = place(wants, pos);
  for (const w of lost) notes.at(pos(w.src))(`${w.src.module}: ${w.fx.name} left out${wasState(w, "GP-200")}: no free ${w.target.modules.join("/")} module on the GP-200`);
  // Modules with no source keep the skeleton's effect, off; its volume pedal stays as it is.
  const modules = base.modules.map((m) => ({ ...m, on: m.module === "VOL" ? m.on : false }));
  for (const [at, w] of won) {
    const note = notes.at(pos(w.src));
    const out = modules[at];
    out.code = Number(w.to) >>> 0;
    out.values = convertEffect(w.src, w.fx, w.entry, { effect: w.target, width: GP200_VALUES, pedal: "GP-200" }, note, w.fx.name).values;
    out.on = w.on && !w.entry.off;
    if (GP200_MODULES[at] !== w.src.module) note(`${w.src.module}: ${w.target.name} goes in the GP-200's ${GP200_MODULES[at]} module`);
  }
  const order = chainOrder(p.order, won, GP200_DEFAULT_ORDER);
  const last = notes.at(LAST);
  // CTRL 1 and 2 to the GP-200's CTRL 1 and 2, every module (a GP-200 CTRL
  // holds them all); CTRL 3-8 stay the skeleton's (none).
  const ctrlMasks = [...base.ctrlMasks];
  p.ctrlMasks.forEach((mask, n) => {
    for (const m of p.modules.filter((x) => (mask >>> x.index) & 1).sort((a, b) => pos(a) - pos(b))) {
      const what = `CTRL ${n + 1}: ${m.module}`;
      const hit = [...won].find(([, w]) => w.src.index === m.index);
      if (!hit) { last(`${what} not carried: that module isn't in the GP-200 patch`); continue; }
      const [at, w] = hit;
      if (w.entry.match === "stand-in") { last(`${what} not carried: its stand-in stays off`); continue; }
      if (w.entry.match === "unknown") { last(`${what} not carried: its effect isn't known, so the module stays off`); continue; }
      ctrlMasks[n] |= 1 << at;
      if (GP200_MODULES[at] !== m.module) last(`${what} switches the GP-200's ${GP200_MODULES[at]} module`);
    }
  });
  // The pedal: the skeleton's Mode A is the volume and Mode B the wah, as on
  // every new GP-200 patch, starting in A. A GP-50 volume pedal goes to Mode A,
  // anything else to Mode B (developer, 2026-12-13).
  const exp = base.exp.map((e) => ({ ...e }));
  const { target, knob, min, max, volMin, volMax } = p.pedal ?? { target: 0, volMin: exp[MODE_A].b, volMax: exp[MODE_A].a }; // a GP-5: the skeleton's
  if (!target) Object.assign(exp[MODE_A], { a: volMax, b: volMin });
  else {
    const index = GP50_DEFAULT_ORDER[target - 1];
    const what = GP50_MODULES[index] ?? `target ${target}`;
    const [at, w] = [...won].find(([, x]) => x.src.index === index) ?? [];
    const moved = w && movedKnob(w, knob);
    if (!w) last(`EXP: the pedal's ${what} setting not carried: that module isn't in the GP-200 patch`);
    else if (!moved) last(`EXP: the pedal's ${what} setting not carried (only a 0-100 knob both effects have can be)`);
    else {
      const lo = pedalEnd(min), hi = pedalEnd(max);
      Object.assign(exp[MODE_B], { module: at, control: moved.to, a: hi, b: lo });
      last(`EXP: the pedal works ${w.target.name} ${moved.name}${rangeText(lo, hi)} in Mode B; Mode A keeps the volume`);
    }
  }
  const name = p.name.trim();
  const list = notes.sorted();
  log(`Convert ${small.kind} "${p.name}" -> GP-200 "${name}": ${list.length} note(s); order ${order.map((i) => GP200_MODULES[i]).join(" ")}; on ${modules.filter((m) => m.on).map((m) => m.module).join(" ") || "none"}`);
  return { prst: writeGp200({ name, tempo: p.tempo, volume: p.volume, order, modules, ctrlMasks, exp }), name, source: p.name.trim(), notes: list, placed: placedModules(won, GP200_MODULES), table: moduleTable(p, won, modules, GP200_MODULES, effects) };
}

// ---------------------------------------------------------------- GP-50 <-> GP-5

/**
 * A patch of one small pedal as the other's: { prst, name, source, notes,
 * placed, table } (as gp200ToGp50), or throws with the reason. Both have the
 * same modules, so every effect stays in its module and the chain is as it was.
 */
export const gp50ToGp5 = (prst, map, opts) => betweenSmall(prst, map, SMALL["GP-50"], SMALL["GP-5"], opts);
export const gp5ToGp50 = (prst, map, opts) => betweenSmall(prst, map, SMALL["GP-5"], SMALL["GP-50"], opts);

function betweenSmall(prst, map, from, to, { log = () => {} } = {}) {
  const p = from.read(prst);
  const notes = noteList();
  const pos = (m) => p.order.indexOf(m.index);
  const srcEffects = from.effects(map), effects = to.effects(map), entries = from.to(map);
  if (from.kind === "GP-5") settleValues(p.modules, srcEffects, (m) => notes.at(pos(m)));
  const empty = to.read(to.empty());
  const modules = empty.modules.map((m) => ({ ...m, on: false }));
  const pedalModule = p.pedal?.target ? GP50_DEFAULT_ORDER[p.pedal.target - 1] : null;
  const won = new Map();
  for (const m of p.modules) {
    const note = notes.at(pos(m));
    const k = hex(m.code);
    const fx = srcEffects[k];
    if (outOfScope(m.code) || m.module === "NAM") { if (m.on) note(`${m.module}: ${fx?.name ?? "a user IR or SnapTone"} left out (NAM/SnapTone and user IRs aren't copied)`); continue; }
    const at = m.index;
    let w;
    if (!fx) w = unknownWant(m, k, { pedal: to.kind, modules: GP50_MODULES, defaults: empty.modules, effects });
    else {
      const entry = entries[k];
      const target = effects[entry?.to];
      if (target?.module !== m.module) throw new Error(`${m.module}: ${fx.name} (${k}) has no ${to.kind} effect for that module in the effect map`);
      // As for a copy from the GP-200 (rule 5.2), when the pedal doesn't go with it.
      const pedalOff = !to.pedal && at === pedalModule && (/wah/i.test(fx.name) || PITCH_FX.test(fx.name));
      w = { src: m, entry, to: entry.to, target, fx, on: m.on, pedalOff };
    }
    won.set(at, w);
    const out = modules[at];
    out.code = Number(w.to) >>> 0;
    const conv = convertEffect(m, w.fx, w.entry, { effect: w.target, width: GP50_VALUES, pedal: to.kind }, note, w.fx.name, w.pedalOff);
    out.values = conv.values;
    out.on = m.on && !w.entry.off && !conv.off && !w.pedalOff;
    if (m.on && w.pedalOff) note(`${m.module}: ${w.target.name} switched off: the expression pedal worked it (the ${to.kind} has none)`);
  }
  const last = notes.at(LAST);
  const ctrlMasks = new Array(to.ctrls).fill(0);
  p.ctrlMasks.forEach((mask, n) => {
    const mods = p.modules.filter((m) => (mask >>> m.index) & 1).sort((a, b) => pos(a) - pos(b));
    if (!mods.length) return;
    if (n >= to.ctrls) { last(`CTRL ${n + 1}: ${mods.map((m) => m.module).join(" + ")} not carried: the ${to.kind} ${to.ctrlText}`); return; }
    for (const m of mods) {
      const w = won.get(m.index);
      const why = !w ? `that module isn't in the ${to.kind} patch` : w.entry.match === "stand-in" ? "its stand-in stays off"
        : w.entry.match === "unknown" ? "its effect isn't known, so the module stays off"
        : w.pedalOff ? `${w.target.name} stays off (the expression pedal worked it)` : null;
      if (why) last(`CTRL ${n + 1}: ${m.module} not carried: ${why}`);
      else ctrlMasks[n] |= 1 << m.index;
    }
  });
  const pedalText = p.pedal && !to.pedal ? pedalSettingText(prst, map) : null;
  // The volume over its whole range is what every patch has: not worth saying.
  if (pedalText && pedalText !== "volume, 0 to 100") last(`EXP: the pedal's setting (${pedalText}) not carried: the ${to.kind} has no expression pedal`);
  const name = shortenName(p.name);
  if (name !== p.name.trim()) notes.at(FIRST)(`Name shortened: "${p.name.trim()}" -> "${name}" (the ${to.kind} takes 10 characters)`);
  const volume = Math.min(100, p.volume);
  if (volume !== p.volume) last(`Patch volume limited ${p.volume} -> ${volume}`);
  const list = notes.sorted();
  log(`Convert ${from.kind} "${p.name}" -> ${to.kind} "${name}": ${list.length} note(s); order ${p.order.map((i) => GP50_MODULES[i]).join(" ")}; on ${modules.filter((m) => m.on).map((m) => m.module).join(" ") || "none"}`);
  return { prst: to.write({ name, volume, tempo: p.tempo, order: p.order, modules, ctrlMasks }), name, source: p.name.trim(), notes: list, placed: placedModules(won, GP50_MODULES), table: moduleTable(p, won, modules, GP50_MODULES, srcEffects) };
}
