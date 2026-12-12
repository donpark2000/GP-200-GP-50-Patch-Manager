// A write cut off because its pedal was unplugged (developer, 2026-12-11,
// journal "Real-pedal checks"): it stops at once, says how many patches were
// verified and which one wasn't confirmed, and nothing goes to the other
// pedal. Both directions, with both fake pedals connected.
//
// "Unplugged" here is what the app sees: the pedal stops answering, and a
// moment later the port event closes the connection (app.js dropPedal). The
// timeouts are a minute long, so a write that waits any of them out fails the
// test's own time limit.

import assert from "node:assert/strict";
import { test } from "node:test";
import { FakeGp50 } from "../gp50/fake-gp50.js";
import { assertReadOnly, BODY_LEN, buildPrst } from "../src/core/gp50/protocol.js";
import { Logger } from "../src/core/log.js";
import { KINDS, openPedal } from "../src/core/pedals.js";
import { exportPrst } from "../src/core/prst.js";
import { skeletonBytes } from "../src/core/skeleton.js";
import { baseDump, dumpWithName } from "./helpers/fixtures.js";
import { FakePedal } from "./helpers/fake-pedal.js";

const MINUTE = 60_000;
const LIMIT = { timeout: 5000 };
const NAMES = ["One", "Two", "Three", "Four", "Five"];

/** Connect both, as the app has before any write; then count from nothing. */
async function connected(...pedals) {
  for (const p of pedals) {
    await p.ped.connect();
    p.w.sent = 0;
  }
}

/** Count what a fake pedal is sent, and let the test unplug it. */
function wire(fake, ped) {
  const w = { sent: 0, gone: false, afterClose: 0, closed: false, unplugWhen: null };
  const send = fake.output.send.bind(fake.output);
  const close = () => {
    w.closed = true;
    ped().close();
  };
  w.unplug = close;
  fake.output.send = (data) => {
    w.sent++;
    if (w.closed) w.afterClose++;
    if (!w.gone && w.unplugWhen?.(data)) {
      w.gone = true;
      setImmediate(close);
    }
    if (!w.gone && !w.closed) send(data);
  };
  return w;
}

function gp200(timing = {}) {
  const fake = new FakePedal({ defaultDump: baseDump() });
  let ped;
  const w = wire(fake, () => ped);
  const log = new Logger();
  ped = openPedal("GP-200", {
    input: fake.input, output: fake.output, log,
    deviceOptions: { timeoutMs: MINUTE, timing: { chunkGapMs: 0, settleMs: 0, presetChangeMs: 0, betweenSlotsMs: 0, ...timing } },
  });
  const files = NAMES.map((n, i) => ({ name: `0${i}_${n}.prst`, data: exportPrst(dumpWithName(n), skeletonBytes()) }));
  const items = KINDS["GP-200"].planRestore(files, 240).items;
  return { fake, ped, log, w, items };
}

function gp50() {
  const fake = new FakeGp50({ writable: true, later: setImmediate });
  let ped;
  const w = wire(fake, () => ped);
  const log = new Logger();
  ped = openPedal("GP-50", {
    input: fake.input, output: fake.output, log,
    deviceOptions: { timeoutMs: MINUTE, settleMs: 0, quietMs: MINUTE, ackTimeoutMs: MINUTE, frameGapMs: 0, writeSettleMs: 0 },
  });
  const files = NAMES.map((n, i) => ({ name: `0${i}_${n}.prst`, data: buildPrst(n, Array.from({ length: BODY_LEN }, (_, j) => (j + i) & 0xff)) }));
  const items = KINDS["GP-50"].planRestore(files, 60).items;
  return { fake, ped, log, w, items };
}

const isGp200ReadBack = (d) => d[8] === 0x11 && d[9] === 0x10;
const isGp50Write = (d) => {
  try {
    assertReadOnly(Array.from(d));
    return false;
  } catch {
    return true;
  }
};
const labels = (rs) => rs.map((r) => r.label);

for (const [pacing, timing] of [
  ["fast", { readBackTimeoutMs: MINUTE, readBackRetryMs: 25, readBackLimitMs: MINUTE }],
  ["the CLI's", { settleMs: 20, presetChangeMs: 5 }],
]) {
  test(`GP-200 unplugged in the third patch (${pacing} pacing): stops there, the GP-50 gets nothing`, LIMIT, async () => {
    const a = gp200(timing);
    const b = gp50();
    await connected(a, b);
    let writes = 0;
    a.w.unplugWhen = (d) => isGp200ReadBack(d) && ++writes === 3;
    const out = await a.ped.write(a.items, { confirmed: true });
    assert.deepEqual(labels(out.results), labels(a.items).slice(0, 2), "two patches verified");
    assert.ok(out.results.every((r) => r.ok));
    assert.deepEqual(out.failed, []);
    assert.equal(out.unconfirmed?.label, a.items[2].label, "the third isn't confirmed");
    assert.equal(out.stopped, "the connection was closed");
    assert.equal(a.w.afterClose, 0, "nothing more sent to the unplugged pedal");
    assert.equal(a.fake.writes.size, 3, "patches 4 and 5 never sent");
    assert.equal(b.w.sent, 0, "nothing sent to the GP-50");
  });
}

test("GP-50 unplugged in the third patch: stops at once, the GP-200 gets nothing", LIMIT, async () => {
  const a = gp200();
  const b = gp50();
  await connected(a, b);
  b.w.unplugWhen = (d) => b.fake.stored.length === 2 && isGp50Write(d);
  const out = await b.ped.write(b.items, { confirmed: true });
  assert.deepEqual(labels(out.results), ["60", "61"]);
  assert.ok(out.results.every((r) => r.ok));
  assert.deepEqual(out.failed, []);
  assert.equal(out.unconfirmed?.label, "62");
  assert.equal(out.stopped, "the connection was closed");
  assert.equal(b.w.afterClose, 0, "nothing more sent to the unplugged pedal");
  assert.equal(a.w.sent, 0, "nothing sent to the GP-200");
});

for (const [kind, make, other] of [["GP-200", gp200, gp50], ["GP-50", gp50, gp200]]) {
  test(`${kind} unplugged between patches: none is unconfirmed, the rest are not written`, LIMIT, async () => {
    const a = make();
    const b = other();
    await connected(a, b);
    const out = await a.ped.write(a.items, { confirmed: true, onProgress: ({ done }) => done === 2 && a.w.unplug() });
    assert.deepEqual(labels(out.results), labels(a.items).slice(0, 2));
    assert.ok(out.results.every((r) => r.ok));
    assert.equal(out.unconfirmed, null);
    assert.equal(out.stopped, "the connection was closed");
    assert.equal(a.w.afterClose, 0);
    assert.equal(b.w.sent, 0);
  });

  test(`${kind}: a write that isn't cut reports nothing unconfirmed`, LIMIT, async () => {
    const a = make();
    await a.ped.connect();
    const out = await a.ped.write(a.items.slice(0, 2), { confirmed: true });
    assert.equal(out.results.length, 2);
    assert.equal(out.unconfirmed, null);
    assert.equal(out.stopped, null);
  });

  test(`${kind} unplugged while its names are read: the read fails at once`, LIMIT, async () => {
    const a = make();
    a.w.unplugWhen = () => true;
    await assert.rejects(a.ped.readNames(), /the connection was closed/);
    assert.equal(a.w.afterClose, 0);
  });
}

// Found in the browser while fixing the above: unplugging the GP-50 with its
// confirmation open sent its plan to the GP-200. Whatever the app does, a
// pedal never takes the other's patches (decided by content).
for (const [kind, make, other] of [["GP-200", gp200, gp50], ["GP-50", gp50, gp200]]) {
  test(`${kind} refuses a write of the other pedal's patches: nothing is sent`, LIMIT, async () => {
    const a = make();
    await connected(a);
    await assert.rejects(a.ped.write(other().items, { confirmed: true }), /GP-200|GP-50/);
    assert.equal(a.w.sent, 0);
  });
}
