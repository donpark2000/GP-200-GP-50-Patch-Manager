// The Convert screen (developer's idea, 2026-12-27; DESIGN.md, "GP-5 support
// (plan)"): patch files for one pedal, saved as files for another, with no
// pedal connected. What the screen says and what it saves; the conversion
// itself is pedal-files.js, as for Restore and Template. No DOM code.

import { safeFilename } from "./prst.js";
import { sourceStem } from "./screens.js";
import { createZip } from "./zip.js";

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The entries that were converted, each with its place in the order. */
const converted = (ordered) => ordered.map((e, place) => ({ ...e, place })).filter((e) => e.report);

/**
 * The converted files, named so Restore puts them back in the same order: the
 * target pedal's first labels ("00_Clean.prst", "1A_Clean.prst"), by place, so
 * a file left out leaves its number out. More files than the pedal has slots
 * get plain numbers of one length, which every pedal orders by name.
 * @param {{name: string, data: Uint8Array, report?: object}[]} ordered convertFiles' result
 * @param {object} to the target pedal (a kind)
 */
export function convertedEntries(ordered, to) {
  const digits = String(ordered.length - 1).length;
  return converted(ordered).map((e) => ({
    name: ordered.length <= to.count
      ? to.patchFileName(e.place, e.report.name)
      : `${String(e.place).padStart(digits, "0")}_${safeFilename(e.report.name || "patch")}.prst`,
    data: e.data,
  }));
}

/** What Save writes: one patch as a .prst under its own name, several as a zip that says what they came from. */
export function convertedFileName(ordered, { source, from, to }) {
  const list = converted(ordered);
  if (list.length === 1) return `${safeFilename(list[0].report.name || "patch")}.prst`;
  return `${to.filePrefix}_converted_from_${sourceStem(source, from)}.zip`;
}

/**
 * The file to download, or null when nothing was converted.
 * @returns {{fileName: string, bytes: Uint8Array, count: number}|null}
 */
export function packageConverted(ordered, { source, from, to }) {
  const entries = convertedEntries(ordered, to);
  if (!entries.length) return null;
  return {
    fileName: convertedFileName(ordered, { source, from, to }),
    bytes: entries.length === 1 ? entries[0].data : createZip(entries),
    count: entries.length,
  };
}

/** "12 patches, to be saved as gp50_converted_from_gp200_1A_to_3D.zip" */
export function convertSummary(ordered, { source, from, to }) {
  const n = converted(ordered).length;
  return n ? `${plural(n, "patch", "patches")} for the ${to.kind}, to be saved as ${convertedFileName(ordered, { source, from, to })}` : "";
}

/** What isn't in the saved file, and what that does to the order. */
export function convertWarnings(ordered) {
  const left = ordered.filter((e) => !e.report);
  if (!left.length) return [];
  const out = left.map((e) => `${e.name}: ${e.problem ?? "not a patch file"}.`);
  // Only a file before the last converted one leaves a gap.
  const last = ordered.findLastIndex((e) => e.report);
  if (ordered.slice(0, Math.max(last, 0)).some((e) => !e.report)) {
    out.push(`${plural(left.length, "file")} left out. Restore fills slots one after another, so the patches after a gap land earlier.`);
  }
  return out;
}
