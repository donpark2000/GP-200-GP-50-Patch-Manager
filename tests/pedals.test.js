// Sorting MIDI ports into pedals: both pedals at once, one, none, unclear.

import assert from "node:assert/strict";
import { test } from "node:test";
import { gp200Variant } from "../src/core/device.js";
import { findPedals, pedalOfPort, pedalOfPortName, pickPedal, PEDAL_KINDS, portsSeen, unsupportedPedal } from "../src/core/pedals.js";

const port = (id, name) => ({ id, name });

test("pedalOfPortName: each pedal's own rule, real names included", () => {
  for (const n of ["GP-200", "Valeton GP-200 Subdevice", "gp200 MIDI 1"]) assert.equal(pedalOfPortName(n), "GP-200", n);
  for (const n of ["GP-50", "Valeton GP-50 Subdevice", "GP-50 MIDI 1"]) assert.equal(pedalOfPortName(n), "GP-50", n);
  for (const n of ["GP-5", "Valeton GP-5 Subdevice", "gp-5 MIDI 1"]) assert.equal(pedalOfPortName(n), "GP-5", n);
  for (const n of ["GP-500", "XGP-5", "GP-5X", "GP-100", "Microsoft GS Wavetable Synth", "", undefined]) {
    assert.equal(pedalOfPortName(n), null, String(n));
  }
  assert.equal(pedalOfPortName("GP-50 and GP-200"), null, "a name that fits both rules is neither");
  assert.equal(pedalOfPortName("GP-50 and GP-5"), null);
});

test("pedalOfPortName: a GP-200LT or GP-200JR is taken for a GP-200 (developer, 2026-12-09; was left out 2026-12-08), other pedals aren't", () => {
  for (const n of ["GP 200", "Valeton GP-200 MIDI 2", "GP-200 Subdevice LTE", "GP-200LT", "Valeton GP-200JR Subdevice", "GP-200 LT", "GP-200 JR MIDI 1", "gp-200lt"]) {
    assert.equal(pedalOfPortName(n), "GP-200", n);
  }
  for (const n of ["GP-2000", "GP-100 200", "GP-200LTX", "GP-150"]) assert.equal(pedalOfPortName(n), null, n);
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

test("findPedals: a GP-5 beside a GP-50 and a GP-200 is a pair of its own, never the GP-50's", () => {
  const ports = (t) => [port(`${t}1`, "Valeton GP-50 Subdevice"), port(`${t}2`, "Valeton GP-5 Subdevice"), port(`${t}3`, "GP-200")];
  const r = findPedals(ports("i"), ports("o"));
  assert.deepEqual(Object.entries(r.found).map(([k, p]) => [k, p.input.id, p.output.id]), [["GP-200", "i3", "o3"], ["GP-50", "i1", "o1"], ["GP-5", "i2", "o2"]]);
  assert.deepEqual([r.unclear, r.unsupported], [{}, []]);
  assert.match(r.lines.at(-1), /Pedals found: GP-200, GP-50, GP-5$/);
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

test("unsupportedPedal: another GP pedal is named by its number; a supported pedal's odd name and other devices aren't", () => {
  for (const [n, want] of [["Valeton GP-150 Subdevice", "GP-150"], ["GP-180", "GP-180"], ["gp 100 MIDI 1", "GP-100"], ["GP-2000", "GP-2000"], ["GP-500", "GP-500"]]) {
    assert.equal(unsupportedPedal(n), want, n);
  }
  for (const n of ["GP-200", "GP-200LT", "GP-50 MIDI 2", "Valeton GP-5 Subdevice", "GP-5X", "GP-200LTX", "GP-50 and GP-200", "Microsoft GS Wavetable Synth", "XGP-5", "", undefined]) {
    assert.equal(unsupportedPedal(n), null, String(n));
  }
});

test("findPedals: ports left over can be picked by hand, never a found pedal's or an unsupported one's", () => {
  const ports = (t) => [port(`${t}1`, "GP-200"), port(`${t}2`, "GP-150"), port(`${t}3`, "USB MIDI Device"), port(`${t}4`, "GP-50"), port(`${t}5`, "GP-50 MIDI 2")];
  const r = findPedals(ports("i"), ports("o"));
  assert.deepEqual(Object.keys(r.found), ["GP-200"]);
  assert.deepEqual(r.unsupported, ["GP-150"]);
  assert.deepEqual(r.pickable.inputs.map((p) => p.id).sort(), ["i3", "i4", "i5"]);
  assert.deepEqual(r.pickable.outputs.map((p) => p.id).sort(), ["o3", "o4", "o5"]);
  assert.ok(r.lines.includes('MIDI input "GP-150": GP-150, which this app doesn\'t work with'), "the log says so");
  assert.match(r.lines.at(-1), /; not supported: GP-150$/);
});

test("only a scan shows a pedal; unplugging removes it at once (developer, 2026-12-28)", () => {
  const gp50 = [port("i1", "GP-50"), port("o1", "GP-50")];
  const gp200 = [port("i2", "GP-200"), port("o2", "GP-200")];
  const split = (...pedals) => [pedals.map((p) => p[0]), pedals.map((p) => p[1])];
  const shown = (seen) => Object.keys(findPedals(seen.inputs, seen.outputs).found);
  let seen = portsSeen(null, ...split(gp50));
  assert.deepEqual(shown(seen), ["GP-50"], "a scan takes every port");
  seen = portsSeen(seen, ...split(gp50, gp200));
  assert.deepEqual(shown(seen), ["GP-50"], "another plugged in: not shown yet");
  seen = portsSeen(seen, ...split(gp200));
  assert.deepEqual(shown(seen), [], "the one shown unplugged: gone");
  seen = portsSeen(seen, ...split(gp50, gp200));
  assert.deepEqual(shown(seen), [], "plugged in again, with the same port ids: still waits");
  seen = portsSeen(null, ...split(gp50, gp200));
  assert.deepEqual(shown(seen), ["GP-200", "GP-50"], "the next scan shows both");
  // An input and an output may share an id: each is matched with its own type.
  seen = portsSeen({ inputs: [port("x", "GP-50")], outputs: [] }, [port("x", "GP-50")], [port("x", "GP-50")]);
  assert.deepEqual([seen.inputs.length, seen.outputs.length], [1, 0]);
});

test("findPedals: a pair picked by hand or connected stays that pedal's while its ports are there", () => {
  const ins = [port("i1", "USB MIDI Device"), port("i2", "GP-50")];
  const outs = [port("o1", "USB MIDI Device"), port("o2", "GP-50")];
  const pair = { input: ins[0], output: outs[0] };
  const r = findPedals(ins, outs, { "GP-200": pair });
  assert.deepEqual(r.found["GP-200"], pair);
  assert.equal(r.found["GP-50"].input.id, "i2");
  assert.deepEqual(r.pickable, { inputs: [], outputs: [] });
  // Unplugged: gone, not found again by the stale pair.
  assert.equal(findPedals(ins.slice(1), outs.slice(1), { "GP-200": pair }).found["GP-200"], undefined);
  assert.equal(findPedals(ins, outs.slice(1), { "GP-200": pair }).found["GP-200"], undefined, "half gone is gone");
  // A second device named like a connected pedal is left over, not a reason to doubt the first.
  const second = findPedals([...ins, port("i3", "GP-50")], [...outs, port("o3", "GP-50")], { "GP-50": { input: ins[1], output: outs[1] } });
  assert.equal(second.found["GP-50"].input.id, "i2");
  assert.equal(second.unclear["GP-50"], undefined);
  assert.deepEqual(second.pickable.inputs.map((p) => p.id), ["i1", "i3"]);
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
