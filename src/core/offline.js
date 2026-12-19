// The installed app's offline copy (DESIGN.md "Platform"): when the page
// registers the service worker (sw.js at the site root), and how the log
// describes it. No DOM here; src/ui/offline.js does the browser part.

/**
 * Whether to register the offline copy, and why not.
 * Only a published build has one: CI stamps BUILD with the commit, and
 * tools/stamp-site.js fills sw.js's file list in the same step. An
 * unstamped build (the repo, localhost) never registers, so a developer's
 * page is never served from a stored copy.
 * @param {{build: string, hasWorker: boolean, secure: boolean}} env
 * @returns {{register: boolean, why: string}}
 */
export function offlinePlan({ build, hasWorker, secure }) {
  if (!hasWorker) return { register: false, why: "this browser has no service workers" };
  if (!secure) return { register: false, why: "the page isn't secure (https:// or localhost)" };
  if (/^dev\b/.test(build)) return { register: false, why: "off on an unstamped build (the repo or localhost)" };
  return { register: true, why: "" };
}

/**
 * The worker's reply to {type: "info"} (sw.js), for the saved log's header.
 * @param {{cache?: string, files?: number, stored?: number}} info
 */
export function offlineCopyText(info) {
  const { cache = "?", files = 0, stored = 0 } = info ?? {};
  if (!files) return `none (${cache})`;
  return `${cache}, ${stored} of ${files} file(s) stored` + (stored < files ? " (incomplete)" : "");
}

/** The same as one log line. */
export const offlineInfoText = (info) => `Offline copy: ${offlineCopyText(info)}`;

/**
 * How the worker answered the page's request (sw.js: network, slow, failed),
 * as one log line. Nothing for a first visit or an old worker (no record).
 * @param {{how?: string, ms?: number, limit?: number} | undefined} page
 * @returns {string}
 */
export function pageAnswerText(page) {
  if (!page?.how) return "";
  const { how, ms = 0, limit = 0 } = page;
  if (how === "network") return `Page: the network answered in ${ms} ms`;
  if (how === "slow") return `Page: no answer from the network in ${ms} ms (limit ${limit} ms); the stored copy was used`;
  if (how === "failed") return `Page: the network failed after ${ms} ms; the stored copy was used`;
  return `Page: answered as "${how}" in ${ms} ms`;
}
