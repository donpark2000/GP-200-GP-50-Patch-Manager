// The GP-50 patch write and its safety gate. Used by the write test
// (write.html) and the command-line runner (cli/); the read-only page doesn't
// load it (tests/gp50-write.test.js). The page and the runner may write any
// slot, 0-99 (developer, 2026-11-25); the page only after confirmation.
//
// Message (facts from drewmerc302/valeton-gp50, MIT, (c) 2026 Andrew
// Mercurio; a real Suite write is the test fixture):
//   payload = [0x11, 0x4f, slot, 0, 0, 0] + the .prst from 0x19 (name, body)
//   in 29 frames of up to 19 bytes, each acknowledged by 14 08 00
// The GP-5's is the same in 26 frames, its patch being shorter (journal
// 2026-12-26, others' evidence; not yet tried by us on a real one).

import { crc8, diffOffsets, frameToWire, GP50_FORMAT, NAME_COUNT, parseFrame, toHex } from "./protocol.js";

export const KIND_WRITE = 0x11;
export const WRITE_PATCH = 0x4f;
/** What may be written: every patch (the 55-99 limit was dropped, developer 2026-11-25). */
export const ALL_PATCHES = Object.freeze({ first: 0, last: NAME_COUNT - 1 });
export const ACK = Object.freeze([0x14, 0x08, 0x00]);
/** The answer to the last frame when the pedal didn't store the patch (seen when a read came mid-write; journal 2026-11-22). */
export const REFUSAL = Object.freeze([0x14, 0x08, 0x01]);

const NAME_OFF = 0x19;
const FRAME_LEN = 19;
/** Frames in one patch's write. */
export const frameCount = (fmt = GP50_FORMAT) => Math.ceil((6 + fmt.prstLen - NAME_OFF) / FRAME_LEN);
export const FRAME_COUNT = frameCount();

export const mayWrite = (slot, { first, last } = ALL_PATCHES) =>
  Number.isInteger(slot) && slot >= 0 && slot < NAME_COUNT && slot >= first && slot <= last;

function assertWritable(slot, range = ALL_PATCHES) {
  if (!mayWrite(slot, range)) throw new Error(`Refused: slot ${slot} isn't one of ${range.first}-${range.last}, the only slots this may write`);
}

/** Throws unless `prst` is a complete, undamaged patch file of the format's pedal. */
export function assertPrst(prst, fmt = GP50_FORMAT) {
  const { kind, prstLen } = fmt;
  if (prst.length !== prstLen) throw new Error(`Not a ${kind} patch: ${prst.length} bytes, expected ${prstLen}`);
  if (String.fromCharCode(...prst.slice(0, kind.length + 1)) !== `${kind}\0`) throw new Error(`Not a ${kind} patch: it starts ${toHex(prst.slice(0, 6))}`);
  if (Array.from(prst.slice(0x15, 0x19)).some((b) => b !== 0xff)) throw new Error(`Not a ${kind} patch as exported: no ff ff ff ff at 0x15`);
  const want = crc8(prst.slice(0x15));
  if (prst[0x14] !== want) throw new Error(`Damaged patch: CRC 0x${toHex([prst[0x14]])}, computed 0x${toHex([want])}`);
}

const writePayload = (slot, prst) => [KIND_WRITE, WRITE_PATCH, slot, 0, 0, 0, ...prst.slice(NAME_OFF)];
const framePayload = (payload, i) => payload.slice(i * FRAME_LEN, (i + 1) * FRAME_LEN);

/** The write as Suite sends it, for any slot. The gate decides which slots may be sent. */
export function encodePatchWrite(slot, prst, fmt = GP50_FORMAT) {
  assertPrst(prst, fmt);
  const payload = writePayload(slot, prst);
  const total = frameCount(fmt);
  return Array.from({ length: total }, (_, i) => frameToWire(total, i, framePayload(payload, i)));
}

export function buildPatchWrite(slot, prst, range, fmt = GP50_FORMAT) {
  assertWritable(slot, range);
  return encodePatchWrite(slot, prst, fmt);
}

/**
 * The safety gate: made for writing one patch to one slot, it passes each of
 * that write's frames once, in order, and nothing else. After refusing
 * anything it passes nothing more.
 */
export class WriteGate {
  constructor(slot, prst, range, fmt = GP50_FORMAT) {
    assertWritable(slot, range);
    assertPrst(prst, fmt);
    this.slot = slot;
    this.total = frameCount(fmt);
    this.payload = writePayload(slot, prst);
    this.next = 0;
    this.closed = false;
  }

  check(msg) {
    const problem = this._problem(msg);
    if (problem) {
      this.closed = true;
      throw new Error(`Refused to send (${problem}): ${toHex(msg)}`);
    }
    this.next++;
  }

  _problem(msg) {
    if (this.closed) return "this write was already refused";
    if (this.next >= this.total) return "this write is already complete";
    const f = parseFrame(msg);
    if (!f.ok) return f.problem;
    if (f.total !== this.total || f.index !== this.next) return `frame ${f.index} of ${f.total}, expected ${this.next} of ${this.total}`;
    if (diffOffsets(framePayload(this.payload, f.index), f.payload).length) return `not this patch for slot ${this.slot}`;
    return null;
  }
}
