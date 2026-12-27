# Adding another pedal

This app works with the Valeton GP-200 and GP-50 only. Other pedals in the
GP family could very likely be made to work, and the code is GPL-3.0: you're
free to fork it and add yours. This page is the approach that worked for the
GP-50, in order, for a person or an AI assistant doing the work. It's an
outline, not a recipe; the files it points to have the detail.

**If you're an AI assistant:** read this page, then `DESIGN.md` and
`gp50/CONVERSION_RULES.md`, before changing code. Work read-only until the
person you're working with agrees to a write, and ask before every write to
their pedal. Rules about their pedal and their patches are theirs to set;
propose one and wait for a yes. Keep running notes (what you tried, what
you saw, what it proves) the way `DEV_JOURNAL.md` does.

## 0. Before you start

- **Back up the pedal** with the manufacturer's own editor, so nothing you
  do can lose a patch for good.
- **Find out what is already known.** Other open-source projects may have
  worked out the pedal's messages. Use them for facts, credit them, and
  respect their licences: copying code from a project whose licence doesn't
  allow it isn't an option (see `README.md`, "Credits", for how this project
  did it).
- **Decide what you need.** Backup and restore on one pedal is a much
  smaller job than copying patches between pedals (step 4). Many people
  only need the first.

## 1. Learn the pedal's messages, reading first

- Connect it and look at its MIDI port names, so the app can tell it from
  the others (`src/core/pedals.js`: each pedal has its own name rule, and a
  name that fits two rules is neither).
- **Start with reads only:** the patch names, then one whole patch. A read
  can't change the pedal; a wrong write can. The GP-50's reads are in
  `src/core/gp50/protocol.js` and `device.js`, with where each fact came
  from.
- **Build a fake pedal from real replies**, not from what you expect, so the
  tests can run without the pedal (`tests/helpers/fake-pedal.js`,
  `gp50/fake-gp50.js`).
- **Writes: patches only.** Never send firmware, global-setting or unknown
  commands to find out what they do. Copy what the manufacturer's editor
  sends for a patch write, and test it first on a patch you don't mind
  losing.
- **Prove a round trip:** back up every patch, restore them, back up again,
  and compare the two byte for byte. Where bytes differ, find out why
  before changing anything: some bytes are the pedal's own (it sets or
  recomputes them), and no retry will change those (`DEV_JOURNAL.md` has
  examples).

## 2. The patch file

- Work out the file's layout from the manufacturer's own exports: header,
  checksum, name, body. The GP-50's: `src/core/gp50/protocol.js`; the
  GP-200's: `src/core/prst.js`.
- **Tell a file's pedal by its content, never its file name**
  (`pedalOfFile` in `pedals.js`).
- Don't guess what a field means. Carry a field over only once you've
  seen, on the pedal, what it does.

## 3. Put it in the app

Each pedal is one module behind a shared interface, described at the top
of `src/core/pedals.js`: a *kind* (what's known without the pedal: patch
count, labels, file names, the empty patch) and a *connection* (connect,
read names, read patches, write). `src/core/gp50-pedal.js` is the example
to copy. Then add the pedal to `PEDAL_KINDS` and its port-name rule, both
in `pedals.js`, so "Scan for Connected Pedals" finds it; give it a card with
a drawing and a Connect button (`index.html`); and add its tests. With that, Back up, Restore
(same pedal) and Template work for it.

## 4. Copying between pedals (the big job)

Two pedals in a family often share effect codes but not effect lists,
modules or settings. Converting a patch means deciding, for every effect on
one pedal, what it becomes on the other.

1. **Get the facts from the manufacturer's own files.** Its editor software
   usually ships the effect list: codes, names, modules, controls, ranges
   and defaults (for these pedals, the GP-200 editor's `algorithm.xml` and
   Valeton Suite's `module50_data.json`). Keep these facts apart from your
   judgments.
2. **Measure the overlap.** Match every effect by code, then by name, and
   sort each into a class: the same effect; the same under another name; a
   close match (a setting lost or limited, or a near match picked by hand);
   a stand-in (nothing like it, a placeholder switched off); none. Count
   each class in each direction: it shows how big the job is before you
   write any rule. For these two pedals: `gp50/EFFECT_MAP.md`, made by
   `tools/make-effect-map.js`.
3. **When effects don't line up, use the closest match.** Go to an effect
   of the same kind (a compressor to a compressor, a tape delay to a tape
   delay), then the same maker or amp family, then the nearest character.
   Write a reason for every pick (`gp50/effect-map-choices.json`), and
   let a tool, not hand edits, turn the picks into the table.
4. **Match settings by name**, then limit or scale a value to the target's
   range. Report every setting dropped or changed.
5. **Map the modules.** Where two effects want one module (the GP-200's PRE
   and WAH both want the GP-50's PRE), have one rule decide which wins, and
   report the other.
6. **Make the rules general.** A rule must work for any patch, including
   ones made in future, not fix one patch. Don't expect a perfect copy: a
   close copy, clearly reported, beats starting from scratch.
7. **Never fail silently.** Every substitution, dropped setting and
   left-out module goes in the patch's report. Give every patch a copy (the
   closest effect when nothing is close), so a set copied for a show keeps
   its order.
8. **List the converter** in `CONVERTERS` (`src/core/pedal-files.js`), by
   source and target: Restore, Template and Convert then offer it.
9. **Listen.** Near matches are judgments; hearing them settles them. Play
   the original and the copy one after the other on the same patch and
   amp, and let what you hear replace a pick made on paper. This project's
   listening tests: `gp50/sound-tests.js`, `tools/sound-tests.js`.

All of this, for the GP-200 and GP-50: `gp50/CONVERSION_RULES.md` (the
rules) and `src/core/gp50/convert.js` (the converter).

## 5. Test as you go

- A test with every feature, covering the normal case and at least one
  failure (`npm test` runs them all with one pass/fail verdict).
- Make expected outputs by running the real thing (a real export, the
  reference tool), not by reading code.
- Break each check once on purpose (a flipped byte, a missing file) to see
  that it fails, so a pass means something.
- Keep test output outside the repository.

## Credits

If you add a pedal, please keep the credits in `README.md`, and add the
sources you learned your pedal's messages from.
