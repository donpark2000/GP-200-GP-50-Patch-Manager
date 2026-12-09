// Which pedals are plugged in: sorting Web MIDI ports into one input/output
// pair per pedal (stage 4). Both may be plugged in; the app connects one at
// a time, the one whose Connect button was pressed (journal 2026-12-07,
// "Two Connect buttons"). No DOM code.
//
// Each pedal's own rule. The GP-50's is isGp50Name ("GP-50" not followed by
// a digit). The GP-200's is isGp200Name below: the CLI's auto-detect ("gp"
// and "200" in the name, findGp200Ports) narrowed so another pedal of the
// family isn't taken for a GP-200 (developer, 2026-12-08; journal "Only the
// two pedals"). Real names seen: "GP-200", "Valeton GP-200 Subdevice",
// "GP-50", "Valeton GP-50 Subdevice".
//
// The app's pedal interface, one module per pedal (gp200-pedal.js,
// gp50-pedal.js), in two parts:
// - a kind (KINDS[kind]), what is known without the pedal: count,
//   emptyName / isEmpty(name), label(slot) for files and the log,
//   displayLabel(slot), parseLabel(text), example / startExample (for the
//   boxes), filePrefix, zipName(slots), patchFileName(slot, name),
//   fileSlot(fileName) (the patch a file name starts with), isPatchFile(data),
//   checkFile({name, data}) -> {patchName, irNam} or throws,
//   orderFiles(entries) -> {ordered, orderedBy},
//   planRestore(ordered, start) -> {items, skipped, overflow},
//   restoreWarnings(plan), backupFile(slots, readResult) -> {fileName, bytes}|null;
// - a connection (openPedal), the pedal itself: connect(), close(),
//   readNames() -> {names, skipped}, readNamesOf(slots) -> Map,
//   readPatches(slots) -> {entries, skipped, warnings, cancelled, elapsedMs},
//   write(items, {confirmed: true}) -> {results, failed, cancelled, stopped}.

import { findGp200Ports } from "./device.js";
import { GP200_KIND, Gp200Pedal } from "./gp200-pedal.js";
import { GP50_KIND, Gp50Pedal } from "./gp50-pedal.js";
import { fileKind } from "./gp50/restore.js";
import { isGp50Name } from "./gp50/device.js";

/** The pedals the app knows, in the order they're shown. */
export const PEDAL_KINDS = ["GP-200", "GP-50"];

export const KINDS = Object.freeze({ "GP-200": GP200_KIND, "GP-50": GP50_KIND });

/** Which pedal a .prst is for, by its content, never its name: "GP-200", "GP-50" or null. */
export const pedalOfFile = fileKind;

/**
 * A connection to one pedal over its port pair (findPedals' `found`).
 * @param {"GP-200"|"GP-50"} kind
 * @param {{input: object, output: object, log: import("./log.js").Logger, deviceOptions?: object}} opts
 */
export function openPedal(kind, opts) {
  if (kind === "GP-200") return new Gp200Pedal(opts);
  if (kind === "GP-50") return new Gp50Pedal(opts);
  throw new Error(`no pedal called "${kind}"`);
}

/**
 * A GP-200's port name: "GP-200" (or "GP 200", "gp200") not followed by a
 * letter or digit, or followed by LT or JR ("GP-200LT", "GP-200 JR"): the
 * GP-200LT and GP-200JR are taken as GP-200s (developer, 2026-12-09, reads
 * and writes, never tested on those pedals; before that they were left out
 * on purpose, 2026-12-08). Those pedals' real port names haven't been seen;
 * a name the rule misses still has the port picker.
 */
const isGp200Name = (name) => {
  const n = name ?? "";
  return findGp200Ports([{ name: n }]).length === 1 && /gp[\s_-]?200(?:\s*(?:lt|jr))?(?![a-z0-9])/i.test(n);
};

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
 * The pedal to work on after a pedal is connected, disconnected or picked
 * (developer, 2026-12-07): `picked` if it's connected (a click on its
 * drawing or header button); else `current` if still connected, so
 * connecting a second pedal doesn't change it; else the first connected
 * (the only one left, or the first connected); else null.
 * @param {string|null} current the pedal worked on before
 * @param {Iterable<string>} connectedKinds the pedals connected now
 * @param {string|null} [picked] a pedal the user picked
 */
export function pickPedal(current, connectedKinds, picked = null) {
  const have = new Set(connectedKinds);
  if (picked && have.has(picked)) return picked;
  if (current && have.has(current)) return current;
  return PEDAL_KINDS.find((k) => have.has(k)) ?? null;
}
