// The installed app and its offline copy (DESIGN.md "Platform"), on the
// page: registers sw.js on a published build (src/core/offline.js decides),
// and logs how the page was opened, the copy it has, and new copies as they
// arrive. status() gives one line for the saved log's header.

import { offlineCopyText, offlineInfoText, offlinePlan, pageAnswerText } from "../core/offline.js";

/**
 * @param {{info: (m: string) => void, warn: (m: string) => void}} log the app's debug log
 * @param {string} build version.js's BUILD
 * @returns {{status: () => string}}
 */
export function startOffline(log, build) {
  const installed = matchMedia("(display-mode: standalone)").matches;
  let copy = "not checked";
  // navigator.onLine can lag at start-up (standards §4), so this is only what the browser said then.
  log.info(`Opened ${installed ? "as an installed app" : "in a browser tab"}; the browser reports it ${navigator.onLine ? "online" : "offline"}`);

  const plan = offlinePlan({ build, hasWorker: "serviceWorker" in navigator, secure: window.isSecureContext });
  if (!plan.register) {
    copy = `none: ${plan.why}`;
    log.info(`Offline copy: ${plan.why}`);
    return { status: () => `${installed ? "installed app" : "browser tab"}; offline copy: ${copy}` };
  }

  const sw = navigator.serviceWorker;
  sw.addEventListener("message", (event) => {
    if (event.data?.type !== "info") return;
    copy = offlineCopyText(event.data);
    log.info(offlineInfoText(event.data));
    const page = pageAnswerText(event.data.page);
    if (page) log.info(page);
  });
  const ask = (worker) => worker?.postMessage({ type: "info" });

  sw.register("sw.js").then((reg) => {
    log.info(`Offline copy: worker registered for ${reg.scope}; this page ${sw.controller ? "is" : "isn't yet"} served by it`);
    ask(sw.controller ?? reg.active);
    // Stored on an earlier visit (no updatefound now): say so, it explains an old manifest or icon.
    if (reg.waiting && sw.controller) log.info("Offline copy: a newer copy is stored and waiting; it takes over when every window of the app is closed");
    reg.addEventListener("updatefound", () => {
      const next = reg.installing;
      if (!next) return;
      log.info(`Offline copy: storing a ${sw.controller ? "newer" : "first"} copy`);
      next.addEventListener("statechange", () => {
        if (next.state === "installed") {
          log.info(sw.controller
            ? "Offline copy: newer copy stored; it takes over when every window of the app is closed"
            : "Offline copy: stored");
        } else if (next.state === "activated") {
          ask(next);
        } else if (next.state === "redundant") {
          log.warn("Offline copy: storing it failed (the app still works online)");
        }
      });
    });
  }).catch((e) => {
    copy = `registration failed: ${e?.message ?? e}`;
    log.warn(`Offline copy: ${copy}`);
  });

  return { status: () => `${installed ? "installed app" : "browser tab"}; offline copy: ${copy}` };
}
