// The designed UI (DESIGN.md, "Designed UI"): one page, screens switched by
// #home / #backup / #restore / #template / #convert / #help, over the patch list. Thin by
// design: plans, texts and checks come from src/core/ (Node-tested); this
// file reads the inputs, renders, and logs. The developer test page
// (test.html, src/ui/testpage.js) runs the same core.
//
// Stage 4 (journal 2026-12-07, "Stage 4 draft, first comments" and "Both
// pedals again, each with Connect / Disconnect"): several pedals may be
// connected, each by its own Connect / Disconnect button under its drawing,
// one worked on at a time, picked by its drawing or its name in the header.
// The drawings shown are the pedals the last "Scan for Connected Pedals"
// found (developer, 2026-12-27) that are still plugged in: unplugging one
// removes it, only a scan shows one (developer, 2026-12-28). A scan connects
// nothing.
// The connections and the pedal worked on change only in setPedals, so the
// one worked on is always connected. Back up, Restore and Template work on
// it; files for another pedal are converted when chosen, the write
// confirmation names the conversion ("Show changes"), and the result
// shows a report per patch. Unplugging a pedal is noticed; plugging one in
// changes nothing until a scan. Convert needs no pedal: files in, converted files out.

import { CLI_WRITE_TIMING, WRITE_TIMING } from "../core/device.js";
import { GP200_KIND } from "../core/gp200-pedal.js";
import { GP5_WRITES_KEY, gp5WriteBlock } from "../core/gp5-pedal.js";
import { convertSummary, convertWarnings, packageConverted } from "../core/convert-files.js";
import { convertFiles, loadEffectMap, sortFiles, targetsFor } from "../core/pedal-files.js";
import { findPedals, KINDS, openPedal, PEDAL_KINDS, pedalOfFile, pedalOfPort, pickPedal, portsSeen } from "../core/pedals.js";
import { Logger } from "../core/log.js";
import { browserSummary, issueUrl } from "../core/report.js";
import {
  afterNames, backupSummary, clickRange, dragRange, goneText, headerPedals, homeView, keptChoices, parseRange, parseStart,
  notesFileName, notesTime, writeNotesText, reportHeading, reportRows, restoreConfirmText, restoreConfirmTitle, restoreSummary,
  scanView, screenAfterConnect, SCREENS, templateButtonText, templateConfirmText, templateConfirmTitle, templateMarks,
  templateScreenSummary, writeResultText,
} from "../core/screens.js";
import { planTemplate, recheckTemplate, templateFileProblem, templateSummary, templateWarnings } from "../core/template.js";
import { expandSources } from "../core/upload.js";
import { midiErrorLogText, midiErrorText } from "../core/midi-error.js";
import { createZip } from "../core/zip.js";
import { startOffline } from "./offline.js";
import { makeStats } from "./stats.js";
import { BUILD, VERSION } from "../version.js";

const $ = (id) => document.getElementById(id);
const PARAMS = new URLSearchParams(location.search);
const DEV = PARAMS.has("dev");
const FAKE = DEV && PARAMS.has("fake"); // the test suite's fake pedals, localhost only (fake-dev.js)
const GP5_GUARD = !FAKE || PARAMS.has("guard"); // no writing to a real GP-5 yet (writeBlock); &guard shows it with the fake one
const NOT_CONNECTED = "Connect the pedal first"; // rarely seen: these screens show the welcome panel until connected
const PEDAL_SCREENS = ["backup", "restore", "template"];
/** Template's From/To hints, per pedal: a typical block of new patches. */
const TEMPLATE_HINTS = { "GP-200": ["44-A", "51-D"], "GP-50": ["60", "69"], "GP-5": ["60", "69"] };

const log = new Logger({ onLine: appendLogLine });
const stats = makeStats(log, { dev: DEV }); // usage counts, live site only (DESIGN.md "Stats")

const freshRestore = () => ({ picked: null, error: null, source: "", converted: null, token: 0 });
const freshTemplate = () => ({ file: null, error: null, converted: null, written: null, token: 0 });
const freshConvert = () => ({ entries: null, notes: [], from: null, to: null, conv: null, error: null, source: "", saved: "", token: 0 });
/** The files and boxes of a write cut off by its pedal going, per pedal. */
const kept = keptChoices();

const state = {
  screen: "home",
  shown: null, // the screen last shown (a pedal screen shows the welcome panel until connected): its landing is counted
  midi: null,
  // Each connected pedal (pedals.js openPedal), and the one worked on
  // ("GP-200", "GP-50", "GP-5" or null; always a connected one). Only setPedals
  // changes them.
  conns: Object.fromEntries(PEDAL_KINDS.map((k) => [k, null])),
  kind: null,
  // namesBy[kind][slot]: undefined = not read yet, null = couldn't be read, else the patch name
  namesBy: Object.fromEntries(PEDAL_KINDS.map((k) => [k, []])),
  seen: null, // the ports the last scan saw that are still there (portsSeen); null until a scan
  ports: null, // findPedals' last answer, over those; null until a scan
  picked: {}, // each pedal's ports picked by hand, once it answered on them
  gone: null, // the last pedal dropped, and why: { k, msg }
  justScanned: false, // the scan button was the last thing to look at the ports
  unsupported: false, // this browser can't reach a pedal
  busy: false, // false | "connect" | "backup" | "restore" | "template"
  notes: null, // the last restore or Template write, for Save notes (writeNotesText's input)
  failedSlots: new Set(), // slots whose last write wasn't verified; marked in the list
  failedReadbacks: [],
  clickNext: { backup: "from", template: "from" },
  drag: null, // { anchor, moved } while the mouse is held down on the list
  dragEnded: false, // a drag just ended: ignore the click the browser may send
  restore: { ...freshRestore(), showAfter: false },
  template: { ...freshTemplate(), showAfter: false },
  convert: freshConvert(),
  tokens: 0,
  hiddenAt: null,
  lastVisibleAgainAt: -Infinity,
  wakeLock: null,
  timer: null,
  headerKey: "",
};

/** The pedal worked on, as the app knows it without the pedal (the GP-200's before Connect). */
const kind = () => KINDS[state.kind] ?? GP200_KIND;
/** The connection to the pedal worked on, or null. */
const pedal = () => (state.kind ? state.conns[state.kind] : null);
const connectedKinds = () => PEDAL_KINDS.filter((k) => state.conns[k]);
const names = () => state.namesBy[state.kind] ?? [];
const nameOf = (slot) => names()[slot] ?? null;
const lab = (slot) => kind().displayLabel(slot);

// ---- Start-up ---------------------------------------------------------------

$("version").textContent = `Version ${VERSION}`;
log.info(`GP-200 & GP-50 Patch Manager (designed UI), version ${VERSION}`);
const offline = startOffline(log, BUILD); // installed app and offline copy (DESIGN.md "Platform")
initList();

if (FAKE) {
  // no browser check: the fake pedals need no Web MIDI
} else if (!navigator.requestMIDIAccess) {
  showUnsupported("This browser can't reach the pedal: it has no Web MIDI. Please use Chrome or Edge on a computer (see Help). Convert doesn't need it.");
} else if (!window.isSecureContext) {
  showUnsupported("Web MIDI needs a secure page (https:// or localhost). Open the hosted version instead.");
}
if (DEV) {
  $("dev-log").hidden = false;
  log.info("Developer tools shown (?dev in the address)");
}
setPedalInputs();

addEventListener("hashchange", () => show(location.hash.slice(1)));
document.addEventListener("visibilitychange", onVisibilityChange);
$("scan").addEventListener("click", onScan);
$("pick-connect").addEventListener("click", onPickConnect);
for (const id of ["pick-kind", "in-port", "out-port"]) $(id).addEventListener("change", paint);
for (const b of document.querySelectorAll("button.connect")) {
  b.addEventListener("click", () => (state.conns[b.dataset.kind] ? onDisconnect(b.dataset.kind) : onConnect(b.dataset.kind)));
}
for (const b of document.querySelectorAll(".pedal-pick")) b.addEventListener("click", () => workOn(b.dataset.kind, "drawing"));
$("chips").addEventListener("click", (e) => {
  const chip = e.target.closest?.(".chip");
  if (chip) workOn(chip.dataset.kind, "header");
});

for (const id of ["from", "to", "start", "tfrom", "tto"]) {
  $(id).addEventListener("input", () => {
    if (id === "from") state.clickNext.backup = "from";
    if (id === "tfrom") state.clickNext.template = "from";
    paint();
  });
}
$("go-backup").addEventListener("click", onBackup);

$("pick").addEventListener("click", () => $("files").click());
$("files").addEventListener("change", onRestoreFiles);
$("show-now").addEventListener("click", () => setShowAfter("restore", false));
$("show-after").addEventListener("click", () => setShowAfter("restore", true));
$("go-restore").addEventListener("click", onRestore);

$("tpick").addEventListener("click", () => $("tfile").click());
$("tfile").addEventListener("change", onTemplateFile);
for (const id of ["tmode-empty", "tmode-all"]) $(id).addEventListener("change", paint);
$("tshow-now").addEventListener("click", () => setShowAfter("template", false));
$("tshow-after").addEventListener("click", () => setShowAfter("template", true));
$("go-template").addEventListener("click", onTemplate);
$("cpick").addEventListener("click", () => $("cfiles").click());
$("cfiles").addEventListener("change", onConvertFiles);
$("cto").addEventListener("change", () => convertFor($("cto").value));
$("go-convert").addEventListener("click", onSaveConverted);
$("conv-files").querySelector(".conv-rows").addEventListener("click", (e) => {
  if (toggleRow(e, state.convert.conv)) paint();
});

// The changes in the write confirmation: a click opens or closes a patch's row.
$("conv-confirm").querySelector(".conv-rows").addEventListener("click", (e) => {
  if (toggleRow(e, confirmChanges?.conv)) fillReport($("conv-confirm"), confirmChanges.conv, confirmChanges.start);
});

$("save-notes").addEventListener("click", saveNotes);
$("home-notes").addEventListener("click", saveNotes);
$("save-log").addEventListener("click", saveLog);
$("report").addEventListener("click", onReport);
$("dev-save-log").addEventListener("click", saveLog);
$("clear-log").addEventListener("click", () => {
  log.clear();
  $("log").textContent = "";
});
$("debug").addEventListener("change", () => {
  log.debugEnabled = $("debug").checked;
  log.info(`Debug logging ${$("debug").checked ? "on" : "off"}`);
});
$("failed-readbacks").addEventListener("click", () => {
  const zip = createZip(state.failedReadbacks.map((r) => ({ name: `failed_verify_${r.label}.prst`, data: r.roundtrip })));
  download(`${kind().filePrefix}_failed_readbacks.zip`, zip, "application/zip");
});

show(location.hash.slice(1));

// ---- Screens ----------------------------------------------------------------

function show(name) {
  if (!SCREENS.includes(name)) name = "home";
  if (name !== state.screen) log.info(`Screen: ${name}`);
  state.screen = name;
  // The home page (the title links to it) is the welcome panel. Until a
  // pedal is connected, the pedal screens show it too, with its one
  // control, Connect (developer, 2026-10-02; the scan since 2026-12-27).
  const welcome = name === "home" || (PEDAL_SCREENS.includes(name) && !pedal());
  const shown = welcome ? "home" : name;
  if (shown !== state.shown) stats.landing(shown);
  state.shown = shown;
  $("scr-connect").hidden = !welcome;
  for (const n of SCREENS) {
    if (n === "home") continue;
    $(`scr-${n}`).hidden = n !== name || welcome;
    const a = $(`nav-${n}`);
    a.classList.toggle("on", n === name);
    if (n === name) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  const noList = name === "help" || name === "convert" || welcome;
  $("listbox").hidden = noList;
  $("prog").hidden = noList;
  paint();
}

function setShowAfter(which, after) {
  state[which].showAfter = after;
  const [now, aft] = which === "restore" ? ["show-now", "show-after"] : ["tshow-now", "tshow-after"];
  $(now).classList.toggle("on", !after);
  $(aft).classList.toggle("on", after);
  $(now).setAttribute("aria-pressed", String(!after));
  $(aft).setAttribute("aria-pressed", String(after));
  paint();
}

// ---- The pedals connected, and the one worked on -----------------------------

/**
 * Change a pedal's connection, or the pedal worked on: the one place either
 * changes, so the pedal worked on is always a connected one (the first
 * draft once showed one that wasn't: journal 2026-12-07, "Two Connect
 * buttons"). After the change the pedal worked on is as pickPedal says:
 * `k` if `work` is set and it's connected, else the one worked on before if
 * still connected (connecting a second pedal doesn't change it: developer,
 * 2026-12-07), else the one left. When it changes, boxes, files and
 * list start afresh: the pedals label patches differently, and a file
 * chosen for one pedal would be the other's for the next (developer,
 * 2026-12-07: nothing carries over). But a write cut off by its pedal going
 * keeps its file and start slot for when that pedal is worked on again
 * (developer, 2026-12-11).
 * @param {string} k a pedal
 * @param {object|null|undefined} conn its new connection (pedals.js
 *   openPedal); null: it's no longer connected (closed here); undefined: unchanged
 * @param {boolean} [work] work on `k`
 */
function setPedals(k, conn, work = false) {
  if (conn !== undefined) {
    const old = state.conns[k];
    if (old && old !== conn) old.close();
    state.conns[k] = conn;
    state.namesBy[k] = [];
    state.headerKey = "";
    log.info(conn ? `Connected to the ${k}` : `The ${k} is no longer connected`);
  }
  const prev = state.kind;
  state.kind = pickPedal(prev, connectedKinds(), work ? k : null);
  if (state.kind !== prev) {
    if (conn === null && k === prev && writing()) kept.hold(k, choicesNow(state.busy));
    log.info(state.kind ? `Working on the ${state.kind}` + (prev ? ` (was the ${prev})` : "") : "No pedal to work on");
    clearFiles("restore");
    clearFiles("template");
    state.failedSlots.clear();
    state.failedReadbacks = [];
    state.clickNext = { backup: "from", template: "from" };
    setPedalInputs();
    buildList();
    setProgress("Ready."); // the last result was the other pedal's
    const held = state.kind ? kept.take(state.kind) : null;
    if (held) putBack(held);
  }
  show(state.screen);
}

/** What the Restore or Template screen has chosen, to give back after a cut write. */
function choicesNow(job) {
  return job === "restore"
    ? { job, restore: { ...state.restore }, text: $("files-text").textContent, start: $("start").value }
    : { job, template: { ...state.template }, text: $("tfile-text").textContent, from: $("tfrom").value, to: $("tto").value, all: $("tmode-all").checked };
}

function putBack(c) {
  log.info(`The ${state.kind}'s ${c.job} was cut off: its file and boxes are chosen again, to retry`);
  if (c.job === "restore") {
    state.restore = { ...c.restore, token: ++state.tokens, showAfter: state.restore.showAfter };
    $("files-text").textContent = c.text;
    $("start").value = c.start;
  } else {
    state.template = { ...c.template, token: ++state.tokens, showAfter: state.template.showAfter };
    $("tfile-text").textContent = c.text;
    $("tfrom").value = c.from;
    $("tto").value = c.to;
    $("tmode-all").checked = c.all;
    $("tmode-empty").checked = !c.all;
  }
}

/** Pick a connected pedal to work on (its drawing or its name in the header). */
function workOn(k, from) {
  if (state.busy || !state.conns[k] || k === state.kind) return;
  log.info(`Picked the ${k} (${from})`);
  $("connect-msg").textContent = "";
  setPedals(k, undefined, true);
}

/** The boxes, hints and labels that depend on the pedal worked on. */
function setPedalInputs() {
  const k = kind();
  const first = k.displayLabel(0);
  const last = k.displayLabel(k.count - 1);
  // Back up shows its default range in the boxes, not as grey hints
  // (developer, 2026-10-02).
  $("from").value = state.kind ? first : "";
  $("to").value = state.kind ? last : "";
  $("from").placeholder = first;
  $("to").placeholder = last;
  $("start").value = "";
  $("start").placeholder = k.startExample;
  $("tfrom").value = "";
  $("tto").value = "";
  [$("tfrom").placeholder, $("tto").placeholder] = TEMPLATE_HINTS[k.kind];
  $("tmode-empty-text").textContent = `Empty slots only (“${k.emptyName}”)`;
  $("pacing-row").hidden = !(DEV && k.kind === "GP-200"); // the GP-200's write pacing; the GP-50 has its own
}

// ---- The patch list ---------------------------------------------------------

function initList() {
  const list = $("list");
  list.addEventListener("click", onListClick);
  list.addEventListener("pointerdown", onListPointerDown);
  addEventListener("pointermove", onListPointerMove);
  addEventListener("pointerup", onListPointerUp);
  addEventListener("pointercancel", onListPointerUp);
  buildList();
}

/** One cell per patch of the pedal worked on: the GP-200's 64 banks of 4, the GP-50's and GP-5's 10 x 10. */
function buildList() {
  const list = $("list");
  const k = kind();
  list.classList.toggle("gp50", k.count === 100);
  list.setAttribute("aria-label", `Patches on the ${k.kind}`);
  const cells = [];
  for (let s = 0; s < k.count; s++) {
    const d = document.createElement("div");
    d.className = "cell";
    d.dataset.s = String(s);
    const l = document.createElement("span");
    l.className = "lab";
    l.textContent = lab(s);
    const n = document.createElement("span");
    n.className = "nm";
    d.append(l, n);
    cells.push(d);
  }
  list.replaceChildren(...cells);
}

/** The From/To boxes the list fills on this screen, or null (Restore, Help). */
function rangeBoxes() {
  if (state.screen === "backup") return ["from", "to"];
  if (state.screen === "template") return ["tfrom", "tto"];
  return null;
}

const cellSlot = (el) => {
  const c = el?.closest?.(".cell");
  return c ? Number(c.dataset.s) : undefined;
};

function onListClick(e) {
  if (state.dragEnded) { state.dragEnded = false; return; } // the drag already set the range
  const s = cellSlot(e.target);
  if (s === undefined || state.busy) return;
  const boxes = rangeBoxes();
  if (state.screen === "restore") {
    $("start").value = lab(s);
  } else if (boxes) {
    const r = clickRange(parseStart($(boxes[0]).value, kind()).slot, state.clickNext[state.screen], s);
    $(boxes[0]).value = lab(r.from);
    $(boxes[1]).value = lab(r.to);
    state.clickNext[state.screen] = r.next;
  }
  paint();
}

// Dragging across the list sets a From/To range (developer, 2026-10-05). A
// press and release on one patch stays a click; only reaching a second
// patch turns it into a drag.
function onListPointerDown(e) {
  state.dragEnded = false;
  const s = cellSlot(e.target);
  if (s === undefined || state.busy || e.button !== 0 || !rangeBoxes()) return;
  state.drag = { anchor: s, moved: false };
}

function onListPointerMove(e) {
  const d = state.drag;
  if (!d) return;
  const s = cellSlot(document.elementFromPoint(e.clientX, e.clientY));
  if (s === undefined || (!d.moved && s === d.anchor)) return;
  const boxes = rangeBoxes();
  if (!boxes) return;
  d.moved = true;
  const r = dragRange(d.anchor, s);
  if ($(boxes[0]).value === lab(r.from) && $(boxes[1]).value === lab(r.to)) return; // nothing new to paint
  $(boxes[0]).value = lab(r.from);
  $(boxes[1]).value = lab(r.to);
  paint();
}

function onListPointerUp() {
  const d = state.drag;
  state.drag = null;
  if (!d?.moved) return;
  const boxes = rangeBoxes();
  if (boxes) {
    state.clickNext[state.screen] = "from";
    log.info(`Range dragged on ${state.screen}: ${$(boxes[0]).value} to ${$(boxes[1]).value}`);
  }
  state.dragEnded = true;
}

/** Paint the list as the pedal is now, then let the screen add its range. */
function paintList(decorate) {
  const cells = $("list").children;
  const k = kind();
  const banks = k.kind === "GP-200"; // a line between banks of four (footswitches); the others have none
  $("list").classList.toggle("busy", Boolean(state.busy));
  for (let s = 0; s < cells.length; s++) {
    const c = cells[s];
    const n = names()[s];
    c.className = "cell" + (banks && s % 4 === 0 && s % 32 !== 0 ? " bankstart" : "") +
      (n === undefined || k.isEmpty(n) ? " def" : "") + (n === null ? " unread" : "") +
      (state.failedSlots.has(s) ? " bad" : "");
    c.querySelector(".nm").textContent = n === undefined ? "" : n === null ? "(couldn't read)" : n;
    c.title = n === undefined ? lab(s) : `${lab(s)} ${n ?? "(couldn't read)"}` +
      (state.failedSlots.has(s) ? " (last write NOT verified)" : "");
  }
  decorate?.(cells);
}

function markRange(cells, slots, kindOfMark) {
  slots.forEach((s, i) => {
    cells[s].classList.add(kindOfMark);
    if (kindOfMark === "over") cells[s].classList.remove("def"); // shown as about to be replaced
    if (i === 0 || i === slots.length - 1) cells[s].classList.add("end");
  });
}

// ---- Painting each screen ---------------------------------------------------

function paint() {
  const busy = Boolean(state.busy);
  for (const id of ["from", "to", "start", "tfrom", "tto", "pick", "tpick", "tmode-empty", "tmode-all", "pacing", "cpick"]) {
    $(id).disabled = busy;
  }
  $("failed-readbacks").disabled = !state.failedReadbacks.length;
  // Save notes: greyed until a restore or Template write has ended. On Home
  // only after a write the pedal was unplugged in (the progress line is hidden there).
  $("save-notes").disabled = busy || !state.notes;
  $("save-notes").title = state.notes ? `Save what the last ${state.notes.job} wrote, and what it didn't, as a text file` : "Nothing written yet";
  $("home-notes-row").hidden = !(state.notes?.cut && $("connect-msg").textContent);
  paintHeader();
  paintHome();
  if (state.screen === "backup") paintBackup();
  else if (state.screen === "restore") paintRestore();
  else if (state.screen === "template") paintTemplate();
  else if (state.screen === "convert") paintConvert();
}

/**
 * The header: a button per pedal, always (developer, 2026-12-07): the one
 * worked on filled in its colour, a connected one outlined (click to work
 * on it), one not connected faded and not clickable (aria-disabled, so its
 * hover text still shows).
 */
function paintHeader() {
  const key = `${connectedKinds().join(",")}|${state.kind}|${state.busy}`;
  if (key === state.headerKey) return;
  state.headerKey = key;
  $("chips").replaceChildren(...headerPedals(connectedKinds(), state.kind, PEDAL_KINDS).map((p) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `chip ${KINDS[p.kind].filePrefix} ${p.state}` + (p.state === "working" ? " on" : "");
    b.dataset.kind = p.kind;
    b.textContent = p.kind;
    b.setAttribute("aria-pressed", String(p.state === "working"));
    b.title = p.title;
    if (!p.clickable && p.state !== "working") b.setAttribute("aria-disabled", "true");
    b.disabled = Boolean(state.busy) && p.state !== "working";
    return b;
  }));
}

/** The welcome panel: the scan and what it found; each pedal's drawing and Connect / Disconnect; once connected, which pedal is worked on. */
function paintHome() {
  const view = homeView(connectedKinds(), state.kind, PEDAL_KINDS, Object.keys(state.ports?.found ?? {}));
  const connected = view.head !== null;
  $("connect-area").hidden = connected;
  $("connected-note").hidden = !connected;
  if (connected) {
    $("home-head").textContent = view.head;
    $("home-line").textContent = view.line ?? "";
    $("home-pedal").textContent = state.kind;
  }
  for (const card of document.querySelectorAll(".pedal-card")) {
    const p = view.pedals[card.dataset.kind];
    card.className = `pedal-card ${p.state}`;
    card.hidden = !p.shown;
    const pick = card.querySelector(".pedal-pick");
    pick.disabled = p.state !== "connected" || Boolean(state.busy);
    pick.setAttribute("aria-label", p.caption);
    card.querySelector(".cap").textContent = p.caption;
    const b = card.querySelector("button.connect");
    b.textContent = p.button;
    // Traffic lights (developer, 2026-12-07): Connect green, Disconnect red.
    b.classList.toggle("go", p.state === "absent");
    b.classList.toggle("stop", p.state !== "absent");
    b.disabled = Boolean(state.busy) || state.unsupported;
  }
  $("scan").disabled = Boolean(state.busy) || state.unsupported;
  // The next step stands out: the scan until a pedal shows, then its Connect.
  $("scan").classList.toggle("quiet", Object.values(view.pedals).some((p) => p.shown));
  const scan = scanView(state.ports, connectedKinds(), PEDAL_KINDS, state.justScanned);
  $("scan-msg").textContent = scan.text;
  paintPicker(scan.picker);
}

/** The manual port picker, for pedals the scan couldn't place by their ports' names. */
function paintPicker(kinds) {
  $("port-picker").hidden = !kinds.length;
  if (!kinds.length) return;
  const { inputs, outputs } = state.ports.pickable;
  const choose = ["", "Choose\u2026"];
  fillSelect($("pick-kind"), [choose, ...kinds.map((k) => [k, k])]);
  fillSelect($("in-port"), [choose, ...inputs.map((p) => [p.id, p.name || "(no name)"])]);
  fillSelect($("out-port"), [choose, ...outputs.map((p) => [p.id, p.name || "(no name)"])]);
  for (const id of ["pick-kind", "in-port", "out-port"]) $(id).disabled = Boolean(state.busy);
  $("pick-connect").disabled = Boolean(state.busy) || !manualPick();
}

/** Set a select's options ([value, text]), keeping the choice while it's still there. */
function fillSelect(select, options) {
  const key = JSON.stringify(options);
  if (select.dataset.key === key) return;
  const previous = select.value;
  select.dataset.key = key;
  select.replaceChildren(...options.map(([value, text]) => new Option(text, value)));
  select.value = options.some(([value]) => value === previous) ? previous : options[0]?.[0] ?? "";
}

/** The reason a button is greyed out, or "" if it can be pressed. */
function blocker(extra) {
  if (state.busy) return busyText();
  if (!pedal()) return NOT_CONNECTED;
  return extra ?? "";
}

/**
 * Why the pedal worked on mustn't be written, or null: a GP-5, until its test
 * page has passed on it (gp5-pedal.js, gp5WriteBlock). Goes at stage 5.
 */
function writeBlock() {
  if (state.kind !== "GP-5" || !GP5_GUARD) return null;
  let stored = null;
  try { stored = localStorage.getItem(GP5_WRITES_KEY); } catch { /* storage off: no go-ahead */ }
  return gp5WriteBlock(stored);
}

function busyText() {
  return { connect: "Reading the pedal...", backup: "Backing up...", restore: "Restoring...", template: "Writing..." }[state.busy];
}

function paintBackup() {
  const r = parseRange($("from").value, $("to").value, kind());
  const why = blocker(r.error);
  $("go-backup").disabled = Boolean(why);
  $("why-backup").textContent = why;
  $("sum-backup").textContent = r.slots ? backupSummary(r.slots, nameOf, kind()) : "";
  paintList((cells) => r.slots && markRange(cells, r.slots, "sel"));
}

function restorePlan() {
  const st = parseStart($("start").value, kind());
  const { picked, error } = state.restore;
  if (error) return { st, error };
  if (st.error) return { st, error: picked ? st.error : `Enter a start slot and choose files` };
  if (!picked) return { st, error: "Choose files to restore" };
  const plan = kind().planRestore(picked.ordered, st.slot);
  if (!plan.items.length) return { st, plan, error: "Nothing to write" };
  return { st, plan };
}

function paintRestore() {
  const { st, plan, error } = restorePlan();
  const why = blocker(writeBlock() ?? error);
  const conv = state.restore.converted;
  const n = plan?.items.length ?? 0;
  $("go-restore").disabled = Boolean(why);
  $("go-restore").textContent = n ? `Restore ${n}${conv ? " converted" : ""} patch${n === 1 ? "" : "es"}` : "Restore";
  $("why-restore").textContent = why;
  $("show-after").disabled = !plan?.items.length;
  const sum = plan ? restoreSummary(plan, nameOf, kind()) : null;
  $("sum-restore").textContent = sum?.text ?? "";
  $("over-restore").textContent = sum?.overflowText ?? "";
  showList($("warn-restore"), [...(state.restore.picked?.notes ?? []), ...(plan ? kind().restoreWarnings(plan).filter((w) => !w.includes("don't fit")) : [])]);
  const after = state.restore.showAfter && plan ? afterNames(plan.items) : null;
  paintList((cells) => {
    if (!plan) {
      if (st.slot !== undefined) cells[st.slot].classList.add("start");
      return;
    }
    markRange(cells, plan.items.map((it) => it.slot), "over");
    for (const it of plan.items) {
      const c = cells[it.slot];
      c.title = `${lab(it.slot)}: ${it.fileName} replaces "${nameOf(it.slot) ?? "(not read)"}"`;
      if (after) {
        c.querySelector(".nm").textContent = after.get(it.slot);
        c.classList.add("new");
      }
    }
    for (const sk of plan.skipped) {
      const s = parseStart(sk.label, kind()).slot;
      if (s !== undefined) cells[s].title = `${lab(s)}: ${sk.fileName} is ${sk.reason}`;
    }
  });
}

/** Open or close the row a click landed on; true if it was one. */
function toggleRow(e, conv) {
  const row = e.target.closest?.(".row");
  if (!row || !conv) return false;
  const i = Number(row.dataset.i);
  conv.open = conv.open === i ? -1 : i;
  return true;
}

/** A conversion's changes in a box: one row per patch, a click opens a row. */
function fillReport(box, conv, start) {
  const from = KINDS[conv.from];
  const to = KINDS[conv.to];
  const rows = reportRows(conv.ordered, { from, to, start });
  const head = reportHeading(rows, from, to);
  const key = JSON.stringify([head, rows.map((r) => [r.src, r.dst, r.lines]), conv.open]);
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  const title = box.querySelector(".conv-title");
  if (title) title.textContent = head.title;
  const sub = box.querySelector(".conv-sub");
  if (sub) sub.textContent = head.sub;
  box.querySelector(".conv-rows").replaceChildren(...rows.map((r, i) => {
    const row = document.createElement("div");
    row.className = "row";
    row.dataset.i = String(i);
    const open = conv.open === i;
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-expanded", String(open));
    const span = (cls, text) => Object.assign(document.createElement("span"), { className: cls, textContent: text });
    b.append(span("arrow", open ? "▾" : "▸"), span("src", r.src), span("to", "→"), span("dst", r.dst), span("count", r.count));
    row.append(b);
    if (open) {
      if (r.table.length) row.append(moduleTableEl(r.table, from, to));
      const ul = document.createElement("ul");
      ul.append(...r.lines.map((l) => Object.assign(document.createElement("li"), { textContent: l })));
      row.append(ul);
    }
    return row;
  }));
}

/** A converted patch's modules, source to target, as a table (the saved report's, on screen). */
function moduleTableEl(table, from, to) {
  const t = document.createElement("table");
  t.className = "modmap";
  const tr = (cells, tag = "td") => {
    const e = document.createElement("tr");
    e.append(...cells.map(([text, cls]) => Object.assign(document.createElement(tag), { textContent: text, className: cls ?? "" })));
    return e;
  };
  const onOff = (on) => [on ? "on" : "off", on ? "on" : "off"];
  t.append(tr([[from.kind], [""], [""], [""], [to.kind], [""], [""]], "th"),
    ...table.map((r) => tr([[r.module], [r.effect], onOff(r.on), ["→", "to"],
      ...(r.to ? [[r.to.module], [r.to.effect], onOff(r.to.on)] : [["left out", "lost"], [""], [""]])])));
  return t;
}

/** What the last Template write was for: another range, mode or file is a new write. */
const templateKey = () => `${$("tfrom").value.trim()}|${$("tto").value.trim()}|${$("tmode-all").checked}`;

function templatePlan() {
  const k = kind();
  const fromText = $("tfrom").value.trim();
  const toText = $("tto").value.trim();
  if (!fromText || !toText) return { error: `Enter From and To (e.g. ${TEMPLATE_HINTS[k.kind].join(" and ")})` };
  const r = parseRange(fromText, toText, k);
  if (r.error) return r;
  if (state.template.error) return { slots: r.slots, error: state.template.error };
  if (!state.template.file) return { slots: r.slots, error: "Choose a .prst file" };
  if (!pedal()) return { slots: r.slots, error: NOT_CONNECTED };
  if (state.template.written !== null && state.template.written === templateKey()) {
    return { slots: r.slots, error: "Written. Change the range or choose another file to write again" };
  }
  const mode = $("tmode-all").checked ? "all" : "empty";
  const plan = planTemplate(state.template.file, r.slots, nameOf, mode, k);
  return { slots: r.slots, plan, error: plan.items.length ? null : "Nothing to write" };
}

function paintTemplate() {
  const { slots, plan, error } = templatePlan();
  const why = blocker(writeBlock() ?? error);
  $("go-template").disabled = Boolean(why);
  $("go-template").textContent = templateButtonText(plan, Boolean(state.template.converted));
  $("why-template").textContent = why;
  $("tshow-after").disabled = !plan?.items.length;
  $("sum-template").textContent = plan ? templateScreenSummary(plan).text : "";
  showList($("warn-template"), plan ? templateWarnings(plan).filter((w) => !w.startsWith("Nothing to write")) : []);
  paintList((cells) => {
    for (const [s, mark] of templateMarks(slots, plan)) {
      cells[s].classList.add(mark);
      if (mark === "over") cells[s].classList.remove("def"); // shown as about to be replaced
    }
    if (slots) for (const s of [slots[0], slots[slots.length - 1]]) cells[s].classList.add("end");
    if (!plan) return;
    for (const it of plan.items) {
      const c = cells[it.slot];
      c.title = `${lab(it.slot)}: ${plan.fileName} replaces "${it.replaces ?? "(not read)"}"`;
      if (state.template.showAfter) {
        c.querySelector(".nm").textContent = plan.patchName;
        c.classList.add("new");
      }
    }
    for (const kept of plan.kept) {
      cells[kept.slot].title = `${lab(kept.slot)}: kept (${kept.name === null ? "couldn't be read" : `"${kept.name}" is one of your patches`})`;
    }
  });
}

// ---- Finding the pedals -----------------------------------------------------

/**
 * "Scan for Connected Pedals" (developer, 2026-12-27): ask the browser for
 * the MIDI ports (it shows none until the user allows it) and list the
 * pedals among them. Connects nothing.
 */
async function onScan() {
  if (state.busy || state.unsupported) return;
  log.info("Scan for pedals pressed");
  $("connect-msg").textContent = "";
  setBusy("connect");
  try {
    if (!state.midi) {
      if (FAKE) {
        const { fakeAccess } = await import("./fake-dev.js");
        state.midi = await fakeAccess(log);
      } else {
        log.info("Requesting MIDI access (with SysEx)...");
        state.midi = await navigator.requestMIDIAccess({ sysex: true });
      }
      state.midi.addEventListener("statechange", onPortStateChange);
    }
    readPorts(true);
    $("port-picker").open = scanView(state.ports, connectedKinds(), PEDAL_KINDS, true).open;
  } catch (e) {
    if (!state.midi) log.warn(midiErrorLogText(e, await midiPermission()));
    const msg = midiErrorText(e, "");
    $("connect-msg").textContent = msg;
    log.error(msg);
  } finally {
    setBusy(false);
  }
}

const live = (port) => port && port.state !== "disconnected";

/**
 * Sort the ports into pedals. A scan takes every port the browser shows now;
 * a port change after one only takes away what went, so a pedal unplugged
 * isn't left on Home as found, and one plugged in waits for a scan
 * (developer, 2026-12-28).
 */
function readPorts(scanned = false) {
  const ins = [...state.midi.inputs.values()].filter(live);
  const outs = [...state.midi.outputs.values()].filter(live);
  const before = JSON.stringify(state.ports?.lines);
  state.seen = portsSeen(scanned ? null : state.seen, ins, outs);
  state.ports = findPedals(state.seen.inputs, state.seen.outputs, { ...state.picked, ...Object.fromEntries(connectedKinds().map((k) => [k, state.conns[k]])) });
  const changed = JSON.stringify(state.ports.lines) !== before;
  if (scanned || changed) for (const l of state.ports.lines) log.info(l);
  state.justScanned = scanned || (state.justScanned && !changed);
}

/** The port picker's choice, or null until a pedal and both its ports are chosen. */
function manualPick() {
  const k = $("pick-kind").value;
  const input = state.midi?.inputs.get($("in-port").value);
  const output = state.midi?.outputs.get($("out-port").value);
  return k && live(input) && live(output) ? { k, pair: { input, output } } : null;
}

function onPickConnect() {
  const pick = manualPick();
  if (!pick) return;
  log.info(`Ports picked by hand for the ${pick.k}: in="${pick.pair.input.name}" out="${pick.pair.output.name}"`);
  onConnect(pick.k, pick.pair);
}

// ---- Connecting: one pedal, by its own button --------------------------------

/**
 * A pedal's Connect button: connect to it and read its list. The other
 * pedals stay connected, and the one worked on stays so (developer,
 * 2026-12-07). A pedal counts as connected only once it answers (its
 * connect()).
 * @param {string} k "GP-200", "GP-50" or "GP-5"
 * @param {{input: object, output: object}} [byHand] its ports, from the port picker
 */
async function onConnect(k, byHand) {
  const pair = byHand ?? state.ports?.found[k];
  if (state.busy || state.unsupported || state.conns[k] || !pair) return;
  log.info(`Connect ${k} pressed`);
  state.justScanned = false;
  // Stay on the connect screen (developer, 2026-12-07): a pedal screen
  // showing the welcome panel becomes #home, so nothing seems to jump.
  const next = screenAfterConnect(location.hash.slice(1));
  if (location.hash.slice(1) !== next) location.hash = next;
  show(next);
  $("connect-msg").textContent = "";
  setBusy("connect");
  let conn = null;
  try {
    log.info(`Connecting the ${k}: in="${pair.input.name}" out="${pair.output.name}"`);
    conn = openPedal(k, { ...pair, log });
    await conn.connect();
    if (byHand) state.picked[k] = byHand;
    setPedals(k, conn);
    readPorts();
    if (conn.notice) {
      $("connect-msg").textContent = conn.notice;
      log.warn(conn.notice);
    }
    stats.action("connect");
    await refreshList(k, `Reading the ${k}'s patches`);
  } catch (e) {
    if (conn && state.conns[k] !== conn) conn.close();
    const msg = midiErrorText(e, k, Boolean(byHand));
    $("connect-msg").textContent = msg;
    log.error(msg);
  } finally {
    setBusy(false);
  }
}

/** A pedal's Disconnect button: let it go; another, if connected, is worked on. */
function onDisconnect(k) {
  if (state.busy || !state.conns[k]) return;
  log.info(`Disconnect ${k} pressed`);
  $("connect-msg").textContent = "";
  setPedals(k, null);
}

/** The browser's state for sysex MIDI, for the log when a request fails. */
async function midiPermission() {
  try {
    return (await navigator.permissions.query({ name: "midi", sysex: true })).state;
  } catch (e) {
    return `unknown (${e?.name ?? "error"})`;
  }
}

/**
 * A port changed. A connected pedal's port going away drops that pedal at
 * once (Edge reports it within a moment: journal 2026-12-07, "Two pedals on
 * real hardware"). A pedal plugged in changes nothing on Home until a scan
 * (developer, 2026-12-28).
 */
function onPortStateChange(e) {
  const p = e.port;
  log.info(`MIDI port ${p.type} "${p.name}" is now ${p.state}/${p.connection}`);
  const k = pedalOfPort(state.conns, p);
  readPorts();
  if (live(p) && !state.seen[`${p.type}s`].some((s) => s.id === p.id)) log.info(`  plugged in since the last scan: the next one shows it`);
  const { gone } = state;
  if (gone && !state.ports.found[gone.k] && $("connect-msg").textContent === goneText(gone.k, gone.msg, true)) {
    $("connect-msg").textContent = goneText(gone.k, gone.msg, false); // it had only stopped answering; now unplugged too
  }
  if (p.state === "disconnected" && k) dropPedal(k, `The ${k} was disconnected.`);
  paint();
}

/**
 * Treat a pedal as gone. If it was the one worked on, the home page comes
 * back with the chosen files cleared, and another pedal (if connected) is
 * worked on (developer, 2026-12-07). `msg` shows under the drawings. Convert
 * works with no pedal, so it stays, unless a write was cut off.
 */
function dropPedal(k, msg) {
  if (!state.conns[k]) return;
  log.warn(`Connection dropped: ${msg}`);
  const wasWorking = k === state.kind;
  setPedals(k, null);
  if (wasWorking) {
    // A confirmation still open was for this pedal: Cancel, so it can't go to the other.
    if ($("confirm").open) $("confirm").close();
    if (state.screen !== "convert" || writing()) {
      if (location.hash.slice(1) !== "home") location.hash = "home";
      show("home");
    }
  }
  state.gone = { k, msg };
  $("connect-msg").textContent = goneText(k, msg, Boolean(state.ports?.found[k]));
  paint();
}

/**
 * Re-read every name of a pedal so the list shows what's on it (on connect
 * and after every write, also one that stopped early or failed).
 * @param {string} k the pedal
 * @param {string} what progress text while reading
 * @param {boolean} [keepMessage] leave the progress line's result in place
 */
async function refreshList(k, what, keepMessage = false) {
  const conn = state.conns[k];
  if (!conn) return;
  const wasBusy = state.busy;
  if (!wasBusy) setBusy("connect");
  const previous = keepMessage ? [$("prog-label").innerHTML, $("prog-time").textContent] : null;
  try {
    const { names: read, skipped } = await conn.readNames({
      onProgress: ({ done, total }) => {
        if (!keepMessage) setProgress(`${what}: ${done} of ${total}`);
      },
    });
    if (state.conns[k] !== conn) return; // unplugged meanwhile
    state.namesBy[k] = read;
    log.info(`The ${k}'s list: ${read.length} patch name(s) read` + (skipped.length ? `, ${skipped.length} not` : ""));
    if (!keepMessage) {
      setProgress(skipped.length
        ? `Read the ${k}: ${skipped.length} patch(es) couldn't be read (${skipped.join(", ")}); they show as "(couldn't read)".`
        : "Ready.", skipped.length ? "failed" : "");
    } else {
      $("prog-label").innerHTML = previous[0];
      if (skipped.length) appendProgress(` The list couldn't re-read ${skipped.length} patch(es): ${skipped.join(", ")}.`);
    }
  } catch (e) {
    if (state.conns[k] !== conn) return; // unplugged meanwhile: dropPedal has said so
    if (keepMessage) throw e;
    log.error(`Couldn't read the ${k}'s patches: ${e?.stack ?? e}`);
    setProgress(`Couldn't read the ${k}'s patches: ${e?.message ?? e}`, "failed");
    dropPedal(k, `The ${k} stopped answering while its patches were read. Check the USB cable.`);
  } finally {
    if (!wasBusy) setBusy(false);
  }
}

// ---- Back up ----------------------------------------------------------------

async function onBackup() {
  const r = parseRange($("from").value, $("to").value, kind());
  const conn = pedal();
  if (r.error || !conn) return;
  const slots = r.slots;
  const k = kind();
  showList($("warn-backup"), []);
  setBusy("backup");
  log.info(`Backing up ${slots.length} ${k.kind} slot(s): ${lab(slots[0])} to ${lab(slots.at(-1))}`);
  try {
    const result = await conn.readPatches(slots, {
      onProgress: ({ done, total, label }) => setProgress(`Reading ${done} of ${total}: ${label}`),
    });
    const list = state.namesBy[k.kind];
    if (state.conns[k.kind] === conn) { // not unplugged meanwhile
      for (const e of result.entries) list[e.slot] = e.name; // just read from the pedal
      for (const l of result.skipped) {
        const s = parseStart(l, k).slot;
        if (s !== undefined) list[s] = null;
      }
    }
    const pkg = k.backupFile(slots, result);
    if (pkg) {
      download(pkg.fileName, pkg.bytes, pkg.fileName.endsWith(".zip") ? "application/zip" : "application/octet-stream");
      log.info(`Saved ${pkg.fileName} (${result.entries.length} patch(es))`);
      stats.action("backup");
      setProgress(`Saved ${pkg.fileName}: ${result.entries.length} patch(es) in ${(result.elapsedMs / 1000).toFixed(1)} s.`,
        result.skipped.length ? "failed" : "done");
    } else {
      setProgress("Nothing could be read; nothing saved.", "failed");
    }
    const { warnings } = result;
    for (const w of warnings) log.warn(w);
    showList($("warn-backup"), warnings);
  } catch (e) {
    log.error(`Backup failed: ${e?.stack ?? e}`);
    setProgress(`Backup failed: ${e?.message ?? e}`, "failed");
  } finally {
    setBusy(false);
  }
}

// ---- Files for Restore, Template and Convert --------------------------------

/** Forget a screen's chosen files (a new choice, Cancel, or another pedal). */
function clearFiles(which) {
  const token = ++state.tokens; // a question or conversion still running for the old choice is dropped
  if (which === "restore") {
    state.restore = { ...state.restore, ...freshRestore(), token };
    $("files").value = "";
    $("files-text").textContent = "No files chosen";
  } else {
    state.template = { ...state.template, ...freshTemplate(), token };
    $("tfile").value = "";
    $("tfile-text").textContent = "No file chosen";
  }
}

/**
 * Files for another pedal are converted at once, in memory, in the source
 * pedal's order, each with a report (developer, 2026-12-08: no question at
 * the choice; the Restore or Write confirmation names the conversion and
 * offers the changes, and the result shows them).
 * @param {"restore"|"template"|"convert"} which the screen
 * @param {{from: string, to: string}} pedals the source and the target
 * @returns {Promise<object|null>} convertFiles' result plus {from, to, open}, or null (another choice, or the pedal went, meanwhile)
 */
async function convertChosen(which, entries, { from, to }) {
  const token = state[which].token;
  const map = await loadEffectMap();
  if (state[which].token !== token) return null;
  const conv = convertFiles(entries, { from, to, map, log });
  return { ...conv, from, to, open: 0 };
}

// ---- Restore ----------------------------------------------------------------

async function onRestoreFiles() {
  const files = [...$("files").files];
  const k = kind();
  state.restore = { ...state.restore, ...freshRestore(), token: ++state.tokens };
  const token = state.restore.token;
  if (!files.length) {
    $("files-text").textContent = "No files chosen";
    return paint();
  }
  const source = files.length === 1 ? files[0].name : `${files.length} files`;
  try {
    const picked = await Promise.all(files.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })));
    const { entries, notes } = await expandSources(picked);
    if (state.restore.token !== token) return;
    log.info(`Restore files: ${files.map((f) => f.name).join(", ")}; ${entries.length} patch(es)`);
    for (const n of notes) log.warn(n);
    const sort = sortFiles(entries, k.kind);
    for (const l of sort.lines) log.info(l);
    state.restore.source = source;
    if (sort.convert) {
      $("files-text").textContent = `${source} (${sort.pedal} patches)`;
      paint();
      const conv = await convertChosen("restore", entries, { from: sort.pedal, to: k.kind });
      if (!conv) return paint();
      state.restore.converted = conv;
      state.restore.picked = { ordered: conv.ordered, notes };
      $("files-text").textContent = `${source}: ${conv.converted} ${conv.from} patch(es), to be converted for the ${k.kind}, in order of ${conv.orderedBy}` +
        (conv.failed ? `; ${conv.failed} couldn't be converted` : "");
    } else {
      const { ordered, orderedBy } = k.orderFiles(entries);
      state.restore.picked = { ordered, notes };
      $("files-text").textContent = `${source}: ${entries.length} patch(es), in order of ${orderedBy}`;
      log.info(`Restore files ordered by ${orderedBy}`);
    }
  } catch (e) {
    if (state.restore.token !== token) return;
    state.restore.error = e.message;
    $("files-text").textContent = files.map((f) => f.name).join(", ");
    log.warn(`Restore files rejected: ${e.message}`);
  }
  paint();
}

async function onRestore() {
  const { plan } = restorePlan();
  const conn = pedal();
  if (!plan?.items.length || !conn) return;
  const token = state.restore.token;
  const n = plan.items.length;
  const start = parseStart($("start").value, kind()).slot;
  const changes = state.restore.converted ? { conv: state.restore.converted, start } : null;
  const from = changes ? KINDS[changes.conv.from] : null;
  if (!await confirmDialog(restoreConfirmTitle(plan, kind()), restoreConfirmText(plan, nameOf, kind(), from), `Restore ${n} patch${n === 1 ? "" : "es"}`, changes)) {
    log.info("Restore cancelled at the confirmation; nothing written");
    return;
  }
  if (pedal() !== conn) return log.warn("The pedal changed while the question was open; nothing written");
  for (const w of kind().restoreWarnings(plan)) log.warn(w);
  if (state.restore.converted) {
    for (const it of plan.items) log.info(`${it.label} "${it.patchName}" converted from the ${state.restore.converted.from}: ${it.report.notes.length} change(s)`);
  }
  const ok = await runWrite(conn, "restore", plan.items, `Restoring ${n} patch(es) to the ${kind().kind}, ${lab(plan.items[0].slot)}-${lab(plan.items.at(-1).slot)}`,
    `Restored ${n} patch${n === 1 ? "" : "es"}${changes ? ", converted" : ""}`, {
      confirmed: true,
      notes: { plan, source: state.restore.source, from },
    });
  // Done: nothing is left looking ready to write again (developer, 2026-12-08). A failed or stopped write keeps the files, to retry.
  if (ok && state.restore.token === token) {
    clearFiles("restore");
    paint();
  }
}

/** Save notes: the last restore or Template write, as a text file (developer, 2026-12-07). */
function saveNotes() {
  const nt = state.notes;
  if (!nt) return;
  const fileName = notesFileName(nt.job, nt.source, nt.to, nt.from);
  download(fileName, new TextEncoder().encode(writeNotesText(nt)), "text/plain");
  log.info(`Saved ${fileName}`);
}

// ---- Template ---------------------------------------------------------------

async function onTemplateFile() {
  const f = $("tfile").files[0];
  const k = kind();
  state.template = { ...state.template, ...freshTemplate(), token: ++state.tokens };
  const token = state.template.token;
  if (!f) {
    $("tfile-text").textContent = "No file chosen";
    return paint();
  }
  const data = new Uint8Array(await f.arrayBuffer());
  if (state.template.token !== token) return;
  let file = { name: f.name, data };
  state.template.source = f.name;
  try {
    const zip = templateFileProblem(data);
    if (zip) throw new Error(zip);
    const from = pedalOfFile(data);
    if (from && from !== k.kind) {
      log.info(`Template file ${f.name} is a ${from} patch: converting it for the ${k.kind}`);
      $("tfile-text").textContent = `${f.name} (a ${from} patch)`;
      paint();
      const conv = await convertChosen("template", [file], { from, to: k.kind });
      if (!conv) return paint();
      const e = conv.ordered[0];
      if (e.problem) throw new Error(`${f.name}: ${e.problem}`);
      state.template.converted = conv;
      file = { name: f.name, data: e.data };
    }
    state.template.file = file;
    const name = k.checkFile(file).patchName; // validates the file
    $("tfile-text").textContent = `${f.name} ("${name}")` + (state.template.converted ? `, converted from the ${from}` : "");
    log.info(`Template file: ${f.name}, patch "${name}"` + (state.template.converted ? `, converted from the ${from}` : ""));
  } catch (e) {
    if (state.template.token !== token) return;
    state.template = { ...state.template, file: null, converted: null, error: e.message };
    $("tfile-text").textContent = f.name;
    log.warn(`Template file rejected: ${e.message}`);
  }
  paint();
}

async function onTemplate() {
  const { plan } = templatePlan();
  const conn = pedal();
  if (!plan?.items.length || !conn) return;
  const n = plan.items.length;
  const k = state.kind;
  const changes = state.template.converted ? { conv: state.template.converted, start: undefined } : null;
  const from = changes ? KINDS[changes.conv.from] : null;
  const okLabel = changes ? templateButtonText(plan, true) : `Write to ${n} slot${n === 1 ? "" : "s"}`;
  if (!await confirmDialog(templateConfirmTitle(plan), templateConfirmText(plan, from), okLabel, changes)) {
    log.info("Template cancelled at the confirmation; nothing written");
    return;
  }
  log.info(`Template plan (${kind().kind}): ${templateSummary(plan)}`);
  for (const w of templateWarnings(plan)) log.warn(w);
  setBusy("template");
  let check;
  try {
    if (pedal() !== conn) return log.warn("The pedal changed while the question was open; nothing written");
    setProgress("Checking the range on the pedal before writing");
    check = await recheckTemplate(conn, plan, { log });
    if (pedal() === conn) for (const [s, name] of check.names) names()[s] = name; // the list shows what was just read
  } catch (e) {
    log.error(`Template stopped: ${e?.stack ?? e}`);
    // Unplugged: Home already says so, and this isn't the other pedal's result.
    if (state.conns[k] === conn) setProgress(`Template stopped before writing: ${e?.message ?? e}`, "failed");
    setBusy(false);
    return;
  }
  if (pedal() !== conn) return setBusy(false); // unplugged during the check
  if (!check.ok) {
    setBusy(false);
    const changes = check.changed.map((c) => `${lab(parseStart(c.label, kind()).slot)} "${c.was ?? "not read"}" is now "${c.now ?? "unreadable"}"`);
    setProgress(`The pedal changed since its patches were read (${changes.join("; ")}). Nothing written. ` +
      "The plan below is updated; check it and write again.", "failed");
    paint();
    return;
  }
  const ok = await runWrite(conn, "template", plan.items, `Writing ${plan.fileName} to ${n} ${kind().kind} slot(s)`,
    `Wrote ${plan.fileName} to ${n} slot${n === 1 ? "" : "s"}${changes ? ", converted" : ""}`, {
      confirmed: true,
      notes: {
        plan, source: state.template.source, from,
        templateReport: state.template.converted?.ordered[0]?.report,
      },
    });
  // Done: the button waits for a different range or mode (a template is often reused on another range).
  if (ok) {
    state.template.written = templateKey();
    paint();
  }
}

// ---- Convert: files in, converted files out, no pedal -------------------------

async function onConvertFiles() {
  const files = [...$("cfiles").files];
  state.convert = { ...freshConvert(), token: ++state.tokens };
  const c = state.convert;
  $("cfiles").value = ""; // the same file can be chosen again
  if (!files.length) return paint();
  c.source = files.length === 1 ? files[0].name : `${files.length} files`;
  try {
    const picked = await Promise.all(files.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })));
    const { entries, notes } = await expandSources(picked);
    if (state.convert !== c) return;
    log.info(`Convert files: ${files.map((f) => f.name).join(", ")}; ${entries.length} patch(es)`);
    for (const n of notes) log.warn(n);
    const sort = sortFiles(entries, null);
    for (const l of sort.lines) log.info(l);
    if (!sort.pedal) throw new Error(`No ${PEDAL_KINDS.slice(0, -1).join(", ")} or ${PEDAL_KINDS.at(-1)} patches in ${c.source}`);
    Object.assign(c, { entries, notes, from: sort.pedal, count: sort.count });
    const targets = targetsFor(c.from);
    if (targets.length === 1) return convertFor(targets[0]); // nothing to choose
  } catch (e) {
    if (state.convert !== c) return;
    c.error = e.message;
    log.warn(`Convert files rejected: ${e.message}`);
  }
  paint();
}

/** Convert the chosen files for `to` and show what changed. */
async function convertFor(to) {
  const c = { ...state.convert, to: to || null, conv: null, error: null, saved: "", token: ++state.tokens };
  state.convert = c;
  paint();
  if (!c.to) return;
  try {
    const conv = await convertChosen("convert", c.entries, { from: c.from, to: c.to });
    if (!conv) return;
    c.conv = conv;
  } catch (e) {
    if (state.convert !== c) return;
    c.error = `Couldn't convert: ${e?.message ?? e}`;
    log.error(`Convert failed: ${e?.stack ?? e}`);
  }
  paint();
}

/** The Save button's input: what was converted, from what, for what. */
const convertPackage = (c) => ({ source: c.source, from: KINDS[c.from], to: KINDS[c.to] });

function paintConvert() {
  const c = state.convert;
  const targets = c.from ? targetsFor(c.from) : [];
  fillSelect($("cto"), targets.length === 1 ? [[targets[0], targets[0]]] : [["", "Choose\u2026"], ...targets.map((k) => [k, k])]);
  $("cto").value = c.to ?? $("cto").options[0].value;
  $("cto").disabled = Boolean(state.busy) || targets.length < 2;
  $("cfiles-text").textContent = !c.source ? "No files chosen"
    : c.source + (c.from ? ` (${c.count} ${c.from} patch${c.count === 1 ? "" : "es"})` : "");
  const why = state.busy ? busyText()
    : c.error ?? (!c.entries ? "Choose files to convert" : !c.to ? "Choose the pedal they should be for"
      : !c.conv ? "Converting..." : c.conv.converted ? "" : "None of these patches could be converted");
  $("go-convert").disabled = Boolean(why);
  $("why-convert").textContent = why;
  $("sum-convert").textContent = c.conv ? convertSummary(c.conv.ordered, convertPackage(c)) : "";
  showList($("warn-convert"), [...c.notes, ...(c.conv ? convertWarnings(c.conv.ordered) : [])]);
  $("saved-convert").textContent = c.saved;
  $("conv-files").hidden = !c.conv;
  if (c.conv) fillReport($("conv-files"), c.conv);
}

function onSaveConverted() {
  const c = state.convert;
  const pkg = c.conv && packageConverted(c.conv.ordered, convertPackage(c));
  if (!pkg) return;
  download(pkg.fileName, pkg.bytes, pkg.fileName.endsWith(".zip") ? "application/zip" : "application/octet-stream");
  for (const w of convertWarnings(c.conv.ordered)) log.warn(w);
  c.saved = `Saved ${pkg.fileName}: ${pkg.count} patch${pkg.count === 1 ? "" : "es"} for the ${c.to}.`;
  log.info(c.saved);
  stats.action("convert");
  paint();
}

// ---- Writing (restore and template) -----------------------------------------

/**
 * @param {object} conn the connection the user confirmed the write for; it is
 *   the one worked on (the callers check), and no other is ever written
 * @param {object} notes Save notes' input from the screen: {plan, source, from, templateReport}
 * @returns {Promise<boolean>} true if every patch was written and verified
 */
async function runWrite(conn, job, items, what, doneText, { confirmed, notes }) {
  const blocked = writeBlock();
  if (blocked) { // the buttons are greyed out then; this is the one place that writes
    log.error(`Refused: ${blocked}`);
    setProgress(blocked, "failed");
    setBusy(false);
    return false;
  }
  const n = items.length;
  const before = new Map(items.map((it) => [it.slot, nameOf(it.slot)])); // what each write replaces, for the notes
  const k = state.kind; // the pedal can't be picked while a job runs, but it can be unplugged
  const wl = KINDS[k].displayLabel; // labels stay the written pedal's, even if it's unplugged meanwhile
  state.failedSlots.clear();
  state.failedReadbacks = [];
  state.notes = null; // the last write's notes go once another starts
  setBusy(job);
  log.info(what);
  const cli = DEV && $("pacing").value === "cli";
  conn.timing = cli ? CLI_WRITE_TIMING : WRITE_TIMING;
  const started = performance.now();
  startTimer(started);
  setBar(0);
  let out = null;
  let error;
  try {
    out = await conn.write(items, {
      confirmed,
      wasHidden,
      onProgress: ({ done, total }) => {
        setBar(done / total);
        const next = items[done];
        setProgress(next ? `Writing ${done + 1} of ${total}: ${wl(next.slot)} ${next.patchName}` : `Wrote ${done} of ${total}`);
      },
    });
  } catch (e) {
    error = e?.message ?? String(e);
    log.error(`${job === "restore" ? "Restore" : "Template"} stopped: ${e?.stack ?? e}`);
    setProgress(`Stopped: ${e?.message ?? e}. The list below is read again from the pedal.`, "failed");
  }
  stopTimer();
  $("prog-time").textContent = ""; // the result line carries the time
  const secs = ((performance.now() - started) / 1000).toFixed(1);
  if (out?.results.length) stats.action(job); // "restore" or "template": at least one patch written
  if (out) {
    for (const r of out.failed) state.failedSlots.add(r.slot);
    state.failedReadbacks = out.failed.filter((r) => r.roundtrip);
    const result = writeResultText({ job, out, total: n, labelOf: wl, doneText, secs });
    setProgress(result.text, result.kind);
  }
  const full = Boolean(out) && !out.failed.length && !out.stopped && out.results.length === n;
  state.notes = { ...notes, job, to: KINDS[k], replaced: (s) => before.get(s), out, error, version: VERSION,
    when: notesTime(new Date()), cut: state.conns[k] !== conn };
  log.info(`Notes ready to save: ${notesFileName(job, notes.source, KINDS[k], notes.from)}`);
  // The list always shows the pedal: read it again, whatever happened.
  if (state.conns[k] !== conn) {
    // Unplugged during the write: the home page is showing; say there what was written.
    $("connect-msg").textContent = `${$("prog-label").textContent} The ${k} was unplugged during the write, so its list couldn't be read again.`;
    log.warn(`The ${k} was unplugged during the ${job}`);
    if (state.kind) setProgress("Ready."); // the other pedal's screens don't show this result
    if (full) kept.drop(k); // nothing to retry
    setBusy(false);
    return full;
  }
  try {
    await refreshList(k, "Reading the pedal again", true);
  } catch (e) {
    log.error(`Couldn't re-read the patch list: ${e?.stack ?? e}`);
    // The pedal isn't answering: back to the home page, with the write's
    // result there since the progress line is hidden with the list.
    dropPedal(k, `${$("prog-label").textContent} Then the ${k} stopped answering, so the list ` +
      "couldn't be read again. Check the USB cable.");
  }
  setBusy(false);
  if (full) kept.drop(k); // written before the pedal stopped answering: nothing to retry
  return full;
}

// ---- Busy state, progress, dialogs ------------------------------------------

function setBusy(what) {
  state.busy = what;
  const writing = what === "restore" || what === "template";
  if (!writing) setBar(null);
  holdWakeLock(Boolean(what));
  paint();
}

function setProgress(text, kindOfText = "") {
  const el = $("prog-label");
  el.textContent = text;
  el.className = kindOfText;
}

function appendProgress(text) {
  $("prog-label").append(text);
}

function setBar(fraction) {
  $("prog-bar").style.width = fraction === null ? "0" : `${Math.round(fraction * 100)}%`;
  $("prog-bar").parentElement.classList.toggle("idle", fraction === null);
}

function startTimer(started) {
  stopTimer();
  const tick = () => { $("prog-time").textContent = `${((performance.now() - started) / 1000).toFixed(1)} s`; };
  tick();
  state.timer = setInterval(tick, 100);
}

function stopTimer() {
  clearInterval(state.timer);
  state.timer = null;
}

/** One of the app's own dialogs; resolves true on its OK button, false on Cancel or Esc. */
function dialog(id, fill) {
  const dlg = $(id);
  fill();
  return new Promise((resolve) => {
    const done = (ok) => {
      $(`${id}-ok`).onclick = null;
      $(`${id}-cancel`).onclick = null;
      dlg.onclose = null;
      if (dlg.open) dlg.close();
      resolve(ok);
    };
    $(`${id}-ok`).onclick = () => done(true);
    $(`${id}-cancel`).onclick = () => done(false);
    // Esc closes it: Cancel. The close event comes a moment after close(),
    // so the last dialog's can arrive once this one is open: ignored then
    // (seen in the browser: Cancel on one question cancelled the next).
    dlg.onclose = () => { if (!dlg.open) done(false); };
    dlg.showModal();
    $(`${id}-cancel`).focus();
  });
}

let confirmChanges = null; // the open confirmation's conversion: {conv, start}

/** The write confirmation: its title names the pedal; a conversion adds "Show changes". */
function confirmDialog(title, text, okLabel, changes = null) {
  return dialog("confirm", () => {
    $("confirm-title").textContent = title;
    $("confirm-text").textContent = text;
    $("confirm-ok").textContent = okLabel;
    confirmChanges = changes;
    $("confirm-changes").hidden = !changes;
    $("confirm-changes").open = false;
    if (changes) {
      $("conv-confirm").dataset.key = "";
      fillReport($("conv-confirm"), changes.conv, changes.start);
    }
  });
}

// ---- Hidden tabs and screen sleep (DEV_JOURNAL.md T1) -----------------------
// Chrome slows timers in background tabs, but hidden full restores ran as
// fast as visible ones (T1), so the page no longer asks to keep the tab in
// front (developer, 2026-10-05). Every change is still logged, with a
// warning mid-write, for support; the screen is kept awake during jobs.

const writing = () => state.busy === "restore" || state.busy === "template";
const wasHidden = (since) => document.hidden || state.lastVisibleAgainAt >= since;

function onVisibilityChange() {
  if (document.hidden) {
    state.hiddenAt = performance.now();
    if (writing()) log.warn("Page hidden while writing: the browser may slow the writes down until it's visible again");
    else log.info("Page hidden");
    return;
  }
  const secs = state.hiddenAt === null ? 0 : (performance.now() - state.hiddenAt) / 1000;
  state.hiddenAt = null;
  state.lastVisibleAgainAt = performance.now();
  if (writing()) {
    log.warn(`Page visible again after ${secs.toFixed(1)} s hidden during the write`);
  } else {
    log.info(`Page visible again after ${secs.toFixed(1)} s hidden`);
  }
  if (state.busy) holdWakeLock(true); // the browser drops the lock when the page is hidden
}

async function holdWakeLock(hold) {
  if (!hold) {
    const lock = state.wakeLock;
    state.wakeLock = null;
    if (lock && !lock.released) {
      await lock.release().catch(() => {});
      log.debug("Screen wake lock released");
    }
    return;
  }
  if (state.wakeLock && !state.wakeLock.released) return;
  if (!navigator.wakeLock) {
    log.debug("This browser has no screen wake lock; the screen may sleep during long jobs");
    return;
  }
  try {
    state.wakeLock = await navigator.wakeLock.request("screen");
    log.debug("Screen wake lock on: the screen won't sleep while this runs");
    if (!state.busy) holdWakeLock(false); // the job ended while we were asking
  } catch (e) {
    log.info(`Couldn't keep the screen awake (${e?.message ?? e}); if it sleeps mid-restore, writes slow down`);
  }
}

// ---- Small helpers ----------------------------------------------------------

function showList(ul, list, kindOfList = "warn") {
  ul.replaceChildren(...list.map((w) => {
    const li = document.createElement("li");
    li.textContent = w;
    if (kindOfList === "error") li.className = "error";
    return li;
  }));
}

function showUnsupported(text) {
  $("unsupported").textContent = text;
  $("unsupported").hidden = false;
  state.unsupported = true;
  log.error(text);
}

function appendLogLine(line) {
  const el = $("log");
  if (!el) return;
  const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 4;
  el.append(line + "\n");
  if (atBottom) el.scrollTop = el.scrollHeight;
}

/** Save the log to a file; returns its name. */
function saveLog() {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const fileName = `gp200_web_${stamp}.log`;
  download(fileName, new TextEncoder().encode(log.text(environmentInfo())), "text/plain");
  log.info(`Log saved: ${fileName}`);
  return fileName;
}

/**
 * Report a problem (Help): save the log, then open GitHub's new-issue form
 * in a new tab, filled in with the version, browser and last error. The
 * user writes the rest, drags the log in and posts it; the app sends nothing.
 */
function onReport() {
  log.info("Report a problem: saving the log and opening GitHub's new-issue form");
  const logFile = saveLog();
  const url = issueUrl({
    version: VERSION,
    browser: browserSummary(navigator.userAgentData, navigator.userAgent),
    page: location.host || location.protocol,
    connected: Boolean(pedal()),
    screen: state.screen,
    lastError: log.lastError,
    logFile,
  });
  log.info(`Issue link: ${url.length} characters`);
  // An <a> click, like the footer's links: opens a new tab, and the
  // message below keeps the same link in case a blocker stopped it.
  const a = Object.assign(document.createElement("a"), { href: url, target: "_blank", rel: "noopener" });
  a.textContent = "open GitHub's form";
  const msg = $("report-msg");
  msg.replaceChildren(`Saved ${logFile}. In the GitHub tab, describe the problem and drag that file into the box. ` +
    "No GitHub tab? ", a, ".");
  const opener = a.cloneNode(true);
  document.body.append(opener);
  opener.click();
  opener.remove();
}


function download(fileName, bytes, type) {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Header for a saved log: enough to reproduce or support a user's run. */
function environmentInfo() {
  const lines = [
    "GP-200 & GP-50 Patch Manager -- log",
    `Version: ${VERSION}`,
    `Saved: ${new Date().toISOString()}`,
    `Page: ${location.href}`,
    `User agent: ${navigator.userAgent}`,
  ];
  const uad = navigator.userAgentData;
  if (uad) lines.push(`Browser: ${uad.brands.map((b) => `${b.brand} ${b.version}`).join(", ")}; platform ${uad.platform}`);
  const midi = state.midi;
  if (midi) {
    lines.push(`MIDI access: sysex=${midi.sysexEnabled}`);
    // The browser's view of the ports: a plugged-in pedal's ports stay open
    // once any page has used them, so this isn't what the app is connected to.
    lines.push("MIDI ports, as the browser sees them (not what the app is connected to):");
    for (const [dir, ports] of [["in", midi.inputs], ["out", midi.outputs]]) {
      for (const p of ports.values()) {
        lines.push(`  ${dir}: "${p.name}" manufacturer="${p.manufacturer}" version="${p.version}" ${p.state}/${p.connection}`);
      }
    }
  } else {
    lines.push("MIDI access: not requested yet");
  }
  lines.push(`Page: ${document.hidden ? "hidden" : "visible"}; screen: ${state.screen}; developer tools: ${DEV ? "shown" : "off"}; ` +
    `screen wake lock: ${navigator.wakeLock ? "available" : "not available"}; window ${innerWidth}x${innerHeight}`);
  lines.push(`Opened as: ${offline.status()}`);
  const have = connectedKinds();
  lines.push(`Connected in the app: ${have.length ? have.map((k) => {
    const c = state.conns[k];
    return `${k} in="${c.input.name}" out="${c.output.name}"` + (c.firmware ? ` firmware ${c.firmware}` : "");
  }).join("; ") : "none"}; working on: ${state.kind ?? "none"}`);
  return lines;
}
