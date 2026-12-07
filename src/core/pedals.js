// Which pedals are plugged in: sorting Web MIDI ports into one input/output
// pair per pedal (stage 4: both pedals may be connected, one worked on at a
// time; journal 2026-12-07, "Stage 4 draft, first comments"). No DOM code.
//
// The rules are the ones already in use, each pedal's own: the GP-200's is
// the CLI's auto-detect ("gp" and "200" in the name, findGp200Ports); the
// GP-50's is isGp50Name ("GP-50" not followed by a digit). Real names seen:
// "GP-200", "Valeton GP-200 Subdevice", "GP-50", "Valeton GP-50 Subdevice".

import { findGp200Ports } from "./device.js";
import { isGp50Name } from "../../gp50/device.js";

/** The pedals the app knows, in the order they're shown. */
export const PEDAL_KINDS = ["GP-200", "GP-50"];

const isGp200Name = (name) => findGp200Ports([{ name: name ?? "" }]).length === 1;

/** The pedal a port's name belongs to, or null (also when it fits both rules). */
export function pedalOfPortName(name) {
  const kinds = [isGp200Name(name) && "GP-200", isGp50Name(name) && "GP-50"].filter(Boolean);
  return kinds.length === 1 ? kinds[0] : null;
}

/**
 * Sort the ports into pedals.
 * @param {Iterable<{id: string, name: string}>} inputs
 * @param {Iterable<{id: string, name: string}>} outputs
 * @returns {{
 *   found: Record<string, {input: object, output: object}>,
 *   unclear: Record<string, string>,
 *   lines: string[],
 * }} `found`: each pedal with exactly one input and one output port of its
 *   own; `unclear`: each pedal with ports, but not exactly one of each, and
 *   why; `lines`: for the debug log, every port and what it was taken for
 */
export function findPedals(inputs, outputs) {
  const lines = [];
  const byKind = Object.fromEntries(PEDAL_KINDS.map((k) => [k, { inputs: [], outputs: [] }]));
  for (const [type, ports] of [["input", inputs], ["output", outputs]]) {
    for (const p of ports) {
      const kind = pedalOfPortName(p.name);
      lines.push(`MIDI ${type} "${p.name ?? ""}": ${kind ?? "not a pedal this app knows"}`);
      if (kind) byKind[kind][`${type}s`].push(p);
    }
  }
  const found = {};
  const unclear = {};
  for (const kind of PEDAL_KINDS) {
    const { inputs: ins, outputs: outs } = byKind[kind];
    if (ins.length === 1 && outs.length === 1) found[kind] = { input: ins[0], output: outs[0] };
    else if (ins.length || outs.length) {
      unclear[kind] = `${ins.length} input and ${outs.length} output port(s) named like a ${kind}; need one of each`;
    }
  }
  lines.push(`Pedals found: ${Object.keys(found).join(", ") || "none"}` +
    Object.entries(unclear).map(([k, why]) => `; ${k} unclear (${why})`).join(""));
  return { found, unclear, lines };
}

/**
 * Which pedal a port that changed state belongs to, among the connected
 * ones: the kind whose input or output has this port's id, or null.
 * @param {Record<string, {input: {id: string}, output: {id: string}}|null>} connected
 */
export function pedalOfPort(connected, port) {
  for (const [kind, pair] of Object.entries(connected)) {
    if (pair && (pair.input.id === port.id || pair.output.id === port.id)) return kind;
  }
  return null;
}

/**
 * The pedal to work on after the connected set changed: keep `current` if
 * it's still connected, else the first connected pedal in PEDAL_KINDS
 * order, else null. Nothing carries over from the pedal that went
 * (developer, 2026-12-07).
 * @param {string|null} current
 * @param {Iterable<string>} connectedKinds
 */
export function pickPedal(current, connectedKinds) {
  const have = new Set(connectedKinds);
  if (current && have.has(current)) return current;
  return PEDAL_KINDS.find((k) => have.has(k)) ?? null;
}
