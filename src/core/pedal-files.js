// Files chosen on Restore and Template, for either pedal (stage 4, step 3;
// journal 2026-12-07, "Stage 4 draft, first comments", queue items 3 and 5,
// and the status entry's "files from both pedals"). No DOM code.
//
// - Each file's pedal comes from its content, never its name (DESIGN.md,
//   "Which pedal a file is for").
// - Files for the pedal being worked on go through as before, unchanged.
// - Files for the other pedal: the app asks convert-or-cancel; on Convert
//   each patch is converted (src/core/gp50/convert.js) and gets a report.
//   Every patch gets a copy (developer, 2026-12-06). A patch the converter
//   can't read keeps its place and that patch on the pedal is left unchanged,
//   as an invalid file already is.
// - Files for both pedals in one choice are refused (developer, 2026-12-07):
//   the pedals number patches differently, so the order of a mix would be
//   hard to predict. The message counts each pedal's patches and says which
//   file is which.

import { gp200ToGp50, gp50ToGp200 } from "./gp50/convert.js";
import { KINDS, PEDAL_KINDS, pedalOfFile } from "./pedals.js";

let mapPromise = null;

/**
 * The effect map (src/core/gp50/effect-map.json, about 300 KB), loaded the
 * first time a conversion needs it, then kept. A JSON module, so the same
 * code runs in the browser and under Node.
 */
export function loadEffectMap() {
  mapPromise ??= import("./gp50/effect-map.json", { with: { type: "json" } }).then((m) => m.default);
  return mapPromise;
}

/** Thrown for a choice holding files for both pedals; nothing is converted or written. */
export class MixedPedalsError extends Error {
  constructor(byPedal) {
    const parts = PEDAL_KINDS.map((k) => `${byPedal[k].length} for the ${k} (${byPedal[k].map((e) => e.name).join(", ")})`);
    super(`These files hold patches for both pedals: ${parts.join("; ")}. ` +
      "Choose each pedal's files separately; nothing was converted or written.");
    this.name = "MixedPedalsError";
    this.byPedal = byPedal;
  }
}

/**
 * Which pedal the chosen files are for.
 * @param {{name: string, data: Uint8Array}[]} entries the .prst files (a zip already expanded)
 * @param {"GP-200"|"GP-50"} target the pedal being worked on
 * @returns {{pedal: string|null, convert: boolean, count: number, unknown: string[], lines: string[]}}
 *   pedal: the files' pedal (null when no file is a patch of either);
 *   convert: true when that is the other pedal (the app asks convert-or-cancel);
 *   count: the patches for that pedal; unknown: files that are neither
 *   (they keep their place and are reported, as before); lines: for the log.
 * @throws {MixedPedalsError} when the files are for both pedals
 */
export function sortFiles(entries, target) {
  if (!KINDS[target]) throw new Error(`no pedal called "${target}"`);
  const byPedal = Object.fromEntries(PEDAL_KINDS.map((k) => [k, []]));
  const unknown = [];
  for (const e of entries) {
    const k = pedalOfFile(e.data);
    (k ? byPedal[k] : unknown).push(e);
  }
  const counts = PEDAL_KINDS.map((k) => `${byPedal[k].length} ${k}`).join(", ");
  const lines = [`Files: ${entries.length} (${counts}, ${unknown.length} neither), for the ${target}`];
  const present = PEDAL_KINDS.filter((k) => byPedal[k].length);
  if (present.length > 1) throw new MixedPedalsError(byPedal);
  const pedal = present[0] ?? null;
  const convert = pedal !== null && pedal !== target;
  if (convert) lines.push(`Files are for the ${pedal}: the user is asked to convert them for the ${target} or cancel`);
  return { pedal, convert, count: pedal ? byPedal[pedal].length : 0, unknown: unknown.map((e) => e.name), lines };
}

/**
 * Convert the files of the other pedal for `to`, in the order the source
 * pedal's own rule gives (its patch labels: "12A_..." for the GP-200,
 * "14_..." for the GP-50), so a range keeps its order.
 * @param {{name: string, data: Uint8Array}[]} entries
 * @param {{from: string, to: string, map: object, log: {info: Function, warn: Function}}} opts
 * @returns {{ordered: {name, data, problem?, report?}[], orderedBy: string, converted: number, failed: number}}
 *   ordered: every entry in place; a converted one has the new .prst as data
 *   and report {source, name, notes}; one the converter refused keeps its
 *   data and has `problem` (why), so the plan leaves that patch unchanged;
 *   a file that is neither pedal's is passed on as it is.
 */
export function convertFiles(entries, { from, to, map, log }) {
  if (!KINDS[from] || !KINDS[to] || from === to) throw new Error(`can't convert from "${from}" to "${to}"`);
  const fn = to === "GP-50" ? gp200ToGp50 : gp50ToGp200;
  const { ordered, orderedBy } = KINDS[from].orderFiles(entries);
  let converted = 0, failed = 0;
  const out = ordered.map((e) => {
    if (pedalOfFile(e.data) !== from) return e;
    try {
      const r = fn(e.data, map, { log: (s) => log.info(s) });
      converted++;
      return { name: e.name, data: r.prst, report: { source: r.source, name: r.name, notes: r.notes, table: r.table } };
    } catch (err) {
      failed++;
      log.warn(`${e.name}: can't be converted for the ${to}: ${err.message}`);
      return { ...e, problem: `can't be converted for the ${to}: ${err.message}` };
    }
  });
  // DESIGN.md: two names that come out the same are both kept, and said.
  const reports = out.map((e) => e.report).filter(Boolean);
  for (const r of reports) {
    const others = reports.filter((o) => o !== r && o.name === r.name && o.source !== r.source);
    if (others.length) r.notes.push(`Name "${r.name}" is also what ${others.map((o) => `"${o.source}"`).join(", ")} became`);
  }
  log.info(`Converted ${converted} of ${converted + failed} ${from} patch(es) for the ${to}, in order of ${orderedBy}` +
    (failed ? `; ${failed} couldn't be converted and will be left out` : ""));
  return { ordered: out, orderedBy, converted, failed };
}

/**
 * A report line as the app shows it: the converter's line less its notes on
 * where a choice came from ("(Developer's rule, 2026-11-23: ...)",
 * "(Developer's listening, ...)"), which say why, not what changed (the
 * draft, queue item 3). Brackets inside such a note are skipped with it.
 */
export function reportLine(note) {
  let out = "";
  for (let i = 0; i < note.length; i++) {
    if (note[i] === "(" && /^\(Developer\b/.test(note.slice(i))) {
      let depth = 0;
      for (; i < note.length; i++) {
        if (note[i] === "(") depth++;
        else if (note[i] === ")" && --depth === 0) break;
      }
      out = out.replace(/\s+$/, "");
      continue;
    }
    out += note[i];
  }
  return out;
}
