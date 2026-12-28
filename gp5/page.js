// The GP-5 test page: shows gp5/steps.js and passes it the pedal and the
// files. Never published (ci.yml copies index.html and src/ only); a GP-5
// owner runs it from the branch. gp5/?fake uses the simulated pedal, and then
// never records the go-ahead for writing.

import { GP5_WRITES_KEY, gp5WriteBlock } from "../src/core/gp5-pedal.js";
import { Logger } from "../src/core/log.js";
import { midiErrorText } from "../src/core/midi-error.js";
import { findPedals, openPedal } from "../src/core/pedals.js";
import { browserSummary } from "../src/core/report.js";
import { VERSION } from "../src/version.js";
import { Gp5Test, resultsIssueUrl, resultsText, STEPS } from "./steps.js";

const LOG_LINES_SHOWN = 400;
const FAKE = new URLSearchParams(location.search).has("fake");
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
};

let showing = false;
const log = new Logger({
  onLine: () => { // in batches, the last lines only; the results file has every line
    if (showing) return;
    showing = true;
    setTimeout(() => {
      showing = false;
      $("log").textContent = log.lines.slice(-LOG_LINES_SHOWN).join("\n");
      $("log").scrollTop = $("log").scrollHeight;
    }, 250);
  },
});
log.debugEnabled = true;

const stored = () => { try { return localStorage.getItem(GP5_WRITES_KEY); } catch { return null; } };
const test = new Gp5Test({ log, goAhead: !FAKE && gp5WriteBlock(stored()) === null });
let access = null;
log.info(`GP-5 test, version ${VERSION}${FAKE ? ", with a SIMULATED pedal" : ""}. ${navigator.userAgent}`);

// ---- The steps ----------------------------------------------------------------

for (const [i, s] of STEPS.entries()) {
  const row = el("div", { className: "row" });
  if (s.id === "connect") {
    row.append(el("span", { id: "ports", hidden: true }, "Which ports are the GP-5's? ",
      el("label", {}, "Input ", el("select", { id: "in-port" })), " ", el("label", {}, "Output ", el("select", { id: "out-port" })), " "));
  }
  if (s.id === "compare") row.append(el("label", {}, "Suite's export ", el("input", { id: "suite-files", type: "file", multiple: true, accept: ".prst,.zip" })));
  if (s.id === "back") row.append(el("label", {}, "Only if the page was closed: ", el("input", { id: "backup-file", type: "file", accept: ".zip" })));
  if (s.id === "agree") row.append(el("label", {}, el("input", { id: "agree", type: "checkbox" }), " I have both backups, and I agree to this page writing to my GP-5."));
  else row.append(el("button", { id: `do-${s.id}`, textContent: s.button, onclick: () => doStep(s.id) }));
  row.append(el("span", { id: `why-${s.id}`, className: "muted" }));
  const box = el("section", { className: "step" }, el("h2", { textContent: `${i + 1}. ${s.title}` }),
    el("p", { className: "checks" }, el("b", { textContent: "Checks: " }), s.checks),
    el("p", { className: "how muted", textContent: s.how }), row,
    el("p", { id: `verdict-${s.id}`, className: "verdict" }));
  box.querySelector(".verdict").setAttribute("role", "status");
  if (s.id === "names") box.append(el("ol", { id: "names", start: 0, hidden: true }));
  $("steps").append(box);
}

$("agree").addEventListener("change", () => {
  test.agree($("agree").checked);
  remember();
  paint();
});
$("backup-file").addEventListener("change", async () => {
  try {
    await test.loadBackup(await chosen("backup-file"));
  } catch (err) {
    $("backup-file").value = "";
    log.error(`That backup can't be used: ${err.message}`);
    paint();
    $("why-back").textContent = err.message;
    return;
  }
  paint();
});
$("save-results").addEventListener("click", () => {
  const name = `gp5_test_results_${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}.txt`;
  const details = [["Pedal", FAKE ? "SIMULATED (?fake)" : "GP-5"], ["Firmware", $("d-firmware").value], ["Computer", $("d-computer").value], ["Noticed", $("d-notes").value]];
  download(name, resultsText(test, { version: VERSION, details, header: [`Browser: ${navigator.userAgent}`, ...ports().lines] }), "text/plain");
  const url = resultsIssueUrl(test, { version: VERSION, browser: browserSummary(navigator.userAgentData, navigator.userAgent), details, file: name, simulated: FAKE });
  log.info(`Results saved: ${name}; opening GitHub's new-issue form (link: ${url.length} characters)`);
  const link = () => el("a", { href: url, target: "_blank", rel: "noopener", textContent: "open GitHub's form" });
  $("saved").replaceChildren(`Saved ${name}. In the GitHub tab, drag that file into the box, then press Create. No GitHub tab? `, link(), ".");
  link().click();
});
addEventListener("beforeunload", (e) => { if (test.busy || test.touched.size) e.preventDefault(); }); // patches not back yet
paint();

async function doStep(id) {
  let arg = {};
  if (id === "connect") {
    const pair = await findPorts();
    if (!pair) return;
    arg = { open: () => openPedal("GP-5", { ...pair, log }) };
  }
  if (id === "compare") arg = { files: await chosen("suite-files") };
  const doing = test.run(id, arg, (text) => say(id, "", text));
  paint();
  say(id, "", "Working...");
  const r = await doing;
  if (id === "names" && test.names) {
    $("names").replaceChildren(...test.names.map((n) => el("li", { textContent: n })));
    $("names").hidden = false;
  }
  if (id === "backup" && r.pass) {
    const zip = test.backupZip();
    download(zip.fileName, zip.bytes, "application/zip");
    log.info(`Saved ${zip.fileName}`);
  }
  if (id === "backup" || id === "compare") {
    $("agree").checked = test.agreed;
    remember();
  }
  paint();
}

function say(id, cls, text) {
  const v = $(`verdict-${id}`);
  v.className = `verdict ${cls}`;
  v.replaceChildren(...(cls ? [el("b", { textContent: cls.toUpperCase() })] : []), text);
}

function paint() {
  for (const { id } of STEPS) {
    const why = test.why(id);
    const control = id === "agree" ? $("agree") : $(`do-${id}`);
    control.disabled = why !== null;
    $(`why-${id}`).textContent = why && !test.busy ? why : "";
    const r = test.results[id];
    if (test.busy !== id) say(id, r ? (r.pass ? "pass" : "fail") : "", r?.text ?? "");
  }
  for (const id of ["suite-files", "backup-file", "in-port", "out-port"]) $(id).disabled = Boolean(test.busy);
}

/** The app's own go-ahead for writing (Restore, Template): given with step 5, taken back with it. */
function remember() {
  if (FAKE) return;
  try {
    const r = test.goAheadRecord();
    if (r) localStorage.setItem(GP5_WRITES_KEY, JSON.stringify(r));
    else if (!test.goAhead) localStorage.removeItem(GP5_WRITES_KEY);
  } catch (err) {
    log.warn(`The go-ahead couldn't be saved: ${err.message}`);
  }
}

const chosen = (id) => Promise.all([...$(id).files].map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })));

function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  el("a", { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// ---- The pedal's ports --------------------------------------------------------

function ports() {
  const live = (m) => [...(access?.[m].values() ?? [])].filter((p) => p.state !== "disconnected");
  const found = findPedals(live("inputs"), live("outputs"));
  return { ...found, lines: access ? found.lines : ["MIDI ports: not asked for yet"] };
}

/** The GP-5's ports, opened: found by name, else as picked in the two lists. */
async function findPorts() {
  try {
    if (!access && FAKE) access = await fakeAccess();
    if (!access) {
      if (!navigator.requestMIDIAccess) throw new Error("This browser has no Web MIDI; use Chrome or Edge on a computer");
      access = await navigator.requestMIDIAccess({ sysex: true });
      access.onstatechange = onPort;
    }
    const p = ports();
    p.lines.forEach((l) => log.info(l));
    const pair = p.found["GP-5"] ?? picked(p.pickable);
    if (!pair) {
      test.drop("No GP-5 found by its ports' names. If it's connected and on, pick its two ports, then press Connect again.");
      return paint();
    }
    log.info(`Connecting: in="${pair.input.name}" out="${pair.output.name}"`);
    await pair.input.open?.();
    await pair.output.open?.();
    return pair;
  } catch (err) {
    log.error(`Connect: ${err.name}: ${err.message}`);
    test.drop(midiErrorText(err, "GP-5"));
    return paint();
  }
}

function picked({ inputs, outputs }) {
  $("ports").hidden = false;
  const pick = (id, list) => {
    const before = $(id).value;
    $(id).replaceChildren(new Option("(choose)", ""), ...list.map((p) => new Option(p.name || "(no name)", p.id)));
    $(id).value = list.some((p) => p.id === before) ? before : "";
    return list.find((p) => p.id === $(id).value);
  };
  const input = pick("in-port", inputs), output = pick("out-port", outputs);
  return input && output ? { input, output } : null;
}

function onPort(e) {
  log.info(`Port ${e.port.type} "${e.port.name}": ${e.port.state}, ${e.port.connection}`);
  if (test.ped && e.port.state === "disconnected" && (e.port === test.ped.input || e.port === test.ped.output)) {
    test.drop("The GP-5 was disconnected. Press Connect once it's back.");
    paint();
  }
}

/** The simulated pedal; its patches differ, as an owner's do. fakeGp5 is there for the console. */
async function fakeAccess() {
  const [{ FakeGp50 }, { GP5_FORMAT }, { gp5EmptyPrst }] = await Promise.all([
    import("../gp50/fake-gp50.js"), import("../src/core/gp50/protocol.js"), import("../src/core/gp50/convert.js")]);
  const fake = new FakeGp50({ writable: true, format: GP5_FORMAT });
  const body = Array.from(gp5EmptyPrst().subarray(0x29));
  for (let s = 0; s < 100; s++) {
    fake.bodies[s] = [...body];
    fake.bodies[s][48] = s < 50 ? 30 + s : 50; // the patch volume
    if (s >= 50) fake.names[s] = "GP-5";
  }
  window.fakeGp5 = fake;
  return { inputs: new Map([["i", fake.input]]), outputs: new Map([["o", fake.output]]) };
}
