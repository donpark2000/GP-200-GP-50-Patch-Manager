// The GP-200 <-> GP-50 converter (stage 3): names, effects, on/off, chain
// order, the converter rules, the report, and refusals. Patches are built
// from the GP-200 skeleton and the GP-50 empty patch, with the repo's map.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CTRL_RANK, GP200_CTRLS, GP50_CTRL_MAX, gp200ToGp50, gp50CtrlState, gp50EmptyPrst, gp50ToGp200, readGp200, readGp50, shortenName, writeGp200, writeGp50 } from "../src/core/gp50/convert.js";
import { GP200_MODULES, GP50_MODULES, hex } from "../src/core/gp50/effect-map.js";
import { fileProblem } from "../src/core/gp50/restore.js";
import { CHECKSUM_OFF, prstChecksum, prstFileName } from "../src/core/prst.js";
import { skeletonBytes } from "../src/core/skeleton.js";

const map = JSON.parse(readFileSync(new URL("../src/core/gp50/effect-map.json", import.meta.url), "utf8"));
const f32 = (v) => Math.fround(v);

/** A GP-200 patch from the skeleton, changed by `edit(parts)`. */
function gp200(edit = () => {}, raw = () => {}) {
  const p = readGp200(skeletonBytes());
  for (const m of p.modules) m.on = false;
  p.name = "Test";
  edit(p);
  const out = writeGp200(p);
  raw(out);
  const c = prstChecksum(out);
  out[CHECKSUM_OFF] = c >> 8;
  out[CHECKSUM_OFF + 1] = c & 0xff;
  return out;
}
/** A GP-50 patch from the empty patch, changed by `edit(parts)`. */
function gp50(edit = () => {}) {
  const p = readGp50(gp50EmptyPrst());
  p.name = "Test";
  edit(p);
  return writeGp50(p);
}
const codeOf = (k) => Number(k) >>> 0;
/** No EXP assignment at all (the skeleton has the GP-200's default: EXP 2 on the wah); `raw` for gp200(). */
const noExp = (out) => { for (let i = 0; i < 9; i++) out[0x3b8 + 16 * i + 5] = 0xff; };
const cabOf = (p) => p.modules.find((m) => m.module === "CAB");
const find = (side, test) => Object.entries(map[side]).find(([k, e]) => test(e, k));
const setFx = (m, code, fx, pick = (c) => c.def) => { m.code = codeOf(code); m.values = m.values.map(() => 0); for (const c of fx.controls) m.values[c.pos] = pick(c); };

test("names: Valeton style, never over 10, kept when they fit", () => {
  const cases = {
    "Clean": "Clean", "Twin Clean": "Twin Clean", "Wu Shizheng3": "WuShizhen3", "Nathania Jualim1": "NathaniaJ1",
    "Modern Clean": "Modern CL", "Love of God": "Love God", "Lack of Oxygen": "LackOxygen", "Fat Bird (Wah)": "FatBirdWah",
    "Wild Fruit (Wah)": "WildFruitW", "Friedman BE100": "FriedmanBE", "Classic 800": "Classic800", "Power Lead Tone": "PowerLDTon",
  };
  for (const [from, want] of Object.entries(cases)) assert.equal(shortenName(from), want, from);
  for (const n of ["Juan Fer Ramirez", "Test IR and NAM", "  I Was a Bass Am  ", "AAAAAAAAAAAAAAAA", "Yuri Vermilion12"]) assert.ok(shortenName(n).length <= 10, n);
  assert.equal(shortenName("Yuri Vermilion12"), "YuriVerm12");
});

test("GP-50 empty patch is a valid GP-50 file with every module off", () => {
  const e = gp50EmptyPrst();
  assert.equal(fileProblem(e), null);
  const p = readGp50(e);
  assert.equal(p.name, "GP-50");
  assert.ok(p.modules.every((m) => !m.on));
  assert.deepEqual(p.order, [0, 1, 2, 9, 3, 4, 5, 6, 7, 8]);
});

const KEPT = ["same", "rename"]; // every setting carried
// Back on the GP-50 as the same effect with every one of its settings: a
// GP-200 cab's Low and High Cut, which the GP-50 lacks, may be dropped.
const comesBack = (k, e) => {
  const b = map.toGp50[map.toGp200[k].to];
  return b?.to === k && e.controls.length > 0 && e.controls.every((c) => b.moves.some((mv) => mv.to === c.pos));
};

test("round trip: a GP-50 patch of 'same' effects comes back unchanged through the GP-200", () => {
  let n = 0;
  const src = gp50((p) => {
    for (const m of p.modules) {
      if (m.module === "NAM") continue;
      const hit = find("gp50", (e, k) => e.module === m.module && KEPT.includes(map.toGp200[k]?.match) && map.gp200[map.toGp200[k].to]?.modules.includes(m.module) && comesBack(k, e));
      assert.ok(hit, `a same or renamed effect for ${m.module}`);
      // Values off their defaults, inside their ranges.
      setFx(m, hit[0], hit[1], (c) => (c.menu ? Math.min(1, c.max) : f32(c.min + (c.max - c.min) / 3)));
      m.on = n++ % 2 === 0;
    }
    p.modules[1].on = true; // PRE on, so the GP-200's empty WAH can't take it
    p.order = [0, 1, 2, 9, 3, 4, 6, 5, 7, 8]; // MOD before EQ
    p.tempo = 97;
    p.volume = 63;
    p.name = "RoundTrip1";
  });
  const logs = [];
  const there = gp50ToGp200(src, map, { log: (s) => logs.push(s) });
  assert.deepEqual(there.notes, [], "nothing to report one way");
  assert.equal(logs.length, 1);
  const back = gp200ToGp50(there.prst, map);
  // Only a module that was off left out, or a GP-200 control the GP-50 lacks dropped.
  assert.ok(back.notes.every((t) => /left out \(was off\)/.test(t) || /a close match: ([\w ]+ dropped(, )?)+$/.test(t)), back.notes.join("\n"));
  const a = readGp50(src), b = readGp50(back.prst);
  assert.equal(b.name, "RoundTrip1");
  assert.equal(b.tempo, 97);
  assert.equal(b.volume, 63);
  assert.deepEqual(b.order, a.order);
  for (const m of a.modules) {
    const o = b.modules[m.index];
    assert.equal(o.on, m.on, `${m.module} on/off`);
    if (m.module === "NAM") continue;
    assert.equal(o.code, m.code, `${m.module} code`);
    for (const c of map.gp50["0x" + m.code.toString(16).toUpperCase().padStart(8, "0")].controls) assert.equal(o.values[c.pos], m.values[c.pos], `${m.module} ${c.name}`);
  }
  assert.equal(fileProblem(back.prst), null);
});

test("GP-200 to GP-50: chain order follows the GP-200, the volume module left out", () => {
  // NR, VOL, PRE, WAH, DST, AMP, CAB, ... as 74 factory patches have it.
  const a = readGp50(gp200ToGp50(gp200((p) => { p.order = [4, 10, 0, 1, 2, 3, 5, 6, 7, 8, 9]; }), map).prst);
  assert.deepEqual(a.order.map((i) => GP50_MODULES[i]), ["NR", "PRE", "DST", "NAM", "AMP", "CAB", "EQ", "MOD", "DLY", "RVB"]);
  // The GP-200's default order has the gate after the amp, and it stays there.
  const b = readGp50(gp200ToGp50(gp200(), map).prst);
  assert.deepEqual(b.order.map((i) => GP50_MODULES[i]), ["PRE", "DST", "NAM", "AMP", "NR", "CAB", "EQ", "MOD", "DLY", "RVB"]);
});

// The skeleton's expression pedal works the wah (the GP-200's default).
test("GP-200 to GP-50: a wah worked by the expression pedal counts as off (decision 3): an off PRE effect keeps the PRE; alone, the wah goes in switched off", () => {
  const wah = find("gp200", (e, k) => e.modules.join() === "WAH" && map.toGp50[k]?.match === "close");
  assert.ok(wah, "a GP-200 wah with a GP-50 match");
  const comp = readGp200(skeletonBytes()).modules[0];
  // The skeleton's PRE effect, off, wants the GP-50's PRE too. The pedal isn't to work the wah (the patch starts in Mode A), so it keeps it.
  const r = gp200ToGp50(gp200((p) => { setFx(p.modules[1], wah[0], wah[1]); p.modules[1].on = true; }), map);
  const pre = readGp50(r.prst).modules[GP50_MODULES.indexOf("PRE")];
  assert.equal(pre.code, comp.code, "the PRE effect, not the wah");
  assert.equal(pre.on, false);
  assert.ok(r.notes.some((t) => t.startsWith(`WAH: ${wah[1].name} left out (on, but would be off on the GP-50, the expression pedal worked it): the GP-50 has one PRE module, taken by`)), r.notes.join("\n"));
  // A PRE effect that goes to the GP-50's DST leaves the PRE to the wah: in, switched off.
  const od = find("gp200", (e, k) => e.modules.includes("PRE") && map.gp50[map.toGp50[k]?.to]?.module === "DST");
  assert.ok(od, "a GP-200 PRE effect that goes to the GP-50's DST");
  const alone = gp200ToGp50(gp200((p) => { setFx(p.modules[0], od[0], od[1]); setFx(p.modules[1], wah[0], wah[1]); p.modules[1].on = true; }), map);
  const pre2 = readGp50(alone.prst).modules[GP50_MODULES.indexOf("PRE")];
  assert.equal(pre2.code, codeOf(map.toGp50[wah[0]].to));
  assert.equal(pre2.on, false);
  assert.ok(alone.notes.some((t) => /^WAH: .*switched off: the expression pedal/.test(t)), alone.notes.join("\n"));
  // An on PRE effect against it: the PRE effect, on.
  const onComp = gp200ToGp50(gp200((p) => { p.modules[0].on = true; setFx(p.modules[1], wah[0], wah[1]); p.modules[1].on = true; }), map);
  const pre3 = readGp50(onComp.prst).modules[GP50_MODULES.indexOf("PRE")];
  assert.deepEqual([pre3.code, pre3.on], [comp.code, true]);
});

test("GP-200 to GP-50: two modules wanting the GP-50's one PRE: the one that's on wins, the other is reported", () => {
  // A wah carried by settings, not by a rule (Hammy's rule can switch it off).
  const wah = find("gp200", (e, k) => e.modules.includes("WAH") && map.gp50[map.toGp50[k]?.to]?.module === "PRE" && !map.toGp50[k].rule);
  const comp =find("gp200", (e, k) => e.modules.includes("PRE") && map.toGp50[k]?.match === "same" && map.gp50[map.toGp50[k].to].module === "PRE");
  const r = gp200ToGp50(gp200((p) => { setFx(p.modules[0], comp[0], comp[1]); p.modules[0].on = true; setFx(p.modules[1], wah[0], wah[1]); p.modules[1].on = false; }), map);
  const pre = readGp50(r.prst).modules[GP50_MODULES.indexOf("PRE")];
  assert.equal(pre.code, codeOf(comp[0]));
  assert.equal(pre.on, true);
  assert.ok(r.notes.some((t) => t.startsWith(`WAH: ${wah[1].name} left out (was off): the GP-50 has one PRE module, taken by ${comp[1].name} from PRE`)), r.notes.join("\n"));
  // Both on (the wah not on the expression pedal): the PRE module's own effect keeps the place.
  const both = gp200ToGp50(gp200((p) => { setFx(p.modules[0], comp[0], comp[1]); setFx(p.modules[1], wah[0], wah[1]); p.modules[0].on = p.modules[1].on = true; }, noExp), map);
  assert.equal(readGp50(both.prst).modules[1].code, codeOf(comp[0]));
  assert.ok(both.notes.some((t) => t.startsWith(`WAH: ${wah[1].name} left out:`)), both.notes.join("\n"));
});

test("GP-200 to GP-50: a stand-in counts as off (decision 3), so a wah that will be on takes the PRE from it", () => {
  const ring = find("gp200", (e, k) => e.modules.includes("PRE") && map.toGp50[k]?.match === "stand-in" && map.gp50[map.toGp50[k].inModule?.PRE?.to ?? map.toGp50[k].to]?.module === "PRE");
  const wah = find("gp200", (e, k) => e.modules.join() === "WAH" && map.gp50[map.toGp50[k]?.to]?.module === "PRE");
  assert.ok(ring && wah, "a PRE stand-in and a wah, both for the GP-50's PRE");
  const r = gp200ToGp50(gp200((p) => {
    setFx(p.modules[0], ring[0], ring[1]); setFx(p.modules[1], wah[0], wah[1]); p.modules[0].on = p.modules[1].on = true;
  }, noExp), map); // the wah not on the expression pedal: on, on the GP-50
  const pre = readGp50(r.prst).modules[GP50_MODULES.indexOf("PRE")];
  assert.deepEqual([pre.code, pre.on], [codeOf(map.toGp50[wah[0]].to), true], "the wah, on: it is heard; the stand-in would have been off");
  assert.ok(r.notes.some((t) => t.startsWith(`PRE: ${ring[1].name} left out (on, but would be off on the GP-50, a stand-in): the GP-50 has one PRE module, taken by ${wah[1].name} from WAH`)), r.notes.join("\n"));
});

test("cab cut filters (decision 4): at their off ends, dropped or set with no note; one that is set is noted with its value", () => {
  // A GP-200 cab whose GP-50 match is the same cab: close only for its cut filters, no reason given.
  const cab = find("gp200", (e, k) => e.modules.includes("CAB") && map.toGp50[k]?.match === "close" && !map.toGp50[k].why
    && map.toGp50[k].dropped?.every((d) => /Cut/.test(d.name)) && map.toGp200[map.toGp50[k].to]?.to === k);
  assert.ok(cab, "a same-cab close match");
  const low = cab[1].controls.find((c) => c.name === "Low Cut"), high = cab[1].controls.find((c) => c.name === "High Cut");
  const conv = (edit = () => {}) => gp200ToGp50(gp200((p) => { setFx(cabOf(p), cab[0], cab[1]); cabOf(p).on = true; edit(cabOf(p)); }), map);
  assert.deepEqual([low.def, high.def], [low.min, high.max], "the defaults are the off ends");
  assert.deepEqual(conv().notes.filter((t) => t.startsWith("CAB")), [], "both off: nothing to tell");
  const set = conv((m) => { m.values[low.pos] = 120; }).notes.filter((t) => t.startsWith("CAB"));
  assert.equal(set.length, 1);
  assert.match(set[0], /a close match: Low Cut \(120 Hz\) dropped$/, "the one set, with its value; the off one not named");
  assert.match(conv((m) => { m.values[high.pos] = 8000; }).notes.find((t) => t.startsWith("CAB")), /: High Cut \(8000 Hz\) dropped$/);
  // A cab mapped to another cab, with a reason, still says so, without the off filters.
  const other = find("gp200", (e, k) => e.modules.includes("CAB") && map.toGp50[k]?.match === "close" && map.toGp50[k].why);
  const o = gp200ToGp50(gp200((p) => { setFx(cabOf(p), other[0], other[1]); cabOf(p).on = true; }), map).notes.filter((t) => t.startsWith("CAB"));
  assert.equal(o.length, 1);
  assert.ok(o[0].includes(map.toGp50[other[0]].why) && !/Cut/.test(o[0]), o[0]);
  // The other way: a GP-50 cab's GP-200 match gets its cut filters at their off ends, said nothing about.
  const back = gp50ToGp200(gp50((p) => { const m = p.modules.find((x) => x.module === "CAB"); setFx(m, map.toGp50[cab[0]].to, map.gp50[map.toGp50[cab[0]].to]); m.on = true; }), map);
  assert.deepEqual(back.notes.filter((t) => t.startsWith("CAB")), [], back.notes.join("\n"));
});

test("offsets heard in the sound tests: added to the patch's value, stopped at 5 and 95, never moved the other way, reported", () => {
  const ampOf = (p) => p.modules.find((m) => m.module === "AMP");
  const byName = (n) => find("gp200", (e, k) => e.name === n && map.toGp50[k]?.offsets);
  const conv = ([code, fx], pick) => {
    const r = gp200ToGp50(gp200((p) => { const m = ampOf(p); setFx(m, code, fx, pick); m.on = true; }), map);
    const out = readGp50(r.prst).modules.find((m) => m.module === "AMP");
    const to = map.gp50[map.toGp50[code].to];
    return { r, v: Object.fromEntries(to.controls.map((c) => [c.name, out.values[c.pos]])), notes: r.notes.filter((t) => t.startsWith("AMP")) };
  };
  // Dark DLX at its defaults comes out as the developer set Dark Twin by ear (AMP-1 bank 32, 2026-11-27).
  const dlx = byName("Dark DLX");
  assert.ok(dlx, "Dark DLX has offsets");
  const d = conv(dlx);
  assert.deepEqual([d.v.Gain, d.v.VOL, d.v.Bass, d.v.Middle, d.v.Treble], [40, 60, 60, 30, 55]);
  assert.equal(d.notes.length, 1);
  assert.match(d.notes[0], /Gain 30 -> 40 \(tuned by ear, \+10\)/);
  assert.match(d.notes[0], /Middle set to 30 \(tuned by ear\)/, "a setting Dark DLX lacks: the value heard");
  // Ends: 90 +10 stops at 95; 100 +10 stays 100; 0 -10 stays 0; 8 -10 stops at 5.
  const ends = conv(dlx, (c) => ({ Gain: 90, Volume: 100, Bass: 0, Treble: 8 })[c.name.trim()] ?? c.def); // Valeton writes "Volume "
  assert.equal(ends.v.Gain, 95);
  assert.equal(ends.v.VOL, 100, "a patch's own 100 isn't pulled to 95");
  assert.equal(ends.v.Bass, 10, "0 +10");
  assert.equal(ends.v.Treble, f32(13), "8 +5");
  assert.ok(!/VOL/.test(ends.notes[0]), "an unchanged value isn't reported as tuned: " + ends.notes[0]);
  // BogSV OD: the developer turned Presence from 50 to 0; as an offset it stops at 5.
  const bogsv = byName("BogSV OD");
  const bog = conv(bogsv);
  assert.equal(bog.v.PRES, 5);
  assert.match(bog.notes[0], /PRES 50 -> 5 \(tuned by ear, -50\)/);
  // Its negative offsets on a patch's own 0, and on 3 (already below 5): neither moved up.
  const low = conv(bogsv, (c) => ({ Gain: 0, Presence: 3 })[c.name.trim()] ?? c.def);
  assert.deepEqual([low.v.Gain, low.v.PRES], [0, f32(3)]);
  assert.ok(!/Gain|PRES/.test(low.notes[0] ?? ""), "nothing tuned, nothing reported: " + low.notes[0]);
  // Master Dist -> Darktale, "off the map" (DST bank 50), offsets kept (developer, 2026-12-06): Gain +40.
  const [mdCode, mdFx] = byName("Master Dist");
  const dist = (gain) => {
    const r = gp200ToGp50(gp200((p) => { const m = p.modules.find((x) => x.module === "DST"); setFx(m, mdCode, mdFx, (c) => (c.name.trim() === "Gain" ? gain : c.def)); m.on = true; }), map);
    const out = readGp50(r.prst).modules.find((x) => x.code === codeOf(map.toGp50[mdCode].to));
    return out.values[map.gp50[map.toGp50[mdCode].to].controls.find((c) => c.name === "Gain").pos];
  };
  assert.deepEqual([10, 50, 70].map(dist), [50, 90, 95], "a low setting keeps the push; above 55 all stop at 95");
  // Every entry with offsets: at the source's defaults, each offset lands (within 5-95) on the value it would otherwise get.
  let n = 0;
  for (const [k, e] of Object.entries(map.toGp50).filter(([, e]) => e.offsets)) {
    const fx = map.gp200[k], mod = fx.modules[0];
    const plain = structuredClone(map); delete plain.toGp50[k].offsets;
    const run = (m) => {
      const r = gp200ToGp50(gp200((p) => { const s = p.modules.find((x) => x.module === mod); setFx(s, k, fx); s.on = true; }), m);
      return readGp50(r.prst).modules.find((x) => x.code === codeOf(e.to)).values;
    };
    const [a, b] = [run(plain), run(map)];
    for (const o of e.offsets) assert.equal(b[o.pos], f32(Math.max(5, Math.min(95, a[o.pos] + o.by))), `${fx.name} -> ${e.toName}: ${o.name}`);
    n++;
  }
  assert.ok(n >= 60, `checked ${n} entries with offsets`);
});

test("switches and menus the GP-200 effect lacks: the setting chosen by ear, not the default, reported", () => {
  // Developer, 2026-12-06: Match OD -> Foxy 30TB Char Hot (AMP-1 48); Saturate -> Boost Bright and +3dB off (PRE 34).
  const conv = (name, module) => {
    const [code, fx] = find("gp200", (e, k) => e.name === name && map.toGp50[k]?.set);
    const r = gp200ToGp50(gp200((p) => { const m = p.modules.find((x) => x.module === module); setFx(m, code, fx); m.on = true; }), map);
    const to = map.gp50[map.toGp50[code].to];
    const out = readGp50(r.prst).modules.find((m) => m.code === codeOf(map.toGp50[code].to));
    return { v: Object.fromEntries(to.controls.map((c) => [c.name, out.values[c.pos]])), def: Object.fromEntries(to.controls.map((c) => [c.name, c.def])), notes: r.notes.join("\n") };
  };
  const od = conv("Match OD", "AMP");
  assert.equal(od.def.Char, 0, "Foxy 30TB's default is Cool");
  assert.equal(od.v.Char, 1);
  assert.match(od.notes, /Char set to Hot \(chosen by ear\)/);
  const sat = conv("Saturate", "PRE");
  assert.deepEqual([sat.def.Bright, sat.def["+3dB"]], [1, 1], "Boost's defaults are on");
  assert.deepEqual([sat.v.Bright, sat.v["+3dB"], sat.v.Gain], [0, 0, 35], "as heard in PRE bank 34");
  assert.match(sat.notes, /Bright set to Off \(chosen by ear\)/);
});

// Effects carried by a rule of the developer's (map "rule"; convert.js EFFECT_RULES).
/** `name` (a GP-200 effect) in `module`, on, with settings `set` (by name; menus by entry), to the GP-50: its copy and the report. */
function byRule(name, module, set = {}, { on = true, masks } = {}) {
  const [code, fx] = find("gp200", (e) => e.name === name);
  const r = gp200ToGp50(gp200((p) => {
    const m = p.modules.find((x) => x.module === module);
    setFx(m, code, fx, (c) => (c.name in set ? (c.menu ? c.menu.indexOf(set[c.name]) : set[c.name]) : c.def));
    for (const c of fx.controls) if (c.menu && c.name in set) assert.ok(c.menu.includes(set[c.name]), `${name} ${c.name} has ${set[c.name]}`);
    m.on = on;
    if (masks) p.ctrlMasks = [...masks, ...Array(GP200_CTRLS - masks.length).fill(0)];
  }, noExp), map);
  const to = map.gp50[map.toGp50[code].to];
  const out = readGp50(r.prst).modules.find((m) => m.module === to.module);
  assert.equal(out.code, codeOf(map.toGp50[code].to));
  return { on: out.on, v: Object.fromEntries(to.controls.map((c) => [c.name, out.values[c.pos]])), notes: r.notes, text: r.notes.join("\n"), prst: r.prst };
}

test("G-Phase -> O-Phase, always switched off (developer, MOD bank 39); its CTRL isn't carried", () => {
  assert.equal(map.toGp50[find("gp200", (e) => e.name === "G-Phase")[0]].rule, "always off");
  const r = byRule("G-Phase", "MOD", { Rate: 2 });
  assert.equal(r.on, false);
  assert.equal(r.v.Rate, f32(2), "Rate still carried, for whoever switches it on");
  assert.match(r.text, /^MOD: G-Phase -> O-Phase, a close match .*switched off \(developer: G-Phase is too subtle to hear unless its Depth is 100\)/m);
  const off = byRule("G-Phase", "MOD", {}, { on: false });
  assert.ok(!/switched off/.test(off.text), "was off: nothing switched");
  const ctrl = byRule("G-Phase", "MOD", {}, { masks: [bit("MOD", "DST")] });
  assert.deepEqual(ctrlOf(ctrl.prst)[0], ["DST"]);
  assert.match(ctrl.text, /CTRL 1: MOD not carried: O-Phase stays off \(developer: G-Phase/);
});

test("Hammy -> Pitch: the shift from Range and Position, one voice, the other muted; no shift -> off (developer, PRE bank 36)", () => {
  // One-way: 0 = none, 100 = the full range.
  let r = byRule("Hammy", "PRE", { Range: "+1 Oct", Position: 100, Volume: 70, Harmony: "OFF" });
  assert.equal(r.on, true);
  assert.deepEqual([r.v.High, r.v["H-VOL"], r.v["L-VOL"], r.v.Dry], [12, 70, 0, 0]);
  assert.match(r.text, /PRE: Hammy -> Pitch, a close match .*: Range \+1 Oct at Position 100 -> High \+12 semitones at Volume 70 \(H-VOL\), Low muted \(L-VOL 0\), Harmony off -> Dry 0/);
  assert.ok(!/Range dropped|Position dropped|High set to/.test(r.text), r.text);
  r = byRule("Hammy", "PRE", { Range: "-2 Oct", Position: 50, Harmony: "ON" });
  assert.deepEqual([r.v.Low, r.v["L-VOL"], r.v["H-VOL"], r.v.Dry], [-12, 50, 0, 50], "half of -24, Dry kept");
  r = byRule("Hammy", "PRE", { Range: "+2 Oct", Position: 30 });
  assert.equal(r.v.High, 7, "24 x 0.3 = 7.2 -> 7");
  // +/-: 50 = none, 0 = full down, 100 = full up.
  r = byRule("Hammy", "PRE", { Range: "+/-1Oct", Position: 25 });
  assert.deepEqual([r.v.Low, r.v["H-VOL"]], [-6, 0]);
  r = byRule("Hammy", "PRE", { Range: "+/-2Oct", Position: 100 });
  assert.equal(r.v.High, 24);
  // No shift: switched off.
  r = byRule("Hammy", "PRE", { Range: "+/-1Oct", Position: 50 });
  assert.equal(r.on, false);
  assert.match(r.text, /switched off \(no shift at Range \+\/-1Oct, Position 50\)/);
  r = byRule("Hammy", "PRE", { Range: "+1 Oct", Position: 2 }); // 0.24 -> 0
  assert.equal(r.on, false, "a shift that rounds to 0");
  // From the WAH module (not on the expression pedal): a shift -> on in the GP-50's PRE.
  r = byRule("Hammy", "WAH", { Range: "-1 Oct", Position: 100 });
  assert.deepEqual([r.on, r.v.Low], [true, -12]);
  // Hammy's default Position 0: no shift, so off, and the PRE module's own (off) effect keeps the place (decision 3).
  const [code, fx] = find("gp200", (e) => e.name === "Hammy");
  const w = gp200ToGp50(gp200((p) => { setFx(p.modules[1], code, fx); p.modules[1].on = true; }, noExp), map);
  assert.match(w.notes.join("\n"), /WAH: Hammy left out \(on, but would be off on the GP-50, no shift at Range \+1 Oct, Position 0\)/);
  // On the expression pedal (the skeleton's EXP 2 works the wah), as in the developer's backup: the pedal is the reason given.
  const e = gp200ToGp50(gp200((p) => { setFx(p.modules[1], code, fx); p.modules[1].on = true; }), map);
  assert.match(e.notes.join("\n"), /WAH: Hammy left out \(on, but would be off on the GP-50, the expression pedal worked it\)/);
});

test("Harmonizer 1/2 -> Pitch: octaves, 5ths and 4ths as fixed pitches; anything else off (developer, PRE banks 37-38)", () => {
  const cases = { "-Oct": ["Low", -12], "-5th": ["Low", -7], "-4th": ["Low", -5], "+4th": ["High", 5], "+5th": ["High", 7], "+Oct": ["High", 12] };
  for (const [iv, [voice, semis]] of Object.entries(cases)) {
    const r = byRule("Harmonizer 1", "PRE", { Interval: iv });
    const other = voice === "High" ? "L-VOL" : "H-VOL";
    assert.equal(r.on, true, iv);
    assert.deepEqual([r.v[voice], r.v[other]], [semis, 0], iv);
    assert.match(r.text, new RegExp(`Interval ${iv.replace("+", "\\+")} -> ${voice} ${semis > 0 ? "\\+" : ""}${semis} semitones`));
    assert.match(r.text, /Key dropped, Mode dropped/, "what the rule doesn't carry is still reported");
  }
  for (const iv of ["+3rd", "-3rd", "+2nd", "-6th", "+7th"]) {
    const r = byRule("Harmonizer 1", "PRE", { Interval: iv });
    assert.equal(r.on, false, iv);
    assert.match(r.text, new RegExp(`switched off \\(no interval a fixed pitch can follow \\(Interval \\${iv}\\)\\)`), iv);
  }
  // Harmonizer 2: its defaults (+3rd, +5th): the 5th up, Low muted.
  let r = byRule("Harmonizer 2", "PRE");
  assert.deepEqual([r.on, r.v.High, r.v["L-VOL"]], [true, 7, 0]);
  assert.match(r.text, /Interval 2 \+5th -> High \+7 semitones, Interval 1 \+3rd can't be carried/);
  r = byRule("Harmonizer 2", "PRE", { "Interval 1": "-Oct", "Interval 2": "+5th" });
  assert.deepEqual([r.v.Low, r.v.High, r.v["H-VOL"], r.v["L-VOL"]], [-12, 7, 50, 50], "both voices");
  r = byRule("Harmonizer 2", "PRE", { "Interval 1": "+4th", "Interval 2": "+Oct" });
  assert.deepEqual([r.v.High, r.v["L-VOL"]], [5, 0], "the second up dropped");
  assert.match(r.text, /Interval 2 \+Oct dropped \(the High voice has Interval 1 \+4th\)/);
  r = byRule("Harmonizer 2", "PRE", { "Interval 1": "+3rd", "Interval 2": "-6th" });
  assert.equal(r.on, false);
  // Off loses the PRE module to an on wah (decision 3).
  const [hz, hfx] = find("gp200", (e) => e.name === "Harmonizer 1");
  const [wz, wfx] = find("gp200", (e, k) => e.modules.includes("WAH") && map.gp50[map.toGp50[k]?.to]?.module === "PRE" && !map.toGp50[k].rule);
  const both = gp200ToGp50(gp200((p) => {
    setFx(p.modules[0], hz, hfx); p.modules[0].on = true; // +3rd by default: off by rule
    setFx(p.modules[1], wz, wfx); p.modules[1].on = true;
  }, noExp), map);
  assert.equal(readGp50(both.prst).modules[GP50_MODULES.indexOf("PRE")].code, codeOf(map.toGp50[wz].to), "the wah wins the PRE module");
  assert.match(both.notes.join("\n"), /PRE: Harmonizer 1 left out \(on, but would be off on the GP-50, no interval a fixed pitch can follow/);
});

test("P-Bend -> Pitch: Range scales each voice's pitch ratio (developer, option A, PRE bank 35)", () => {
  // As heard: Range 50 with Hi Pitch 12 is about a 5th up (ratio 1.5).
  let r = byRule("P-Bend", "PRE", { "Hi Pitch": 12, "Low Pitch": 0, Range: 50 });
  assert.deepEqual([r.on, r.v.High, r.v.Low], [true, 7, 0]);
  assert.match(r.text, /PRE: P-Bend -> Pitch, a close match .*: Hi Pitch \+12, Low Pitch 0 at Range 50 -> High \+7, Low 0 semitones \(Range scales the pitch\)/);
  assert.ok(!/Range dropped|High set to|Low set to/.test(r.text), r.text);
  assert.match(r.text, /Wet dropped/, "Wet is still lost, and said");
  r = byRule("P-Bend", "PRE", { "Hi Pitch": 12, "Low Pitch": -12, Range: 100 });
  assert.deepEqual([r.v.High, r.v.Low], [12, -12], "Range 100: the full pitch");
  r = byRule("P-Bend", "PRE", { "Hi Pitch": 7, "Low Pitch": -12, Range: 50 });
  assert.deepEqual([r.v.High, r.v.Low], [4, -5], "ratio 1.25 -> +3.86 -> +4; 0.75 -> -4.98 -> -5");
  r = byRule("P-Bend", "PRE", { "Hi Pitch": 12, "Low Pitch": -12, Range: 0 });
  assert.equal(r.on, false, "Range 0: no shift on either voice");
  assert.match(r.text, /switched off \(no shift at Range 0\)/);
  r = byRule("P-Bend", "PRE", { "Hi Pitch": 0, "Low Pitch": -12, Range: 10 });
  assert.deepEqual([r.on, r.v.High, r.v.Low], [true, 0, -1], "one voice shifted is enough");
});

test("rules: an unknown rule or a rule on a stand-in is refused by the map; every rule name has code", async () => {
  const { buildMap, RULE_NAMES } = await import("../src/core/gp50/effect-map.js");
  const { EFFECT_RULES } = await import("../src/core/gp50/convert.js");
  assert.deepEqual(Object.keys(EFFECT_RULES).sort(), [...RULE_NAMES].sort());
  const fx = (code, name, module) => ({ code, name, modules: [module], module, controls: [{ pos: 0, name: "Rate", def: 1, min: 0, max: 10, step: 1 }] });
  const gp200m = new Map([[0x04000001, fx(0x04000001, "A", "MOD")]]), gp50m = new Map([[0x04000002, fx(0x04000002, "B", "MOD")]]);
  const pick = (extra) => ({ toGp50: { "0x04000001": { name: "A", to: "0x04000002", toName: "B", why: "test", ...extra } } });
  assert.equal(buildMap({ gp200: gp200m, gp50: gp50m, choices: pick({ rule: "always off", ruleWhy: "x" }) }).toGp50["0x04000001"].rule, "always off");
  assert.throws(() => buildMap({ gp200: gp200m, gp50: gp50m, choices: pick({ rule: "louder" }) }), /rule "louder", not one of/);
  assert.throws(() => buildMap({ gp200: gp200m, gp50: gp50m, choices: pick({ rule: "always off" }) }), /always off without a reason/);
  assert.throws(() => buildMap({ gp200: gp200m, gp50: gp50m, choices: pick({ rule: "hammy", standIn: true }) }), /stand-in.*has a rule/);
});

test("GP-200 to GP-50: a stand-in goes in switched off, at its defaults, and is reported", () => {
  const hit = find("gp200", (e, k) => map.toGp50[k]?.match === "stand-in" && e.modules.includes("MOD"));
  assert.ok(hit, "a stand-in that sits in MOD");
  const r = gp200ToGp50(gp200((p) => { setFx(p.modules[7], hit[0], hit[1]); p.modules[7].on = true; }), map);
  const mod = readGp50(r.prst).modules[GP50_MODULES.indexOf("MOD")];
  const en = map.toGp50[hit[0]];
  const to = en.inModule?.MOD?.to ?? en.to;
  assert.equal(mod.code, codeOf(to));
  assert.equal(mod.on, false);
  for (const c of map.gp50[to].controls) assert.equal(mod.values[c.pos], f32(c.def));
  assert.ok(r.notes.some((t) => t.startsWith(`MOD: ${hit[1].name} -> ${map.gp50[to].name}, a stand-in, switched off`)));
});

test("tempo sync: a synced Time is carried as a note length, not clamped as a time", () => {
  const hit = find("gp200", (e, k) => {
    const en = map.toGp50[k];
    const sync = e.controls.find((c) => /sync/i.test(c.name) && c.max === 1);
    return sync && en?.moves?.some((mv) => mv.from === sync.pos) && en.moves.some((mv) => /^time/i.test(mv.name) && mv.clamp) && e.modules.includes("DLY");
  });
  assert.ok(hit, "a GP-200 delay with Sync whose Time is limited on the GP-50");
  const sync = hit[1].controls.find((c) => /sync/i.test(c.name) && c.max === 1);
  const time = map.toGp50[hit[0]].moves.find((mv) => /^time/i.test(mv.name));
  const out = (synced) => readGp50(gp200ToGp50(gp200((p) => { setFx(p.modules[8], hit[0], hit[1]); p.modules[8].values[sync.pos] = synced ? 1 : 0; p.modules[8].values[time.from] = 4; p.modules[8].on = true; }), map).prst).modules[GP50_MODULES.indexOf("DLY")];
  assert.equal(out(true).values[time.to], 4, "synced: note length 4 carried");
  assert.equal(out(false).values[time.to], time.clamp[0], "not synced: 4 ms limited to the GP-50's least");
});

test("extra EXP assignments are reported, not carried; pedal notes come last", () => {
  const r = gp200ToGp50(gp200(() => {}, (out) => { out[0x3b8 + 16 * 1 + 5] = 8; out[GP200_CTRL_AT + 12 + 9] = 0x04; }), map);
  assert.ok(r.notes.some((t) => t.startsWith("EXP: its assignment to DLY not carried")), r.notes.join("\n"));
  assert.ok(r.notes.includes("CTRL 2: VOL not carried: that module isn't in the GP-50 patch"), r.notes.join("\n"));
  assert.equal(r.notes.at(-1).startsWith("CTRL") || r.notes.at(-1).startsWith("EXP"), true, "pedal notes come last");
});

// The GP-50's CTRL layout, from the pedal (journal 2026-11-24, "CTRL
// confirmed"): patch 99 read back with CTRL 1 = NR, CTRL 2 = EQ had 01 00 00 00
// and 20 00 00 00 at 542 and 546 (factory 47 Bass Drive, PRE/DST: 2 and 4).
const GP50_CTRL_AT = 542;
const ctrlOf = (prst) => [0, 1].map((n) => GP50_MODULES.filter((_, m) => (readGp50(prst).ctrlMasks[n] >>> m) & 1));

test("GP-50 CTRL: read where the pedal keeps it, a bit per module", () => {
  const raw = gp50EmptyPrst();
  assert.deepEqual(readGp50(raw).ctrlMasks, [0, 0], "the empty patch has no CTRL");
  raw.set([1, 0, 0, 0, 0x20, 0, 0, 0], GP50_CTRL_AT);
  assert.deepEqual(ctrlOf(raw), [["NR"], ["EQ"]]);
  raw.set([2, 0, 0, 0, 4, 0, 0, 0], GP50_CTRL_AT);
  assert.deepEqual(ctrlOf(raw), [["PRE"], ["DST"]]);
  const written = writeGp50({ ...readGp50(gp50EmptyPrst()), ctrlMasks: [0x180, 0x42] });
  assert.deepEqual([...written.slice(GP50_CTRL_AT, GP50_CTRL_AT + 10)], [0x80, 1, 0, 0, 0x42, 0, 0, 0, 5, 5], "masks written; state bytes 5 5, as every module is off");
});

// The byte after each GP-50 CTRL mask (Q22): 6 when that CTRL switches modules
// and all of them are on, else 5 (VLTN Tone Studio, from Valeton Suite 2.1.0;
// journal 2026-12-11). Computed by the converter (developer, 2026-12-11).
test("GP-50 CTRL state bytes: 6 when a CTRL has modules and all are on, else 5", () => {
  const state = (prst) => [...prst.slice(GP50_CTRL_AT + 8, GP50_CTRL_AT + 10)];
  const bits = (...names) => names.reduce((m, x) => m | (1 << GP50_MODULES.indexOf(x)), 0);
  const patch = (on, masks) => gp50((p) => { for (const m of p.modules) m.on = on.includes(m.module); p.ctrlMasks = masks; });
  assert.deepEqual(state(gp50EmptyPrst()), [5, 5], "the empty patch as Valeton made it: no CTRL, 5 5");
  assert.deepEqual(state(patch(["DST", "MOD"], [bits("DST", "MOD"), bits("DLY")])), [6, 5], "CTRL 1's modules all on; CTRL 2's off");
  assert.deepEqual(state(patch(["DST"], [bits("DST", "MOD"), bits("DLY")])), [5, 5], "CTRL 1 with one of its two modules off");
  assert.deepEqual(state(patch(["DST", "MOD", "DLY"], [bits("DST", "MOD"), bits("DLY")])), [6, 6], "both all on");
  assert.deepEqual(state(patch(GP50_MODULES, [0, 0])), [5, 5], "every module on but no CTRL: 5");
  assert.deepEqual(state(patch(["NAM"], [bits("NAM"), 0])), [6, 5], "the top module bit counts too");
  assert.equal(gp50CtrlState(0xffffffff, 0), 5);
  assert.equal(gp50CtrlState(0x3ff, 0x200), 6);
  assert.equal(gp50CtrlState(0x1ff, 0x201), 5);
  // Through a conversion: the GP-200's CTRL 1 on DST, with DST on and off.
  const dst = (on) => gp200((p) => { p.ctrlMasks = [bit("DST"), ...Array(GP200_CTRLS - 1).fill(0)]; p.modules[GP200_MODULES.indexOf("DST")].on = on; });
  const onCopy = gp200ToGp50(dst(true), map).prst;
  assert.deepEqual(ctrlOf(onCopy), [["DST"], []], "the CTRL went over");
  assert.ok(readGp50(onCopy).modules[GP50_MODULES.indexOf("DST")].on, "DST on in the copy");
  assert.deepEqual(state(onCopy), [6, 5], "converted with DST on");
  assert.deepEqual(state(gp200ToGp50(dst(false), map).prst), [5, 5], "converted with DST off");
});

// The GP-200's CTRL, from the pedal (journal 2026-11-24, "GP-200 CTRL: eight
// masks"): records 0F 00 08 00 n 00 00 00 + u32 at 0x460 + 12n, bit m = module
// m. The developer read 1-C, 3-B and 7-B off the GP-200; their bytes as read.
const GP200_CTRL_AT = 0x460;
const ctrl200 = (prst) => readGp200(prst).ctrlMasks.map((mask) => GP200_MODULES.filter((_, m) => (mask >>> m) & 1));
const withMasks = (masks) => gp200((p) => { p.ctrlMasks = [...masks, ...Array(GP200_CTRLS - masks.length).fill(0)]; });
const bit = (...names) => names.reduce((m, x) => m | (1 << GP200_MODULES.indexOf(x)), 0);

test("GP-200 CTRL: eight masks at 0x460, as the developer read them off the pedal", () => {
  const real = {
    "1-C": [[0x0101, 0x0004, 0x0080, 0x0200], [["PRE", "DLY"], ["DST"], ["MOD"], ["RVB"]]],
    "3-B": [[0x9001, 0x98c0], [["PRE"], ["EQ", "MOD"]]],
    "7-B": [[0x0240], [["EQ", "RVB"]]],
  };
  for (const [slot, [raw, want]] of Object.entries(real)) {
    const out = gp200(() => {}, (b) => raw.forEach((v, n) => { for (let k = 0; k < 4; k++) b[GP200_CTRL_AT + 12 * n + 8 + k] = (v >>> (8 * k)) & 0xff; }));
    assert.deepEqual(ctrl200(out).slice(0, want.length), want, slot);
    if (slot !== "3-B") assert.deepEqual(ctrl200(out).slice(want.length).flat(), [], `${slot}: the other CTRLs hold nothing`);
  }
  assert.equal(readGp200(skeletonBytes()).ctrlMasks.length, 8);
  assert.deepEqual(readGp200(skeletonBytes()).ctrlMasks, Array(8).fill(0), "the skeleton has no CTRL");
  const written = writeGp200({ ...readGp200(skeletonBytes()), ctrlMasks: [0x9001, 0, 0, 0, 0, 0, 0, 0x0400] });
  assert.deepEqual([...written.slice(GP200_CTRL_AT, GP200_CTRL_AT + 12)], [0x0f, 0, 8, 0, 0, 0, 0, 0, 0x01, 0x90, 0, 0], "CTRL 1 written whole");
  assert.deepEqual([...written.slice(GP200_CTRL_AT + 12 * 7 + 4, GP200_CTRL_AT + 12 * 8)], [7, 0, 0, 0, 0, 4, 0, 0], "CTRL 8");
  assert.deepEqual([...written.slice(0x448, 0x460)], [...skeletonBytes().slice(0x448, 0x460)], "the 0x448 records stay the skeleton's");
});

test("CTRL, GP-200 to GP-50: the developer's DST/MOD and two modules on one CTRL carried, nothing reported", () => {
  const r = gp200ToGp50(withMasks([bit("DST"), bit("MOD")]), map);
  assert.deepEqual(ctrlOf(r.prst), [["DST"], ["MOD"]]);
  assert.ok(!r.notes.some((t) => t.startsWith("CTRL")), r.notes.join("\n"));
  const two = gp200ToGp50(withMasks([bit("DST", "DLY"), bit("MOD", "RVB")]), map);
  assert.deepEqual(ctrlOf(two.prst), [["DST", "DLY"], ["MOD", "RVB"]]);
  assert.ok(!two.notes.some((t) => t.startsWith("CTRL")), two.notes.join("\n"));
  const none = gp200ToGp50(gp200(), map);
  assert.deepEqual(readGp50(none.prst).ctrlMasks, [0, 0], "no CTRL stays no CTRL");
});

test("CTRL, GP-200 to GP-50: more than 3 on one CTRL keeps the 3 highest in the developer's ranking; CTRL 3-8 reported", () => {
  assert.deepEqual(CTRL_RANK, ["DST", "EQ", "DLY", "MOD", "RVB", "PRE", "CAB", "AMP", "NR", "VOL", "WAH"]);
  assert.deepEqual([...CTRL_RANK].sort(), [...GP200_MODULES].sort(), "every GP-200 module ranked once");
  const r = gp200ToGp50(withMasks([bit("RVB", "DLY", "MOD", "DST", "AMP"), 0, bit("DLY"), 0, 0, 0, 0, bit("EQ", "RVB")]), map);
  assert.deepEqual(ctrlOf(r.prst), [["DST", "MOD", "DLY"], []], "DST, DLY, MOD outrank RVB and AMP");
  assert.equal(GP50_CTRL_MAX, 3);
  assert.ok(r.notes.includes("CTRL 1: RVB not carried: a GP-50 CTRL switches 3 modules at most, and CTRL 1 has DST, DLY, MOD"), r.notes.join("\n"));
  assert.ok(r.notes.includes("CTRL 1: AMP not carried: a GP-50 CTRL switches 3 modules at most, and CTRL 1 has DST, DLY, MOD"), r.notes.join("\n"));
  const r2 = gp200ToGp50(withMasks([0, bit("NR", "CAB", "PRE", "EQ", "DST")]), map);
  assert.deepEqual(ctrlOf(r2.prst)[1].sort(), ["DST", "EQ", "PRE"].sort(), "DST, EQ, PRE outrank CAB and NR");
  const vol = gp200ToGp50(withMasks([bit("VOL", "DST", "EQ", "DLY", "MOD")]), map);
  assert.deepEqual(ctrlOf(vol.prst)[0].sort(), ["DLY", "DST", "EQ"].sort());
  assert.ok(vol.notes.includes("CTRL 1: VOL not carried: that module isn't in the GP-50 patch"), vol.notes.join("\n"));
  assert.ok(r.notes.includes("CTRL 3: DLY not carried: the GP-50 has CTRL 1 and 2 only"), r.notes.join("\n"));
  assert.ok(r.notes.includes("CTRL 8: EQ + RVB not carried: the GP-50 has CTRL 1 and 2 only"), r.notes.join("\n"));
  const high = gp200ToGp50(withMasks([0xf800 | bit("DST")]), map);
  assert.deepEqual(ctrlOf(high.prst)[0], ["DST"], "bits 11-15 aren't modules: not carried");
});

test("CTRL, GP-50 to GP-200: every module carried, two on one CTRL included; CTRL 3-8 none", () => {
  const r = gp50ToGp200(gp50((p) => { p.ctrlMasks = [0b11, 1 << 5]; }), map);
  assert.deepEqual(ctrl200(r.prst).slice(0, 2), [["PRE", "NR"], ["EQ"]]);
  assert.ok(!r.notes.some((t) => t.startsWith("CTRL")), r.notes.join("\n"));
  assert.deepEqual(readGp200(r.prst).ctrlMasks.slice(2), Array(6).fill(0));
  const none = readGp200(gp50ToGp200(gp50(), map).prst).ctrlMasks;
  assert.deepEqual(none, Array(8).fill(0), "no CTRL: none");
});

test("CTRL round trip GP-200 -> GP-50 -> GP-200 keeps DST + DLY / MOD", () => {
  const there = gp200ToGp50(withMasks([bit("DST", "DLY"), bit("MOD")]), map);
  assert.deepEqual(ctrl200(gp50ToGp200(there.prst, map).prst).slice(0, 2), [["DST", "DLY"], ["MOD"]]);
});

test("names on the way over: shortened and reported, and a GP-50 name fits the GP-200 as it is", () => {
  const r = gp200ToGp50(gp200((p) => { p.name = "Lack of Oxygen"; }), map);
  assert.equal(r.name, "LackOxygen");
  assert.equal(readGp50(r.prst).name, "LackOxygen");
  assert.equal(r.notes[0], 'Name shortened: "Lack of Oxygen" -> "LackOxygen" (the GP-50 takes 10 characters)');
  const back = gp50ToGp200(r.prst, map);
  assert.equal(prstFileName(back.prst), "LackOxygen");
  assert.equal(prstChecksum(back.prst), (back.prst[CHECKSUM_OFF] << 8) | back.prst[CHECKSUM_OFF + 1]);
});

test("refusals say why", () => {
  assert.throws(() => gp200ToGp50(gp50EmptyPrst(), map), /Not a GP-200 patch \(552 bytes\)/);
  assert.throws(() => gp50ToGp200(skeletonBytes(), map), /Not a GP-50 patch \(1224 bytes\)/);
  assert.throws(() => gp200ToGp50(gp200(() => {}, (out) => { out[0xa0 + 72 * 2] = 0x15; }), map), /module DST's block isn't laid out as expected/);
  const broken = gp50EmptyPrst();
  broken[148] = 0x99;
  assert.throws(() => readGp50(broken), /record 3001 isn't where it is/);
});

test("an effect code the map doesn't know: the target's default for that module, switched off, in its place, reported (Q24, option A)", () => {
  const empty50 = readGp50(gp50EmptyPrst()), base200 = readGp200(skeletonBytes());
  const unknown = "an effect this app doesn't know (newer firmware?)";
  // GP-200 -> GP-50: AMP unknown, on, first in the chain, on CTRL 1 with DST; WAH unknown; an unknown user IR code.
  const r = gp200ToGp50(gp200((p) => {
    p.modules[3].code = 0x07fffff0; p.modules[3].on = true; p.modules[3].values = p.modules[3].values.map(() => 77);
    p.modules[2].on = true;
    p.modules[1].code = 0x05fffff0; p.modules[1].on = true;
    p.modules[5].code = 0x0a1ffff0;
    p.order = [3, ...p.order.filter((i) => i !== 3)];
    p.ctrlMasks[0] = (1 << 3) | (1 << 2);
  }, noExp), map);
  const q = readGp50(r.prst);
  const amp50 = map.gp50[hex(empty50.modules[3].code)];
  assert.equal(q.modules[3].code, empty50.modules[3].code, "the GP-50's own default amp");
  assert.equal(q.modules[3].on, false);
  assert.deepEqual(q.modules[3].values.slice(0, amp50.controls.length), amp50.controls.slice().sort((a, b) => a.pos - b.pos).map((c) => Math.fround(c.def)), "at its defaults, nothing carried");
  assert.equal(q.order[0], 3, "AMP keeps its place first in the chain");
  assert.equal(q.ctrlMasks[0], 1 << 2, "CTRL 1 keeps DST, not the unknown AMP");
  assert.ok(r.notes.includes(`AMP: ${unknown} -> ${amp50.name}, the GP-50's default for AMP, switched off at its defaults`), r.notes.join(" | "));
  assert.ok(r.notes.includes(`WAH: ${unknown} left out: the GP-50 has no WAH module`));
  assert.ok(r.notes.includes("CAB: a user IR or SnapTone left out (NAM/SnapTone and user IRs aren't copied) (was off)"));
  assert.ok(r.notes.includes("CTRL 1: AMP not carried: its effect isn't known, so the module stays off"));
  assert.ok(!r.notes.some((n) => /0x[0-9A-F]{8}/i.test(n)), "no effect code in the report (developer, 2026-12-08)");
  // The table: a row per source module, in playing order (developer, 2026-12-08).
  assert.equal(r.table.length, 11, "every GP-200 module");
  assert.equal(r.table[0].module, "AMP", "playing order: AMP first");
  assert.deepEqual(r.table[0], { module: "AMP", effect: "unknown effect", on: true, to: { module: "AMP", effect: `${amp50.name} (default)`, on: false } });
  assert.deepEqual(r.table.find((t) => t.module === "WAH"), { module: "WAH", effect: "unknown effect", on: true, to: null });
  assert.equal(r.table.find((t) => t.module === "CAB").effect, "NAM/SnapTone/user IR");
  // GP-50 -> GP-200: AMP unknown, on, on CTRL 1; an unknown NAM code, on.
  const b = gp50ToGp200(gp50((p) => {
    p.modules[3].code = 0x07fffff0; p.modules[3].on = true;
    p.modules[9].code = 0x0f0000ff; p.modules[9].on = true;
    p.ctrlMasks[0] = 1 << 3;
  }), map);
  const g = readGp200(b.prst);
  const amp200 = map.gp200[hex(base200.modules[3].code)];
  assert.equal(g.modules[3].code, base200.modules[3].code, "the GP-200's own default amp");
  assert.equal(g.modules[3].on, false);
  assert.equal((g.ctrlMasks[0] >>> 3) & 1, 0, "no CTRL switches it on");
  assert.ok(b.notes.includes(`AMP: ${unknown} -> ${amp200.name}, the GP-200's default for AMP, switched off at its defaults`), b.notes.join(" | "));
  assert.ok(b.notes.includes("NAM: a user IR or SnapTone left out (NAM/SnapTone and user IRs aren't copied)"));
  assert.ok(b.notes.includes("CTRL 1: AMP not carried: its effect isn't known, so the module stays off"));
});

test("every GP-200 module index in the converter matches the file's block order", () => {
  const p = readGp200(skeletonBytes());
  assert.deepEqual(p.modules.map((m) => m.module), GP200_MODULES);
  assert.equal(p.exp.length, 9);
  assert.equal(p.ctrlMasks.length, GP200_CTRLS);
});

// Developer's report, 2026-12-08: Glasgow_Kiss_JP_ESP_GP200.prst was refused
// ("CTRL 2's record isn't laid out as expected") for one set byte after the
// record's number, which the converter never uses.
test("a CTRL record with an unknown byte set still converts, with nothing in the report; a wrong header still refuses", () => {
  const r = gp200ToGp50(gp200(() => {}, (out) => { out[GP200_CTRL_AT + 12 + 5] = 1; }), map);
  const logged = [];
  gp200ToGp50(gp200(() => {}, (out) => { out[GP200_CTRL_AT + 12 + 5] = 1; }), map, { log: (m) => logged.push(m) });
  assert.ok(logged.some((m) => m.includes("GP-200 CTRL 2: record bytes 5-7 are 0x1")), "the debug log has it");
  assert.equal(r.notes.some((t) => t.includes("setting the app")), false, "the report is silent about it");
  assert.equal(gp200ToGp50(gp200(() => {}, () => {}), map).notes.length > 0, true, "a normal patch still has its usual notes");
  assert.throws(() => gp200ToGp50(gp200(() => {}, (out) => { out[GP200_CTRL_AT + 12] = 0x0e; }), map), /CTRL 2's record/);
});

// Developer, 2026-12-08: real-world patches will surface cases Valeton's never
// did. The converter refuses only when a field it reads can't be read.
test("fields the converter doesn't read can be odd; a record's tag still has to match", () => {
  const logged = [];
  const log = (m) => logged.push(m);
  const base = gp200ToGp50(gp200(() => {}, () => {}), map).prst;
  // module index byte, EXP id byte, 0x448 records, CTRL number: none are read
  const odd = (edit) => gp200ToGp50(gp200(() => {}, edit), map, { log }).prst;
  assert.deepEqual([...odd((o) => { o[0xa0 + 72 * 2 + 4] = 9; })], [...base], "module index byte");
  assert.deepEqual([...odd((o) => { o[0x3b8 + 4] = 0x77; })], [...base], "EXP id byte");
  assert.deepEqual([...odd((o) => { o[0x448] = 0; o[0x449] = 0x33; o[0x448 + 8 + 4] = 9; })], [...base], "0x448 records");
  assert.deepEqual([...odd((o) => { o[0x460 + 12 + 4] = 5; })], [...base], "CTRL number byte");
  // a chain order that repeats a module is repaired, and the log says so
  const fixed = gp200ToGp50(gp200(() => {}, (o) => { o[0x94] = o[0x95]; }), map, { log });
  assert.ok(fixed.prst.length === 552);
  assert.ok(logged.some((m) => m.includes("repaired")), "the debug log has the repair");
  // tags still identify the records: a wrong one refuses
  assert.throws(() => gp200ToGp50(gp200(() => {}, (o) => { o[0x460 + 12] = 0x0e; }), map), /CTRL 2's record/);
  assert.throws(() => gp200ToGp50(gp200(() => {}, (o) => { o[0x3b8] = 0x0d; }), map), /EXP record 0/);
});

// Glitch test, 2026-12-09: the GP-200 stored an on flag of 2 as 1 and played
// the module on. The reader goes by the pedal: any value but 0 is on.
test("GP-200 on flag: 0 is off, 1 and any other value are on, as on the pedal", () => {
  const DST = GP200_MODULES.indexOf("DST");
  const flag = (v) => readGp200(gp200(() => {}, (o) => { o[0xa0 + 72 * DST + 5] = v; })).modules[DST].on;
  assert.equal(flag(0), false);
  assert.equal(flag(1), true);
  assert.equal(flag(2), true, "2 plays as on");
  assert.equal(flag(0xff), true);
});

// ---- the expression pedal (Q19; DESIGN.md "Converter rules") ----

/** GP-200 EXP record `i` (0-2 Mode A, 3-5 Mode B) set in a readGp200 patch. */
const expOn = (p, i, module, control, min = 0, max = 100) => Object.assign(p.exp[i], { module, control, a: max, b: min });
const VOL200 = GP200_MODULES.indexOf("VOL"), WAH200 = GP200_MODULES.indexOf("WAH"), DST200 = GP200_MODULES.indexOf("DST");
const PRE50 = GP50_MODULES.indexOf("PRE");
const cWah = () => find("gp200", (e, k) => e.modules.join() === "WAH" && map.toGp50[k]?.match === "same");
const onWah = (p) => { const [code, fx] = cWah(); setFx(p.modules[WAH200], code, fx); p.modules[WAH200].on = true; };
/** A GP-200 patch whose PRE goes to the GP-50's DST, leaving the PRE to a wah. */
const freePre = (p) => { const [code, fx] = find("gp200", (e, k) => e.modules.includes("PRE") && map.gp50[map.toGp50[k]?.to]?.module === "DST"); setFx(p.modules[0], code, fx); };
const drive = (p) => { const [code, fx] = find("gp200", (e, k) => e.modules.includes("DST") && map.toGp50[k]?.match === "same" && map.gp50[map.toGp50[k].to].module === "DST" && e.controls[0]?.min === 0 && e.controls[0].max === 100); setFx(p.modules[DST200], code, fx); };
const pedalOf = (r) => readGp50(r.prst).pedal;
const expNotes = (r) => r.notes.filter((t) => t.startsWith("EXP:"));
const VOLUME = { target: 0, knob: 0, min: 0, max: 100, volMin: 0, volMax: 100 };

test("the GP-200 pedal's starting mode is read and written (byte 0x3A, confirmed on 4-A)", () => {
  assert.equal(readGp200(skeletonBytes()).startB, false);
  const b = gp200((p) => { p.startB = true; });
  assert.equal(b[0x3a], 1);
  assert.equal(readGp200(b).startB, true);
});

test("expression pedal, GP-200 to GP-50: an untouched Mode B doesn't count, so the volume and its range go over", () => {
  const plain = gp200ToGp50(gp200(), map);
  assert.deepEqual(pedalOf(plain), VOLUME);
  assert.deepEqual(expNotes(plain), []);
  const narrowed = gp200ToGp50(gp200((p) => expOn(p, 0, VOL200, 0, 20, 50)), map);
  assert.deepEqual(pedalOf(narrowed), { ...VOLUME, volMin: 20, volMax: 50 });
  assert.deepEqual(expNotes(narrowed), []);
  // Even with the wah switched on, a patch starting in Mode A keeps the volume, and the wah is off.
  const onA = gp200ToGp50(gp200((p) => { freePre(p); onWah(p); }), map);
  assert.deepEqual([pedalOf(onA).target, readGp50(onA.prst).modules[PRE50].on, expNotes(onA)], [0, false, []]);
});

test("expression pedal, GP-200 to GP-50: a patch starting in Mode B gives the pedal the wah, switched off", () => {
  const r = gp200ToGp50(gp200((p) => { freePre(p); onWah(p); p.startB = true; p.ctrlMasks[0] = 1 << WAH200; }), map);
  const g = readGp50(r.prst);
  const name = map.gp50[map.toGp50[cWah()[0]].to].name;
  // 2 = PRE in the pedal's list of targets, 3 = Position.
  assert.deepEqual(g.pedal, { target: 2, knob: 3, min: 0, max: 100, volMin: 0, volMax: 100 });
  assert.equal(g.modules[PRE50].on, false);
  assert.deepEqual(expNotes(r), [`EXP: the GP-50's pedal setting is ${name} Position, not the volume (it drives one thing)`]);
  assert.ok(r.notes.includes(`CTRL 1: WAH not carried: ${name} stays off (the expression pedal worked it)`), r.notes.join("\n"));
});

test("expression pedal, GP-200 to GP-50: what the pedal works takes a shared module from an off effect, not an on one", () => {
  const wahB = (on) => gp200ToGp50(gp200((p) => { p.modules[0].on = on; onWah(p); p.startB = true; }), map);
  assert.equal(pedalOf(wahB(false)).target, 2, "the wah takes the PRE from the off effect");
  assert.deepEqual(pedalOf(wahB(true)), VOLUME, "an on effect keeps it, and Mode A's volume is used");
});

test("expression pedal, GP-200 to GP-50: a Mode B someone set up is used; its effect keeps the on/off it had, unless it's a wah or pitch", () => {
  for (const on of [true, false]) {
    const r = gp200ToGp50(gp200((p) => { drive(p); p.modules[DST200].on = on; expOn(p, 3, DST200, 0, 32, 50); }), map);
    assert.deepEqual(pedalOf(r), { target: 3, knob: 0, min: 32, max: 50, volMin: 0, volMax: 100 });
    assert.equal(readGp50(r.prst).modules[GP50_MODULES.indexOf("DST")].on, on, "a drive keeps its state");
    assert.match(expNotes(r).join(), /^EXP: the GP-50's pedal setting is .* \(32-50\), not the volume \(it drives one thing\)$/);
  }
  // Mode B's volume: used too (22-B of the backup), and Mode A's knob is reported.
  const vol = gp200ToGp50(gp200((p) => { drive(p); expOn(p, 0, DST200, 0); expOn(p, 3, VOL200, 0, 10, 90); }), map);
  assert.deepEqual(pedalOf(vol), { ...VOLUME, volMin: 10, volMax: 90 });
  assert.deepEqual(expNotes(vol), ["EXP: its assignment to DST not carried (the GP-50's pedal drives one thing)"]);
  // Only the first of a mode's settings is used.
  const two = gp200ToGp50(gp200((p) => { drive(p); expOn(p, 3, DST200, 0); expOn(p, 4, VOL200, 0); }), map);
  assert.equal(pedalOf(two).target, 3);
});

test("expression pedal, GP-200 to GP-50: a pitch effect on the pedal is switched off; a setting that can't be copied falls to the next", () => {
  const [code, fx] = find("gp200", (e) => e.name === "Pitch");
  const hi = fx.controls.find((c) => c.name === "Hi Pitch").pos; // 0-24, not carried
  const r = gp200ToGp50(gp200((p) => { setFx(p.modules[0], code, fx); p.modules[0].on = true; expOn(p, 3, 0, hi, 0, 12); }), map);
  assert.equal(readGp50(r.prst).modules[PRE50].on, false);
  assert.ok(r.notes.some((t) => /^PRE: .*switched off: the expression pedal worked it/.test(t)), r.notes.join("\n"));
  assert.deepEqual(pedalOf(r), VOLUME);
  assert.deepEqual(expNotes(r), ["EXP: its assignment to PRE not carried (the GP-50's pedal drives one thing)"]);
});

const delayWithFeedback = () => find("gp50", (e, k) => e.module === "DLY" && map.toGp200[k]?.match === "same" && e.controls.some((c) => c.name === "Feedback"));
const delayPatch = (knobName, min, max) => {
  const [code, fx] = delayWithFeedback();
  return gp50((p) => {
    setFx(p.modules.find((m) => m.module === "DLY"), code, fx);
    p.pedal = { target: 9, knob: fx.controls.find((c) => c.name === knobName).pos, min, max, volMin: 0, volMax: 100 };
  });
};

test("expression pedal, GP-50 to GP-200 and back: the volume to Mode A, anything else to Mode B, starting in A", () => {
  const vol = gp50ToGp200(gp50((p) => { p.pedal = { ...VOLUME, volMin: 20, volMax: 50 }; }), map);
  assert.deepEqual(readGp200(vol.prst).exp[0], { id: 0, module: VOL200, control: 0, a: 50, b: 20 });
  assert.deepEqual(readGp200(vol.prst).exp.slice(3), readGp200(skeletonBytes()).exp.slice(3), "Mode B stays the default");
  assert.deepEqual(expNotes(vol), []);
  assert.deepEqual(pedalOf(gp200ToGp50(vol.prst, map)), { ...VOLUME, volMin: 20, volMax: 50 });

  const dly = gp50ToGp200(delayPatch("Feedback", 40, 50), map);
  const p = readGp200(dly.prst);
  assert.deepEqual([p.exp[0].module, p.exp[3].module, p.exp[3].a, p.exp[3].b, p.startB], [VOL200, GP200_MODULES.indexOf("DLY"), 50, 40, false]);
  assert.match(expNotes(dly).join(), /^EXP: the pedal works .* Feedback \(40-50\) in Mode B; Mode A keeps the volume$/);
  const back = pedalOf(gp200ToGp50(dly.prst, map));
  assert.deepEqual([back.target, back.min, back.max], [9, 40, 50]);

  const [code, fx] = find("gp50", (x) => x.name === "C-Wah");
  const wah = gp50ToGp200(gp50((q) => { const m = q.modules[1]; setFx(m, code, fx); m.on = true; q.pedal = { target: 2, knob: 3, min: 10, max: 90, volMin: 0, volMax: 100 }; }), map);
  const w = readGp200(wah.prst).exp;
  assert.deepEqual([w[0].module, w[3].module, w[3].control, w[3].a, w[3].b], [VOL200, WAH200, 3, 90, 10]);
});

test("expression pedal, GP-50 to GP-200: what can't be carried is said, and the pedal is as on a new patch", () => {
  const usual = readGp200(skeletonBytes()).exp;
  const cases = [
    [delayPatch("Time", 100, 500), /^EXP: the pedal's DLY setting not carried \(only a 0-100 knob both effects have can be\)$/],
    [gp50((p) => { p.pedal = { ...VOLUME, target: 4 }; }), /^EXP: the pedal's NAM setting not carried: that module isn't in the GP-200 patch$/],
    [gp50((p) => { p.pedal = { ...VOLUME, target: 11 }; }), /^EXP: the pedal's target 11 setting not carried/],
  ];
  for (const [src, say] of cases) {
    const r = gp50ToGp200(src, map);
    assert.match(expNotes(r).join(), say);
    assert.deepEqual(readGp200(r.prst).exp, usual);
  }
});
