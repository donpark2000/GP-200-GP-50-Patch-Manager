// The app's offline copy (DESIGN.md "Platform", installable app). A service
// worker at the site root, so it covers every page.
//
// CACHE and FILES are filled in at publish by tools/stamp-site.js: the cache
// is named after the publish's folder (v/<commit>/), and FILES lists the
// page, the manifest, the icons and every file in that folder. Here, as in
// the repo and on localhost, FILES is empty and the worker does nothing but
// remove any copy of ours it finds (src/ui/offline.js doesn't register it
// unless the build is stamped).
//
// - Install: fetch every file past the browser's own cache (a page cached
//   for 10 minutes could point at the previous publish's folder).
// - A file in a publish's folder (v/<commit>/): the stored copy if there is
//   one (that folder never changes), else the network.
// - Every other file of this site (the page, the manifest, the icons): from
//   the network when there is one, the stored copy only when it fails. Their
//   names stay the same from one publish to the next, so a stored copy can
//   be an old one: an older worker still in charge served 1.3.0's manifest
//   to 1.3.1, and Edge kept offering to open the app in Let's Play
//   (journal, 2026-12-15).
// - The page, when a copy of it is stored: the network gets PAGE_WAIT_MS to
//   answer, then the stored copy is used. Offline, the browser can take
//   about 5 s to give up, a blank window the whole time (journal,
//   2026-12-18); a slow connection can get the stored copy too, one release
//   behind for that visit. With no stored copy (a first visit) the network
//   is waited for as long as it takes. The manifest and icons aren't on the
//   page's way, so they keep the plain rule above.
// - How the page was answered (network, slow, failed) and how long it took
//   goes to the log: the page asks with {type: "info"}, once per answer.
// - Other sites (the usage counts): not touched.
// - Activate: delete our older copies. No skipWaiting: a window still open
//   on the old publish keeps its files until it closes.
// - A page may ask {type: "info"}; the reply names the copy, for the log.

const CACHE = "gp-pm-unstamped";
const FILES = [];
const PREFIX = "gp-pm-";
// 1.5 s: far above a normal answer (0.09-0.63 s from GitHub Pages, journal
// 2026-12-19), under the 3 s where a wait starts to look like a fault.
const PAGE_WAIT_MS = 1500;
let lastPage = null;

self.addEventListener("install", (event) => {
  if (!FILES.length) return;
  event.waitUntil(caches.open(CACHE).then((cache) =>
    cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((k) => k.startsWith(PREFIX) && (k !== CACHE || !FILES.length))
    .map((k) => caches.delete(k)))));
});

/** The stored file for a page address: a folder means its index.html. */
function pageKey(url) {
  const u = new URL(url);
  u.search = "";
  u.hash = "";
  if (u.pathname.endsWith("/")) u.pathname += "index.html";
  return u.href;
}

/** The publishes' folders (v/ beside this worker): files there never change. */
const FIXED = new URL("v/", self.location).pathname;

/** The page: the network, or the stored copy if the network is slow or fails. */
async function answerPage(req) {
  const cache = await caches.open(CACHE);
  const copy = await cache.match(pageKey(req.url));
  const started = performance.now();
  const network = fetch(req);
  if (!copy) return network.catch(() => Response.error());
  const outcome = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ how: "slow" }), PAGE_WAIT_MS);
    network.then((res) => { clearTimeout(timer); resolve({ how: "network", res }); },
      () => { clearTimeout(timer); resolve({ how: "failed" }); });
  });
  lastPage = { how: outcome.how, ms: Math.round(performance.now() - started), limit: PAGE_WAIT_MS };
  return outcome.res ?? copy;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (!FILES.length || req.method !== "GET" || url.origin !== self.location.origin) return;
  if (req.mode !== "navigate" && url.pathname.startsWith(FIXED)) {
    event.respondWith(caches.open(CACHE)
      .then((cache) => cache.match(req, { ignoreSearch: true }))
      .then((hit) => hit ?? fetch(req)));
    return;
  }
  if (req.mode === "navigate") {
    event.respondWith(answerPage(req));
    return;
  }
  event.respondWith(fetch(req).catch(() => caches.open(CACHE)
    .then((cache) => cache.match(req, { ignoreSearch: true }))
    .then((hit) => hit ?? Response.error())));
});

self.addEventListener("message", (event) => {
  if (event.data?.type !== "info") return;
  const stored = FILES.length ? caches.open(CACHE).then((cache) => cache.keys()) : Promise.resolve([]);
  event.waitUntil(stored.then((keys) => {
    event.source?.postMessage({ type: "info", cache: CACHE, files: FILES.length, stored: keys.length, page: lastPage ?? undefined });
    lastPage = null;
  }));
});
