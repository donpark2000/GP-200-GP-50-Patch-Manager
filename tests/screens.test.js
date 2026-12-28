// What the designed UI's screens say (src/core/screens.js): range boxes,
// summaries, confirmations and the "After" view, from plans and names.

import assert from "node:assert/strict";
import { test } from "node:test";
import { gp50EmptyPrst, readGp50, writeGp50 } from "../src/core/gp50/convert.js";
import { findPedals, KINDS, PEDAL_KINDS } from "../src/core/pedals.js";
import { exportPrst } from "../src/core/prst.js";
import {
  afterNames,
  backupFileName,
  homeView,
  reportHeading,
  reportRows,
  notesFileName,
  notesTime,
  writeNotesText,
  restoreConfirmTitle,
  templateConfirmTitle,
  backupSummary,
  clickRange,
  dragRange,
  parseRange,
  parseStart,
  replaceCounts,
  restoreConfirmText,
  goneText,
  SCAN,
  scanView,
  restoreSummary,
  headerPedals,
  screenAfterConnect,
  templateConfirmText,
  templateMarks,
  templateScreenSummary,
  keptChoices,
  templateButtonText,
  writeResultText,
} from "../src/core/screens.js";
import { skeletonBytes } from "../src/core/skeleton.js";
import { EMPTY_PATCH_NAME, planTemplate } from "../src/core/template.js";
import { planUpload } from "../src/core/upload.js";
import { dumpWithName } from "./helpers/fixtures.js";

const prstNamed = (name) => exportPrst(dumpWithName(name), skeletonBytes());
// 12-A (slot 44) "Oldschool Fuzz", 12-B empty, 12-C not read, 12-D "Lead"; the rest empty.
const names = new Map([[44, "Oldschool Fuzz"], [45, EMPTY_PATCH_NAME], [46, null], [47, "Lead"]]);
const nameOf = (s) => (names.has(s) ? names.get(s) : EMPTY_PATCH_NAME);

test("range boxes: 12-A or 12A, blanks mean 1-A / 64-D, errors in the 12-A style", () => {
  assert.deepEqual(parseRange("12-A", "12-d").slots, [44, 45, 46, 47]);
  assert.deepEqual(parseRange(" 12a ", "12A").slots, [44]);
  assert.equal(parseRange("", "").slots.length, 256);
  assert.deepEqual(parseRange("", "1-B").slots, [0, 1]);
  assert.equal(parseRange("64-D", "").slots[0], 255);
  assert.deepEqual(parseRange("12-E", "13A"), { error: "From isn't a slot (e.g. 12-A)" });
  assert.deepEqual(parseRange("1A", "65A"), { error: "To isn't a slot (e.g. 12-A)" });
  assert.deepEqual(parseRange("13A", "12D"), { error: "13-A comes after 12-D" });
});

test("start box: required, either label style", () => {
  assert.deepEqual(parseStart("34-a"), { slot: 132 });
  assert.deepEqual(parseStart("  "), { error: "Enter a start slot (e.g. 34-A)" });
  assert.deepEqual(parseStart("0A"), { error: "Start isn't a slot (e.g. 34-A)" });
});

test("backup summary and file name match the CLI's naming", () => {
  assert.equal(backupSummary(parseRange("12A", "12D").slots, nameOf), "4 patches: 12-A to 12-D, saved as gp200_12A_to_12D.zip");
  assert.equal(backupSummary(parseRange("", "").slots, nameOf), "All 256 patches: 1-A to 64-D, saved as gp200_all_patches.zip");
  assert.equal(backupSummary([44], nameOf), "1 patch: 12-A to 12-A, saved as 12A_Oldschool Fuzz.prst");
  assert.equal(backupFileName([46], nameOf), "12C_<name>.prst", "name not read yet");
  assert.equal(backupFileName([47], () => "a/b"), "12D_a_b.prst", "unsafe characters as the CLI replaces them");
});

test("replace counts: yours, empty, not read", () => {
  assert.deepEqual(replaceCounts([44, 45, 46, 47, 48], nameOf), { yours: 2, empty: 2, unknown: 1 });
});

test("restore summary, overflow and confirmation", () => {
  const files = ["a", "b", "c", "d"].map((n) => ({ name: `${n}.prst`, data: prstNamed(n.toUpperCase()) }));
  const plan = planUpload(files, 44);
  const s = restoreSummary(plan, nameOf);
  assert.equal(s.text, "4 files go to 12-A to 12-D, replacing 2 of your patches, 1 empty slot, 1 slot not read. " +
    "Hover a slot to see which file goes there.");
  assert.equal(s.overflowText, null);
  assert.equal(restoreConfirmText(plan, nameOf),
    "This replaces 2 of your patches, 1 empty slot, 1 slot not read.",
    "no backup reminder (developer, 2026-12-08); the title carries the slots");
  assert.equal(restoreConfirmTitle(plan), "Restore 4 patches to slots 12-A to 12-D on the GP-200?");
  assert.deepEqual([...afterNames(plan.items)], [[44, "A"], [45, "B"], [46, "C"], [47, "D"]]);

  const over = planUpload(files, 254); // 64-C: two fit, two don't
  const o = restoreSummary(over, nameOf);
  assert.match(o.text, /^2 files go to 64-C to 64-D, replacing 2 empty slots\./);
  assert.equal(o.overflowText, "2 files don't fit after 64-D and won't be written.");
  const one = restoreSummary(planUpload(files, 255), nameOf);
  assert.equal(one.overflowText, "3 files don't fit after 64-D and won't be written.");
  assert.equal(restoreSummary(planUpload([], 0), nameOf).text, "Nothing to write.");
});

test("template screen summary and confirmation, both modes", () => {
  const file = { name: "Clean Start.prst", data: prstNamed("Clean Start") };
  const range = parseRange("12A", "12D").slots;
  const safe = planTemplate(file, range, nameOf, "empty");
  assert.equal(templateScreenSummary(safe).text,
    "4 slots, 12-A to 12-D (1 empty, 2 of your patches, 1 not read). Writes 1. " +
    "Keeps 3: 12-A Oldschool Fuzz, 12-C (not read), 12-D Lead.");
  assert.equal(templateConfirmText(safe), "Slots 12-A to 12-D: writes 1, keeps 3.");

  const all = planTemplate(file, range, nameOf, "all");
  assert.equal(templateScreenSummary(all).text,
    "4 slots, 12-A to 12-D (1 empty, 2 of your patches, 1 not read). Writes 4, 2 of them your own patches.");
  assert.equal(templateConfirmText(all), "Slots 12-A to 12-D: writes 4, 2 of them your own patches.");

  const none = planTemplate(file, [44, 47], nameOf, "empty");
  assert.match(templateScreenSummary(none).text, /Nothing to write\.$/);

  const many = planTemplate(file, parseRange("1A", "2D").slots, (s) => (s === 0 ? EMPTY_PATCH_NAME : "Mine"), "empty");
  assert.match(templateScreenSummary(many).text, /Writes 1\. Keeps 7: 1-B Mine, .*, 2-C Mine, and 1 more\.$/);
});

test("after connecting: Home, also from a pedal screen that showed the welcome panel (developer, 2026-12-07)", () => {
  for (const s of ["home", "backup", "restore", "template", "convert", "nonsense"]) assert.equal(screenAfterConnect(s), "home", s);
  assert.equal(screenAfterConnect("help"), "help");
});

test("header: a button per pedal always, worked on / connected / not connected", () => {
  const show = (connected, working) => headerPedals(connected, working, PEDAL_KINDS).map((p) => `${p.kind} ${p.state}${p.clickable ? " click" : ""}`);
  assert.deepEqual(show([], null), ["GP-200 absent", "GP-50 absent", "GP-5 absent"]);
  assert.deepEqual(show(["GP-50"], "GP-50"), ["GP-200 absent", "GP-50 working", "GP-5 absent"]);
  assert.deepEqual(show(["GP-200", "GP-50"], "GP-50"), ["GP-200 connected click", "GP-50 working", "GP-5 absent"]);
  assert.deepEqual(show(["GP-50"], "GP-200"), ["GP-200 absent", "GP-50 connected click", "GP-5 absent"], "never worked on unless connected");
  assert.equal(headerPedals([], null, PEDAL_KINDS)[1].title, "GP-50: not connected. Connect it on Home");
  assert.equal(headerPedals(["GP-200", "GP-50"], "GP-50", PEDAL_KINDS)[0].title, "GP-200: connected. Click to work on it");
});

// ---- Picking a range on the list (developer, 2026-10-05) --------------------

test("clickRange: first click sets both ends, second sets the other end in either direction", () => {
  assert.deepEqual(clickRange(undefined, "from", 40), { from: 40, to: 40, next: "to" });
  assert.deepEqual(clickRange(40, "to", 47), { from: 40, to: 47, next: "from" });
  assert.deepEqual(clickRange(40, "to", 33), { from: 33, to: 40, next: "from" }, "clicked above From");
  assert.deepEqual(clickRange(40, "to", 40), { from: 40, to: 40, next: "from" }, "same patch twice: one slot");
  assert.deepEqual(clickRange(40, "from", 12), { from: 12, to: 12, next: "to" }, "a third click starts again");
  assert.deepEqual(clickRange(undefined, "to", 9), { from: 9, to: 9, next: "to" }, "From empty or invalid: start there");
});

test("dragRange: from where the drag started to the pointer, either direction, ends included", () => {
  assert.deepEqual(dragRange(10, 25), { from: 10, to: 25 });
  assert.deepEqual(dragRange(25, 10), { from: 10, to: 25 }, "dragged upwards");
  assert.deepEqual(dragRange(0, 255), { from: 0, to: 255 }, "1-A to 64-D");
  assert.deepEqual(dragRange(7, 7), { from: 7, to: 7 }, "back on the start patch: one slot");
});

test("templateMarks: the range as on Back up; with a plan, written slots orange, kept ones stay in the range", () => {
  const range = [252, 253, 254, 255];
  assert.deepEqual([...templateMarks(range, undefined)], [[252, "sel"], [253, "sel"], [254, "sel"], [255, "sel"]],
    "no file chosen yet: the whole range is marked, not left blank");
  const plan = { items: [{ slot: 252 }, { slot: 255 }] }; // 253 and 254 kept
  assert.deepEqual([...templateMarks(range, plan)], [[252, "over"], [253, "sel"], [254, "sel"], [255, "over"]]);
  assert.equal(templateMarks(undefined, undefined).size, 0, "no valid range: nothing marked");
});

// ---- Stage 4: the same screens for the GP-50 --------------------------------

const GP50 = KINDS["GP-50"];
const GP200 = KINDS["GP-200"];
const gp50Named = (name) => writeGp50({ ...readGp50(gp50EmptyPrst()), name });
// GP-50: 10 "Mine", 11 empty ("GP-50"), 12 not read; the rest empty.
const names50 = new Map([[10, "Mine"], [11, "GP-50"], [12, null]]);
const nameOf50 = (s) => (names50.has(s) ? names50.get(s) : "GP-50");

test("GP-50 boxes: 00-99, blanks mean 00 and 99, examples in its own labels", () => {
  assert.deepEqual(parseRange("10", "13", GP50).slots, [10, 11, 12, 13]);
  assert.deepEqual(parseRange(" 7", "07", GP50).slots, [7]);
  assert.equal(parseRange("", "", GP50).slots.length, 100);
  assert.deepEqual(parseRange("12-A", "13", GP50), { error: "From isn't a slot (e.g. 14)" });
  assert.deepEqual(parseRange("1", "100", GP50), { error: "To isn't a slot (e.g. 14)" });
  assert.deepEqual(parseRange("20", "19", GP50), { error: "20 comes after 19" });
  assert.deepEqual(parseStart("50", GP50), { slot: 50 });
  assert.deepEqual(parseStart("", GP50), { error: "Enter a start slot (e.g. 50)" });
  assert.deepEqual(parseStart("34-A", GP50), { error: "Start isn't a slot (e.g. 50)" });
  assert.deepEqual(parseStart("50", GP200), { error: "Start isn't a slot (e.g. 34-A)" }, "a GP-50 label isn't a GP-200 patch");
});

test("GP-50 backup names, as agreed (journal 2026-12-07, queue item 2)", () => {
  assert.equal(backupSummary(parseRange("", "", GP50).slots, nameOf50, GP50), "All 100 patches: 00 to 99, saved as gp50_all_patches.zip");
  assert.equal(backupFileName(parseRange("10", "19", GP50).slots, nameOf50, GP50), "gp50_10_to_19.zip");
  assert.equal(backupFileName([14], () => "70 Britain", GP50), "14_70 Britain.prst");
  assert.equal(backupFileName([12], nameOf50, GP50), "12_<name>.prst", "name not read yet");
});

test("GP-50 restore: counts by its empty name, overflow after 99, the title names the pedal", () => {
  const files = ["a", "b", "c", "d"].map((n, i) => ({ name: `0${i}_${n}.prst`, data: gp50Named(n.toUpperCase()) }));
  const plan = GP50.planRestore(files, 10);
  assert.deepEqual(replaceCounts([10, 11, 12, 13], nameOf50, GP50), { yours: 1, empty: 2, unknown: 1 });
  assert.equal(restoreSummary(plan, nameOf50, GP50).text,
    "4 files go to 10 to 13, replacing 1 of your patches, 2 empty slots, 1 slot not read. Hover a slot to see which file goes there.");
  assert.equal(restoreConfirmTitle(plan, GP50), "Restore 4 patches to slots 10 to 13 on the GP-50?");
  assert.equal(restoreSummary(GP50.planRestore(files, 98), nameOf50, GP50).overflowText, "2 files don't fit after 99 and won't be written.");
  assert.equal(restoreConfirmTitle(GP200.planRestore([files[0]].map(() => ({ name: "a.prst", data: prstNamed("A") })), 0), GP200),
    "Restore 1 patch to slot 1-A on the GP-200?", "one slot: not \"1-A to 1-A\"");
  // Converted patches carry a report: the title and text say so.
  const conv = { ...plan, items: plan.items.map((it) => ({ ...it, report: { source: "x", name: it.patchName, notes: [] } })) };
  assert.equal(restoreConfirmTitle(conv, GP50), "Restore 4 converted patches to slots 10 to 13 on the GP-50?");
  // A converted write's confirmation opens with where the patches are from (developer, 2026-12-12).
  assert.match(restoreConfirmText(conv, nameOf50, GP50, GP200),
    /^These patches are from the GP-200 and will be converted for the GP-50\. The copies are close, not exact\. This replaces [^.]*\.$/);
  assert.match(restoreConfirmText({ ...conv, items: conv.items.slice(0, 1) }, nameOf50, GP50, GP200),
    /^This patch is from the GP-200 and will be converted for the GP-50\. The copy is close, not exact\. This replaces /);
  assert.doesNotMatch(restoreConfirmText(plan, nameOf50, GP50), /close, not exact/);
  // The source is the one given, never "the other pedal": there are three.
  assert.match(restoreConfirmText(conv, nameOf50, GP50, { kind: "GP-5" }), /^These patches are from the GP-5 and will be converted for the GP-50\./);
});

test("GP-50 template: empty means \"GP-50\", its labels, the title names the pedal", () => {
  const file = { name: "Base.prst", data: gp50Named("Base") };
  const plan = planTemplate(file, [10, 11, 12, 13], nameOf50, "empty", GP50);
  assert.equal(templateScreenSummary(plan).text, "4 slots, 10 to 13 (2 empty, 1 of your patches, 1 not read). Writes 2. Keeps 2: 10 Mine, 12 (not read).");
  assert.match(templateConfirmText(plan), /^Slots 10 to 13: writes 2, keeps 2\./);
  assert.equal(templateConfirmText({ ...plan, slots: [12], items: plan.items.slice(0, 1), counts: { ...plan.counts, keep: 0 } }), "Slot 12: writes 1.", "one slot");
  assert.equal(templateConfirmTitle(plan), "Write Base.prst to 2 slots on the GP-50?");
  assert.equal(templateConfirmText(plan, GP200),
    "This patch is from the GP-200 and will be converted for the GP-50. The copy is close, not exact. Slots 10 to 13: writes 2, keeps 2.",
    "one file, so one patch, however many slots");
  const to200 = planTemplate({ name: "Base.prst", data: prstNamed("Base") }, [44, 45], () => EMPTY_PATCH_NAME, "empty");
  assert.match(templateConfirmText(to200, GP50), /^This patch is from the GP-50 and will be converted for the GP-200\. /,
    "the same wording the other way");
  // Template's button says the file is converted, as Restore's does.
  assert.equal(templateButtonText(plan, true), "Write 1 converted patch to 2 slots");
  assert.equal(templateButtonText({ ...plan, items: plan.items.slice(0, 1) }, true), "Write 1 converted patch to 1 slot");
  assert.equal(templateButtonText(plan, false), "Write to range", "not converted: as before");
  assert.equal(templateButtonText(undefined, true), "Write to range", "no range yet");
  assert.equal(templateButtonText({ ...plan, items: [] }, true), "Write to range", "nothing to write");
});

test("home view: which pedal is worked on, each with its own Connect / Disconnect", () => {
  const none = homeView([], null, PEDAL_KINDS, []);
  assert.equal(none.head, null);
  assert.ok(PEDAL_KINDS.every((k) => !none.pedals[k].shown), "no pedal shown until a scan finds it (developer, 2026-12-27)");
  const scanned = homeView([], null, PEDAL_KINDS, ["GP-50"]);
  assert.equal(scanned.head, null, "found isn't connected");
  assert.deepEqual(scanned.pedals["GP-50"], { state: "absent", shown: true, caption: "GP-50: not connected", button: "Connect GP-50" });
  assert.equal(scanned.pedals["GP-200"].shown, false);
  const one = homeView(["GP-50"], "GP-50", PEDAL_KINDS, ["GP-50"]);
  assert.equal(one.head, "Connected to the GP-50.");
  assert.equal(one.line, "To work on another pedal too, plug it in and press “Scan for Connected Pedals”.");
  assert.deepEqual(one.pedals["GP-50"], { state: "working", shown: true, caption: "GP-50: working on it", button: "Disconnect GP-50" });
  assert.equal(homeView(["GP-50"], "GP-50", PEDAL_KINDS, ["GP-50", "GP-200"]).line, "To work on the GP-200 too, press “Connect GP-200”.");
  assert.equal(homeView(["GP-50"], "GP-50", ["GP-50"], ["GP-50"]).line, null, "no other pedal to offer");
  const three = homeView(["GP-200", "GP-50", "GP-5"], "GP-5", PEDAL_KINDS, []);
  assert.equal(three.line, "3 pedals are connected. To work on another, click its drawing or its name at the top.");
  assert.ok(Object.values(three.pedals).every((p) => p.shown), "a connected pedal is shown whatever the ports say");
  const both = homeView(["GP-200", "GP-50"], "GP-200", PEDAL_KINDS, ["GP-200", "GP-50"]);
  assert.equal(both.head, "Working on the GP-200.");
  assert.equal(both.line, "Both pedals are connected. To work on the GP-50, click its drawing or its name at the top.");
  assert.deepEqual(both.pedals["GP-200"], { state: "working", shown: true, caption: "GP-200: working on it", button: "Disconnect GP-200" });
  assert.deepEqual(both.pedals["GP-50"], { state: "connected", shown: true, caption: "GP-50: connected, click to work on it", button: "Disconnect GP-50" });
  // What the first draft showed (journal 2026-12-07, "Two Connect buttons"):
  // a pedal worked on that isn't connected. Shown as not connected, and no head line.
  const stale = homeView(["GP-50"], "GP-200", PEDAL_KINDS, []);
  assert.equal(stale.head, null);
  assert.equal(stale.pedals["GP-200"].caption, "GP-200: not connected");
  assert.equal(stale.pedals["GP-50"].state, "connected");
  for (const connected of [[], ["GP-200"], ["GP-50"], ["GP-200", "GP-50"]]) {
    for (const working of [null, ...PEDAL_KINDS]) {
      const v = homeView(connected, working, PEDAL_KINDS, []);
      for (const k of PEDAL_KINDS) {
        assert.equal(v.pedals[k].state !== "absent", connected.includes(k), `${k} shown as connected only if it is (${connected}, ${working})`);
      }
    }
  }
});

// ---- The scan (developer, 2026-12-27) ---------------------------------------

const scanOf = (names, { connected = [], just = true, settled } = {}) => {
  const ports = (type) => names.map((n, i) => ({ id: `${type}${i}`, name: n }));
  return scanView(findPedals(ports("i"), ports("o"), settled), connected, PEDAL_KINDS, just);
};

test("scan: what it found, in one line; nothing before the first scan", () => {
  assert.deepEqual(scanView(null, [], PEDAL_KINDS, false), { text: "", picker: [], open: false });
  assert.deepEqual(scanOf(["GP-50"]), { text: "Found the GP-50.", picker: [], open: false });
  assert.equal(scanOf(["GP-50", "Valeton GP-200 Subdevice"]).text, "Found the GP-200 and the GP-50.");
  assert.equal(scanOf(["GP-50", "GP-200"], { connected: ["GP-200"] }).text, "Found the GP-50.", "a connected one isn't news");
  assert.equal(scanOf(["GP-50"], { connected: ["GP-50"], just: false }).text, "");
});

test("scan: no pedal, or no other: said after a scan only, not whenever a port changes", () => {
  assert.equal(scanOf([]).text, "No pedal found. Connect it by USB and turn it on, then scan again.");
  assert.equal(scanOf([], { just: false }).text, "");
  assert.equal(scanOf(["GP-50"], { connected: ["GP-50"] }).text, "No other pedal found. Connect it by USB and turn it on, then scan again.");
});

test("scan: a GP pedal the app doesn't work with is named, and its ports are never offered", () => {
  const one = scanOf(["Valeton GP-150 Subdevice"]);
  assert.equal(one.text, "The GP-150 is plugged in, but this app doesn't work with it. " +
    "No other pedal found. Connect it by USB and turn it on, then scan again.");
  assert.deepEqual(one.picker, []);
  assert.equal(scanOf(["GP-150", "GP-100", "GP-50"]).text,
    "Found the GP-50. The GP-150 and the GP-100 are plugged in, but this app doesn't work with them.");
});

test("scan: the port picker, only for pedals not found and with ports left over; unfolded when the scan is stuck", () => {
  const odd = scanOf(["USB MIDI Device"]);
  assert.deepEqual([odd.picker, odd.open], [PEDAL_KINDS, true]);
  assert.match(odd.text, /^No pedal found\. .*, or pick its ports below\.$/);
  const beside = scanOf(["GP-200", "USB MIDI Device"]);
  assert.deepEqual([beside.text, beside.picker, beside.open], ["Found the GP-200.", ["GP-50", "GP-5"], false], "offered, folded");
  assert.deepEqual(scanOf(["GP-200", "GP-50", "USB MIDI Device"]).picker, ["GP-5"]);
  assert.deepEqual(scanOf(["GP-200", "GP-50", "GP-5", "USB MIDI Device"]).picker, [], "all found: nothing left to pick");
  const two = scanOf(["GP-50", "GP-50 MIDI 2"]);
  assert.deepEqual([two.text, two.open], ["Couldn't tell which ports are the GP-50's: pick them below.", true]);
  // Scanned before the pedal's second port was up: nothing to pick, and only a scan looks again.
  const half = scanView(findPedals([], [{ id: "o", name: "GP-50" }]), [], PEDAL_KINDS, true);
  assert.deepEqual([half.text, half.picker], ["Couldn't tell which ports are the GP-50's: scan again.", []]);
  // Windows' own synth is an output only: no input to pick, so no picker.
  const synth = findPedals([], [{ id: "o", name: "Microsoft GS Wavetable Synth" }]);
  assert.deepEqual(scanView(synth, [], PEDAL_KINDS, true).picker, []);
});

test("a pedal that went: plug it in and scan (developer, 2026-12-28), or only connect it if it's still there", () => {
  assert.equal(goneText("GP-50", "The GP-50 was disconnected.", false), "The GP-50 was disconnected. Plug it back in and turn it on, then press “Scan for Connected Pedals”.");
  assert.equal(goneText("GP-50", "The GP-50 was disconnected.", true), "The GP-50 was disconnected. Press “Connect GP-50”.");
});

test("scan: the button's name is the same on the page and in the texts that name it", async () => {
  const { readFileSync } = await import("node:fs");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.equal(SCAN, "Scan for Connected Pedals");
  assert.ok(html.includes(`id="scan">${SCAN}</button>`), "the button");
  assert.ok(html.includes(`Press <b>${SCAN}</b>`), "Help");
});

test("report rows: source label and name, where each goes, lines without the developer's notes", () => {
  const ordered = [
    { name: "33A_Hard Rock.prst", report: { source: "Hard Rock", name: "Hard Rock", notes: ["AMP: UK 900 -> UK 800, a close match (Developer's rule, 2026-11-23: x): Gain 50 -> 40"],
      table: [{ module: "AMP", effect: "UK 900", on: true, to: { module: "AMP", effect: "UK 800", on: true } }, { module: "WAH", effect: "P-Wah", on: false, to: null }] } },
    { name: "33B_Clean.prst", report: { source: "Clean", name: "Clean", notes: [] } },
    { name: "readme.txt", data: new Uint8Array(3) }, // neither pedal's: not a row
    { name: "33D_Bad.prst", problem: "can't be converted for the GP-50: broken" },
    { name: "Forget.prst", report: { source: "Forget the Cloud", name: "ForgetClou", notes: ["Name shortened", "RVB: Hall"] } },
  ];
  const rows = reportRows(ordered, { from: GP200, to: GP50, start: 50 });
  assert.deepEqual(rows.map((r) => [r.src, r.dst, r.count]), [
    ["33-A Hard Rock", "50 Hard Rock", "1 change"],
    ["33-B Clean", "51 Clean", "no changes"],
    ["33D_Bad.prst", "not converted", "not converted"],
    ["Forget the Cloud", "54 ForgetClou", "2 changes"],
  ]);
  assert.deepEqual(rows[0].lines, ["AMP: UK 900 -> UK 800, a close match: Gain 50 -> 40"]);
  assert.deepEqual(rows[1].lines, ["No changes: every effect and setting carried over."]);
  assert.equal(reportRows(ordered, { from: GP200, to: GP50 })[0].dst, "Hard Rock", "no start yet: the name only");
  assert.equal(reportRows(ordered, { from: GP200, to: GP50, start: 99 }).at(-1).dst, "ForgetClou (doesn't fit)");
  assert.deepEqual(reportHeading(rows, GP200, GP50), {
    title: "Converted: GP-200 patches for the GP-50",
    sub: "A copy is close, not exact. 3 of 4 patches have changes; click one to see them.",
  });
  assert.equal(reportHeading(rows.slice(1, 2), GP50, GP200).sub, "A copy is close, not exact. Nothing changed.");
});

test("restore notes: converted patches with their changes, what was replaced, what wasn't written", () => {
  const before = new Map([[80, "GP-50"], [81, "Old Lead"]]);
  const replaced = (s) => (before.has(s) ? before.get(s) : null);
  const items = [
    { fileName: "33A_Hard Rock.prst", slot: 80, patchName: "Hard Rock", report: { source: "Hard Rock", name: "Hard Rock",
      notes: ["AMP: UK 900 -> UK 800, a close match (Developer's rule, 2026-11-23: x): Gain 50 -> 40"] } },
    { fileName: "33B_Clean.prst", slot: 81, patchName: "Clean", report: { source: "Clean", name: "Clean", notes: [] } },
    { fileName: "33C_Fuzz.prst", slot: 82, patchName: "Fuzz", report: { source: "Fuzz", name: "Fuzz", notes: [] } },
  ];
  const plan = { items, skipped: [{ fileName: "33D_Bad.prst", label: "83", reason: "can't be converted: broken; this patch is left unchanged" }],
    overflow: ["64C_A.prst", "64D_B.prst"] };
  const base = { job: "restore", to: GP50, from: GP200, source: "gp200_33A_to_64D.zip", plan, replaced, version: "1.2", when: "2026-12-07 19:40" };
  const all = writeNotesText({ ...base, out: { results: items.map((it) => ({ ...it, ok: true })), failed: [] } });
  assert.match(all, /^GP-200 & GP-50 Patch Manager: restore notes\nDate: 2026-12-07 19:40\nPedal: the GP-50\n/);
  assert.match(all, /\nFrom: gp200_33A_to_64D\.zip \(GP-200 patches, converted for the GP-50\)\nApp version: 1\.2\n/);
  assert.match(all, /\nResult: 3 of 3 written, all verified\.\n/);
  assert.match(all, /\nWritten \(3\):\n33-A Hard Rock -> 80 Hard Rock, replacing "GP-50"\n  - AMP: UK 900 -> UK 800, a close match: Gain 50 -> 40\n/);
  assert.match(all, /\n33-B Clean -> 81 Clean, replacing "Old Lead"\n  - No changes: every effect and setting carried over\.\n/);
  assert.match(all, /\n33-C Fuzz -> 82 Fuzz, replacing a patch that couldn't be read\n/);
  assert.match(all, /\nNot written:\n- 33D_Bad\.prst -> 83: can't be converted: broken; this patch is left unchanged\.\n- 2 files didn't fit after 99: 64C_A\.prst, 64D_B\.prst\.\n$/);
  assert.doesNotMatch(all, /Developer's rule/, "the converter's notes on why are left out, as on screen");

  // Unplugged after the first patch: the rest named as not reached.
  const cut = writeNotesText({ ...base, out: { results: [{ ...items[0], ok: true }], failed: [], stopped: "no reply from the GP-50" } });
  assert.match(cut, /\nResult: Stopped after 1 of 3, all verified: no reply from the GP-50\. The rest were not written\.\n/);
  assert.match(cut, /\nWritten \(1\):\n33-A Hard Rock -> 80/);
  assert.match(cut, /\n- 33B_Clean\.prst -> 81: not reached \(the write stopped\)\.\n- 33C_Fuzz\.prst -> 82: not reached/);

  // One not verified.
  const bad = writeNotesText({ ...base, out: { results: items.map((it, i) => ({ ...it, ok: i !== 1 })), failed: [{ ...items[1], ok: false }] } });
  assert.match(bad, /\nResult: 3 of 3 written: 2 verified, 1 NOT verified \(81\)\.\n/);
  assert.match(bad, /\n33-B Clean -> 81 Clean, replacing "Old Lead" \(NOT verified: see the log\)\n/);

  // The write threw: what was planned, and that it isn't known.
  const err = writeNotesText({ ...base, out: null, error: "MIDI port closed" });
  assert.match(err, /\nResult: Stopped: MIDI port closed\. Which patches were written isn't known; back up the range/);
  assert.match(err, /\nPlanned \(3\); which were written isn't known:\n33-A Hard Rock -> 80/);
});

test("restore notes: a GP-200 restore of its own patches, nothing left out", () => {
  const items = [{ fileName: "1A_Clean.prst", slot: 236, patchName: "Clean" }];
  const text = writeNotesText({ job: "restore", to: GP200, source: "1A_Clean.prst", plan: { items, skipped: [], overflow: [] },
    replaced: () => "It's GP-200", out: { results: [{ ...items[0], ok: true }], failed: [] }, when: "2026-12-07 19:40" });
  assert.match(text, /\nFrom: 1A_Clean\.prst\n\nResult: 1 of 1 written, all verified\.\n\nWritten \(1\):\n1A_Clean\.prst -> 60-A Clean, replacing "It's GP-200"\n$/);
  assert.doesNotMatch(text, /close, not exact|Not written|App version/);
});

test("template notes: the copies' changes once, what was kept", () => {
  const plan = {
    items: [80, 81].map((slot) => ({ fileName: "Base.prst", slot, patchName: "Base" })),
    kept: [{ slot: 82, label: "82", name: "Mine" }, { slot: 83, label: "83", name: null }],
  };
  const text = writeNotesText({ job: "template", to: GP50, from: GP200, source: "Base.prst", plan, replaced: () => "GP-50",
    out: { results: plan.items.map((it) => ({ ...it, ok: true })), failed: [] },
    templateReport: { notes: ["RVB: Hall -> Room, a close match"] }, when: "2026-12-07 19:40" });
  assert.match(text, /^GP-200 & GP-50 Patch Manager: template notes\n/);
  assert.match(text, /\nFrom: Base\.prst \(GP-200 patch, converted for the GP-50\)\n/);
  assert.match(text, /\nConverted from the GP-200; the changes, the same in every copy:\n  - RVB: Hall -> Room, a close match\n/);
  assert.match(text, /\nWritten \(2\):\n80 Base, replacing "GP-50"\n81 Base, replacing "GP-50"\n/);
  assert.match(text, /\nKept \(not empty, so not written\):\n- 82 Mine\n- 83 \(not read\)\n$/);
});

test("notes file name and time", () => {
  assert.equal(notesFileName("restore", "gp200_1A_to_3A.zip", GP50, GP200), "gp50_restore_notes_from_gp200_1A_to_3A.txt");
  assert.equal(notesFileName("template", "Base.prst", GP50), "gp50_template_notes_from_Base.txt");
  assert.equal(notesFileName("restore", "12 files", GP200), "gp200_restore_notes_from_gp200_12_files.txt");
  assert.equal(notesTime(new Date(2026, 11, 7, 9, 5)), "2026-12-07 09:05");
});

// ---- A write cut off (developer, 2026-12-11): what was verified, what wasn't confirmed

test("result line: done, not verified, and stopped early, as before", () => {
  const items = [80, 81, 82].map((slot) => ({ slot }));
  const line = (out, job = "restore") => writeResultText({ job, out, total: 3, labelOf: GP50.displayLabel, doneText: "Restored 3 patches", secs: "1.2" });
  const ok = items.map((it) => ({ ...it, ok: true }));
  assert.deepEqual(line({ results: ok, failed: [], stopped: null, unconfirmed: null }),
    { text: "Restored 3 patches, all verified, in 1.2 s.", kind: "done" });
  const bad = line({ results: ok, failed: [{ slot: 81 }], stopped: null, unconfirmed: null });
  assert.deepEqual(bad, { text: "Restored 3 of 3: 2 verified, 1 NOT verified (81; marked in red, see Help).", kind: "failed" });
  assert.equal(line({ results: ok.slice(0, 2), failed: [], stopped: "no reply", unconfirmed: null }, "template").text,
    "Stopped after 2 of 3, all verified: no reply. The rest were not written.");
});

test("result line: a cut write names the patch not confirmed and doesn't call it written", () => {
  const stopped = "the connection was closed";
  const line = (results, unconfirmed, failed = []) => writeResultText({
    job: "restore", out: { results, failed, stopped, unconfirmed }, total: 4, labelOf: GP50.displayLabel, doneText: "", secs: "1",
  }).text;
  const ok = [80, 81].map((slot) => ({ slot, ok: true }));
  assert.equal(line(ok, { slot: 82 }),
    "Stopped after 2 of 4, all verified: the connection was closed. 82 wasn't confirmed; the rest were not written.");
  assert.equal(line([], { slot: 80 }), "Stopped: the connection was closed. 80 wasn't confirmed; the rest were not written.");
  assert.equal(line([...ok, { slot: 82, ok: true }], { slot: 83 }),
    "Stopped after 3 of 4, all verified: the connection was closed. 83 wasn't confirmed.", "the last one: no rest");
  assert.equal(line(ok, { slot: 82 }, [{ slot: 81 }]),
    "Restored 2 of 4: 1 verified, 1 NOT verified (81; marked in red, see Help). " +
    "Stopped early: the connection was closed. 82 wasn't confirmed; the rest were not written.");
  assert.equal(writeResultText({ job: "restore", out: { results: [], failed: [], stopped, unconfirmed: null }, total: 4, labelOf: GP50.displayLabel }).text,
    "Stopped: the connection was closed. Nothing was written.", "cut before the first patch");
});

test("notes: a cut write lists only verified patches as written, the one not confirmed apart", () => {
  const items = [80, 81, 82].map((slot, i) => ({ fileName: `${slot}_P${i}.prst`, slot, patchName: `P${i}` }));
  const base = { job: "restore", to: GP50, source: "a.zip", plan: { items, skipped: [], overflow: [] }, replaced: () => "Old", when: "now" };
  const out = { results: [{ ...items[0], ok: true }], failed: [], stopped: "the connection was closed", unconfirmed: items[1] };
  const text = writeNotesText({ ...base, out });
  assert.match(text, /\nResult: Stopped after 1 of 3, all verified: the connection was closed\. 81 wasn't confirmed; the rest were not written\.\n/);
  assert.match(text, /\nWritten \(1\):\n80_P0\.prst -> 80 P0, replacing "Old"\n\n/);
  assert.match(text, /\nNot confirmed \(the write stopped during it; check it on the pedal\):\n- 81_P1\.prst -> 81\n/);
  assert.match(text, /\nNot written:\n- 82_P2\.prst -> 82: not reached \(the write stopped\)\.\n$/);
  assert.doesNotMatch(text, /81_P1\.prst -> 81: not reached/);

  const template = writeNotesText({ ...base, job: "template", source: "Base.prst", out });
  assert.match(template, /\nNot confirmed \(the write stopped during it; check it on the pedal\):\n- 81\n/);
  assert.match(template, /\n- 82: not reached \(the write stopped\); still holds "Old"\./);

  const first = writeNotesText({ ...base, out: { ...out, results: [], unconfirmed: items[0] } });
  assert.match(first, /\nResult: Stopped: the connection was closed\. 80 wasn't confirmed; the rest were not written\.\n/);
  assert.match(first, /\nWritten \(0\):\n  none\n/);
});

test("kept choices: a cut write's files are for its own pedal only, and given back once", () => {
  const kept = keptChoices();
  kept.hold("GP-50", { start: "80" });
  assert.equal(kept.take("GP-200"), null, "never offered to the other pedal");
  assert.deepEqual(kept.take("GP-50"), { start: "80" });
  assert.equal(kept.take("GP-50"), null, "once");
  kept.hold("GP-200", { start: "60-A" });
  kept.drop("GP-200"); // the write finished after all: nothing to retry
  assert.equal(kept.take("GP-200"), null);
});
