# Converting patches between the GP-200 and the GP-50: the rules

(The GP-5, not published yet: section 10.)

Every rule the converter uses when a patch can't be copied one to one, in one
place. Written by hand (2026-11-25) from the decisions in `DESIGN.md` ("Both
pedals": "Effect map" and "Converter rules"), the effect map, the converter
(`src/core/gp50/convert.js`) and the journal. When a rule changes, change it here and in
`DESIGN.md`.

- **Per-effect decisions** (which effect goes to which, with each reason):
  `gp50/effect-map-choices.json`, shown in `gp50/EFFECT_MAP.md`. Both are
  generated; don't repeat their rows here.
- **Who decided:** "developer" means the rule was the developer's call;
  "Claude" means Claude proposed it and the developer accepted it.
- **Still open:** the last section, and the journal's open questions.

## 1. Principles

1. **A close copy, said plainly, is worth having** (developer, 2026-11-23: "I
   never expected the conversion to be perfect"). Changing one module on the
   pedal is easier than building a patch from scratch.
2. **Never fail silently.** Every substitution, dropped setting, limited
   value and left-out module goes in the patch's report, in playing order. A
   patch that can't be converted is refused with the reason (a layout the
   converter doesn't know, a setting outside its range for a rule, a
   "conflict" entry). An unknown effect code isn't a reason (rule 2.6). **Having no
   close match is never a reason to refuse** (developer, 2026-12-06): the
   closest effect goes over and the report says so, so a range copied for
   a show keeps its order.
3. **Facts from Valeton's own files; judgments kept apart.** The effect list,
   control positions, ranges and defaults come from Valeton's installed files
   (the GP-200 editor's `algorithm.xml`, Valeton Suite's `module50_data.json`).
   Near matches and stand-ins are judgments, each with a written reason, in the
   choices file. A choice whose names no longer match Valeton's files is
   refused by the tool.
4. **Don't guess a layout.** A field is carried only once its place in the
   file is confirmed on a pedal. Until then it's kept as the target's empty
   patch has it, and the report says so. (CTRL was held back this way until it
   was confirmed on both pedals.)
5. **Same effect, same sound, no report.** An effect with the same code (or
   the same effect under another name) carries every setting and isn't
   mentioned, even when a setting moves to another position.

## 2. Matching effects

The class of each effect, in each direction (counts as of 2026-11-24):

| Class | Meaning | GP-200 to GP-50 | GP-50 to GP-200 |
|---|---|---|---|
| same | same code, every setting carried | 69 | 100 |
| rename | same effect, another name | 4 | 6 |
| close | a setting dropped or limited, or a near match picked by hand | 195 | 6 |
| stand-in | nothing like it: a placeholder, switched off (rule 2.4) | 6 | 0 |
| none | left out, reported | 1 (Volume) | 0 |
| out of scope | NAM/SnapTone, user IRs: left out, reported | 30 | 100 |
| conflict | same code, the two files describe different effects: refused until settled | 0 | 0 |

**2.1 Near matches by kind** (developer, 2026-11-23). An effect the other pedal
lacks goes to one of the same kind, even if it's a different model:
- one compressor is much like another (to COMP4, the GP-50's most adjustable);
- one chorus is much like another (to A-Chorus);
- high-gain amps are much alike; prefer the same maker (Mesa Mark leads to
  Mess DualV), then the same amp's other channel (Bogner XTC blue to red,
  Friedman BE to HBE), then the same family (Fender blackface, Marshall Plexi);
- overdrives to an overdrive of the same character (Tube Screamer, Klon and
  Zendrive styles to Green OD; low-gain Bluesbreaker style to Yellow OD);
  distortions to SM Dist or, if amp-like, La Charger; bass drives to Bass OD;
- cabs by maker and speaker layout (number and size of speakers), then by
  layout alone; bass cabs to AMPG 4x10; acoustic bodies to the GP-50's one AC;
- delays to the nearest plain delay of the same kind (tape to Tape, analog to
  Analog, digital or ambient to Pure); stereo delays lose their stereo
  controls; Dual Echo keeps its A side as Ping Pong;
- reverbs to the same kind (spring to Spring, plate to Plate, small room to
  Room, big rooms to Hall; Shimmer to N-Star, bright and lush, no octave);
- the GP-50's only wah, gate, acoustic sim and pitch shifter take every
  effect of that kind.

**2.1a Picks heard by ear win** (developer's listening, module sound tests,
2026-11-27 to 2026-12-06). Where the developer heard another GP-50 effect as
closer than the pick above, the heard one is the pick: 53 GP-200 effects
(AMP 18, CAB 10, MOD 5, DST 15, DLY 3, RVB 2), each in
`effect-map-choices.json` with its bank. So the kinds above are where a pick
started, not always where it ended: e.g. Klon-style Precise OD went to Super
OD, Timmy OD to B-Boost (a GP-50 PRE effect, so it goes to PRE), C- and
M-Chorus to B-Chorus, Dual Echo to Pure (its A side). **Exception: bass
cabs stay on AMPG 4x10** (developer, 2026-12-06), though a guitar cab sounded
closer for 8 of 9 when heard with a guitar.

**2.2 Same name, another code** (4 GP-50 effects: Rev Echo, Plate, Plate L,
Sweet Space). Mapped to the GP-200's effect of the same name.

**2.3 Conflicts settled by ear or by reasoning** (developer, 2026-11-23). Two
codes that Valeton's files describe as different effects (0x03000022 Sora
Fuzz / Lazaro; 0x0A000020 EV 4x12 / UK TD) are kept on the same code, as close
matches: any of the possible originals is "usable and close".

**2.4 Stand-ins** (developer, 2026-11-23). Special effects with nothing like
them on the GP-50 (Step Filter, Ring Mod, Auto Swell, Hold, Freeze, Bit Smash;
rarely used) become a placeholder in the same module, **switched off, at its
defaults, no setting carried**, so the module is there to use:
- MOD: A-Chorus;
- PRE (which can't hold a chorus on the GP-50): COMP4, except Step Filter,
  which gets Crier (the GP-50's auto-wah, a filter like it);
- NR: the GP-50's only gate.

One stand-in per module the effect can sit in. A stand-in stays off: any CTRL
that would switch it on is dropped from that CTRL (rule 6.4).

**2.5 No match, no stand-in.** The GP-200's Volume module (a volume pedal):
the GP-50 has no such module and no built-in expression pedal. Left out.

**2.6 An effect code the map doesn't know** (newer firmware; Q24, developer
2026-12-06: "a best guess, the module switched off, reported"; option A
chosen 2026-12-07). The module keeps its place in the chain and gets the
target pedal's own default effect for that module (the one its empty patch
has: "GP-50" or "It's GP-200"), switched off at its defaults; the report
names the code. Like a stand-in, no CTRL switches it on (6.4; developer,
2026-12-07: stepping on the CTRL should do nothing rather than switch on an
effect that could be completely inappropriate), and the report says so;
other modules on that CTRL are carried as usual. Where the
target has no such module (an unknown code in the GP-200's WAH, going to the
GP-50), it's left out and reported. An unknown NAM/SnapTone or user IR code
is out of scope, as a known one.

## 3. Matching settings within an effect

**3.1 Position.** A setting's place is the GP-200 control's `ID` (not its
display index `idx`) and the GP-50's `algId`. Confirmed on 468 real patches:
every value at a control's position is in range.

**3.2 Same code: match by name, then by position.** The same algorithm keeps a
setting in the same place, so where the two files name a control differently
(J-120 CL's Gain / VOL), position pairs them. The map moves settings that sit
in different places (cab Volume 0 / 1; Ping Pong, Ring Echo and Sweep Echo
swap Time and Feedback; Pitch's two volumes).

**3.3 Different effects: match by name only, never by position** (Claude,
2026-11-23, after finding position pairs that made no sense, e.g. S-Comp's
Threshold to COMP4's Sustain, which work in opposite directions). Plus a few
pairs given by hand with a reason (Saturation = Gain, Low = Bass, Gain 1 =
Gain). A pair can be given as "none" to drop a control that only looks like a
match (Vibrato T's Sens sets touch sensitivity, not depth).

**3.4 A setting the target lacks is dropped; one the source lacks gets the
target's default.** Both are reported for close matches. For same and renamed
effects a filled-in default isn't reported (it changes nothing).

**3.5 Out of range: limited to the target's range**, reported with the old and
new value (GP-50 delay Time stops at 1000 ms, Ping Pong at 500, Rev Echo at
780; the GP-200's go to 4000).

**3.6 Tempo-synced Time or Rate.** With Sync on, Time or Rate holds a note
length, not ms or Hz. It's carried as it is when the target is synced too;
otherwise it's set to the target's default and the report says "was set by
tempo".

**3.7 Tweaks heard by ear become offsets** (developer, 2026-11-27; built
2026-12-06). Where the developer turned a setting in a sound test, the
difference from what the copy held is added to that setting in every
conversion of that pair of effects (GP-200 to GP-50), taking the knobs as
linear: to the patch's own value, or to the default for a setting the GP-200
effect lacks (so it gets the value heard). 0-100 knobs only. An offset stops at
5 and 95 (settings can misbehave at the ends) but never moves a value the other
way: a patch's own 0 or 100 stays. Each change is reported ("Gain 30 -> 40
(tuned by ear, +10)"). 68 effects have offsets (`offsets` in
`effect-map-choices.json`, with the bank they were heard in), including the
two DST effects that were "off the map" (Master Dist, Flagman Dist: Gain +40;
developer, 2026-12-06: kept, since without them a low setting would be far
off; the cost is that settings above 55 all stop at 95). Not offsets: MOD
Rate (in Hz; developer, 2026-12-06: no rule, carried as it is) and P-Bend's
Hi Pitch (a rule instead, 3.9).

**3.8 A switch or menu the GP-200 effect lacks takes the setting chosen by
ear** (developer, 2026-12-06), not the GP-50 effect's default: Match OD ->
Foxy 30TB Char Hot; Saturate -> Boost Bright off, +3dB off; AC Refiner -> AC
Sim Mode Standard (`set` in `effect-map-choices.json`). Reported ("Char set to
Hot (chosen by ear)"). A switch or menu the GP-200 effect has is carried as
it is.

**3.9 Effects carried by a rule** (developer; built 2026-12-06), where
settings can't pair by name (`rule` in `effect-map-choices.json`; the code
is `EFFECT_RULES` in `src/core/gp50/convert.js`). GP-200 to GP-50 only. Each rule's
result is reported, naming the GP-200 settings it used.
- **G-Phase -> O-Phase, always switched off** (developer, 2026-11-28, MOD
  bank 39: very subtle, hard to hear unless Depth is 100). Rate and Sync
  are still carried.
- **Hammy -> Pitch** (developer, 2026-12-05, PRE bank 36; made a rule
  2026-12-06). Position sets the shift: for -2, -1, +1, +2 Oct, 0 = none
  and 100 = the full Range; for +/-1 and +/-2 Oct, 50 = none, 0 = full down,
  100 = full up. Shift in semitones = Range x Position / 100, or Range x
  (Position - 50) / 50, rounded (halves away from 0). Up -> High, down ->
  Low; that voice's volume = Hammy's Volume, the other voice's 0. Harmony
  off -> Dry 0, on -> Dry kept. No shift -> the copy is switched off. Lost:
  the glide between notes.
- **P-Bend -> Pitch** (developer, 2026-12-06, option A; from PRE bank 35,
  where Range 50 with Hi Pitch 12 sounded about a 5th up). Range scales
  each voice's pitch ratio: ratio = 1 + (2^(pitch/12) - 1) x Range / 100,
  semitones = 12 x log2(ratio), rounded. Range 50 at an octave gives 1.5, a
  5th (+7); Range 100 the full Hi Pitch / Low Pitch; Range 0 none. Both
  voices at 0 -> the copy is switched off. Wet is dropped and reported. One
  point heard: good enough, not proven (scaling the semitones instead gives
  +6, one off what was heard).
- **Harmonizer 1/2 -> Pitch** (developer, 2026-12-05, PRE banks 37-38). The
  harmonizers follow Key and Mode; Pitch holds a fixed interval, so only
  -Oct, -5th, -4th, +4th, +5th, +Oct carry: -12, -7, -5, +5, +7, +12
  semitones on the Low (down) or High (up) voice. A voice with no interval
  is muted (its volume 0). Harmonizer 2: Interval 1 and 2 each by the same
  rule; two in one direction -> the second dropped. No interval that
  carries -> the copy is switched off. Mix, Key, Mode and Smooth Mode are
  dropped and reported. (A fixed 5th or 4th is wrong on one note of seven
  in the church modes, on three in Harmonic Minor: good enough, principle 1.)

A copy switched off by a rule is treated like a stand-in (Claude, agreed by
the developer 2026-12-06: "Yes, keep it"): it counts as off when two effects
want one module (4.2), and a CTRL that switched it isn't carried (2.4, 6.4). A
Hammy the expression pedal worked is off for that reason (5.2), and the
report says so.

## 4. Modules and chain

**4.1 Module places.** Each effect goes to the module its target effect
belongs in on the target pedal. The pedals' modules differ: the GP-200 has
PRE, WAH, DST, AMP, NR, CAB, EQ, MOD, DLY, RVB, VOL; the GP-50 has NR, PRE, DST,
AMP, CAB, EQ, MOD, DLY, RVB and NAM, with no WAH or VOL (its wah sits in PRE).

**4.2 Two effects for one module** (Claude, 2026-11-23; usually the GP-200's
PRE and WAH both wanting the GP-50's PRE). The winner is, in order: one that's
on over one that's off; then the one the target's pedal is to work (5.1);
then the effect from the module of the same name;
then the earlier in the chain. The other is left out and reported. GP-50 to
GP-200, an effect whose own module is taken may go to another module that can
hold it.

**4.3 Chain order follows the source** (Claude, 2026-11-23). A module with no
source goes right after the module before it in the target's default order.
The gate (NR) may move, as long as it isn't after delay or reverb, where it
would cut the repeats short (developer, 2026-11-23). No patch seen breaks that.

**4.4 On/off** is carried for every module, except a stand-in (always off), a
copy a rule switches off (3.9) and
a wah or pitch effect the pedal worked (rule 5.2). Modules with no source keep the target's
empty-patch effect, switched off.

## 5. Expression pedal (EXP)

**5.1 GP-200 to GP-50** (developer, 2026-12-13). The GP-50's external pedal
works one thing per patch; the GP-200's has Mode A and Mode B, up to three
settings each, and the patch says which it starts in. Mode B's setting is
copied if the patch starts in Mode B or Mode B was changed from the default
(the wah's Position, 0-100), otherwise Mode A's; of a mode's settings the first
that can be copied, and Mode A's if Mode B has none. Its min and max go with
it. Other assignments are reported, except the two every new patch has (Mode A
volume, Mode B wah). What the pedal is to work takes a shared module from an
off effect (4.2), not from an on one.

**5.2 A wah or pitch effect the pedal worked is switched off** (developer,
2026-11-23 for the wah, 2026-12-13), so with no pedal plugged in it doesn't sit
at one setting. A CTRL that switched it is dropped too. Other effects keep the
on/off they had. Pitch effects: Pitch, P-Bend, Harmonizer (Claude; Hammy is a
wah).

**5.3 GP-50 to GP-200** (developer, 2026-12-13): a volume pedal's min and max
go to Mode A, Mode B left as the default wah; any other setting goes to Mode B,
Mode A left as the volume. The patch starts in Mode A. Not carried, and
reported: a module that isn't in the GP-200 patch, or a knob that isn't 0-100
on both effects.

**5.4 Only 0-100 knobs** are carried, either way: the one kind whose stored
range is confirmed on the GP-50. A Time or Rate holding a note length isn't.

**5.5 Where it's kept.** GP-50 (read off the pedal 2026-12-13): 2004/2005 knob
min/max, 2007/2008 volume min/max, 2009 what it works (0 volume; 1-10 NR, PRE,
DST, NAM, AMP, CAB, EQ, MOD, DLY, RVB), 200A the knob's number. GP-200: the
records at 0x3B8 (ids 00-02 Mode A, 10-12 Mode B; max, then min) and byte 0x3A,
the starting mode (1 = B; confirmed on 4-A).

## 6. CTRL switches

Both pedals have CTRL 1 and 2; the GP-200 can make all 8 footswitches CTRLs
(in patch select mode, the developer's only mode, just 1 and 2). A GP-200 CTRL
can switch any of its 11 modules; a GP-50 CTRL up to 3. A CTRL toggles each
of its modules from the state the patch stores. Layouts confirmed on both
pedals (journal 2026-11-24).

**6.1 CTRL 1 and 2 are carried both ways** (developer, 2026-11-24; their own
patches use CTRL 1 for DST, CTRL 2 for MOD). Each module on a CTRL goes to the
module its effect went to; if that's a different module, the report says so.

**6.2 Over 3 modules on a GP-200 CTRL: the developer's ranking** (2026-11-24).
Keep the 3 highest of DST, EQ, DLY, MOD, RVB, PRE, CAB, AMP, NR, VOL, WAH;
report the rest. It keeps what a lead or boost switch is usually for. Never
needed in the developer's backup (at most 3); it's for other people's
patches.

**6.3 A module that can't go over takes no place in the ranking.** That means
VOL, a stand-in, a module whose effect wasn't carried, or a wah or pitch effect the pedal
worked. The next one in the ranking moves up. Two GP-200 modules that land on one
GP-50 module count once.

**6.4 Left out, and reported:** a CTRL on a module that didn't go over, on a
stand-in, on a wah or pitch effect the pedal worked, on a copy a rule switched off (3.9), or
on a module whose effect code isn't known (2.6).
GP-200 CTRL 3-8 have nowhere to go on
the GP-50. GP-50 to GP-200, CTRL 3-8 are none.

**6.5 Unknown bits aren't carried.** Bits 11-15 of a GP-200 CTRL mask (set in
73 masks) are logged, not carried, until their meaning is known (Q14).

**6.6 The GP-50's CTRL state bytes are worked out** (developer, 2026-12-11;
Q22). After the two CTRL masks the GP-50 keeps a byte per CTRL: 6 when that
CTRL switches modules and all of them are on, else 5 (VLTN Tone Studio, from
Valeton Suite 2.1.0; journal 2026-12-11). A converted GP-50 patch gets them
from its own CTRL and on/off settings, as Suite would write them (until
2026-12-11, always the empty patch's 5 5). Checked on the pedal: all 55 of
Valeton's own patches follow it (journal 2026-12-11).

## 7. Name, tempo, volume

**7.1 Names, GP-200 to GP-50: Valeton style, 10 characters** (developer,
2026-11-23; the GP-50's display and Valeton Suite allow 10). A name that fits
is kept. Otherwise apply these steps in turn and stop once it fits:
1. Keep a 1-2 digit number at the end (not one that's part of a word, as in
   "BE100").
2. Shorten Lead to LD and Clean to CL.
3. Drop "of", "the", "a", "and", "in".
4. Run the words together, with brackets dropped ("Fat Bird (Wah)" →
   "FatBirdWah").
5. Cut.

Tried on the 75 long names in the developer's backup: no two different names
came out the same. Duplicates that do happen are kept and reported. GP-50
names fit the GP-200 unchanged.

**7.2 Tempo and patch volume are carried**; a volume over the GP-50's 100 is
limited and reported. The GP-200's volume module isn't carried (rule 2.5),
and isn't reported: every GP-200 patch has one.

## 8. What isn't carried, by design

- NAM/SnapTone and user IRs (out of scope, developer; backup and restore still
  carry them as bytes).
- Fields whose meaning isn't known keep the target's empty patch's values:
  GP-200 0x448 records, 0x3A, 0x3C, 0x92-0x93; GP-50 tag 3's last 2 bytes.
- Global settings (global EQ, output mode): not part of a patch.

## 9. Open: the unmappables still worth pursuing

Recorded in the journal's open questions (Q14-Q20); the short form:

| Q | Question | What settling it takes |
|---|---|---|
| Q14 | GP-200 CTRL: 3-B's CTRL 3; mask bits 11-15 | Look at a few patches on the pedal |
| Q15 | A synced Time/Rate that the target can't sync: work out ms from the tempo instead of the default? | A rule and a test; no pedal needed |
| Q16 | Tone controls lost in a close match (an amp's Bass/Middle/Treble, Hyper EQ's bands): rebuild them in a free EQ module? | A rule, then listening |
| Q17 | The module that loses a two-for-one fight: put it in another free module if one can hold it? | A count of how often, then a rule |
| Q18 | The GP-200 Volume module at a fixed level (not pedal-driven): fold it into patch volume? | Check how the level adds up, then listening |
| Q20 | GP-50 fields taken but not confirmed: which on/off bit is which module, tempo, volume; do the pedals' volume scales match? | Small write tests on both pedals |

## 10. The GP-5

The GP-5's patch has the GP-50's ten modules and effects, less three effects and
Sync, so sections 1 to 8 hold for it too, with these differences. Tested by
calculation only; nothing here has been heard on a GP-5.

- **C-Wah and every GP-200 wah -> Toucher** (developer, 2026-12-27, jadebeer's
  mapping): the GP-5 has no pedal wah.
- **A wah the expression pedal worked is off** as Toucher, and the report says so
  (Claude, 2026-12-28, as rule 5.2; the developer to confirm). From the GP-200 it
  then counts as an unused module, so a PRE effect keeps the GP-5's one PRE place.
- **Acoustic simulators -> COMP4, switched off; acoustic guitar cabs -> J-120
  2x12; acoustic bass cabs -> AMPG 4x10** (Claude, 2026-12-28, not heard; the
  developer to confirm).
- **No Sync on the GP-5:** a time or rate that was set by tempo goes to its default,
  said in the report (as Q15, closed by the developer 2026-12-12: no working out from
  the tempo). A Sync that was off is not mentioned.
- **From the GP-5, leftovers are settled** (Claude, 2026-12-28): its files hold
  values where the GP-50 has Sync (50 or 0.5) and sometimes 50 in Trail. A value with
  no control becomes 0; one outside its control's range goes to the nearest end, and
  the report says so (Trail 50 is taken as On).
- **One CTRL:** CTRL 1 is carried, any other is reported. The GP-5's file has a
  second mask, 7 in all 50 factory patches, that is not read as CTRL 2.
- **No expression pedal:** its settings are reported, unless they are the usual
  volume.
- **GP-50 to GP-5 and back keeps modules, order, volume and tempo.** Names over 10
  characters are shortened as for the GP-50.
