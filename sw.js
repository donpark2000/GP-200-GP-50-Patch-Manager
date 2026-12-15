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
// - The page: from the network when there is one, so an online visit always
//   gets the newest publish; the stored copy only when the network fails.
// - Any other file of this site: the stored copy if there is one (a
//   publish's folder never changes), else the network.
// - Other sites (the usage counts): not touched.
// - Activate: delete our older copies. No skipWaiting: a window still open
//   on the old publish keeps its files until it closes.
// - A page may ask {type: "info"}; the reply names the copy, for the log.

const CACHE = "gp-pm-unstamped";
const FILES = [];
const PREFIX = "gp-pm-";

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

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (!FILES.length || req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.open(CACHE)
      .then((cache) => cache.match(pageKey(req.url)))
      .then((hit) => hit ?? Response.error())));
    return;
  }
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(req, { ignoreSearch: true }))
    .then((hit) => hit ?? fetch(req)));
});

self.addEventListener("message", (event) => {
  if (event.data?.type !== "info") return;
  const stored = FILES.length ? caches.open(CACHE).then((cache) => cache.keys()) : Promise.resolve([]);
  event.waitUntil(stored.then((keys) =>
    event.source?.postMessage({ type: "info", cache: CACHE, files: FILES.length, stored: keys.length })));
});
