// Sorting MIDI ports into pedals: both pedals at once, one, none, unclear.

import assert from "node:assert/strict";
import { test } from "node:test";
import { gp200Variant } from "../src/core/device.js";
import { findPedals, pedalOfPort, pedalOfPortName, pickPedal, PEDAL_KINDS } from "../src/core/pedals.js";

const port = (id, name) => ({ id, name });

test("pedalOfPortName: each pedal's own rule, real names included", () => {
  for (const n of ["GP-200", "Valeton GP-200 Subdevice", "gp200 MIDI 1"]) assert.equal(pedalOfPortName(n), "GP-200", n);
  for (const n of ["GP-50", "Valeton GP-50 Subdevice", "GP-50 MIDI 1"]) assert.equal(pedalOfPortName(n), "GP-50", n);
  for (const n of ["GP-5", "GP-500", "GP-100", "Microsoft GS Wavetable Synth", "", undefined]) {
    assert.equal(pedalOfPortName(n), null, String(n));
  }
  assert.equal(pedalOfPortName("GP-50 and GP-200"), null, "a name that fits both rules is neither");
});

test("pedalOfPortName: a GP-200LT or GP-200JR is taken for a GP-200 (developer, 2026-12-09; was left out 2026-12-08), other pedals aren't", () => {
  for (const n of ["GP 200", "Valeton GP-200 MIDI 2", "GP-200 Subdevice LTE", "GP-200LT", "Valeton GP-200JR Subdevice", "GP-200 LT", "GP-200 JR MIDI 1", "gp-200lt"]) {
    assert.equal(pedalOfPortName(n), "GP-200", n);
  }
  for (const n of ["GP-2000", "GP-100 200", "GP-200LTX", "GP-150", "GP-5"]) assert.equal(pedalOfPortName(n), null, n);
  assert.equal(gp200Variant("Valeton GP-200JR Subdevice"), "JR");
  assert.equal(gp200Variant("GP-200 LT"), "LT");
  assert.equal(gp200Variant("GP-200"), null);
  assert.equal(gp200Variant("GP-200 Subdevice LTE"), null);
  const { found, lines } = findPedals([port("i1", "GP-200LT")], [port("o1", "GP-200LT")]);
  assert.deepEqual(Object.keys(found), ["GP-200"], "a GP-200LT alone is found as the GP-200");
  assert.ok(lines.some((l) => l === 'MIDI input "GP-200LT": GP-200'), "the log says so");
});

test("findPedals: both pedals plugged in give two pairs (ports as seen 2026-11-23)", () => {
  const ins = [port("i1", "GP-50"), port("i2", "Valeton GP-200 Subdevice")];
  const outs = [port("o0", ""), port("o1", "GP-50"), port("o2", "Valeton GP-200 Subdevice")];
  const { found, unclear, lines } = findPedals(ins, outs);
  assert.deepEqual(Object.keys(found).sort(), ["GP-200", "GP-50"]);
  assert.equal(found["GP-200"].input.id, "i2");
  assert.equal(found["GP-200"].output.id, "o2");
  assert.equal(found["GP-50"].input.id, "i1");
  assert.equal(found["GP-50"].output.id, "o1");
  assert.deepEqual(unclear, {});
  assert.equal(lines.length, 6, "one line per port, plus the summary");
  assert.match(lines.at(-1), /Pedals found: GP-200, GP-50$/);
  assert.match(lines[2], /output "": not a pedal/);
});

test("findPedals: one pedal, or none", () => {
  const one = findPedals([port("a", "GP-200")], [port("b", "GP-200")]);
  assert.deepEqual(Object.keys(one.found), ["GP-200"]);
  const none = findPedals([port("a", "Synth")], []);
  assert.deepEqual(none.found, {});
  assert.deepEqual(none.unclear, {});
  assert.match(none.lines.at(-1), /Pedals found: none$/);
});

test("findPedals: two ports of one kind, or an input with no output, is unclear, not guessed", () => {
  const two = findPedals([port("a", "GP-50"), port("b", "GP-50 MIDI 2")], [port("c", "GP-50"), port("d", "GP-200")]);
  assert.equal(two.found["GP-50"], undefined);
  assert.match(two.unclear["GP-50"], /2 input and 1 output/);
  assert.match(two.unclear["GP-200"], /0 input and 1 output/);
  assert.match(two.lines.at(-1), /GP-50 unclear/);
});

test("pedalOfPort: which connected pedal a port belongs to", () => {
  const connected = {
    "GP-200": { input: { id: "i2" }, output: { id: "o2" } },
    "GP-50": null,
  };
  assert.equal(pedalOfPort(connected, { id: "o2" }), "GP-200");
  assert.equal(pedalOfPort(connected, { id: "i2" }), "GP-200");
  assert.equal(pedalOfPort(connected, { id: "i1" }), null, "a port of a pedal not connected");
});

test("pickPedal: a pick wins; connecting a second pedal keeps the one worked on; the one left takes over", () => {
  assert.equal(pickPedal(null, ["GP-50"]), "GP-50", "the first pedal connected is worked on");
  assert.equal(pickPedal("GP-50", ["GP-200", "GP-50"]), "GP-50", "a second pedal connected doesn't change it (developer, 2026-12-07)");
  assert.equal(pickPedal("GP-200", ["GP-200", "GP-50"]), "GP-200");
  assert.equal(pickPedal("GP-50", ["GP-200", "GP-50"], "GP-200"), "GP-200", "picked by a click");
  assert.equal(pickPedal("GP-50", ["GP-50"], "GP-200"), "GP-50", "a pedal not connected can't be picked");
  assert.equal(pickPedal("GP-50", ["GP-200"]), "GP-200", "the one worked on went: the one left");
  assert.equal(pickPedal("GP-200", []), null);
});
