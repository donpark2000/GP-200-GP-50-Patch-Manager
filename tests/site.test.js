// The published site: tools/stamp-site.js (a folder per publish, journal Q7)
// and the page's own links. Each test works in its own temp folder.

import assert from "node:assert/strict";
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { stampSite } from "../tools/stamp-site.js";
import { realSite, REPO, tempSite } from "./helpers/site.js";

function writeFiles(dir, files) {
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
}

test("stamp-site: the real pages point into v/<stamp>/ and every file is there", (t) => {
  const site = realSite(t);
  const r = stampSite(site, "abc1234");
  assert.deepEqual(r.problems, []);
  assert.equal(r.pages, 2);
  assert.equal(r.refs, 9, "manifest, icon, app.css, app.js, pedal.svg, pedal-gp50.svg, pedal-gp5.svg, testpage.css, testpage.js");
  assert.equal(existsSync(join(site, "src")), false, "src/ moved, not copied");
  assert.equal(existsSync(join(site, "v/abc1234/src/core/slots.js")), true);
  const index = readFileSync(join(site, "index.html"), "utf8");
  assert.match(index, /<script type="module" src="v\/abc1234\/src\/ui\/app\.js"><\/script>/);
  assert.match(index, /href="v\/abc1234\/src\/ui\/app\.css"/);
  assert.match(index, /<img src="v\/abc1234\/src\/ui\/pedal\.svg"/);
  assert.match(index, /<img src="v\/abc1234\/src\/ui\/pedal-gp50\.svg"/);
  assert.match(index, /<link rel="manifest" href="manifest\.webmanifest">/, "the installed app's files stay at the root");
  assert.match(index, /<link rel="icon" href="icons\/icon-192\.png">/);
  assert.match(index, /href="#home"/, "in-page links unchanged");
  assert.match(index, /href="https:\/\/gp200studio\.com\/"/, "other sites unchanged");
  assert.match(readFileSync(join(site, "test.html"), "utf8"), /href="\.\/"/, "the test page's link home unchanged");
});

test("stamp-site: a reference left outside the folder fails", (t) => {
  const site = tempSite(t);
  writeFiles(site, {
    "index.html": '<link href="src/a.css"><script src="lib/b.js"></script>',
    "src/a.css": "",
    "lib/b.js": "",
  });
  const r = stampSite(site, "abc1234");
  assert.equal(r.refs, 2);
  assert.deepEqual(r.problems, ['index.html: "lib/b.js" isn\'t in v/abc1234/']);
});

test("stamp-site: a missing file fails, naming it", (t) => {
  const site = realSite(t);
  unlinkSync(join(site, "src/ui/app.js"));
  const r = stampSite(site, "abc1234");
  assert.deepEqual(r.problems, ['index.html: "v/abc1234/src/ui/app.js" doesn\'t exist']);
});

test("stamp-site: no src/, no pages, nothing to check, or a bad stamp all fail", (t) => {
  assert.match(stampSite(tempSite(t), "abc1234").problems[0], /^no src\/ folder/);

  const noPages = tempSite(t);
  writeFiles(noPages, { "src/a.js": "" });
  assert.deepEqual(stampSite(noPages, "abc1234").problems, [`no .html pages in ${noPages}`]);

  const noRefs = tempSite(t);
  writeFiles(noRefs, { "index.html": '<a href="https://example.com/">x</a>', "src/a.js": "" });
  assert.match(stampSite(noRefs, "abc1234").problems[0], /^no references to check/);

  const bad = realSite(t);
  assert.deepEqual(stampSite(bad, "../x").problems, ['bad stamp "../x"']);
  assert.equal(existsSync(join(bad, "src")), true, "a bad stamp changes nothing");
});

test("index.html: every link to another site opens in a new tab", () => {
  const html = readFileSync(join(REPO, "index.html"), "utf8");
  const outside = [...html.matchAll(/<a\b[^>]*href="(https?:[^"]+)"[^>]*>/g)];
  assert.ok(outside.length >= 4, `found ${outside.length} outside links`);
  for (const [tag, url] of outside) {
    assert.match(tag, /target="_blank"/, url);
    assert.match(tag, /rel="noopener"/, url);
  }
});

test("index.html: the title links home, and there is no Reconnect button", () => {
  const html = readFileSync(join(REPO, "index.html"), "utf8");
  // The name (developer, 2026-12-06), in the header and the tab.
  assert.match(html, /<h1><a href="#home"[^>]*>GP-200 &amp; GP-50 Patch Manager<\/a><\/h1>/);
  assert.match(html, /<title>GP-200 &amp; GP-50 Patch Manager<\/title>/);
  assert.doesNotMatch(html, /id="reconnect"/);
});

test("index.html: 'not made by Valeton' on the welcome page and in Help, not in the footer", () => {
  const html = readFileSync(join(REPO, "index.html"), "utf8");
  const section = (id) => html.slice(html.indexOf(`id="${id}"`), html.indexOf("</section>", html.indexOf(`id="${id}"`)));
  assert.match(section("scr-connect"), /not made by Valeton/);
  assert.match(section("scr-help"), /<h2>About<\/h2>[\s\S]*not\s+made, endorsed or supported by Valeton/);
  const footer = html.slice(html.indexOf("<footer>"), html.indexOf("</footer>"));
  assert.ok(footer.length > 0, "footer found");
  assert.doesNotMatch(footer, /Valeton/);
});

test("index.html: Valeton's editor may stay open; closing it is only a troubleshooting step", () => {
  const html = readFileSync(join(REPO, "index.html"), "utf8");
  const section = (id) => html.slice(html.indexOf(`id="${id}"`), html.indexOf("</section>", html.indexOf(`id="${id}"`)));
  assert.match(section("scr-connect"), /Valeton's editor can stay open/);
  const help = section("scr-help");
  const quick = help.slice(help.indexOf("Quick start"), help.indexOf("</ol>"));
  assert.match(quick, /can stay open/);
  assert.match(quick, /reload the patches in the other tool/);
  assert.doesNotMatch(html, /only one program can use the pedal at a time/);
  assert.match(help, /Pedal not found:<\/b>[^<]*close Valeton's editor[\s\S]*?on\s+some computers/);
});

test("index.html: Quick start names Web MIDI, not only two browsers, and quotes the app's own no-Web-MIDI message", () => {
  const html = readFileSync(join(REPO, "index.html"), "utf8");
  const help = html.slice(html.indexOf('id="scr-help"'), html.indexOf("</section>", html.indexOf('id="scr-help"')));
  const quick = help.slice(help.indexOf("Quick start"), help.indexOf("</ol>")).replace(/\s+/g, " ");
  assert.match(quick, /a browser that supports Web MIDI \(for example, Chrome or Edge/);
  const app = readFileSync(join(REPO, "src", "ui", "app.js"), "utf8");
  const shown = app.match(/!navigator\.requestMIDIAccess\) \{\s*showUnsupported\("([^:"]+: it has no Web MIDI\.)/);
  assert.ok(shown, "the app's no-Web-MIDI message found in app.js");
  assert.ok(quick.includes(`"${shown[1]}"`), `Quick start quotes "${shown[1]}"`);
});

test("index.html: the welcome page draws each pedal, hidden until a scan finds them, each a button with its name, and its own Connect button, loading nothing from outside, no Valeton name", () => {
  const html = readFileSync(join(REPO, "index.html"), "utf8");
  const section = html.slice(html.indexOf('id="scr-connect"'), html.indexOf("</section>", html.indexOf('id="scr-connect"')));
  const picks = [...section.matchAll(/<div class="pedal-card[^"]*" data-kind="([^"]+)" hidden>\s*<button type="button" class="pedal-pick" data-kind="([^"]+)" disabled>\s*<img src="([^"]+)" alt="" width="\d+" height="(\d+)"><span class="cap">([^<]+)<\/span><\/button>\s*<button type="button" class="big connect" id="[^"]+" data-kind="([^"]+)">Connect ([^<]+)<\/button><\/div>/g)];
  for (const m of picks) {
    assert.deepEqual([m[2], m[6], m[7]], [m[1], m[1], m[1]], "each drawing picks that pedal, and its button connects it and says so");
  }
  const picksShort = picks.map((m) => [m[1], m[3], m[4], m[5]]);
  assert.deepEqual(picksShort, [
    ["GP-200", "src/ui/pedal.svg", "260", "GP-200"],
    ["GP-50", "src/ui/pedal-gp50.svg", "150", "GP-50"],
    ["GP-5", "src/ui/pedal-gp5.svg", "116", "GP-5"],
  ], "the drawings, the first two 260 and 150 px high (developer, 2026-12-07), named by the caption");
  for (const [, , , file] of picks) {
    const svg = readFileSync(join(REPO, file), "utf8");
    assert.match(svg, /^<svg [^>]*viewBox="0 0 \d+ \d+"/);
    assert.doesNotMatch(svg, /valeton/i);
    const outside = [...svg.matchAll(/(?:href|src)="(?!#)([^"]*)"/g)].map((m) => m[1]);
    assert.deepEqual(outside, [], `${file}: only references inside the file`);
  }
});

test("src/ui/pedal-gp50.svg: the GP-50 drawing is a whole SVG, loads nothing from outside, and has no Valeton name", () => {
  // Not on a page yet (stage 4 screens); checked like the GP-200's drawing.
  const svg = readFileSync(join(REPO, "src/ui/pedal-gp50.svg"), "utf8");
  assert.match(svg, /^<svg [^>]*viewBox="0 0 340 480"/);
  assert.match(svg, /aria-label="Drawing of a GP-50 pedal"/);
  assert.match(svg, /<\/svg>\s*$/);
  assert.doesNotMatch(svg, /valeton/i);
  const outside = [...svg.matchAll(/(?:href|src)="(?!#)([^"]*)"/g)].map((m) => m[1]);
  assert.deepEqual(outside, [], "only references inside the file");
});

test("app.css: three pedals found go to a second row in a narrow window; two stay as they were", () => {
  // Without it the page scrolled sideways below about 745 px (measured in Chromium, 2026-12-28).
  const css = readFileSync(join(REPO, "src/ui/app.css"), "utf8");
  const card = ".pedal-card:not([hidden])";
  assert.ok(css.includes(`@media (max-width: 760px) { .pedals:has(${card} ~ ${card} ~ ${card}) { flex-wrap: wrap; } }`));
  assert.equal(css.split("flex-wrap: wrap; } }").length - 1, 1);
});

test("app.css: the patch list can't be text-selected (a drag picks a range instead)", () => {
  const css = readFileSync(join(REPO, "src/ui/app.css"), "utf8");
  const rules = [...css.matchAll(/^\.list \{([^}]*)\}/gm)].map((m) => m[1]).join(";");
  assert.match(rules, /(^|;)\s*user-select: none/);
});

test("index.html: Help explains choosing slots: drag, click, type, Restore's start, per screen", () => {
  const html = readFileSync(join(REPO, "index.html"), "utf8");
  const help = html.slice(html.indexOf('id="scr-help"'), html.indexOf("</section>", html.indexOf('id="scr-help"')));
  const i = help.indexOf("<h2>Choosing slots</h2>");
  assert.ok(i > help.indexOf("Quick start"), "after Quick start");
  const t = help.slice(i, help.indexOf("<h2>", i + 1));
  for (const want of [/<b>drag<\/b>/, /<b>click<\/b> the first patch, then the last/, /From and To/, /On <b>Restore<\/b>, click/, /Each screen keeps its own choice/])
    assert.match(t, want);
});

test("index.html: tested model and firmware stated on the welcome page and in Help, with a way to report success", () => {
  const html = readFileSync(join(REPO, "index.html"), "utf8");
  const section = (id) => html.slice(html.indexOf(`id="${id}"`), html.indexOf("</section>", html.indexOf(`id="${id}"`)));
  assert.match(section("scr-connect"), /Tested with a GP-200 on firmware 1\.8\.0 and a GP-50 on firmware 1\.1\.0; other firmware\s+at your own risk/);
  assert.match(section("scr-connect"), /The GP-200LT and GP-200JR connect as a GP-200 but have never been tested: use them at your own risk/, "LT and JR offered at the user's own risk (developer, 2026-12-09)");
  assert.doesNotMatch(html, /GP-150|GP-180|GP-100 /, "no other pedal offered (developer, 2026-12-09)");
  const help = section("scr-help");
  const i = help.indexOf("<h2>Which pedals and firmware?</h2>");
  assert.ok(i > 0);
  const t = help.slice(i, help.indexOf("<h2>", i + 1));
  assert.match(t, /a GP-200 on firmware 1\.8\.0 and a GP-50 on firmware\s+1\.1\.0/);
  assert.match(t, /at your own risk, and back up before writing anything/);
  assert.match(t, /also accepts a GP-200LT or GP-200JR as a GP-200[\s\S]*never been tested here: use them at your own risk[\s\S]*may not be able to tell them from a GP-200/);
  assert.match(t, /won't connect to any other pedal/);
  assert.match(t, /could very likely be made to work[\s\S]*free to make a fork/);
  assert.match(section("scr-connect"), /Pick only that pedal's own ports: this app works with no other pedal\./, "the port picker says so too");
  const link = t.match(/<a href="([^"]+)"[^>]*>tell us it worked<\/a>/);
  assert.ok(link, "a link to report that it worked");
  const u = new URL(link[1].replaceAll("&amp;", "&"));
  assert.equal(`${u.origin}${u.pathname}`, "https://github.com/donpark2000/GP-200-GP-50-Patch-Manager/issues/new");
  assert.equal(u.searchParams.get("title"), "Works on: ");
  assert.match(u.searchParams.get("body"), /^### Pedal model and firmware\n/);
});

test("index.html: no 'keep this tab in front' advice or banner (hidden tabs proved as fast, journal T1)", () => {
  const html = readFileSync(join(REPO, "index.html"), "utf8");
  assert.doesNotMatch(html, /in front/i);
  assert.doesNotMatch(html, /hidden-banner/);
  const app = readFileSync(join(REPO, "src/ui/app.js"), "utf8");
  assert.doesNotMatch(app, /hidden-banner|Keep this tab in front/);
  assert.match(app, /Page hidden while writing/, "still logged for support");
});

test("index.html: Help explains why a template is useful, then how", () => {
  const html = readFileSync(join(REPO, "index.html"), "utf8");
  const help = html.slice(html.indexOf('id="scr-help"'), html.indexOf("</section>", html.indexOf('id="scr-help"')));
  const t = help.slice(help.indexOf("<h2>Templates</h2>"));
  for (const want of [/wah/, /noise gate/, /send and return/, /CTRL 1/, /on stage/, /clean template/, /<h3>How it works<\/h3>/])
    assert.match(t, want);
  assert.ok(t.indexOf("on stage") < t.indexOf("How it works"), "why comes before how");
});

// Stage 4 moved GP-50 code into the app; publishing copies only the pages and
// src/, so a module the page imports from elsewhere (gp50/, tests/) would
// fail on the live site only. Follow every import from the published pages.
const LOCALHOST_ONLY = new Set([
  // ?dev&fake on localhost only (src/ui/fake-dev.js): the suite's fake pedals.
  "../../tests/helpers/fake-pedal.js",
  "../../gp50/fake-gp50.js",
]);

/** Every relative module a file imports, statically or with import(), followed through. */
function importsFrom(site, file, seen = new Map()) {
  if (seen.has(file)) return seen;
  const path = join(site, file);
  seen.set(file, existsSync(path));
  if (!seen.get(file) || !file.endsWith(".js")) return seen; // a JSON module imports nothing
  for (const [, spec] of readFileSync(path, "utf8").matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)"(\.{1,2}\/[^"]+)"/g)) {
    if (LOCALHOST_ONLY.has(spec)) continue;
    importsFrom(site, join(dirname(file), spec).split("\\").join("/"), seen);
  }
  return seen;
}

test("published site: every module the pages load is in it (no import from gp50/ or tests/)", (t) => {
  const site = realSite(t);
  assert.deepEqual(stampSite(site, "abc1234").problems, []);
  let checked = 0;
  for (const page of ["index.html", "test.html"]) {
    for (const [, src] of readFileSync(join(site, page), "utf8").matchAll(/<script type="module" src="([^"]+)"/g)) {
      const seen = importsFrom(site, src);
      const missing = [...seen].filter(([, ok]) => !ok).map(([f]) => f);
      assert.deepEqual(missing, [], `${page} loads modules the published site doesn't have`);
      checked += seen.size;
    }
  }
  assert.ok(checked > 20, `followed ${checked} module(s)`);
  // And it can fail: a module importing from outside src/.
  writeFiles(site, { "v/abc1234/src/core/bad.js": 'import "../../../../gp50/device.js";\n' });
  const bad = importsFrom(site, "v/abc1234/src/core/bad.js");
  assert.deepEqual([...bad].filter(([, ok]) => !ok).map(([f]) => f), ["gp50/device.js"]);
});

// Modules the pages don't load yet (stage 4 builds the screens last), and the
// effect map, loaded as a JSON module only when a file is converted
// (src/core/pedal-files.js): every module in the published src/ finds what
// it imports there too.
test("published site: every module in src/ finds what it imports, the effect map included", (t) => {
  const site = realSite(t);
  assert.deepEqual(stampSite(site, "abc1234").problems, []);
  const root = "v/abc1234/src";
  const modules = readdirSync(join(site, root), { recursive: true })
    .map((f) => `${root}/${String(f).split("\\").join("/")}`).filter((f) => f.endsWith(".js"));
  const seen = new Map();
  for (const m of modules) importsFrom(site, m, seen);
  assert.deepEqual([...seen].filter(([, ok]) => !ok).map(([f]) => f), [], "imports the published site doesn't have");
  assert.equal(seen.get(`${root}/core/gp50/effect-map.json`), true, "the effect map, as pedal-files.js imports it");
  assert.equal(seen.get(`${root}/core/pedal-files.js`), true);
  assert.ok(modules.length > 25 && seen.size > modules.length, `followed ${seen.size} file(s) from ${modules.length} module(s)`);
  // And it can fail: the map imported from where it was before (gp50/).
  writeFiles(site, { [`${root}/core/old-map.js`]: 'const m = import("../../../../gp50/effect-map.json", { with: { type: "json" } });\n' });
  assert.deepEqual([...importsFrom(site, `${root}/core/old-map.js`)].filter(([, ok]) => !ok).map(([f]) => f), ["gp50/effect-map.json"]);
});

// Seen in the browser, stage 4 step 4: the convert question and the write
// confirmation reuse their dialogs, and a dialog's close event comes a
// moment after close(); Cancel on one question then cancelled the next.
test("app.js: a dialog's leftover close event can't cancel the next question; the write's labels stay its pedal's", () => {
  const app = readFileSync(join(REPO, "src/ui/app.js"), "utf8");
  const dialog = app.slice(app.indexOf("function dialog("), app.indexOf("function confirmDialog("));
  assert.match(dialog, /dlg\.onclose = \(\) => \{ if \(!dlg\.open\) done\(false\); \};/, "Esc (closed) cancels; a close event while open is ignored");
  assert.doesNotMatch(dialog, /dlg\.onclose = \(\) => done\(false\)/);
  const write = app.slice(app.indexOf("async function runWrite("), app.indexOf("// ---- Busy state"));
  assert.match(write, /const wl = KINDS\[k\]\.displayLabel;/);
  assert.doesNotMatch(write, /\blab\(/, "lab() follows the pedal worked on, which changes if the written one is unplugged");
});

test("app.js: the connections and the pedal worked on change in one place (journal 2026-12-07, \"Two Connect buttons\")", () => {
  const app = readFileSync(join(REPO, "src/ui/app.js"), "utf8");
  const start = app.indexOf("function setPedals(");
  const end = app.indexOf("\n}", start);
  assert.ok(start > 0 && end > start, "setPedals is there");
  const sets = [...app.matchAll(/state\.(conn|kind|conns)\b(\[[^\]]*\])?\s*=(?!=)/g)];
  assert.ok(sets.length >= 2, `found ${sets.length} assignments`);
  const outside = sets.filter((m) => m.index < start || m.index > end).map((m) => m[0]);
  assert.deepEqual(outside, [], "state.conns and state.kind are set only in setPedals");
});

test("index.html: the agreed stage 4 text on Home and in Help (developer, 2026-12-07)", () => {
  const html = readFileSync(join(REPO, "index.html"), "utf8");
  const section = (id) => html.slice(html.indexOf(`id="${id}"`), html.indexOf("</section>", html.indexOf(`id="${id}"`)));
  const flat = (t) => t.replace(/\s+/g, " ");
  const home = flat(section("scr-connect"));
  assert.match(home, /This is an independent open-source tool \(not made by Valeton\) to back up, restore and copy patches for the Valeton GP-200 and GP-50 pedals, in your browser\./);
  assert.doesNotMatch(home, /An independent tool, not made by Valeton\./, "the old line, not a sentence");
  assert.match(home, /Put them on the other pedal: a GP-200 file is converted for the GP-50, and a GP-50 file for the GP-200/);
  const help = flat(section("scr-help"));
  for (const h of ["<h2>Copying between the pedals</h2>", "<h3>Why a copy isn't exact</h3>", "<h3>A file with more patches than fit</h3>"]) {
    assert.ok(help.includes(h), `Help has ${h}`);
  }
  assert.match(help, /The GP-50 has one PRE module where the GP-200 has PRE and WAH, so one of the two is left out\./);
  assert.match(help, /In every case the converter makes a "best efforts" copy rather than skip a patch, so a set of patches keeps its order\./);
  assert.match(help, /open the zip, copy out the \.prst files you want, and choose those files on Restore\./);
});

test("README.md and ADDING_A_PEDAL.md: the new name, two pedals only, and every repo file they name exists", () => {
  const readme = readFileSync(join(REPO, "README.md"), "utf8");
  assert.match(readme, /^# GP-200 & GP-50 Patch Manager\n/);
  assert.doesNotMatch(readme, /^# GP-200 Patch Manager Web/m, "the old title is gone");
  assert.match(readme, /the GP-200LT and GP-200JR connect as a GP-200\s+but have never been tested: use them at your own risk/, "LT and JR offered at the user's own risk (developer, 2026-12-09)");
  assert.doesNotMatch(readme, /GP-150|GP-180|other models/, "no other pedal offered (developer, 2026-12-09)");
  assert.match(readme, /\[`ADDING_A_PEDAL\.md`\]\(ADDING_A_PEDAL\.md\)/);
  const guide = readFileSync(join(REPO, "ADDING_A_PEDAL.md"), "utf8");
  let checked = 0;
  for (const [name, text] of [["README.md", readme], ["ADDING_A_PEDAL.md", guide]]) {
    const paths = new Set([...text.matchAll(/`((?:src|tests|tools|gp50)\/[\w./-]+\.\w+|[A-Z_]+\.md)`/g)].map((m) => m[1]));
    for (const m of text.matchAll(/\]\(((?!https?:)[^)#]+)\)/g)) paths.add(m[1]);
    for (const p of paths) {
      if (["PROTOCOL.md", "PROTOCOL_NOTES.md"].includes(p)) continue; // in the CLI repo, and said so
      assert.ok(existsSync(join(REPO, p)), `${name} names ${p}, which isn't in the repo`);
      checked++;
    }
  }
  assert.ok(checked >= 20, `${checked} paths checked`);
  const help = readFileSync(join(REPO, "index.html"), "utf8");
  assert.match(help, /guide to adding a pedal/, "Help points to the guide");
});

test("Convert works with no pedal and no Web MIDI: its own screen, never the welcome panel, no pedal asked for", () => {
  const html = readFileSync(join(REPO, "index.html"), "utf8");
  const app = readFileSync(join(REPO, "src/ui/app.js"), "utf8");
  assert.match(html, /<a href="#convert" id="nav-convert">Convert<\/a>/);
  const pedalScreens = app.match(/const PEDAL_SCREENS = \[([^\]]*)\]/)[1];
  assert.doesNotMatch(pedalScreens, /convert/, "a pedal screen shows the welcome panel until one is connected");
  const convert = app.slice(app.indexOf("// ---- Convert:"), app.indexOf("// ---- Writing (restore and template)"));
  assert.ok(convert.length > 1000, "the Convert section found");
  assert.doesNotMatch(convert, /pedal\(\)|state\.kind|kind\(\)|state\.midi|unsupported|NOT_CONNECTED/, "it depends on no pedal");
  assert.match(app, /it has no Web MIDI\.[^"]*Convert doesn't need it\./);
});

test("app.js: a conversion's source is passed on, and a port change takes away a pedal unplugged but shows none", () => {
  const app = readFileSync(join(REPO, "src/ui/app.js"), "utf8");
  assert.match(app, /restoreConfirmText\(plan, nameOf, kind\(\), from\)/, "Restore's confirmation names the source");
  assert.match(app, /templateConfirmText\(plan, from\)/, "Template's too");
  assert.equal(app.split("const from = changes ? KINDS[changes.conv.from] : null;").length - 1, 2);
  const port = app.slice(app.indexOf("function onPortStateChange("), app.indexOf("function dropPedal("));
  assert.match(port, /\breadPorts\(\);[\s\S]*goneText\(gone\.k, gone\.msg, false\)[\s\S]*dropPedal\([\s\S]*\bpaint\(\);/,
    "a pedal unplugged isn't left on Home as found");
  assert.equal(app.split("readPorts(true)").length - 1, 1, "only a scan takes every port (developer, 2026-12-28)");
  assert.match(app.slice(app.indexOf("async function onScan("), app.indexOf("function readPorts(")), /readPorts\(true\)/);
  assert.match(app, /state\.seen = portsSeen\(scanned \? null : state\.seen, ins, outs\);/);
});

test("app.js: nothing is written to a GP-5 before its test page has passed: Restore, Template and the one place that writes", () => {
  const js = readFileSync(join(REPO, "src/ui/app.js"), "utf8").replace(/\r\n/g, "\n");
  const body = (name) => { const at = js.search(new RegExp(`^(?:async )?function ${name}\\(`, "m")); assert.ok(at >= 0, name); return js.slice(at, js.indexOf("\n}\n", at)); };
  assert.match(body("writeBlock"), /if \(state\.kind !== "GP-5" \|\| !GP5_GUARD\) return null;[\s\S]*return gp5WriteBlock\(stored\);$/);
  assert.match(js, /const GP5_GUARD = !FAKE \|\| PARAMS\.has\("guard"\);/, "off for the simulated pedal only");
  for (const f of ["paintRestore", "paintTemplate"]) assert.match(body(f), /blocker\(writeBlock\(\) \?\? error\)/, f);
  const run = body("runWrite");
  assert.match(run, /const blocked = writeBlock\(\);\n  if \(blocked\) \{[\s\S]{0,250}?return false;\n  \}/);
  assert.ok(run.indexOf("writeBlock()") < run.indexOf("conn.write("), "before the write");
  assert.equal(js.split(".write(").length - 1, 1, "the only call that writes");
});

test("index.html: one scan button, no fixed Connect per known pedal before a scan (developer, 2026-12-27)", () => {
  const html = readFileSync(join(REPO, "index.html"), "utf8");
  assert.equal(html.split("Scan for Connected Pedals</button>").length - 1, 1);
  assert.match(html, /<details id="port-picker" hidden>/);
  const cards = [...html.matchAll(/<div class="pedal-card[^>]*>/g)].map((m) => m[0]);
  assert.equal(cards.length, 3);
  for (const c of cards) assert.match(c, / hidden>$/, c);
});

test("index.html: a slot is a numbered place, a patch what's in it (developer, 2026-12-08)", () => {
  const html = readFileSync(join(REPO, "index.html"), "utf8").replace(/\s+/g, " ");
  for (const want of [
    "Fill a range of slots with one patch (Template).",
    "click the slot where the restore should start",
    "The GP-200 has 256 patch slots, the GP-50 100.",
    "more patches than fit from the starting slot you choose",
    "from the first patch to the last", // picking what to back up by the patches (developer: kept)
    "simply apply the template again to the red slots", // developer, 2026-12-08
    "Writes one patch (any .prst file) into a range of slots: a starting point for new sounds.", // the draft's (developer)
  ]) assert.ok(html.includes(want), want);
  for (const gone of ["empty patches from one patch", "click the patch where", "holds 256 patches", "starting patch you choose", "Back up that slot", "Clearing old patches"]) {
    assert.ok(!html.includes(gone), `"${gone}" is gone`);
  }
});

// Developer, 2026-12-08, from using the live app: a converted file is not
// asked about, saved or reported before the write. The write confirmation
// names the conversion and offers its changes; after the write nothing
// repeats them (Save notes has them) and nothing looks ready to write again.
test("page: no convert question, no save buttons, no report panel; changes in the confirmation only", () => {
  const html = readFileSync(join(REPO, "index.html"), "utf8");
  const app = readFileSync(join(REPO, "src/ui/app.js"), "utf8");
  for (const gone of ['id="ask"', "save-converted", 'id="save-report"', "tsave-report", 'id="conv-restore"', 'id="conv-template"', "close-report"]) {
    assert.ok(!html.includes(gone), `${gone} is gone`);
  }
  assert.match(html, /<details id="confirm-changes" hidden>\s*<summary>Show changes<\/summary>/);
  assert.doesNotMatch(app, /askDialog|saveConverted|saveReport|paintReport|closeReport/);
  // A finished, fully verified write leaves nothing ready to run again.
  assert.match(app, /if \(ok && state\.restore\.token === token\) \{\s*clearFiles\("restore"\);/);
  assert.match(app, /state\.template\.written = templateKey\(\);/);
  assert.match(app, /const full = Boolean\(out\) && !out\.failed\.length && !out\.stopped && out\.results\.length === n;/);
});

// Seen in the browser, 2026-12-08: paint() looked up buttons the page no
// longer had and the whole app stopped; no test noticed.
test("app.js: every element it looks up by a fixed id is in index.html", () => {
  const html = readFileSync(join(REPO, "index.html"), "utf8");
  const app = readFileSync(join(REPO, "src/ui/app.js"), "utf8");
  const have = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const wanted = new Set([...app.matchAll(/\$\("([^"$]+)"\)/g)].map((m) => m[1]));
  // ids in a list, as in paint()'s `for (const id of ["from", ...]) $(id)...`
  for (const m of app.matchAll(/for \(const id of \[([^\]]+)\]\)/g)) for (const q of m[1].matchAll(/"([^"]+)"/g)) wanted.add(q[1]);
  assert.ok(wanted.size > 60, `checked ${wanted.size} ids`);
  const missing = [...wanted].filter((id) => !have.has(id));
  assert.deepEqual(missing, [], "ids the code uses but the page lacks (some may be built by the code: list them here)");
});
