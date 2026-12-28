// Read-only GP-50 and GP-5 reader over a Web MIDI input/output pair (or the fake
// pedal). One request at a time, with a quiet gap after each: other projects
// report that the pedal locks up if requests outrun it.

import {
  assertReadOnly, buildRead, buildSlotRead, decodeNames, decodeSettings, decodeSlot, decodeSlotPatch, GP50_FORMAT, KIND_READ,
  parseFrame, READ_SLOT_PATCH, READS, ReplyAssembler, toHex,
} from "./protocol.js";

export const READ_TIMEOUT_MS = 2500;
/** 50 ms: about 1,000 reads and 400 writes over Windows MIDI with no lock-up or stray reply (journal 2026-11-23 "GP-50 speed"; was 200). */
export const SETTLE_MS = 50;
/** After a failed read, wait until the pedal has sent nothing for this long. */
export const QUIET_MS = 1000;

/** "GP-50", "GP-50 MIDI 1"; never GP-5, GP-500 or GP-200. */
export const isGp50Name = (name) => /GP-50(?!\d)/i.test(name ?? "");

/**
 * "GP-5", "Valeton GP-5 Subdevice"; never GP-50, GP-500 or "XGP-5". No GP-5's
 * port names have been seen by us; the port picker covers one this misses.
 */
export const isGp5Name = (name) => /(?<![a-z0-9])GP-5(?![a-z0-9])/i.test(name ?? "");

const sleep = (ms) => (ms ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve());

export class Gp50Reader {
  constructor(input, output, log, { timeoutMs = READ_TIMEOUT_MS, settleMs = SETTLE_MS, quietMs = QUIET_MS, format = GP50_FORMAT } = {}) {
    Object.assign(this, { input, output, log, timeoutMs, settleMs, quietMs, format });
    this.lastRx = 0;
    this.pending = null; // the read in progress: {fn, frame(parsedFrame)}
    this.queue = Promise.resolve();
    this.closed = false;
    input.onmidimessage = (e) => this._onMessage(Array.from(e.data));
  }

  /** Once closed, the read in progress and every later one fails at once. */
  close() {
    this.closed = true;
    this.input.onmidimessage = null;
    this.pending?.fail(new Error("the connection was closed"));
  }

  async readSettings() { return decodeSettings(await this._read("settings")); }
  async readNames() {
    return decodeNames(await this._read("names"), this.format.namesInOrder ? null : (odd) => this.log.warn(
      `Name list: ${odd.length} number(s) that aren't the name's place in the list, taken by place: ` +
      odd.map((o) => `${o.place} says ${o.says}`).join(", ")));
  }
  async readSlot() { return decodeSlot(await this._read("slot")); }

  async readPatchBody() {
    const body = await this._read("patch");
    if (body.length !== this.format.bodyLen) throw new Error(`Patch is ${body.length} bytes, expected ${this.format.bodyLen}`);
    return body;
  }

  /** Any slot, without selecting it. */
  async readSlotPatch(slot) {
    const msg = buildSlotRead(slot);
    return decodeSlotPatch(await this._queued(() => this._exchange(`slot ${slot}'s patch`, READ_SLOT_PATCH, msg)), this.format);
  }

  _read(what) {
    return this._queued(() => this._exchange(what, READS[what], buildRead(READS[what])));
  }

  _queued(exchange) {
    const run = this.queue.then(exchange);
    this.queue = run.then(() => sleep(this.settleMs), () => this._untilQuiet());
    return run;
  }

  // A slot's reply doesn't say which slot it is. If the rest of a failed
  // reply came in late it could pass for the next slot's, so let it finish.
  async _untilQuiet() {
    const since = performance.now();
    while (!this.closed) {
      const wait = Math.max(this.lastRx, since) + this.quietMs - performance.now();
      if (wait <= 0) return;
      await sleep(wait);
    }
  }

  _exchange(what, fn, msg) {
    const t0 = performance.now();
    return new Promise((resolve, reject) => {
      const asm = new ReplyAssembler(fn);
      const done = (settle, value) => {
        clearTimeout(timer);
        this.pending = null;
        settle(value);
      };
      const timer = setTimeout(() => {
        const got = asm.total === null
          ? "no reply at all"
          : `got ${asm.total - asm.missing().length} of ${asm.total} frames, missing ${asm.missing().join(", ")}`;
        done(reject, new Error(`Reading ${what}: ${got} within ${this.timeoutMs} ms`));
      }, this.timeoutMs);
      this.pending = {
        fn,
        total: () => asm.total, // null until its first frame
        fail: (err) => done(reject, err),
        frame: (f) => {
          try {
            const data = asm.push(f);
            if (!data) return;
            this.log.info(`Read ${what}: ${data.length} bytes in ${asm.total} frames, ${Math.round(performance.now() - t0)} ms`);
            done(resolve, data);
          } catch (err) {
            done(reject, new Error(`Reading ${what}: ${err.message}`));
          }
        },
      };
      try {
        this.log.debug(`TX ${toHex(msg)}`);
        if (this.closed) throw new Error("the connection was closed");
        assertReadOnly(msg);
        this.output.send(msg);
      } catch (err) {
        done(reject, err);
      }
    });
  }

  _onMessage(msg) {
    this.lastRx = performance.now();
    this.log.debug(`RX ${toHex(msg)}`);
    const f = parseFrame(msg);
    if (!f.ok) {
      this.log.warn(`Unrecognised message (${f.problem}): ${toHex(msg.slice(0, 24))}${msg.length > 24 ? " ..." : ""}`);
      return;
    }
    if (!this.pending) {
      this.log.info(`The pedal sent this unasked: ${toHex(f.payload)}`);
      return;
    }
    // Something else can arrive mid-read (a knob turned on the pedal): log it
    // and keep waiting.
    if (f.index === 0 && (f.payload[0] !== KIND_READ || f.payload[1] !== this.pending.fn)) {
      this.log.info(`The pedal sent this during a read: ${toHex(f.payload)}`);
      return;
    }
    // Replies aren't addressed: every program with the port open gets them, and
    // another's can still be arriving when ours starts (Valeton Suite asks for
    // the name list after a write; DEV_JOURNAL.md 2026-12-13). Only a first
    // frame says what it answers, so a later one counts only after ours, with
    // the same total.
    if (f.index > 0 && f.total !== this.pending.total()) {
      this.log.debug("A frame of another reply, ignored");
      return;
    }
    this.pending.frame(f);
  }
}
