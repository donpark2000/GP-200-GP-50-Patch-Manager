// The published site, assembled in a temp folder as CI does
// (.github/workflows/ci.yml), for tests/site.test.js and tests/pwa.test.js.

import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const REPO = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** A temp site folder, removed after the test. */
export function tempSite(t) {
  const dir = mkdtempSync(join(tmpdir(), "gp200-site-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

/**
 * What CI's "Assemble the site" step copies (.github/workflows/ci.yml), read
 * from its cp line, so the tests and the publish can't list different files.
 */
export function ciSiteFiles() {
  const ci = readFileSync(join(REPO, ".github/workflows/ci.yml"), "utf8");
  const m = ci.match(/^\s*cp -r (.+) _site\/$/m);
  assert.ok(m, "ci.yml: no 'cp -r ... _site/' line");
  return m[1].trim().split(/\s+/);
}

/** The site as CI assembles it (both pages, as with "include test page"). */
export function realSite(t) {
  const dir = tempSite(t);
  for (const f of [...ciSiteFiles(), "test.html"]) cpSync(join(REPO, f), join(dir, f), { recursive: true });
  return dir;
}

