// The designed UI (DESIGN.md, "Designed UI"): one page, screens switched by
// #home / #backup / #restore / #template / #help, over the patch list. Thin by
// design: plans, texts and checks come from src/core/ (Node-tested); this
// file reads the inputs, renders, and logs. The developer test page
// (test.html, src/ui/testpage.js) runs the same core.
//
// Stage 4 (journal 2026-12-07, "Stage 4 draft, first comments"): both
// pedals may be connected, one worked on at a time. Back up, Restore and
// Template work on the pedal picked (header chip or home drawing); files
// for the other pedal bring the convert-or-cancel question, then a report
// per patch. Pedals plugged in or unplugged after Connect are noticed.

import { CLI_WRITE_TIMING, WRITE_TIMING } from "../core/device.js";
import { GP200_KIND } from "../core/gp200-pedal.js";
import { convertFiles, loadEffectMap, sortFiles } from "../core/pedal-files.js";
import { findPedals, KINDS, openPedal, PEDAL_KINDS, pedalOfFile, pedalOfPort, pedalOfPortName, pickPedal } from "../core/pedals.js";
import { Logger } from "../core/log.js";
import { browserSummary, issueUrl } from "../core/report.js";
import {
  afterNames, backupSummary, clickRange, convertedZipName, convertQuestion, dragRange, homeView, parseRange, parseStart,
  reportFileName, reportHeading, reportRows, reportText, restoreConfirmText, restoreConfirmTitle, restoreSummary,
  screenAfterConnect, SCREENS, templateConfirmText, templateConfirmTitle, templateMarks, templateScreenSummary,
} from "../core/screens.js";
import { planTemplate, recheckTemplate, templateSummary, templateWarnings } from "../core/template.js";
import { expandSources } from "../core/upload.js";
import { createZip } from "../core/zip.js";
import { makeStats } from "./stats.js";
import { VERSION } from "../version.js";

const $ = (id) => document.getElementById(id);
const PARAMS = new URLSearchParams(location.search);
const DEV = PARAMS.has("dev");
const FAKE = DEV && PARAMS.has("fake"); // the test suite's fake pedals, localhost only (fake-dev.js)
const NOT_CONNECTED = "Connect the pedal first"; // rarely seen: these screens show the welcome panel until connected
const PEDAL_SCREENS = ["backup", "restore", "template"];
/** Template's From/To hints, per pedal: a typical block of new patches. */
const TEMPLATE_HINTS = { "GP-200": ["44-A", "51-D"], "GP-50": ["60", "69"] };
const SYNC_DELAY_MS = 300; // a cable change sends an event per port: wait for them all

const log = new Logger({ onLine: appendLogLine });
const stats = makeStats(log, { dev: DEV }); // usage counts, live site only (DESIGN.md "Stats")

const freshRestore = () => ({ picked: null, error: null, source: "", converted: null, token: 0 });
const freshTemplate = () => ({ file: null, error: null, converted: null, token: 0 });

const state = {
  screen: "home",
  shown: null, // the screen last shown (a pedal screen shows the welcome panel until connected): its landing is counted
  midi: null,
  conns: Object.fromEntries(PEDAL_KINDS.map((k) => [k, null])), // each connected pedal (pedals.js openPedal)
  kind: null, // the pedal worked on: "GP-200", "GP-50" or null
  // namesBy[kind][slot]: undefined = not read yet, null = couldn't be read, else the patch name
  namesBy: Object.fromEntries(PEDAL_KINDS.map((k) => [k, []])),
  connectPressed: false, // after the first Connect, pedals plugged in are connected by themselves
  syncing: false,
  syncAgain: false,
  syncTimer: null,
  busy: false, // false | "connect" | "backup" | "restore" | "template"
  cancelRequested: false,
  failedSlots: new Set(), // slots whose last write wasn't verified; marked in the list
  failedReadbacks: [],
  clickNext: { backup: "from", template: "from" },
  drag: null, // { anchor, moved } while the mouse is held down on the list
  dragEnded: false, // a drag just ended: ignore the click the browser may send
  restore: { ...freshRestore(), showAfter: false },
  template: { ...freshTemplate(), showAfter: false },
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
log.info(`GP-200 Patch Manager Web (designed UI), version ${VERSION}`);
initList();

if (FAKE) {
  // no browser check: the fake pedals need no Web MIDI
} else if (!navigator.requestMIDIAccess) {
  showUnsupported("This browser can't reach the pedal: it has no Web MIDI. Please use Chrome or Edge on a computer (see Help).");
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
$("connect").addEventListener("click", onConnect);
for (const b of document.querySelectorAll(".pedal-pick")) b.addEventListener("click", () => workOn(b.dataset.kind, "drawing"));
$("chips").addEventListener("click", (e) => {
  const chip = e.target.closest?.(".chip");
  if (chip) workOn(chip.dataset.kind, "header");
});
$("port-kind").addEventListener("change", () => fillPortPickers($("port-kind").value));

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
$("save-converted").addEventListener("click", saveConverted);
$("save-report").addEventListener("click", () => saveReport("restore"));

$("tpick").addEventListener("click", () => $("tfile").click());
$("tfile").addEventListener("change", onTemplateFile);
for (const id of ["tmode-empty", "tmode-all"]) $(id).addEventListener("change", paint);
$("tshow-now").addEventListener("click", () => setShowAfter("template", false));
$("tshow-after").addEventListener("click", () => setShowAfter("template", true));
$("go-template").addEventListener("click", onTemplate);
$("tsave-report").addEventListener("click", () => saveReport("template"));
for (const which of ["restore", "template"]) {
  $(`conv-${which}`).querySelector(".conv-rows").addEventListener("click", (e) => {
    const row = e.target.closest?.(".row");
    if (!row) return;
    const conv = state[which].converted;
    const i = Number(row.dataset.i);
    conv.open = conv.open === i ? -1 : i;
    paint();
  });
}

$("stop").addEventListener("click", () => {
  state.cancelRequested = true;
  $("stop").disabled = true;
  log.info("Stop requested: finishing the patch being written");
});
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
  // control, Connect (developer, 2026-10-02).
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
  const noList = name === "help" || welcome;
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

// ---- Which pedal is worked on -----------------------------------------------

/** Pick a connected pedal to work on (a header chip or a home drawing). */
function workOn(k, from) {
  if (state.busy || !state.conns[k] || k === state.kind) return;
  log.info(`Picked the ${k} (${from})`);
  $("connect-msg").textContent = "";
  setWorking(k);
}

/**
 * Change the pedal worked on. Its boxes, files and list start afresh: the
 * pedals label patches differently, and a file chosen for one pedal would
 * be the other pedal's for the next (developer, 2026-12-07: nothing
 * carries over from the pedal that went).
 */
function setWorking(k) {
  const prev = state.kind;
  if (k === prev) return;
  state.kind = k;
  log.info(k ? `Working on the ${k}` + (prev ? ` (was the ${prev})` : "") : "No pedal to work on");
  clearFiles("restore");
  clearFiles("template");
  state.failedSlots.clear();
  state.failedReadbacks = [];
  state.clickNext = { backup: "from", template: "from" };
  setPedalInputs();
  buildList();
  setProgress("Ready."); // the last result was the other pedal's
  show(state.screen);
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

/** One cell per patch of the pedal worked on: the GP-200's 64 banks of 4, the GP-50's 10 x 10. */
function buildList() {
  const list = $("list");
  const k = kind();
  list.classList.toggle("gp50", k.kind === "GP-50");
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
  const banks = k.kind === "GP-200"; // a line between banks of four (footswitches); the GP-50 has none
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
  for (const id of ["from", "to", "start", "tfrom", "tto", "pick", "tpick", "tmode-empty", "tmode-all", "pacing", "save-converted", "save-report", "tsave-report"]) {
    $(id).disabled = busy;
  }
  $("connect").disabled = busy || $("connect").dataset.unsupported === "1";
  $("failed-readbacks").disabled = !state.failedReadbacks.length;
  paintHeader();
  paintHome();
  if (state.screen === "backup") paintBackup();
  else if (state.screen === "restore") paintRestore();
  else if (state.screen === "template") paintTemplate();
}

/** A chip per connected pedal; the one worked on filled and large, the other dashed (draft). */
function paintHeader() {
  const have = connectedKinds();
  const key = `${have.join(",")}|${state.kind}|${Boolean(state.busy)}`;
  $("conn-status").hidden = have.length > 0;
  $("working-label").hidden = have.length === 0;
  if (key === state.headerKey) return;
  state.headerKey = key;
  $("chips").replaceChildren(...have.map((k) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `chip ${KINDS[k].filePrefix}` + (k === state.kind ? " on" : "");
    b.dataset.kind = k;
    b.textContent = k;
    b.setAttribute("aria-pressed", String(k === state.kind));
    b.title = k === state.kind ? `Working on the ${k}` : `Work on the ${k}`;
    b.disabled = Boolean(state.busy) && k !== state.kind;
    return b;
  }));
}

/** The welcome panel: Connect until a pedal is connected, then which pedal is worked on; the drawings. */
function paintHome() {
  const view = homeView(connectedKinds(), state.kind, PEDAL_KINDS);
  const connected = view.head !== null;
  $("connect-area").hidden = connected;
  $("connected-note").hidden = !connected;
  if (connected) {
    $("home-head").textContent = view.head;
    $("home-line").textContent = view.line;
    $("home-pedal").textContent = state.kind;
  }
  for (const b of document.querySelectorAll(".pedal-pick")) {
    const p = view.pedals[b.dataset.kind];
    b.className = `pedal-pick ${p.state}`;
    b.disabled = p.state !== "connected" || Boolean(state.busy);
    b.querySelector(".cap").textContent = p.caption;
    b.setAttribute("aria-label", p.caption);
  }
}

/** The reason a button is greyed out, or "" if it can be pressed. */
function blocker(extra) {
  if (state.busy) return busyText();
  if (!pedal()) return NOT_CONNECTED;
  return extra ?? "";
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
  const why = blocker(error);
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
  paintReport("restore", st.slot);
  $("save-converted").disabled = Boolean(state.busy) || !conv || !n;
  $("save-converted-text").textContent = !conv ? "" : n
    ? `${convertedZipName(state.restore.source, KINDS[conv.from], kind())}, to restore later or keep`
    : "Enter a start patch to save the converted file";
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

/** A conversion's report panel (Restore or Template): heading, one row per patch, a click opens it. */
function paintReport(which, start) {
  const box = $(`conv-${which}`);
  const conv = state[which].converted;
  box.hidden = !conv;
  if (!conv) return null;
  const from = KINDS[conv.from];
  const rows = reportRows(conv.ordered, { from, to: kind(), start });
  const head = reportHeading(rows, from, kind());
  const key = JSON.stringify([head, rows.map((r) => r.dst), conv.open]);
  if (box.dataset.key === key) return rows;
  box.dataset.key = key;
  box.querySelector(".conv-title").textContent = head.title;
  box.querySelector(".conv-sub").textContent = head.sub;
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
      const ul = document.createElement("ul");
      ul.append(...r.lines.map((l) => Object.assign(document.createElement("li"), { textContent: l })));
      row.append(ul);
    }
    return row;
  }));
  return rows;
}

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
  const mode = $("tmode-all").checked ? "all" : "empty";
  const plan = planTemplate(state.template.file, r.slots, nameOf, mode, k);
  return { slots: r.slots, plan, error: plan.items.length ? null : "Nothing to write" };
}

function paintTemplate() {
  const { slots, plan, error } = templatePlan();
  const why = blocker(error);
  $("go-template").disabled = Boolean(why);
  $("why-template").textContent = why;
  $("tshow-after").disabled = !plan?.items.length;
  $("sum-template").textContent = plan ? templateScreenSummary(plan).text : "";
  showList($("warn-template"), plan ? templateWarnings(plan).filter((w) => !w.startsWith("Nothing to write")) : []);
  paintReport("template");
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

// ---- Connecting: which pedals are plugged in --------------------------------

async function onConnect() {
  $("connect").disabled = true;
  $("connect-msg").textContent = "";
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
    state.connectPressed = true;
    const manual = $("port-picker").hidden ? null : manualPick();
    const added = await syncPedals(manual);
    if (added.length) stats.action("connect");
  } catch (e) {
    const msg = e?.name === "SecurityError" || e?.name === "NotAllowedError"
      ? "MIDI access was blocked. Allow it from the icon in the address bar, then press “Connect to pedal” again."
      : `Couldn't connect: ${e?.message ?? e}`;
    setConn("Not connected");
    $("connect-msg").textContent = msg;
    setProgress(msg, "failed");
    log.error(msg);
    show(state.screen);
  } finally {
    paint();
  }
}

/** The ports chosen by hand (the picker), if both are chosen. */
function manualPick() {
  const input = state.midi.inputs.get($("in-port").value);
  const output = state.midi.outputs.get($("out-port").value);
  if (!input || !output) return null;
  return { kind: $("port-kind").value, input, output };
}

const live = (port) => port && port.state !== "disconnected";

/**
 * Bring the connections in line with what's plugged in: pedals whose ports
 * went are dropped, pedals newly found (or picked by hand) are connected and
 * their patch lists read, the one worked on first. Runs on Connect and,
 * after that, whenever a port changes (onPortStateChange). One at a time;
 * while a job runs it waits until the job ends.
 * @returns {Promise<string[]>} the pedals connected by this call
 */
async function syncPedals(manual = null) {
  if (state.syncing || (state.busy && state.busy !== "connect")) {
    state.syncAgain = true;
    return [];
  }
  state.syncing = true;
  const added = [];
  try {
    const midi = state.midi;
    for (const k of PEDAL_KINDS) {
      const c = state.conns[k];
      if (c && !(live(c.input) && live(c.output))) dropPedal(k, `The ${k} was unplugged.`);
    }
    const ins = [...midi.inputs.values()].filter(live);
    const outs = [...midi.outputs.values()].filter(live);
    const { found, unclear, lines } = findPedals(ins, outs);
    for (const l of lines) log.info(l);
    if (manual) {
      log.info(`Ports picked by hand for the ${manual.kind}: in="${manual.input.name}" out="${manual.output.name}"`);
      found[manual.kind] = { input: manual.input, output: manual.output };
    }
    for (const k of PEDAL_KINDS) {
      const pair = found[k];
      if (!pair || state.conns[k]) continue;
      log.info(`Connecting the ${k}: in="${pair.input.name}" out="${pair.output.name}"`);
      const conn = openPedal(k, { ...pair, log });
      try {
        await conn.connect();
      } catch (e) {
        conn.close();
        log.error(`Couldn't connect the ${k}: ${e?.message ?? e}`);
        $("connect-msg").textContent = `Couldn't connect the ${k}: ${e?.message ?? e}`;
        continue;
      }
      state.conns[k] = conn;
      state.namesBy[k] = [];
      added.push(k);
    }
    const before = state.kind;
    const next = pickPedal(state.kind, connectedKinds());
    if (next !== before) setWorking(next);
    showPicker(connectedKinds().length === 0, unclear);
    if (added.length) {
      $("connect-msg").textContent = "";
      log.info(`Connected: ${connectedKinds().join(", ")}; working on the ${state.kind}`);
      show(screenAfterConnect(state.screen)); // Home stays Home (developer, 2026-12-07)
      // The pedal worked on is read first, so its list is there soonest.
      for (const k of [...added].sort((a, b) => (a === state.kind ? -1 : b === state.kind ? 1 : 0))) {
        await refreshList(k, `Reading the ${k}'s patches`);
      }
    }
  } finally {
    state.syncing = false;
    paint();
  }
  if (state.syncAgain && !state.busy) {
    state.syncAgain = false;
    added.push(...await syncPedals());
  }
  return added;
}

/** The manual port picker: only when no pedal could be connected by its ports' names. */
function showPicker(show, unclear) {
  // Only ports still there: an unplugged pedal's ports may stay listed, disconnected.
  const ports = state.midi ? [...state.midi.inputs.values(), ...state.midi.outputs.values()].filter(live).length : 0;
  const unclearKinds = Object.keys(unclear);
  $("port-picker").hidden = !show || ports === 0;
  if (!show) {
    if (connectedKinds().length) setConn("Connected", true);
    return;
  }
  for (const [k, why] of Object.entries(unclear)) log.warn(`The ${k}'s ports aren't clear: ${why}`);
  if (unclearKinds.length) $("port-kind").value = unclearKinds[0];
  $("port-picker-text").textContent = unclearKinds.length
    ? `More than one device could be the ${unclearKinds[0]}. Pick the pedal and its ports, then press “Connect to pedal”:`
    : "Couldn't tell which device is the pedal. Pick the pedal and its ports, then press “Connect to pedal”:";
  fillPortPickers($("port-kind").value);
  if (ports) {
    setConn("Pick the pedal's ports");
    $("connect-msg").textContent = "Couldn't tell which device is the pedal: pick it and its ports above, then press “Connect to pedal” again.";
  } else if (!$("connect-msg").textContent) { // keep "The GP-50 was disconnected..." from dropPedal
    setConn("Not connected");
    $("connect-msg").textContent = "No pedal found. Connect one by USB and turn it on; the app notices it.";
  }
  log.warn(ports ? "Couldn't pick a pedal's ports automatically; choose them from the lists." : "No MIDI ports at all");
}

function fillPortPickers(k) {
  const fill = (select, ports) => {
    const previous = select.value;
    const all = [...ports.values()].filter(live);
    select.replaceChildren(...all.map((p) => new Option(p.name, p.id)));
    const matches = all.filter((p) => pedalOfPortName(p.name) === k);
    if (all.some((p) => p.id === previous)) select.value = previous; // keep a manual choice
    else select.value = matches.length === 1 ? matches[0].id : "";
    return matches.length;
  };
  const nIn = fill($("in-port"), state.midi.inputs);
  const nOut = fill($("out-port"), state.midi.outputs);
  log.info(`MIDI ports: ${state.midi.inputs.size} input(s), ${state.midi.outputs.size} output(s); ` +
    `${k} matches: ${nIn} input(s), ${nOut} output(s)`);
}

/**
 * A port changed. A connected pedal's port going away drops that pedal at
 * once; anything else (a pedal plugged in) is looked at once the events
 * have settled, and only after the first Connect.
 */
function onPortStateChange(e) {
  const p = e.port;
  log.info(`MIDI port ${p.type} "${p.name}" is now ${p.state}/${p.connection}`);
  const k = pedalOfPort(state.conns, p);
  if (p.state === "disconnected" && k) dropPedal(k, `The ${k} was disconnected.`);
  if (!state.connectPressed) return;
  clearTimeout(state.syncTimer);
  state.syncTimer = setTimeout(() => syncPedals().catch((err) => log.error(`Checking the pedals failed: ${err?.stack ?? err}`)), SYNC_DELAY_MS);
}

/**
 * Treat a pedal as gone. If it was the one worked on, the home page comes
 * back with the chosen files cleared, and the other pedal (if connected) is
 * picked; nothing carries over to it (developer, 2026-12-07). With no pedal
 * left, the welcome panel shows `msg` under its Connect button.
 */
function dropPedal(k, msg) {
  const conn = state.conns[k];
  if (!conn) return;
  log.warn(`Connection dropped: ${msg}`);
  conn.close();
  state.conns[k] = null;
  state.namesBy[k] = [];
  state.headerKey = "";
  if (k === state.kind) {
    setWorking(pickPedal(null, connectedKinds()));
    if (location.hash.slice(1) !== "home") location.hash = "home";
    show("home");
  }
  if (!connectedKinds().length) {
    setConn("Disconnected");
    $("connect-msg").textContent = `${msg} Plug it back in and turn it on; the app notices it. Or press “Connect to pedal”.`;
  }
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
        ? `Read the ${k}: ${skipped.length} slot(s) couldn't be read (${skipped.join(", ")}); they show as "(couldn't read)".`
        : "Ready.", skipped.length ? "failed" : "");
    } else {
      $("prog-label").innerHTML = previous[0];
      if (skipped.length) appendProgress(` The list couldn't re-read ${skipped.length} slot(s): ${skipped.join(", ")}.`);
    }
  } catch (e) {
    if (keepMessage) throw e;
    log.error(`Couldn't read the ${k}'s patches: ${e?.stack ?? e}`);
    setProgress(`Couldn't read the ${k}'s patches: ${e?.message ?? e}`, "failed");
    if (state.conns[k] === conn) dropPedal(k, `The ${k} stopped answering while its patches were read. Check the USB cable.`);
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
    for (const e of result.entries) list[e.slot] = e.name; // just read from the pedal
    for (const l of result.skipped) {
      const s = parseStart(l, k).slot;
      if (s !== undefined) list[s] = null;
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

// ---- Files for Restore and Template -----------------------------------------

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
 * Files for the other pedal: ask convert-or-cancel at once (queue item 3);
 * on Convert, convert them in the source pedal's order, each with a report.
 * @returns {Promise<object|null>} convertFiles' result plus {from, open}, or null (cancelled or superseded)
 */
async function askAndConvert(which, entries, sort, source) {
  const token = state[which].token;
  const from = KINDS[sort.pedal];
  const st = parseStart($("start").value, kind());
  const q = convertQuestion({ source, count: sort.count, from, to: kind(), screen: which, start: st.slot, places: entries.length });
  log.info(`Asking: ${q.text}`);
  const ok = await askDialog(q);
  if (state[which].token !== token) return null; // another choice, or the pedal went, while asking
  if (!ok) {
    log.info(`Cancelled: the ${sort.pedal} file(s) weren't converted; the choice is cleared`);
    clearFiles(which);
    return null;
  }
  const map = await loadEffectMap();
  if (state[which].token !== token) return null;
  const conv = convertFiles(entries, { from: sort.pedal, to: state.kind, map, log });
  return { ...conv, from: sort.pedal, open: 0 };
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
      const conv = await askAndConvert("restore", entries, sort, source);
      if (!conv) return paint();
      state.restore.converted = conv;
      state.restore.picked = { ordered: conv.ordered, notes };
      $("files-text").textContent = `${source}: ${conv.converted} ${conv.from} patch(es), converted for the ${k.kind}, in order of ${conv.orderedBy}` +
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
  const n = plan.items.length;
  if (!await confirmDialog(restoreConfirmTitle(plan, kind()), restoreConfirmText(plan, nameOf, kind()), `Restore ${n} patch${n === 1 ? "" : "es"}`)) {
    log.info("Restore cancelled at the confirmation; nothing written");
    return;
  }
  for (const w of kind().restoreWarnings(plan)) log.warn(w);
  if (state.restore.converted) {
    for (const it of plan.items) log.info(`${it.label} "${it.patchName}" converted from the ${state.restore.converted.from}: ${it.report.notes.length} change(s)`);
  }
  await runWrite("restore", plan.items, `Restoring ${n} patch(es) to the ${kind().kind}, ${lab(plan.items[0].slot)}-${lab(plan.items.at(-1).slot)}`,
    `Restored ${n} patch${n === 1 ? "" : "es"}`, { confirmed: true });
}

/** Save converted file: the converted patches, named for the slots they'd go to, to restore later or keep. */
function saveConverted() {
  const { plan } = restorePlan();
  const conv = state.restore.converted;
  if (!plan?.items.length || !conv) return;
  const k = kind();
  const items = plan.items.filter((it) => it.report);
  const fileName = convertedZipName(state.restore.source, KINDS[conv.from], k);
  download(fileName, createZip(items.map((it) => ({ name: k.patchFileName(it.slot, it.patchName), data: it.data }))), "application/zip");
  log.info(`Saved ${fileName}: ${items.length} converted patch(es)`);
}

/** Save report: the report as shown, every patch and line, as a text file. */
function saveReport(which) {
  const conv = state[which].converted;
  if (!conv) return;
  const from = KINDS[conv.from];
  const start = which === "restore" ? parseStart($("start").value, kind()).slot : undefined;
  const rows = reportRows(conv.ordered, { from, to: kind(), start });
  const source = which === "restore" ? state.restore.source : state.template.source;
  const fileName = reportFileName(source, from, kind());
  download(fileName, new TextEncoder().encode(reportText(rows, { source, from, to: kind(), version: VERSION })), "text/plain");
  log.info(`Saved ${fileName}: ${rows.length} patch(es)`);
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
    const from = pedalOfFile(data);
    if (from && from !== k.kind) {
      log.info(`Template file ${f.name} is a ${from} patch: asking to convert it for the ${k.kind}`);
      $("tfile-text").textContent = `${f.name} (a ${from} patch)`;
      paint();
      const conv = await askAndConvert("template", [file], { pedal: from, count: 1 }, f.name);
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
  if (!await confirmDialog(templateConfirmTitle(plan), templateConfirmText(plan, Boolean(state.template.converted)), `Write to ${n} slot${n === 1 ? "" : "s"}`)) {
    log.info("Template cancelled at the confirmation; nothing written");
    return;
  }
  log.info(`Template plan (${kind().kind}): ${templateSummary(plan)}`);
  for (const w of templateWarnings(plan)) log.warn(w);
  setBusy("template");
  let check;
  try {
    setProgress("Checking the range on the pedal before writing");
    check = await recheckTemplate(conn, plan, { log });
    for (const [s, name] of check.names) state.namesBy[kind().kind][s] = name; // the list shows what was just read
  } catch (e) {
    log.error(`Template stopped: ${e?.stack ?? e}`);
    setProgress(`Template stopped before writing: ${e?.message ?? e}`, "failed");
    setBusy(false);
    return;
  }
  if (!check.ok) {
    setBusy(false);
    const changes = check.changed.map((c) => `${lab(parseStart(c.label, kind()).slot)} "${c.was ?? "not read"}" is now "${c.now ?? "unreadable"}"`);
    setProgress(`The pedal changed since its patches were read (${changes.join("; ")}). Nothing written. ` +
      "The plan below is updated; check it and press Write to range again.", "failed");
    paint();
    return;
  }
  await runWrite("template", plan.items, `Writing ${plan.fileName} to ${n} ${kind().kind} slot(s)`,
    `Wrote ${plan.fileName} to ${n} slot${n === 1 ? "" : "s"}`, { confirmed: true });
}

// ---- Writing (restore and template) -----------------------------------------

async function runWrite(job, items, what, doneText, { confirmed }) {
  const n = items.length;
  const k = state.kind; // the pedal can't be picked while a job runs, but it can be unplugged
  const conn = pedal();
  const wl = KINDS[k].displayLabel; // labels stay the written pedal's, even if it's unplugged meanwhile
  state.failedSlots.clear();
  state.failedReadbacks = [];
  setBusy(job);
  log.info(what);
  const cli = DEV && $("pacing").value === "cli";
  conn.timing = cli ? CLI_WRITE_TIMING : WRITE_TIMING;
  const started = performance.now();
  startTimer(started);
  setBar(0);
  let out = null;
  try {
    out = await conn.write(items, {
      confirmed,
      isCancelled: () => state.cancelRequested,
      wasHidden,
      onProgress: ({ done, total }) => {
        setBar(done / total);
        const next = items[done];
        setProgress(next ? `Writing ${done + 1} of ${total}: ${wl(next.slot)} ${next.patchName}` : `Wrote ${done} of ${total}`);
      },
    });
  } catch (e) {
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
    const ok = out.results.length - out.failed.length;
    const noun = job === "restore" ? "Restored" : "Wrote";
    if (out.failed.length) {
      setProgress(`${noun} ${out.results.length} of ${n}: ${ok} verified, ${out.failed.length} NOT verified ` +
        `(${out.failed.map((r) => wl(r.slot)).join(", ")}; marked in red, see Help).` +
        (out.cancelled ? " Stopped early; the rest were not written." : ""), "failed");
    } else if (out.stopped) {
      setProgress(`Stopped after ${out.results.length} of ${n}, all verified: ${out.stopped}. The rest were not written.`, "failed");
    } else if (out.cancelled) {
      setProgress(`Stopped after ${out.results.length} of ${n}, all verified; the rest were not written.`, "failed");
    } else {
      setProgress(`${doneText}, all verified, in ${secs} s.`, "done");
    }
  }
  // The list always shows the pedal: read it again, whatever happened.
  $("stop").disabled = true;
  if (state.conns[k] !== conn) {
    // Unplugged during the write: the home page is showing; say there what was written.
    $("connect-msg").textContent = `${$("prog-label").textContent} The ${k} was unplugged during the write, so its list couldn't be read again.`;
    log.warn(`The ${k} was unplugged during the ${job}`);
    setBusy(false);
    return;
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
}

// ---- Busy state, progress, dialogs ------------------------------------------

function setBusy(what) {
  state.busy = what;
  if (what) {
    state.cancelRequested = false;
  }
  const writing = what === "restore" || what === "template";
  $("stop").disabled = !writing;
  if (!writing) setBar(null);
  holdWakeLock(Boolean(what));
  paint();
  // A pedal plugged in during a job is connected once the job ends.
  if (!what && state.syncAgain && !state.syncing && state.midi) {
    state.syncAgain = false;
    setTimeout(() => syncPedals().catch((err) => log.error(`Checking the pedals failed: ${err?.stack ?? err}`)), 0);
  }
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

/** The write confirmation: its title names the pedal (draft). */
function confirmDialog(title, text, okLabel) {
  return dialog("confirm", () => {
    $("confirm-title").textContent = title;
    $("confirm-text").textContent = text;
    $("confirm-ok").textContent = okLabel;
  });
}

/** The convert-or-cancel question. */
function askDialog(q) {
  return dialog("ask", () => {
    $("ask-title").textContent = q.title;
    $("ask-text").textContent = q.text;
    $("ask-note").textContent = q.note;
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

function setConn(text, ok = false) {
  $("conn-status").textContent = text;
  $("conn-status").classList.toggle("ok", ok);
}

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
  $("connect").dataset.unsupported = "1";
  setConn("Can't reach the pedal in this browser");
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
    "GP-200 Patch Manager Web -- log",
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
  const have = connectedKinds();
  lines.push(`Connected: ${have.length ? have.map((k) => {
    const c = state.conns[k];
    return `${k} in="${c.input.name}" out="${c.output.name}"` + (c.firmware ? ` firmware ${c.firmware}` : "");
  }).join("; ") : "no"}; working on: ${state.kind ?? "none"}`);
  return lines;
}
