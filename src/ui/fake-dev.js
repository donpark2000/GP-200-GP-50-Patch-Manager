// Developer only (?dev&fake on localhost): connect the designed UI to the
// test suite's fake pedals instead of Web MIDI, to check the screens without
// hardware. tests/ and gp50/ are never published, so this can't work on the
// live site.
//
// Fake pedals behind a fake MIDI access, as Chrome's would look with a
// GP-200, a GP-50 and a GP-5 plugged in. From the browser console:
//   fakeMidi.unplug("GP-50"), fakeMidi.plug("GP-50")
// send the same port events a real cable would. For the scan:
//   fakeMidi.add("Valeton GP-150 Subdevice") plugs in another device (it never answers),
//   fakeMidi.rename("GP-50", "USB MIDI Device") gives a pedal a name the app can't place.
// Writing to the fake GP-5 is allowed; &guard keeps the app's guard on.

import { skeletonBytes } from "../core/skeleton.js";

const DUMP_LEN = 1176; // what the real pedal sends (journal 2026-10-02)
const GP50_BODY_AT = 0x29; // a GP-50 or GP-5 .prst: header, CRC, FF FF FF FF, name, then the body a read returns

function dumpNamed(name) {
  const d = skeletonBytes().slice(0x28, 0x28 + DUMP_LEN);
  d.fill(0, 28, 44);
  d.set(new TextEncoder().encode(name).subarray(0, 16), 28);
  return d;
}

/** A fake GP-200: made-up patches in banks 1-20, "Template" copies in 21-22, empty elsewhere. */
async function fakeGp200() {
  const { FakePedal } = await import("../../tests/helpers/fake-pedal.js");
  const dumps = new Map();
  const styles = ["Clean", "Crunch", "Lead", "Ambient"];
  for (let s = 0; s < 80; s++) dumps.set(s, dumpNamed(`${styles[s % 4]} ${Math.floor(s / 4) + 1}`));
  for (let s = 80; s < 88; s++) dumps.set(s, dumpNamed("Template"));
  return new FakePedal({ dumps, defaultDump: dumpNamed("It's GP-200") });
}

/**
 * A fake GP-50, writable: 00-19 the GP-200's skeleton patch converted (so a
 * conversion back has something to report), 20-54 the empty patch under
 * other names, 55-99 empty patches named "GP-50", as from the factory.
 */
async function fakeGp50() {
  const { FakeGp50 } = await import("../../gp50/fake-gp50.js");
  const { gp200ToGp50, gp50EmptyPrst } = await import("../core/gp50/convert.js");
  const { loadEffectMap } = await import("../core/pedal-files.js");
  const { exportPrst } = await import("../core/prst.js");
  const map = await loadEffectMap();
  const pedal = new FakeGp50({ writable: true, slot: 0 });
  const empty = gp50EmptyPrst();
  for (let s = 0; s < 100; s++) {
    const name = s < 55 ? `Fake ${String(s).padStart(2, "0")}` : "GP-50";
    const prst = s < 20 ? gp200ToGp50(exportPrst(dumpNamed(name), skeletonBytes()), map).prst : empty;
    pedal.names[s] = name;
    pedal.bodies[s] = Array.from(prst.subarray(GP50_BODY_AT));
  }
  return pedal;
}

/** A fake GP-5, made the same way; the factory's 00-49 under other names, then empty ones. */
async function fakeGp5() {
  const { FakeGp50 } = await import("../../gp50/fake-gp50.js");
  const { gp200ToGp5, gp5EmptyPrst } = await import("../core/gp50/convert.js");
  const { GP5_FORMAT } = await import("../core/gp50/protocol.js");
  const { loadEffectMap } = await import("../core/pedal-files.js");
  const { exportPrst } = await import("../core/prst.js");
  const map = await loadEffectMap();
  const pedal = new FakeGp50({ writable: true, slot: 0, format: GP5_FORMAT });
  const empty = gp5EmptyPrst();
  for (let s = 0; s < 100; s++) {
    const name = s < 50 ? `Mini ${String(s).padStart(2, "0")}` : "GP-5";
    const prst = s < 20 ? gp200ToGp5(exportPrst(dumpNamed(name), skeletonBytes()), map).prst : empty;
    pedal.names[s] = name;
    pedal.bodies[s] = Array.from(prst.subarray(GP50_BODY_AT));
  }
  return pedal;
}

/** Give a fake's ports what Web MIDI's have, and stop answering while unplugged. */
function asPorts(pedal, kind, name) {
  const tag = kind.toLowerCase().replace("-", "");
  Object.assign(pedal.input, { id: `fake-${tag}-in`, name, type: "input", state: "connected", connection: "open", manufacturer: "fake", version: "" });
  const send = pedal.output.send;
  Object.assign(pedal.output, {
    id: `fake-${tag}-out`, name, type: "output", state: "connected", connection: "open", manufacturer: "fake", version: "",
    send(data) { if (this.state === "connected") send.call(this, data); },
  });
  return pedal;
}

/** A MIDI access holding the fake pedals; `plug`/`unplug` act like a cable. */
export async function fakeAccess(log) {
  const pedals = {
    "GP-200": asPorts(await fakeGp200(), "GP-200", "Fake GP-200 (developer)"),
    "GP-50": asPorts(await fakeGp50(), "GP-50", "Fake GP-50 (developer)"),
    "GP-5": asPorts(await fakeGp5(), "GP-5", "Fake GP-5 (developer)"),
  };
  const listeners = [];
  const inputs = new Map();
  const outputs = new Map();
  for (const p of Object.values(pedals)) {
    inputs.set(p.input.id, p.input);
    outputs.set(p.output.id, p.output);
  }
  // As Edge 159 reports a cable (journal 2026-12-07, "Two pedals on real
  // hardware"): unplugged ports go "disconnected/pending", and come back
  // "connected/open", reopened by the browser itself.
  const setState = (kind, state) => {
    const p = pedals[kind];
    for (const port of [p.input, p.output]) {
      port.state = state;
      port.connection = state === "connected" ? "open" : "pending";
      for (const fn of listeners) fn({ port });
    }
    log.warn(`FAKE: ${kind} ${state}`);
  };
  const access = {
    sysexEnabled: true,
    inputs,
    outputs,
    addEventListener: (type, fn) => { if (type === "statechange") listeners.push(fn); },
    pedals,
    unplug: (kind) => setState(kind, "disconnected"),
    plug: (kind) => setState(kind, "connected"),
    add(name) {
      const n = inputs.size;
      const port = (type) => ({ id: `fake-extra-${n}-${type}`, name, type, state: "connected", connection: "closed", manufacturer: "fake", version: "", send() {} });
      const [input, output] = [port("input"), port("output")];
      inputs.set(input.id, input);
      outputs.set(output.id, output);
      for (const p of [input, output]) for (const fn of listeners) fn({ port: p });
      log.warn(`FAKE: "${name}" plugged in`);
    },
    rename(kind, name) {
      for (const p of [pedals[kind].input, pedals[kind].output]) {
        p.name = name;
        for (const fn of listeners) fn({ port: p });
      }
    },
  };
  log.warn("Using the FAKE pedals (?dev&fake): nothing here talks to real hardware");
  // For checks from the browser console, e.g. "a patch saved on the pedal":
  // fakeMidi.pedals["GP-200"].dumps.set(88, fakeDumpNamed("New Song"))
  Object.assign(window, { fakeMidi: access, fakeDumpNamed: dumpNamed });
  return access;
}
