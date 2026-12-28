// The effect map between the GP-200 and the GP-50 (stage 2, DESIGN.md "Both
// pedals"): which effect each code becomes on the other pedal, and where each
// setting goes. No DOM; used by tools/make-effect-map.js and, in stage 3, the
// converter.
//
// Facts come from Valeton's own files, read where they are installed:
//   GP-200 editor: Resource/GP-200/File/algorithm.xml (effects, controls);
//                  description_en.xml (what each effect is based on)
//   Valeton Suite: data/flutter_assets/assets/data/module50_data.json (GP-50)
//                  and module_data.json (GP-5)
// Only facts are kept (codes, names, positions, ranges, defaults), not
// Valeton's text. Judgments (a near match for an effect the other pedal
// lacks, a code the two files describe differently) are in
// gp50/effect-map-choices.json, for the developer to review.
//
// Positions: a control's place among the 15 (GP-200) or 8 (GP-50) stored
// values of its module. GP-200: the Knob's ID (not idx, the display order).
// GP-50: algId. Checked against real patches (DEV_JOURNAL.md, 2026-11-23,
// "GP-50 stage 2").
//
// The GP-5 has no map of its own (developer, 2026-12-27): its effects are the
// GP-50's less a few, so the map holds only what it lacks and a pick for each
// effect whose GP-50 match it lacks. gp5View() works out the rest, so an
// improvement to the GP-50's map reaches both.

export const GP200_MODULES = ["PRE", "WAH", "DST", "AMP", "NR", "CAB", "EQ", "MOD", "DLY", "RVB", "VOL"];
export const GP50_MODULES = ["NR", "PRE", "DST", "AMP", "CAB", "EQ", "MOD", "DLY", "RVB", "NAM"];
export const GP200_VALUES = 15;
export const GP50_VALUES = 8;
export const MATCHES = ["same", "rename", "close", "stand-in", "conflict", "none", "out of scope"];
// Effects whose settings don't carry by name but by a rule of the developer's
// (convert.js, EFFECT_RULES, has one function for each). GP-200 to GP-50.
export const RULE_NAMES = ["always off", "hammy", "harmonizer", "p-bend"];

export const hex = (code) => "0x" + (code >>> 0).toString(16).toUpperCase().padStart(8, "0");

/** NAM/SnapTone and user IRs: kept in backups, not copied (DESIGN.md "Both pedals"). */
export function outOfScope(code) {
  return code >>> 24 === 0x0f || (code >>> 20) === 0x0a1;
}

const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const attrs = (s) => Object.fromEntries([...s.matchAll(/(\w+)\s*=\s*"([^"]*)"/g)].map((m) => [m[1], unescape(m[2])]));
const num = (s) => (s === undefined || s === "" ? undefined : Number(s));

/** The GP-200 editor's algorithm.xml -> Map(code -> effect). A code listed in several catalogs keeps its first entry and all catalog names. */
export function parseGp200Xml(xml) {
  const effects = new Map();
  let catalog = null, cur = null, ctl = null;
  for (const line of xml.split(/\r?\n/)) {
    let m;
    if ((m = line.match(/<Catalog\s+(.*?)>/))) catalog = attrs(m[1]).Name;
    else if ((m = line.match(/<Alg\s+(.*?)>/))) {
      const a = attrs(m[1]);
      const code = Number(a.Code) >>> 0;
      const seen = effects.get(code);
      if (seen) { if (!seen.modules.includes(catalog)) seen.modules.push(catalog); cur = null; continue; }
      cur = { code, name: a.Name, modules: [catalog], controls: [] };
      effects.set(code, cur);
    } else if ((m = line.match(/<(Knob|Slider|Switch|Combox)\s+(.*?)\/?>/))) {
      if (!cur) { ctl = null; continue; }
      const a = attrs(m[2]);
      ctl = { pos: num(a.ID), name: a.Name, def: num(a.default) };
      if (m[1] === "Knob" || m[1] === "Slider") Object.assign(ctl, { min: num(a.Dmin), max: num(a.Dmax), step: num(a.step) });
      else ctl.menu = [];
      cur.controls.push(ctl);
    } else if ((m = line.match(/<Menu\s+(.*?)\/>/)) && ctl?.menu) {
      ctl.menu.push(attrs(m[1]).Name);
    }
  }
  for (const e of effects.values()) for (const c of e.controls) if (c.menu) Object.assign(c, { min: 0, max: c.menu.length - 1, step: 1 });
  return effects;
}

/**
 * The GP-200 editor's description_en.xml -> Map(code -> what it's based on).
 * Only the fact (the product named in "Based on ..."), not Valeton's text;
 * effects whose description doesn't start that way get none.
 */
export function parseGp200Descriptions(xml) {
  const out = new Map();
  for (const m of xml.matchAll(/<Algorithm\s+Name="[^"]*"\s+ID="(\d+)"[^>]*description="([^"]*)"/g)) {
    const b = unescape(m[2]).match(/^Based\s+(?:famous\s+)?on\s+(?:the\s+|a\s+)?(?:famous\s+|legendary\s+|classic\s+)*(.+?)(?:[.,;(]\s|\n|$)/i);
    if (!b) continue;
    const s = b[1].replace(/[*®™]/g, "").replace(/\s+/g, " ").trim();
    out.set(Number(m[1]) >>> 0, s.length > 60 ? s.slice(0, 57).replace(/\s+\S*$/, "") + "..." : s);
  }
  return out;
}

/** Valeton Suite's module50_data.json -> Map(code -> effect). */
export function parseGp50Json(text) {
  const d = JSON.parse(text);
  const effects = new Map();
  for (const m of d.modules) for (const e of m.module) {
    const code = e.fxid >>> 0;
    if (effects.has(code)) throw new Error(`GP-50 data lists ${hex(code)} twice`);
    const module = m.name === "N->S" ? "NAM" : m.name;
    effects.set(code, {
      code, name: e.name, title: e.fxtitle, module, basedOn: (e.origin || "").split("\n")[0].trim(),
      controls: (e.alg || []).map((a) => {
        const c = { pos: Number(a.algId), name: a.name, def: Number(a.defaultValue), min: Number(a.min), max: Number(a.max), step: Number(a.step) };
        if (a.widgetType === 1 || a.widgetType === 2) c.menu = String(a.valueRange).split(/\s*[/,]\s*/);
        if (Number(a.sync) >= 0) c.syncPos = Number(a.sync);
        return c;
      }),
    });
  }
  return effects;
}

// Control names that mean the same on both pedals, after normalizing (lower
// case, letters and digits only).
const ALIASES = { vol: "volume", fback: "feedback", pres: "presence", hvol: "hivol", lvol: "lowvol", thre: "threshold", high: "hipitch", low: "lowpitch" };
const key = (name) => { const k = String(name).toLowerCase().replace(/[^a-z0-9]/g, ""); return ALIASES[k] ?? k; };
// Effect names: also ignore a cab's size ("2x12") and a trailing variant number.
const effectKey = (name) => String(name).toLowerCase().replace(/\b\d+x\d+\b/g, "").replace(/\s+\d+$/, "").replace(/[^a-z0-9+]/g, "");

/**
 * Where each source control goes on the target effect. Matched by name (or a
 * name given in `pairs`), then, for the same code only (`byPosition`), by
 * position when the name differs but the range is the same: the same
 * algorithm stores the same setting in the same place. Between two different
 * effects a position says nothing (S-Comp's Threshold isn't COMP4's Sustain),
 * so there only names and `pairs` count. A pair given as null drops that
 * control. Returns the moves, the source controls with no place (dropped),
 * and the target controls with no source (set to their default).
 */
export function mapControls(from, to, pairs = {}, { byPosition = from.code === to.code } = {}) {
  const used = new Set();
  const moves = [], dropped = [];
  const want = (c) => key(pairs[c.name] ?? c.name);
  for (const c of from.controls) {
    if (pairs[c.name] === null) { dropped.push({ pos: c.pos, name: c.name, byChoice: true }); continue; }
    let t = to.controls.find((x) => !used.has(x) && key(x.name) === want(c));
    let byPos = false;
    if (!t && byPosition) { t = to.controls.find((x) => !used.has(x) && x.pos === c.pos && x.min === c.min && x.max === c.max && !from.controls.some((y) => y !== c && want(y) === key(x.name))); byPos = !!t; }
    if (!t) { dropped.push({ pos: c.pos, name: c.name }); continue; }
    used.add(t);
    const mv = { from: c.pos, to: t.pos, name: c.name };
    if (t.name !== c.name) mv.toName = t.name;
    if (byPos) mv.byPosition = true;
    if (pairs[c.name]) mv.paired = true;
    if (t.min > c.min || t.max < c.max) mv.clamp = [t.min, t.max];
    moves.push(mv);
  }
  const filled = to.controls.filter((x) => !used.has(x)).map((x) => ({ pos: x.pos, name: x.name, def: x.def }));
  return { moves, dropped, filled };
}

function entry(from, to, choice, dst) {
  if (!to) return { match: "none" };
  // A stand-in (developer, 2026-11-23): an effect with nothing like it on the
  // other pedal is replaced by one that fits the module, switched off, at its
  // defaults. No setting is carried: the two effects have nothing in common.
  if (choice?.standIn) {
    const e = { to: hex(to.code), toName: to.name, match: "stand-in", off: true, why: choice.why, moves: [] };
    // One stand-in per module the effect can sit in (Hold: COMP4 in PRE, A-Chorus in MOD).
    if (choice.inModule) e.inModule = Object.fromEntries(Object.entries(choice.inModule).map(([m, c]) => [m, { to: hex(Number(c.to)), toName: dst.get(Number(c.to) >>> 0).name }]));
    if (from.controls.length) e.dropped = from.controls.map((c) => ({ pos: c.pos, name: c.name }));
    if (to.controls.length) e.filled = to.controls.map((x) => ({ pos: x.pos, name: x.name, def: x.def }));
    return e;
  }
  const { moves, dropped, filled } = mapControls(from, to, choice?.controls);
  const e = { to: hex(to.code), toName: to.name };
  const lossy = dropped.length > 0 || moves.some((m) => m.clamp);
  if (choice) e.match = "close";
  else if (lossy) e.match = "close";
  else e.match = effectKey(from.name) === effectKey(to.name) ? "same" : "rename";
  if (choice?.why) e.why = choice.why;
  e.moves = moves;
  if (dropped.length) e.dropped = dropped;
  if (filled.length) e.filled = filled;
  // Tweaks heard in the sound tests, as offsets (developer, 2026-11-27): added
  // to whatever value the conversion gives that control, by convert.js.
  if (choice?.offsets) e.offsets = Object.entries(choice.offsets).map(([name, by]) => ({ pos: to.controls.find((c) => c.name === name).pos, name, by }));
  // A switch or menu the source effect lacks: the setting chosen by ear in
  // the sound tests instead of the target's default (developer, 2026-12-06).
  if (choice?.set) e.set = Object.entries(choice.set).map(([name, value]) => ({ pos: to.controls.find((c) => c.name === name).pos, name, value }));
  // A rule of the developer's for this effect (RULE_NAMES), applied by the converter.
  if (choice?.rule) { e.rule = choice.rule; if (choice.ruleWhy) e.ruleWhy = choice.ruleWhy; }
  return e;
}

const isSync = (c) => /sync/i.test(c.name) && c.max === 1;

/**
 * What the GP-5 lacks, from Valeton's two files: whole effects, and the Sync
 * switch of some. Throws on any other difference, as the GP-50's map would
 * then not do for it. (NAM/SnapTone and user IRs aren't compared: not copied.)
 */
export function gp5Lacks(gp50, gp5) {
  const lacks = [], noSync = [];
  const plain = ({ syncPos, ...c }) => c;
  for (const e of [...gp50.values()].sort((a, b) => a.code - b.code)) {
    if (outOfScope(e.code)) continue;
    const f = gp5.get(e.code);
    if (!f) { lacks.push(hex(e.code)); continue; }
    const same = (controls) => JSON.stringify(controls.map(plain)) === JSON.stringify(f.controls.map(plain));
    if (f.name === e.name && f.module === e.module && same(e.controls)) continue;
    if (f.name === e.name && f.module === e.module && same(e.controls.filter((c) => !isSync(c)))) { noSync.push(hex(e.code)); continue; }
    throw new Error(`${hex(e.code)} ${e.name} isn't the same effect on the GP-5 (${f.name}, ${f.module}); the map takes only a missing effect or Sync`);
  }
  const extra = [...gp5.values()].filter((e) => !outOfScope(e.code) && !gp50.has(e.code));
  if (extra.length) throw new Error(`The GP-5 has effects the GP-50 lacks: ${extra.map((e) => `${hex(e.code)} ${e.name}`).join(", ")}`);
  return { lacks, noSync };
}

const views = new WeakMap();

/**
 * The map as it is for the GP-5: `gp5` (its effects), `toGp200` (from the
 * GP-5), `toGp5` (from the GP-200), `gp50ToGp5` and `gp5ToGp50`. Entries are
 * the map's own, except that one to a GP-5 effect whose Sync is missing says
 * so in `syncLost`: [{pos, name, holds}], `holds` the source settings that
 * hold a note length while that Sync is on.
 */
export function gp5View(map) {
  const known = views.get(map);
  if (known) return known;
  if (!map.gp5) throw new Error("The effect map says nothing about the GP-5");
  const lacks = new Set(map.gp5.lacks), noSync = new Set(map.gp5.noSync);
  const syncAt = (k) => new Set(noSync.has(k) ? map.gp50[k].controls.filter(isSync).map((c) => c.pos) : []);
  const table = (src, make) => Object.fromEntries(Object.entries(src).map(([k, e]) => [k, make(k, e)]));
  const gp5 = Object.fromEntries(Object.entries(map.gp50).filter(([k]) => !lacks.has(k))
    .map(([k, e]) => [k, noSync.has(k) ? { ...e, controls: e.controls.filter((c) => !isSync(c)).map(({ syncPos, ...c }) => c) } : e]));
  // An entry to a GP-50 effect, as it is on the GP-5.
  const without = (en) => {
    const gone = en.to ? syncAt(en.to) : new Set();
    if (!gone.size) return en;
    const target = map.gp50[en.to];
    const out = { ...en, moves: en.moves.filter((m) => !gone.has(m.to)) };
    if (en.filled) out.filled = en.filled.filter((f) => !gone.has(f.pos));
    const lost = en.moves.filter((m) => gone.has(m.to)).map((m) => ({
      pos: m.from, name: m.name, holds: en.moves.filter((x) => target.controls.find((c) => c.pos === x.to)?.syncPos === m.to).map((x) => x.from),
    }));
    if (lost.length) out.syncLost = lost;
    return out;
  };
  const itself = (k, e) => (outOfScope(Number(k)) ? { match: "out of scope" }
    : { to: k, toName: e.name, match: "same", moves: e.controls.map((c) => ({ from: c.pos, to: c.pos, name: c.name })) });
  const fromGp5 = (k) => {
    const en = map.toGp200[k], gone = syncAt(k);
    return gone.size && en.moves ? { ...en, moves: en.moves.filter((m) => !gone.has(m.from)), ...(en.dropped ? { dropped: en.dropped.filter((d) => !gone.has(d.pos)) } : {}) } : en;
  };
  // A reason is shown in the report. What it says of the GP-50 holds for the GP-5
  // (same effects, same codes), but not what a manual or list calls one.
  const reworded = (en) => (en.why ? { ...en, why: en.why.replace(/GP-50(?! manual|:)/g, "GP-5") } : en);
  const view = {
    gp5,
    toGp200: table(gp5, (k) => reworded(fromGp5(k))),
    toGp5: table(map.gp200, (k) => map.gp5FromGp200[k] ?? reworded(without(map.toGp50[k]))),
    gp50ToGp5: table(map.gp50, (k, e) => map.gp5FromGp50[k] ?? without(itself(k, e))),
    gp5ToGp50: table(gp5, itself),
  };
  views.set(map, view);
  return view;
}

/** Build the whole map from the parsed files and the developer-reviewed choices. `gp5`: Suite's GP-5 list, or none. */
export function buildMap({ gp200, gp50, gp5 = null, descriptions = new Map(), choices = {} }) {
  const conflicts = choices.conflicts ?? {};
  const side = (src, dst, picks) => {
    const out = {};
    for (const e of [...src.values()].sort((a, b) => a.code - b.code)) {
      const k = hex(e.code);
      if (outOfScope(e.code)) { out[k] = { match: "out of scope" }; continue; }
      const pick = picks?.[k];
      const target = pick ? dst.get(Number(pick.to) >>> 0) : dst.get(e.code);
      if (pick && !target) throw new Error(`Choice for ${k} names ${pick.to}, which isn't on the other pedal`);
      if (pick && (pick.name !== e.name || pick.toName !== target.name)) throw new Error(`Choice for ${k} says ${pick.name} -> ${pick.toName}, but Valeton's files say ${e.name} -> ${target.name}`);
      if (pick?.standIn && pick.controls) throw new Error(`Choice for ${k} is a stand-in, which carries no settings, but pairs controls`);
      if (pick?.standIn && !pick.why) throw new Error(`Choice for ${k} is a stand-in without a reason`);
      for (const [m, c] of Object.entries(pick?.inModule ?? {})) {
        const t = dst.get(Number(c.to) >>> 0);
        if (!pick.standIn) throw new Error(`Choice for ${k} gives a stand-in for ${m} but isn't a stand-in`);
        if (!t || t.name !== c.toName || t.module !== m) throw new Error(`Choice for ${k} gives ${c.toName} (${c.to}) for ${m}, but Valeton's files say ${t ? `${t.name} in ${t.module}` : "no such effect"}`);
        if (!e.modules?.includes(m)) throw new Error(`Choice for ${k} gives a stand-in for ${m}, where ${e.name} can't sit`);
      }
      if (pick?.offsets && pick.standIn) throw new Error(`Choice for ${k} is a stand-in, which carries no settings, but has offsets`);
      for (const [name, by] of Object.entries(pick?.offsets ?? {})) {
        const c = target.controls.find((x) => x.name === name);
        if (!c) throw new Error(`Choice for ${k} has an offset for ${name}, which ${target.name} doesn't have`);
        if (c.min !== 0 || c.max !== 100) throw new Error(`Choice for ${k} has an offset for ${name}, which isn't a 0-100 knob (${c.min}-${c.max}); offsets are for those only`);
        if (typeof by !== "number" || !by || Math.abs(by) >= 100) throw new Error(`Choice for ${k} has offset ${JSON.stringify(by)} for ${name}; it must be a number, not 0, within ±99`);
      }
      if (pick?.set && pick.standIn) throw new Error(`Choice for ${k} is a stand-in, which carries no settings, but sets ${Object.keys(pick.set).join(", ")}`);
      for (const [name, value] of Object.entries(pick?.set ?? {})) {
        const c = target.controls.find((x) => x.name === name);
        if (!c) throw new Error(`Choice for ${k} sets ${name}, which ${target.name} doesn't have`);
        if (!c.menu) throw new Error(`Choice for ${k} sets ${name}, which isn't a switch or menu (a knob takes an offset)`);
        if (!Number.isInteger(value) || value < c.min || value > c.max) throw new Error(`Choice for ${k} sets ${name} to ${JSON.stringify(value)}, not one of its ${c.min}-${c.max}`);
      }
      if (pick?.rule !== undefined) {
        if (!RULE_NAMES.includes(pick.rule)) throw new Error(`Choice for ${k} has rule ${JSON.stringify(pick.rule)}, not one of ${RULE_NAMES.join(", ")}`);
        if (pick.standIn) throw new Error(`Choice for ${k} is a stand-in, which carries no settings, but has a rule`);
        if (picks !== choices.toGp50) throw new Error(`Choice for ${k} has a rule; rules are for GP-200 to GP-50 only`);
        if (pick.rule === "always off" && !pick.ruleWhy) throw new Error(`Choice for ${k} is always off without a reason (ruleWhy)`);
      }
      for (const [f, t] of Object.entries(pick?.controls ?? {})) {
        if (!e.controls.some((c) => c.name === f) || (t !== null && !target.controls.some((c) => c.name === t))) throw new Error(`Choice for ${k} pairs controls ${f} -> ${t}, not both there`);
      }
      const en = entry(e, target, pick, dst);
      for (const s of en.set ?? []) if (!en.filled?.some((f) => f.pos === s.pos)) throw new Error(`Choice for ${k} sets ${s.name}, which ${e.name} has: its own setting is carried`);
      if (conflicts[k] && en.match !== "none") Object.assign(en, { match: "conflict", why: conflicts[k] });
      out[k] = en;
    }
    return out;
  };
  const gp200Out = {}, gp50Out = {};
  for (const e of [...gp200.values()].sort((a, b) => a.code - b.code)) gp200Out[hex(e.code)] = { name: e.name, modules: e.modules, ...(descriptions.get(e.code) ? { basedOn: descriptions.get(e.code) } : {}), controls: e.controls };
  for (const e of [...gp50.values()].sort((a, b) => a.code - b.code)) gp50Out[hex(e.code)] = { name: e.name, title: e.title, module: e.module, ...(e.basedOn ? { basedOn: e.basedOn } : {}), controls: e.controls };
  const toGp50 = side(gp200, gp50, choices.toGp50);
  // The GP-5: what it lacks, and a pick for each effect that has no match on
  // it for that reason. Any other pick is refused: it belongs in the GP-50's.
  const forGp5 = () => {
    const { lacks, noSync } = gp5Lacks(gp50, gp5);
    const picksFor = (src, needs, name) => {
      const picks = choices.toGp5?.[name] ?? {};
      const needing = new Map([...src].filter(([, e]) => needs(hex(e.code))));
      for (const [code, e] of needing) if (!picks[hex(code)]) throw new Error(`${hex(code)} ${e.name} (${name}) needs a choice for the GP-5, which lacks its match`);
      for (const k of Object.keys(picks)) if (!needing.has(Number(k) >>> 0)) throw new Error(`Choice for ${k} (${name}) isn't needed: the GP-5 has the GP-50's match`);
      return side(needing, gp5, picks);
    };
    return {
      gp5: { lacks, noSync },
      gp5FromGp200: picksFor(gp200, (k) => lacks.includes(toGp50[k].to), "fromGp200"),
      gp5FromGp50: picksFor(gp50, (k) => lacks.includes(k), "fromGp50"),
    };
  };
  return {
    about: "Made by tools/make-effect-map.js from Valeton's GP-200 editor and Valeton Suite files, and gp50/effect-map-choices.json. Don't edit by hand.",
    modules: { gp200: GP200_MODULES, gp50: GP50_MODULES },
    gp200: gp200Out,
    gp50: gp50Out,
    toGp200: side(gp50, gp200, choices.toGp200),
    toGp50,
    ...(gp5 ? forGp5() : {}),
  };
}

/** Problems with a map, as sentences; empty when it holds together. */
export function checkMap(map) {
  const problems = [];
  const sides = [["toGp200", map.gp50, map.gp200, GP200_VALUES, map.toGp200], ["toGp50", map.gp200, map.gp50, GP50_VALUES, map.toGp50]];
  if (map.gp5) {
    const v = gp5View(map);
    sides.push(["GP-5 to GP-200", v.gp5, map.gp200, GP200_VALUES, v.toGp200, true], ["GP-200 to GP-5", map.gp200, v.gp5, GP50_VALUES, v.toGp5, true],
      ["GP-50 to GP-5", map.gp50, v.gp5, GP50_VALUES, v.gp50ToGp5, true], ["GP-5 to GP-50", v.gp5, map.gp50, GP50_VALUES, v.gp5ToGp50, true]);
  }
  for (const [dir, src, dst, width, entries, gp5] of sides) {
    for (const [k, e] of Object.entries(src)) {
      const en = entries[k];
      if (!en) { problems.push(`${dir}: ${k} ${e.name} has no entry`); continue; }
      if (!MATCHES.includes(en.match)) problems.push(`${dir}: ${k} has match "${en.match}"`);
      if (en.match === "none" || en.match === "out of scope") continue;
      const t = dst[en.to];
      if (!t) { problems.push(`${dir}: ${k} goes to ${en.to}, which isn't on the other pedal`); continue; }
      const seenFrom = new Set(), seenTo = new Set();
      for (const mv of en.moves) {
        const sc = e.controls.find((c) => c.pos === mv.from), tc = t.controls.find((c) => c.pos === mv.to);
        if (!sc) problems.push(`${dir}: ${k} moves position ${mv.from}, which ${e.name} doesn't have`);
        if (!tc) problems.push(`${dir}: ${k} moves to position ${mv.to}, which ${t.name} doesn't have`);
        if (mv.to < 0 || mv.to >= width) problems.push(`${dir}: ${k} moves to position ${mv.to}, outside 0-${width - 1}`);
        if (seenFrom.has(mv.from) || seenTo.has(mv.to)) problems.push(`${dir}: ${k} uses position ${mv.from} -> ${mv.to} twice`);
        seenFrom.add(mv.from); seenTo.add(mv.to);
        if (sc && tc && !mv.clamp && (tc.min > sc.min || tc.max < sc.max)) problems.push(`${dir}: ${k} ${sc.name} needs a clamp to ${tc.min}-${tc.max}`);
      }
      if (gp5) continue; // counted on the GP-50's entry; a missing Sync is said when it was on
      const accounted = en.moves.length + (en.dropped?.length ?? 0);
      if (accounted !== e.controls.length) problems.push(`${dir}: ${k} ${e.name} accounts for ${accounted} of ${e.controls.length} controls`);
      if (en.moves.length + (en.filled?.length ?? 0) !== t.controls.length) problems.push(`${dir}: ${k} fills ${en.moves.length + (en.filled?.length ?? 0)} of ${t.name}'s ${t.controls.length} controls`);
      if (en.match === "same" || en.match === "rename") {
        if (en.dropped?.length || en.moves.some((m) => m.clamp)) problems.push(`${dir}: ${k} is "${en.match}" but loses a setting`);
        if (en.to !== k) problems.push(`${dir}: ${k} is "${en.match}" but changes code`);
      }
      if ((en.match === "stand-in") !== (en.off === true)) problems.push(`${dir}: ${k} is "${en.match}"${en.off ? " but switched off" : " but not switched off"}`);
      if (en.match === "stand-in" && en.moves.length) problems.push(`${dir}: ${k} is a stand-in but carries a setting`);
      if (en.match === "stand-in" && e.modules) {
        const places = { [t.module]: en.to, ...Object.fromEntries(Object.entries(en.inModule ?? {}).map(([m, c]) => [m, c.to])) };
        for (const [m, code] of Object.entries(places)) {
          if (!e.modules.includes(m)) problems.push(`${dir}: ${k} ${e.name} (${e.modules.join("/")}) has a stand-in for ${m}, where it can't sit`);
          if (dst[code]?.module !== m) problems.push(`${dir}: ${k} ${e.name}'s stand-in for ${m} is ${dst[code]?.name ?? code}, which isn't a ${m} effect`);
        }
        for (const m of e.modules) if (GP50_MODULES.includes(m) && !places[m]) problems.push(`${dir}: ${k} ${e.name} can sit in ${m} but has no stand-in there`);
      }
    }
    for (const k of Object.keys(entries)) if (!src[k]) problems.push(`${dir}: entry ${k} isn't an effect of that pedal`);
  }
  return problems;
}

/** Where every code of a patch's modules comes from: [{module, code}] for either pedal's .prst. */
export function patchEffects(prst) {
  const u32 = (i) => (prst[i] | (prst[i + 1] << 8) | (prst[i + 2] << 16) | (prst[i + 3] << 24)) >>> 0;
  const u16 = (i) => prst[i] | (prst[i + 1] << 8);
  const f32 = (i) => new DataView(prst.buffer, prst.byteOffset + i, 4).getFloat32(0, true);
  if (prst.length === 1224 && String.fromCharCode(...prst.slice(0, 4)) === "TSRP") {
    return GP200_MODULES.map((module, m) => { const o = 0xa0 + 72 * m; return { module, code: u32(o + 8), values: Array.from({ length: GP200_VALUES }, (_, k) => f32(o + 12 + 4 * k)) }; });
  }
  if (prst.length === 552 && String.fromCharCode(...prst.slice(0, 5)) === "GP-50") {
    let codes = -1, vals = -1;
    const walk = (s, e) => { for (let i = s; i + 4 <= e; ) { const t = u16(i), l = u16(i + 2); if (t === 2) walk(i + 4, i + 4 + l); if (t === 0x3003 && l === 40) codes = i + 4; if (t === 0x3004 && l === 320) vals = i + 4; i += 4 + l; } };
    walk(0x29, prst.length);
    if (codes < 0 || vals < 0) throw new Error("GP-50 patch without its effect records");
    return GP50_MODULES.map((module, m) => ({ module, code: u32(codes + 4 * m), values: Array.from({ length: GP50_VALUES }, (_, k) => f32(vals + 32 * m + 4 * k)) }));
  }
  throw new Error(`Not a GP-200 or GP-50 patch (${prst.length} bytes)`);
}

/** The review page (gp50/EFFECT_MAP.md): what needs the developer's eyes first, then the rest. */
export function renderReview(map) {
  const L = [];
  const short = (t) => (t.length > 60 ? t.slice(0, 57).replace(/\s+\S*$/, "") + "..." : t).replace(/\|/g, "/");
  const fx = (side, k) => map[side][k];
  const ctl = (c) => c.name;
  const label = (side, k) => `${fx(side, k).name} (${k})`;
  const changes = (en, dir) => {
    const out = [];
    const moved = en.moves.filter((m) => m.from !== m.to);
    if (moved.length) out.push("moved: " + moved.map((m) => `${m.name} ${m.from}->${m.to}`).join(", "));
    // Only pairings worth a look: by position, or given in the choices. Plain aliases (VOL = Volume) aren't listed.
    const renamed = en.moves.filter((m) => m.toName && (m.paired || m.byPosition));
    if (renamed.length) out.push("paired: " + renamed.map((m) => `${m.name} = ${m.toName}${m.byPosition ? " (by position)" : ""}`).join(", "));
    const clamped = en.moves.filter((m) => m.clamp);
    if (clamped.length) out.push("limited: " + clamped.map((m) => `${m.name} to ${m.clamp[0]}-${m.clamp[1]}`).join(", "));
    if (en.dropped?.length) out.push("dropped: " + en.dropped.map((c) => ctl(c) + (c.byChoice ? " (not the same setting)" : "")).join(", "));
    if (en.filled?.length) out.push("set to default: " + en.filled.map((c) => `${c.name} ${c.def}`).join(", "));
    if (en.set?.length) out.push("chosen by ear: " + en.set.map((s) => `${s.name} ${fx(dir === "toGp50" ? "gp50" : "gp200", en.to).controls.find((c) => c.pos === s.pos).menu?.[s.value] ?? s.value}`).join(", "));
    if (en.offsets?.length) out.push("tuned by ear: " + en.offsets.map((o) => `${o.name} ${o.by > 0 ? "+" : ""}${o.by}`).join(", "));
    if (en.rule) out.push(`by rule: ${en.rule}${en.ruleWhy ? ` (${en.ruleWhy})` : ""}`);
    return out.join("; ") || "nothing";
  };
  const dirs = [["toGp200", "gp50", "gp200", "GP-50 to GP-200"], ["toGp50", "gp200", "gp50", "GP-200 to GP-50"]];
  const count = (dir, m) => Object.values(map[dir]).filter((e) => e.match === m).length;
  L.push("# Effect map: review", "", "Made by `tools/make-effect-map.js` from Valeton's own files (the GP-200 editor's",
    "`algorithm.xml`, Valeton Suite's `module50_data.json`) and `gp50/effect-map-choices.json`.",
    "Don't edit by hand: change the choices file and run the tool.", "",
    `| | ${MATCHES.join(" | ")} |`, `|${"---|".repeat(MATCHES.length + 1)}`);
  for (const [dir, , , title] of dirs) L.push(`| ${title} | ${MATCHES.map((m) => count(dir, m)).join(" | ")} |`);
  L.push("", "- **same / rename**: the same effect, every setting carried over (some to another position).",
    "- **close**: a setting is lost or limited, or a near match picked by hand (with the reason).",
    "- **conflict**: same code, but Valeton's two files describe different effects.",
    "- **stand-in**: nothing like it on the other pedal; an effect that fits the module goes in its place, switched off, at its defaults.",
    "- **none**: no match and no stand-in; the converter leaves that module out and says so.",
    "- **out of scope**: NAM/SnapTone and user IRs (DESIGN.md \"Both pedals\").", "");
  L.push("## 1. Conflicts (listen before copying)", "");
  const conflicts = Object.entries(map.toGp50).filter(([, e]) => e.match === "conflict");
  for (const [k, e] of conflicts) L.push(`- **${k}**: ${e.why}`);
  if (!conflicts.length) L.push("None.");
  for (const [dir, src, , title] of dirs) {
    L.push("", `## ${dir === "toGp200" ? 2 : 4}. ${title}: close`, "", "| From | To | Why | Settings |", "|---|---|---|---|");
    const rows = new Map(); // same code and the same changes: one row
    for (const [k, e] of Object.entries(map[dir])) {
      if (e.match !== "close") continue;
      const c = changes(e, dir);
      const g = e.to === k ? `same|${c}` : k;
      if (!rows.has(g)) rows.set(g, { from: [], to: [], why: e.why ?? "same code", c });
      rows.get(g).from.push(e.to === k ? fx(src, k).name : label(src, k));
      rows.get(g).to.push(e.to === k ? e.toName : `${e.toName} (${e.to})`);
    }
    for (const r of rows.values()) L.push(`| ${r.from.join(", ")} | ${r.to.join(", ")} | ${r.why} | ${r.c} |`);
    L.push("", `## ${dir === "toGp200" ? 3 : 5}. ${title}: no match`, "");
    const stand = Object.entries(map[dir]).filter(([, e]) => e.match === "stand-in");
    if (stand.length) {
      L.push("Stand-ins, switched off:", "", "| From | Can sit in | Stand-in (switched off) | Why |", "|---|---|---|---|");
      for (const [k, e] of stand) {
        const f = fx(src, k);
        const ins = [[fx(dir === "toGp50" ? "gp50" : "gp200", e.to).module, e], ...Object.entries(e.inModule ?? {})].map(([m, c]) => `${m}: ${c.toName} (${c.to})`);
        L.push(`| ${label(src, k)} | ${f.module ?? f.modules.join("/")} | ${ins.join("; ")} | ${e.why} |`);
      }
      L.push("");
    }
    const none = Object.entries(map[dir]).filter(([, e]) => e.match === "none");
    if (stand.length) L.push("No stand-in:", "");
    if (!none.length) L.push("None.");
    const byMod = {};
    for (const [k] of none) { const f = fx(src, k); const mod = f.module ?? f.modules[0]; (byMod[mod] ||= []).push(`${f.name}${f.basedOn ? ` (${short(f.basedOn)})` : ""}`); }
    for (const [mod, l] of Object.entries(byMod)) L.push(`- **${mod}** (${l.length}): ${l.join("; ")}`);
  }
  L.push("", "## 6. Same effect, settings moved or renamed (for information)", "", "| Direction | Effect | Settings |", "|---|---|---|");
  for (const [dir, src, , title] of dirs) for (const [k, e] of Object.entries(map[dir])) {
    if (e.match !== "same" && e.match !== "rename") continue;
    const note = changes(e, dir);
    if (note !== "nothing" || e.match === "rename") L.push(`| ${title} | ${label(src, k)}${e.match === "rename" ? ` = ${e.toName}` : ""} | ${note} |`);
  }
  if (map.gp5) {
    const names = (ks) => ks.map((k) => `${map.gp50[k].name} (${map.gp50[k].module})`).join(", ");
    L.push("", "## 7. The GP-5", "", "The GP-50's map serves the GP-5 too. What differs, from Suite's `module_data.json`:", "",
      `- **Not on the GP-5:** ${names(map.gp5.lacks)}.`, `- **No Sync switch:** ${names(map.gp5.noSync)}.`, "",
      "So these have a match of their own on the GP-5:", "", "| From | To | Why | Settings |", "|---|---|---|---|");
    for (const [side, t] of [["gp200", map.gp5FromGp200], ["gp50", map.gp5FromGp50]]) for (const [k, e] of Object.entries(t)) {
      L.push(`| ${side === "gp200" ? "GP-200" : "GP-50"} ${label(side, k)} | ${e.toName} (${e.to})${e.off ? ", switched off" : ""} | ${e.why} | ${e.off ? "none carried" : changes(e, "toGp50")} |`);
    }
  }
  return L.join("\n") + "\n";
}
