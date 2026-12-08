// The version shown and logged: a number for people plus the build stamp
// (developer, 2026-12-08). The deploy step's stamp is checked here by doing
// what ci.yml's sed line does to src/version.js.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { BUILD, RELEASE, VERSION } from "../src/version.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("version: a semantic version number, and the build beside it", () => {
  assert.match(RELEASE, /^\d+\.\d+\.\d+$/, "MAJOR.MINOR.PATCH");
  assert.equal(VERSION, `${RELEASE} (${BUILD})`);
  assert.equal(VERSION, `${RELEASE} (dev, local, unstamped)`, "unstamped in the repo");
});

test("version: the deploy step stamps the build, not the number", async () => {
  const ci = read(".github/workflows/ci.yml");
  const sed = /sed -i "s\|export const BUILD = \\"\.\*\\";\|export const BUILD = \\"\$\{stamp\}\\";\|" _site\/src\/version\.js/;
  assert.match(ci, sed, "ci.yml replaces the BUILD line");
  assert.match(ci, /stamp="\$\{GITHUB_SHA::7\}, \$\(date -u \+%Y-%m-%d\)"/);
  // What that sed does, with a made-up commit and date.
  const stamped = read("src/version.js").replace(/export const BUILD = ".*";/, 'export const BUILD = "abc1234, 2026-12-08";');
  assert.notEqual(stamped, read("src/version.js"), "the BUILD line was found");
  const mod = await import(`data:text/javascript,${encodeURIComponent(stamped)}`);
  assert.equal(mod.VERSION, `${RELEASE} (abc1234, 2026-12-08)`);
});
