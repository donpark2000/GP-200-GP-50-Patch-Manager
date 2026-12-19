// The installable app (DESIGN.md "Platform"): the icons (tools/make-icons.js),
// the manifest, sw.js's offline copy as tools/stamp-site.js fills it in, the
// worker's behaviour against fake caches and network, and when the page
// registers it (src/core/offline.js). Hermetic: temp folders only.

import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import vm from "node:vm";
import { inflateSync } from "node:zlib";
import { offlineCopyText, offlineInfoText, offlinePlan, pageAnswerText } from "../src/core/offline.js";
import { drawIcon, encodePng, iconFile, ICON_SIZES } from "../tools/make-icons.js";
import { stampSite } from "../tools/stamp-site.js";
import { ciSiteFiles, realSite, REPO } from "./helpers/site.js";

const MAKE_ICONS = "node tools/make-icons.js";

/** A PNG's size and RGBA pixels (8-bit RGBA, filter 0 only, as make-icons.js writes). */
function decodePng(buf) {
  assert.equal(buf.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", "PNG signature");
  let at = 8, size = 0;
  const idat = [];
  while (at < buf.length) {
    const len = buf.readUInt32BE(at);
    const type = buf.toString("ascii", at + 4, at + 8);
    const data = buf.subarray(at + 8, at + 8 + len);
    if (type === "IHDR") {
      size = data.readUInt32BE(0);
      assert.equal(data.readUInt32BE(4), size, "square");
      assert.deepEqual([data[8], data[9]], [8, 6], "8-bit RGBA");
    } else if (type === "IDAT") idat.push(data);
    at += 12 + len;
  }
  const rows = inflateSync(Buffer.concat(idat));
  const px = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    assert.equal(rows[row], 0, `row ${y}: filter 0`);
    rows.copy(px, y * size * 4, row + 1, row + 1 + size * 4);
  }
  return { size, px };
}

/** How many pixels differ between two RGBA buffers. */
function pixelsDiffering(a, b) {
  let n = 0;
  for (let i = 0; i < a.length; i += 4) if (a.readUInt32BE(i) !== b.readUInt32BE(i)) n++;
  return n;
}

test("icons: each file is what make-icons.js draws now (else run it)", () => {
  for (const size of ICON_SIZES) {
    const path = join(REPO, iconFile(size));
    assert.ok(existsSync(path), `${iconFile(size)} missing: run ${MAKE_ICONS}`);
    const file = decodePng(readFileSync(path));
    assert.equal(file.size, size);
    const drawn = drawIcon(size);
    assert.equal(pixelsDiffering(file.px, drawn), 0, `${iconFile(size)} is stale: run ${MAKE_ICONS}`);
  }
  // And it can fail: one pixel changed is seen, and the encoder round-trips.
  const drawn = drawIcon(192);
  const changed = Buffer.from(drawn);
  changed[(100 * 192 + 100) * 4] ^= 1;
  assert.equal(pixelsDiffering(decodePng(encodePng(192, changed)).px, drawn), 1);
});

test("icons: opaque inside, see-through in the corners", () => {
  const px = drawIcon(192);
  const alpha = (x, y) => px[(y * 192 + x) * 4 + 3];
  assert.equal(alpha(0, 0), 0, "corner");
  assert.equal(alpha(96, 96), 255, "middle");
  assert.equal(alpha(96, 2), 0, "above the body's top edge");
});

test("manifest.webmanifest: installable in Chrome and Edge, its icons the tool's", () => {
  const m = JSON.parse(readFileSync(join(REPO, "manifest.webmanifest"), "utf8"));
  assert.equal(m.name, "GP-200 & GP-50 Patch Manager");
  assert.ok(m.short_name && m.short_name.length <= 15, "a short name that fits under an icon");
  // No id: it then defaults to start_url, this site's own folder. An id is
  // resolved against the origin, not the manifest, so "./" meant
  // https://donpark2000.github.io/, the id Let's Play (Web-Games) also has:
  // Edge offered "Open in Let's Play" instead of installing (2026-12-14).
  assert.equal(m.id, undefined, "no id (see above)");
  assert.equal(m.start_url, "./");
  assert.equal(m.scope, "./");
  assert.equal(m.display, "standalone");
  assert.deepEqual(m.icons.map((i) => i.src), ICON_SIZES.map(iconFile));
  for (const icon of m.icons) {
    const { size } = decodePng(readFileSync(join(REPO, icon.src)));
    assert.equal(icon.sizes, `${size}x${size}`, icon.src);
    assert.equal(icon.type, "image/png");
  }
  assert.ok(m.icons.some((i) => i.sizes === "192x192") && m.icons.some((i) => i.sizes === "512x512"), "Chrome wants 192 and 512");
});

test("ci.yml: publishes the installable app's root files", () => {
  const files = ciSiteFiles();
  for (const f of ["index.html", "src", "manifest.webmanifest", "sw.js", "icons"]) assert.ok(files.includes(f), f);
});

// ---- sw.js as published ------------------------------------------------------

/** sw.js's CACHE and FILES, read the way stamp-site.js writes them. */
function workerList(text) {
  return {
    cache: text.match(/^const CACHE = "([^"]*)";$/m)?.[1],
    files: JSON.parse(text.match(/^const FILES = (\[.*\]);$/m)[1]),
  };
}

test("stamp-site: sw.js lists the page, the manifest, the icons and every file of the publish, under its stamp", (t) => {
  const site = realSite(t);
  const r = stampSite(site, "abc1234");
  assert.deepEqual(r.problems, []);
  const { cache, files } = workerList(readFileSync(join(site, "sw.js"), "utf8"));
  assert.equal(cache, "gp-pm-abc1234");
  assert.equal(r.offline, files.length);
  const published = readdirSync(join(site, "v/abc1234"), { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile()).length;
  assert.equal(files.length, 2 + ICON_SIZES.length + published, `${files.length} file(s) listed`);
  assert.deepEqual(files.slice(0, 2 + ICON_SIZES.length), ["index.html", "manifest.webmanifest", ...ICON_SIZES.map(iconFile)]);
  for (const f of files) assert.ok(existsSync(join(site, f)), `${f} listed but not published`);
  assert.ok(files.includes("v/abc1234/src/ui/app.js") && files.includes("v/abc1234/src/core/gp50/effect-map.json"));
  for (const not of ["sw.js", "test.html", "LICENSE"]) assert.ok(!files.includes(not), `${not} not stored`);
  assert.equal(new Set(files).size, files.length, "no file twice");
});

test("stamp-site: a missing icon, an icon outside icons/, or a changed sw.js fails, naming it", (t) => {
  const noIcon = realSite(t);
  unlinkSync(join(noIcon, "icons/icon-512.png"));
  assert.deepEqual(stampSite(noIcon, "abc1234").problems, ['manifest.webmanifest: icon "icons/icon-512.png" doesn\'t exist']);

  const outside = realSite(t);
  const m = JSON.parse(readFileSync(join(outside, "manifest.webmanifest"), "utf8"));
  m.icons[0].src = "src/ui/pedal.svg";
  writeFileSync(join(outside, "manifest.webmanifest"), JSON.stringify(m));
  assert.deepEqual(stampSite(outside, "abc1234").problems, ['manifest.webmanifest: icon "src/ui/pedal.svg" isn\'t a root icons/ file']);

  const changed = realSite(t);
  writeFileSync(join(changed, "sw.js"), readFileSync(join(changed, "sw.js"), "utf8").replace("const FILES = [];", "const FILES = [\"x\"];"));
  assert.deepEqual(stampSite(changed, "abc1234").problems, ["sw.js: its CACHE and FILES lines aren't the unstamped ones"]);

  const noManifest = realSite(t);
  unlinkSync(join(noManifest, "manifest.webmanifest"));
  assert.deepEqual(stampSite(noManifest, "abc1234").problems, ['index.html: "manifest.webmanifest" doesn\'t exist']);
});

// ---- sw.js's behaviour, against fake caches and network ---------------------

const ORIGIN = "https://example.test";
const BASE = `${ORIGIN}/app/`;

/** Lets every promise already settled run its callbacks. */
const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

/** Runs a sw.js text in a sandbox with fake caches and network. */
function runWorker(text, { stored = {} } = {}) {
  const handlers = {};
  const fetched = [];
  // hang: requests wait until finish()/fail() (a slow network); the clock is fake (tests don't read the real one).
  const net = { online: true, hang: false, pending: [] };
  net.finish = () => { for (const p of net.pending.splice(0)) p.resolve(p.res); };
  net.fail = () => { for (const p of net.pending.splice(0)) p.reject(new TypeError("Failed to fetch")); };
  const clock = { t: 0, timers: [] };
  const setTimeout = (fn, ms) => { const timer = { at: clock.t + ms, fn }; clock.timers.push(timer); return timer; };
  const clearTimeout = (timer) => { clock.timers = clock.timers.filter((x) => x !== timer); };
  const performance = { now: () => clock.t };
  /** Moves the fake clock on, running the timers that fall due, in order. */
  async function tick(ms) {
    const end = clock.t + ms;
    for (;;) {
      const due = clock.timers.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      clock.timers = clock.timers.filter((x) => x !== due);
      clock.t = due.at;
      due.fn();
      await flush();
    }
    clock.t = end;
    await flush();
  }
  const store = new Map(Object.entries(stored).map(([k, urls]) => [k, new Map(urls.map((u) => [u, { body: `old ${u}` }]))]));
  const keyOf = (r) => (typeof r === "string" ? new URL(r, BASE).href : r.url);
  const noSearch = (u) => u.split("?")[0];
  class FakeRequest {
    constructor(url, init = {}) {
      this.url = new URL(url, BASE).href;
      this.cache = init.cache ?? "default";
      this.method = "GET";
      this.mode = "cors";
    }
  }
  async function fetch(req) {
    const url = keyOf(req);
    fetched.push({ url, cache: req.cache });
    if (!net.online) throw new TypeError("Failed to fetch");
    if (net.hang) return new Promise((resolve, reject) => net.pending.push({ resolve, reject, res: { body: `net ${url}` } }));
    return { body: `net ${url}` };
  }
  const cacheApi = (map) => ({
    async addAll(reqs) { for (const r of reqs) map.set(r.url, await fetch(r)); },
    async match(r, opts = {}) {
      const want = opts.ignoreSearch ? noSearch(keyOf(r)) : keyOf(r);
      for (const [k, v] of map) if ((opts.ignoreSearch ? noSearch(k) : k) === want) return v;
      return undefined;
    },
    async keys() { return [...map.keys()]; },
  });
  const caches = {
    async open(name) {
      if (!store.has(name)) store.set(name, new Map());
      return cacheApi(store.get(name));
    },
    async keys() { return [...store.keys()]; },
    async delete(name) { return store.delete(name); },
  };
  const self = { location: new URL("sw.js", BASE), addEventListener: (type, fn) => { handlers[type] = fn; } };
  const Response = { error: () => ({ error: true }) };
  vm.runInNewContext(text, { self, caches, fetch, Request: FakeRequest, Response, URL, Promise, setTimeout, clearTimeout, performance });

  /** Fires an event; resolves to what it waited on or responded with (undefined: not handled). */
  async function fire(type, init = {}) {
    let waited, responded;
    handlers[type]({
      ...init,
      waitUntil(p) { waited = p; },
      respondWith(p) { responded = p; },
    });
    return { waited: await waited, responded: responded === undefined ? undefined : await responded, handled: responded !== undefined };
  }
  const get = (url, mode = "no-cors") => ({ url: new URL(url, BASE).href, method: "GET", mode });
  return { fire, get, fetched, net, store, tick, clock };
}

function stampedWorker(t) {
  const site = realSite(t);
  assert.deepEqual(stampSite(site, "abc1234").problems, []);
  return readFileSync(join(site, "sw.js"), "utf8");
}

test("sw.js unstamped (the repo, localhost): stores nothing, serves nothing, removes an old copy of ours", async () => {
  const w = runWorker(readFileSync(join(REPO, "sw.js"), "utf8"), { stored: { "gp-pm-abc1234": ["index.html"], "someone-else": ["x"] } });
  await w.fire("install");
  assert.equal(w.fetched.length, 0);
  assert.equal((await w.fire("fetch", { request: w.get("./", "navigate") })).handled, false);
  assert.equal((await w.fire("fetch", { request: w.get("src/ui/app.js") })).handled, false);
  await w.fire("activate");
  assert.deepEqual([...w.store.keys()], ["someone-else"], "ours removed, another app's kept");
});

test("sw.js published: install stores every file past the browser cache; offline, the page and its files come from the copy", async (t) => {
  const text = stampedWorker(t);
  const { files } = workerList(text);
  const w = runWorker(text, { stored: { "gp-pm-old1234": ["index.html"], "someone-else": ["x"] } });

  await w.fire("install");
  assert.equal(w.fetched.length, files.length, "each file fetched once");
  assert.ok(w.fetched.every((f) => f.cache === "reload"), "past the browser's own cache");
  await w.fire("activate");
  assert.deepEqual([...w.store.keys()].sort(), ["gp-pm-abc1234", "someone-else"], "our older copy removed");
  assert.equal(w.store.get("gp-pm-abc1234").size, files.length);

  // Online: the page from the network, so a visit always gets the newest publish.
  w.fetched.length = 0;
  let r = await w.fire("fetch", { request: w.get("./?dev", "navigate") });
  assert.equal(r.responded.body, `net ${BASE}?dev`);
  // A publish's file: the stored copy, without the network.
  r = await w.fire("fetch", { request: w.get("v/abc1234/src/ui/app.js") });
  assert.match(r.responded.body, /^net .*app\.js$/, "the copy stored at install");
  assert.equal(w.fetched.length, 1, "only the page went to the network");

  // Offline: the stored page, for the folder or index.html, any query.
  w.net.online = false;
  for (const page of ["./", "./?dev", "index.html", "./#help"]) {
    r = await w.fire("fetch", { request: w.get(page, "navigate") });
    assert.equal(r.responded.body, `net ${BASE}index.html`, page);
  }
  r = await w.fire("fetch", { request: w.get("v/abc1234/src/core/gp50/effect-map.json") });
  assert.ok(r.responded.body.endsWith("effect-map.json"), "the effect map, offline");
  // Not stored: the network's failure, as without the worker.
  r = await w.fire("fetch", { request: w.get("test.html", "navigate") });
  assert.deepEqual(r.responded, { error: true });
  await assert.rejects(w.fire("fetch", { request: w.get("v/abc1234/src/nothing.js") }), /Failed to fetch/);
});

test("sw.js published: the manifest and icons come from the network when online, the stored copy only offline", async (t) => {
  // Their names don't change between publishes: an older worker's stored manifest
  // (1.3.0's, with the id Let's Play has) must not reach a newer page (journal, 2026-12-15).
  const w = runWorker(stampedWorker(t));
  await w.fire("install");
  const copy = w.store.get("gp-pm-abc1234");
  for (const f of ["manifest.webmanifest", "icons/icon-192.png"]) copy.set(BASE + f, { body: `stored ${f}` });
  w.fetched.length = 0;
  for (const f of ["manifest.webmanifest", "icons/icon-192.png"]) {
    assert.equal((await w.fire("fetch", { request: w.get(f) })).responded.body, `net ${BASE}${f}`, `${f} online`);
  }
  assert.equal(w.fetched.length, 2);
  w.net.online = false;
  for (const f of ["manifest.webmanifest", "icons/icon-192.png"]) {
    assert.equal((await w.fire("fetch", { request: w.get(f) })).responded.body, `stored ${f}`, `${f} offline`);
  }
  // Offline and not stored: the network's failure, as without the worker.
  assert.deepEqual((await w.fire("fetch", { request: w.get("icons/nothing.png") })).responded, { error: true });
});

test("sw.js published: other sites (the usage counts) and non-GET requests are left alone; info reply for the log", async (t) => {
  const w = runWorker(stampedWorker(t));
  await w.fire("install");
  assert.equal((await w.fire("fetch", { request: { url: "https://donpark-gp200.goatcounter.com/count?p=x", method: "GET", mode: "no-cors" } })).handled, false);
  assert.equal((await w.fire("fetch", { request: { ...w.get("index.html"), method: "POST" } })).handled, false);
  const replies = [];
  // JSON round trip: the reply was made in the sandbox, with its own Object.
  await w.fire("message", { data: { type: "info" }, source: { postMessage: (m) => replies.push(JSON.parse(JSON.stringify(m))) } });
  const { files } = workerList(stampedWorker(t));
  assert.deepEqual(replies, [{ type: "info", cache: "gp-pm-abc1234", files: files.length, stored: files.length }]);
  assert.equal(offlineInfoText(replies[0]), `Offline copy: gp-pm-abc1234, ${files.length} of ${files.length} file(s) stored`);
});

/** What the worker tells the log about the page's last answer. */
async function pageInfo(w) {
  const replies = [];
  await w.fire("message", { data: { type: "info" }, source: { postMessage: (m) => replies.push(JSON.parse(JSON.stringify(m))) } });
  return replies[0].page;
}

test("sw.js published: the page waits 1.5 s for the network, then the stored copy; a late answer is ignored", async (t) => {
  const w = runWorker(stampedWorker(t));
  await w.fire("install");
  await w.fire("activate");
  w.net.hang = true;
  let settled = false;
  const answer = w.fire("fetch", { request: w.get("./", "navigate") }).then((r) => { settled = true; return r; });
  await flush();
  await w.tick(1499);
  assert.equal(settled, false, "still waiting at 1499 ms");
  await w.tick(1);
  assert.equal(settled, true, "answered at 1500 ms");
  const r = await answer;
  assert.equal(r.responded.body, `net ${BASE}index.html`, "the stored page at 1500 ms");
  assert.equal(w.clock.timers.length, 0, "no timer left");
  w.net.finish(); // the slow answer arrives after: nothing to do, nothing thrown
  await flush();
  assert.deepEqual(await pageInfo(w), { how: "slow", ms: 1500, limit: 1500 });
  assert.equal(await pageInfo(w), undefined, "reported once");
});

test("sw.js published: a network that answers in time wins, and a quick failure uses the stored copy at once", async (t) => {
  const w = runWorker(stampedWorker(t));
  await w.fire("install");
  w.net.hang = true;
  let answer = w.fire("fetch", { request: w.get("./?dev", "navigate") });
  await flush();
  await w.tick(300);
  w.net.finish();
  assert.equal((await answer).responded.body, `net ${BASE}?dev`, "the network's page, not the stored one");
  assert.equal(w.clock.timers.length, 0, "the timer was cleared");
  assert.deepEqual(await pageInfo(w), { how: "network", ms: 300, limit: 1500 });

  answer = w.fire("fetch", { request: w.get("./", "navigate") });
  await flush();
  await w.tick(40);
  w.net.fail();
  assert.equal((await answer).responded.body, `net ${BASE}index.html`, "stored copy after the failure");
  assert.deepEqual(await pageInfo(w), { how: "failed", ms: 40, limit: 1500 });
});

test("sw.js published: with no stored copy (a first visit) the network is waited for, however long", async (t) => {
  const w = runWorker(stampedWorker(t)); // not installed: nothing stored
  w.net.hang = true;
  let settled = false;
  const answer = w.fire("fetch", { request: w.get("./", "navigate") }).then((r) => { settled = true; return r; });
  await flush();
  await w.tick(60000);
  assert.equal(settled, false, "no 1.5 s cut-off without a copy");
  w.net.finish();
  assert.equal((await answer).responded.body, `net ${BASE}`);
  assert.equal(await pageInfo(w), undefined, "nothing to report");
  // And a network that fails with no copy is the network's failure, as before.
  w.net.hang = false;
  w.net.online = false;
  assert.deepEqual((await w.fire("fetch", { request: w.get("./", "navigate") })).responded, { error: true });
});

test("sw.js published: the manifest and icons keep the plain rule: no cut-off while the network is slow", async (t) => {
  const w = runWorker(stampedWorker(t));
  await w.fire("install");
  w.net.hang = true;
  let settled = false;
  const answer = w.fire("fetch", { request: w.get("manifest.webmanifest") }).then((r) => { settled = true; return r; });
  await flush();
  await w.tick(10000);
  assert.equal(settled, false, "still waiting for the network");
  w.net.fail();
  assert.match((await answer).responded.body, /^net .*manifest\.webmanifest$/, "the stored copy once it fails");
});

test("page answer text: network, slow, failed, and nothing when there is no record", () => {
  assert.equal(pageAnswerText({ how: "network", ms: 120, limit: 1500 }), "Page: the network answered in 120 ms");
  assert.equal(pageAnswerText({ how: "slow", ms: 1500, limit: 1500 }), "Page: no answer from the network in 1500 ms (limit 1500 ms); the stored copy was used");
  assert.equal(pageAnswerText({ how: "failed", ms: 40, limit: 1500 }), "Page: the network failed after 40 ms; the stored copy was used");
  assert.equal(pageAnswerText(undefined), "");
  assert.equal(pageAnswerText({}), "");
});

// ---- the page's side ------------------------------------------------------------

test("offline plan: registered only on a stamped build, in a secure page, where the browser has workers", () => {
  const ok = { build: "54ed03e, 2026-12-13", hasWorker: true, secure: true };
  assert.deepEqual(offlinePlan(ok), { register: true, why: "" });
  assert.match(offlinePlan({ ...ok, build: "dev, local, unstamped" }).why, /unstamped/);
  assert.equal(offlinePlan({ ...ok, build: "dev, local, unstamped" }).register, false);
  assert.equal(offlinePlan({ ...ok, hasWorker: false }).register, false);
  assert.equal(offlinePlan({ ...ok, secure: false }).register, false);
  assert.equal(offlinePlan({ ...ok, build: "development" }).register, true, "only the word dev counts");
});

test("offline info text: complete, incomplete, none", () => {
  assert.equal(offlineInfoText({ cache: "gp-pm-x", files: 3, stored: 3 }), "Offline copy: gp-pm-x, 3 of 3 file(s) stored");
  assert.equal(offlineInfoText({ cache: "gp-pm-x", files: 3, stored: 1 }), "Offline copy: gp-pm-x, 1 of 3 file(s) stored (incomplete)");
  assert.equal(offlineInfoText({ cache: "gp-pm-unstamped", files: 0 }), "Offline copy: none (gp-pm-unstamped)");
  assert.equal(offlineInfoText(null), "Offline copy: none (?)");
  // The saved log's header says "offline copy: " itself; seen doubled in a real log, 2026-12-14.
  assert.equal(offlineCopyText({ cache: "gp-pm-x", files: 3, stored: 3 }), "gp-pm-x, 3 of 3 file(s) stored");
  assert.doesNotMatch(offlineCopyText({ cache: "gp-pm-x", files: 0 }), /Offline copy/);
});

test("version.js: the repo's BUILD is the unstamped one CI replaces (so the repo never registers the worker)", () => {
  const v = readFileSync(join(REPO, "src/version.js"), "utf8");
  const build = v.match(/^export const BUILD = "(.*)";$/m)?.[1];
  assert.equal(offlinePlan({ build, hasWorker: true, secure: true }).register, false, build);
});
