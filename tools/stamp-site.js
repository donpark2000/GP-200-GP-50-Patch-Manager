#!/usr/bin/env node
// Give each publish its own folder for the code (journal, Q7). GitHub Pages
// lets browsers reuse a file for 10 minutes, so right after a publish a
// returning visitor could get new files mixed with old cached ones. CI runs
// this on the assembled site: <site>/src moves to <site>/v/<stamp>/src, and
// the pages at the site root are pointed there. An old cached page then
// finds only its own files (cached) or nothing (the old folder is gone),
// never a newer file. The repo and localhost are unchanged.
//
//   node tools/stamp-site.js <site dir> <stamp>
//
// Afterwards every relative src/href in every root page must point into
// v/<stamp>/ at a file that exists; otherwise it lists each problem and
// exits 1, so CI doesn't publish. Prints how many references it checked.
//
// The installed app's files stay at the site root, at fixed addresses (the
// browser keeps an installed app's name and icons by address):
// manifest.webmanifest, icons/*.png and sw.js. A page may point at the
// first two. sw.js, the offline copy, gets its list filled in: the page,
// the manifest, the icons and every file in v/<stamp>/, under a cache named
// after the stamp, so each publish replaces the copy whole.

import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const REF = /\b(src|href)="([^"]*)"/g;
// Not files of this site: other sites, in-page links, the site root itself.
const isOutside = (url) => /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith("#") || url.startsWith("//") ||
  url === "./" || url === "";
/** Root files a page may point at: the installed app's, at fixed addresses. */
const ROOT_FILE = /^(manifest\.webmanifest|icons\/[\w-]+\.png)$/;

/** Every file under `dir`, as site paths with forward slashes, sorted. */
function filesUnder(site, dir) {
  const out = [];
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const path = join(d, name);
      if (statSync(path).isDirectory()) walk(path);
      else out.push(relative(site, path).split(sep).join("/"));
    }
  };
  if (existsSync(join(site, dir))) walk(join(site, dir));
  return out.sort();
}

/**
 * Fill in sw.js's cache name and file list (see the top of this file and
 * sw.js). Returns the number of files listed, or a problem.
 */
function stampWorker(site, stamp, folder) {
  const path = join(site, "sw.js");
  const text = readFileSync(path, "utf8");
  const cacheLine = /^const CACHE = "[^"]*";$/m;
  const filesLine = /^const FILES = \[\];$/m;
  if (!cacheLine.test(text) || !filesLine.test(text)) {
    return { problem: "sw.js: its CACHE and FILES lines aren't the unstamped ones" };
  }
  const files = [
    ...["index.html", "manifest.webmanifest"].filter((f) => existsSync(join(site, f))),
    ...filesUnder(site, "icons"),
    ...filesUnder(site, folder),
  ];
  writeFileSync(path, text
    .replace(cacheLine, () => `const CACHE = "gp-pm-${stamp}";`)
    .replace(filesLine, () => `const FILES = ${JSON.stringify(files)};`));
  return { files: files.length };
}

/** The manifest's icons must be root files that exist. */
function manifestProblems(site) {
  const path = join(site, "manifest.webmanifest");
  if (!existsSync(path)) return [];
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    return [`manifest.webmanifest: not JSON (${e.message})`];
  }
  const icons = manifest.icons ?? [];
  if (!icons.length) return ["manifest.webmanifest: no icons"];
  return icons.flatMap(({ src }) => (!ROOT_FILE.test(src) ? [`manifest.webmanifest: icon "${src}" isn't a root icons/ file`]
    : !existsSync(join(site, src)) ? [`manifest.webmanifest: icon "${src}" doesn't exist`] : []));
}

/**
 * @param {string} site the assembled site folder (holds the pages and src/)
 * @param {string} stamp the publish's name, e.g. the short commit hash
 * @returns {{folder: string, pages: number, refs: number, offline: number, problems: string[]}}
 */
export function stampSite(site, stamp) {
  if (!/^[0-9A-Za-z_-]+$/.test(stamp)) return { folder: "", pages: 0, refs: 0, offline: 0, problems: [`bad stamp "${stamp}"`] };
  const folder = `v/${stamp}`;
  const problems = [];
  if (!existsSync(join(site, "src")) || !statSync(join(site, "src")).isDirectory()) {
    return { folder, pages: 0, refs: 0, offline: 0, problems: [`no src/ folder in ${site}`] };
  }
  if (existsSync(join(site, folder))) return { folder, pages: 0, refs: 0, offline: 0, problems: [`${folder} already exists`] };
  mkdirSync(join(site, folder), { recursive: true });
  renameSync(join(site, "src"), join(site, folder, "src"));

  const pages = readdirSync(site).filter((f) => f.endsWith(".html"));
  let refs = 0;
  for (const page of pages) {
    const path = join(site, page);
    const text = readFileSync(path, "utf8").replace(REF, (all, attr, url) =>
      url.startsWith("src/") ? `${attr}="${folder}/${url}"` : all);
    writeFileSync(path, text);
    for (const [, , url] of text.matchAll(REF)) {
      if (isOutside(url)) continue;
      refs++;
      const file = url.split(/[?#]/)[0];
      if (ROOT_FILE.test(file)) {
        if (!existsSync(join(site, file))) problems.push(`${page}: "${url}" doesn't exist`);
      } else if (!file.startsWith(`${folder}/`)) problems.push(`${page}: "${url}" isn't in ${folder}/`);
      else if (!existsSync(join(site, file))) problems.push(`${page}: "${url}" doesn't exist`);
    }
  }
  if (!pages.length) problems.push(`no .html pages in ${site}`);
  if (pages.length && !refs) problems.push("no references to check: the pages load nothing from src/?");
  problems.push(...manifestProblems(site));
  let offline = 0;
  if (existsSync(join(site, "sw.js"))) {
    const w = stampWorker(site, stamp, folder);
    if (w.problem) problems.push(w.problem);
    else offline = w.files;
  }
  return { folder, pages: pages.length, refs, offline, problems };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [site, stamp] = process.argv.slice(2);
  if (!site || !stamp) {
    console.error("usage: node tools/stamp-site.js <site dir> <stamp>");
    process.exit(2);
  }
  const r = stampSite(site, stamp);
  if (r.problems.length) {
    console.error(`stamp-site: FAILED (${r.problems.length} problem(s)):`);
    for (const p of r.problems) console.error(`  ${p}`);
    process.exit(1);
  }
  console.log(`stamp-site: code moved to ${r.folder}/; ${r.refs} reference(s) in ${r.pages} page(s) point there or at ` +
    `the app's root files, all present; offline copy: ${r.offline ? `${r.offline} file(s)` : "none (no sw.js)"}`);
}
