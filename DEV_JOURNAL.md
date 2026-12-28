# Dev journal

A running record of decisions, findings, and open questions, newest at the
bottom. Findings record **evidence**: what was tested, what was observed,
and what it does and doesn't prove.

Protocol knowledge inherited from the CLI lives in the CLI repo's
[`PROTOCOL.md`](https://github.com/donpark2000/GP-200-Patch-Manager/blob/main/PROTOCOL.md)
and
[`PROTOCOL_NOTES.md`](https://github.com/donpark2000/GP-200-Patch-Manager/blob/main/PROTOCOL_NOTES.md).
This journal records only what's new or different for the browser.

## Open questions

- **Q14. GP-200 CTRL: two loose ends.** (2026-11-24; the layout itself is
  settled: entry "GP-200 CTRL: eight masks".) (a) 3-B Vintage OD's CTRL 3
  mask has DLY's bit, but the developer saw nothing on CTRL 3; (b) bits 11-15
  of a mask, set in 73 masks (patches 1-4 and 33-35), meaning unknown. Neither
  matters to copying now (CTRL 3-8 aren't carried; bits 11-15 aren't either).
  Settle if it ever does: the developer looks at 3-B's CTRL 3 again and at
  the empty patch's CTRL 3 and 4 (masks DLY and RVB, with high bits).
  *2026-12-11:* VLTN keeps 11 bits per mask and clears 11-15 when it edits
  one: consistent with (b) meaning nothing (entry of 2026-12-11).
  *2026-12-11, developer:* (a) look at 3-B's CTRL 3 again (may have misread
  it). For (b) and the GP-50: it has 2 CTRLs on the pedal and up to 2 more
  through the jack (external expression pedal or dual footswitch), 4 in all;
  how many CTRL masks a GP-50 patch holds is unknown (DESIGN says CTRL 3+
  are "none" from the GP-50, perhaps only because never looked at). Test
  proposed: two GP-50 patches made in Valeton's software, CTRL 3 and 4 each
  switching a different module (different modules in the second patch), saved
  to `GP-200-testing\2026-12-11_ctrl-3-4`; Claude compares them with an
  ordinary patch to find where CTRL 3/4 land. If they exist, decide whether
  to carry them. Order: real-pedal checks first, then this.
- **Q21. Back up and restore user IRs and SnapTones?** (developer,
  2026-11-25.) A patch holds only the number of the user IR or SnapTone
  place it uses, not the sound. Valeton's software has no way to back them
  up or restore them. The GP-50 has reads for their names (0x20 IR names,
  0x24 SnapTone names, seen in the rvalladares.com GP-50 editor's page
  source, journal 2026-11-22; *corrected 2026-12-11:* this first said
  "Valeton Suite's code"; we have never read Valeton's program code), not
  their contents.
  A restore (uploading the user's own files to the same places) is likely
  possible by recording what the editor sends; reading the sound back off
  the pedal is unknown, and finding out by trying unknown commands is
  against the rules. Uploading one is a write that isn't a patch: needs the
  developer's OK before any test. The developer may ask the author of the
  GP-200 custom firmware.
  *2026-11-27:* a GP-50 research report from a custom-firmware project
  (developer's copy: `Documents\GP-200\Reference\IR_SNAPTONE_BACKUP_REPORT.md`,
  outside the repo) says, for GP-50 firmware 1.1.0 and from its firmware
  only: restoring user IRs and SnapTones over USB works on stock firmware
  (upload, rename, delete, name lists); backing them up does not, as no
  stock message returns their data; the pedal stores the converted bytes
  unchanged, so a re-upload of saved bytes gives the same sound. The GP-200
  wasn't examined. The developer won't open the pedal; a whole-memory
  write is too risky (agreed); no reply yet from the GP-200 firmware author.
  The developer will ask Valeton support for backup and restore of IRs and
  SnapTones (Valeton's app now loads NAM V2 files).
  Public GP-200 sources read 2026-11-27 (developer's links): the firmware-mod
  projects Goaltoday/GP-200-FIRMWARE-MODS and tntexplosivesltd/gp200-patcher
  offer no IR, SnapTone or patch backup; the blog gp200-reversing.hashnode.dev
  read the whole flash only through the debug port inside the pedal (not
  USB), and says IRs and SnapTones sit in their own store, to be covered in a
  later post (not out as of Oct 2, 2026).
  *Correction, 2026-11-27:* the developer had already asked Valeton earlier
  for a one-command backup and restore of the whole pedal, IRs and SnapTones
  included, and won't write again. The blog's author is the firmware author
  already contacted (no reply). The developer doesn't use IRs or SnapTones
  (the built-in sounds are enough), so Q21 waits on outside answers.
  *2026-12-11:* VLTN Tone Studio uploads both to the GP-200 family and the
  GP-5/50, and says in its own screens that neither can be read back; it
  keeps a copy of each uploaded file instead (entry of 2026-12-11).
  *2026-12-12, developer:* not raised again; the developer shares any news
  ("otherwise it is just a distraction").
- **Q20. GP-50 fields taken, not confirmed.** (2026-11-25.) Which 3001 on/off
  bit is which module (taken in module order; CTRL's are, and listening hasn't
  contradicted it), 2001 patch volume, 2002 tempo; and whether the two pedals'
  volume scales mean the same loudness. Small write tests settle the fields.
  *2026-12-11:* VLTN agrees on 2001 (0-100), 2002 (40-260) and the 3001 bit
  order (entry of 2026-12-11); loudness still open.
## Resolved

- **Q19. EXP both ways.** Built (Mode A/B rules, DESIGN.md) and published in
  1.2.0 (2026-12-13). The GP-50 doesn't take pedal settings from a written
  file, so copies to it say what to set by hand. Entries of 2026-12-13.
- **Q15, Q16, Q17, Q18, Q23: conversion refinements, closed without a
  change** (developer, 2026-12-12: "ignore. Unless I get complaints or
  suggestions it seems to fit well within our guidance that our conversions
  are close but not exact and should be considered a starting point to
  assist in manually adjusting them to get the desired sound"). Reopen only
  on a user's report. The questions as they stood:
  - **Q15. Synced Time/Rate the target can't sync.** (2026-11-25.) Now set to
    the target's default ("was set by tempo"). The note length and the patch's
    tempo give the time in ms (a quarter note at 120 BPM is 500 ms), so it
    could be carried as that, then limited. A rule and a test; no pedal needed.
  - **Q16. Tone controls lost in a close match.** (2026-11-25.) Many close amp
    matches drop Bass/Middle/Treble or Presence; Hyper EQ's bands are set flat.
    Where the target's EQ module is free (off, or not in the source), the lost
    tone could be rebuilt there, approximately. Worth it? Needs a rule and
    listening.
  - **Q17. The loser of a two-for-one module.** (2026-11-25.) GP-200 PRE and WAH
    both want the GP-50's PRE; the loser is left out (6-D lost its PRE to the
    wah). A boost or overdrive that loses could go to DST if DST is free. Count
    how often first.
  - **Q18. GP-200 Volume module at a fixed level.** (2026-11-25.) Left out
    (a volume pedal, no GP-50 module). Where it isn't worked by EXP and sits
    below full, its level could be folded into patch volume. Check how the
    level adds up, then listen.
  - **Q23. Hyper EQ's bands on the GP-50.** (2026-11-26, sound tests.) The
    GP-200's 10-band Hyper EQ goes to the GP-50's Guitar EQ 1 (5 bands), but
    no band shares a name, so every band is dropped and the copy is flat.
    Carrying each band to the nearest of the target's (and EQs the other way)
    would need a rule; not a pick by ear (flat at the defaults, all EQs sound
    alike). For the developer: worth a rule? Related to Q16.
- **Q25. Review a couple of conversion reports: done** (developer,
  2026-12-12: "The conversion reports I reviewed in the new tabular format
  are fine"). The review was of the reports in the table layout of 1.1.x;
  the 2026-12-07 examples' folder no longer exists.

- **Q13. Tell users about the driver? Closed 2026-12-11: no (developer).**
  (2026-11-24.) Windows (an update) can switch the pedals to a driver under
  which Web MIDI reads slowly and writes aren't stored; switching it back in
  Device Manager fixes it. Developer: well known in user forums, will
  probably be fixed someday, not needed in the app. Help says nothing.

- **Q22. The two bytes after the GP-50's CTRL masks. Closed 2026-12-11: a
  state byte per CTRL, 6 when all its modules are on, else 5; computed by
  the converter** (confirmed on all 55 of Valeton's patches). (2026-11-25, round
  trip.) One per CTRL, it seems: 5 or 6 in the factory patches (6 6 in 20,
  6 5 in 26, 5 6 in 2, 5 5 in the rest and the empty patch). The converter
  writes the empty patch's 5 5, so a GP-50 patch copied there and back
  loses them. Meaning unknown: perhaps a CTRL setting such as toggle or
  momentary. To settle: the developer compares CTRL 1 and 2's settings in
  Valeton Suite on patch 00 (6 6) and patch 03 (6 5); then carry them, or
  set them from the GP-200 if it has the same setting.
  *2026-12-11, candidate answer (VLTN, from Suite 2.1.0):* not a setting;
  6 when that switch has modules and all are on, else 5. Untested on the
  pedal (entry of 2026-12-11).
  *2026-12-11:* the converter now computes them (developer: "Yes, compute
  them"). **Confirmed on the pedal:** all 55 of Valeton's patches (0-54)
  follow the rule, with all four combinations seen (6 6, 6 5, 5 6, 5 5);
  the only exceptions are 8 patches our converter wrote before the change.
  Closed (entry of 2026-12-11, "GP-50 cross-tests, step 5").
- **Q11. Copy pedal to pedal, with no files in between? Closed 2026-12-06: not
  in the app** (developer: "completely unnecessary"; export from one pedal,
  import to the other, converted in plain view; journal 2026-12-06, "Stage 4:
  scope decided"). The question as it was: (developer,
  2026-11-23: "If I have both devices connected, can you do device to device
  copies?") Nothing in MIDI stops it: each pedal has its own USB-MIDI port,
  and the converter works on patch bytes, so a direct copy is read, convert,
  write. Limits now: Claude's runner may write only the GP-50 (CLAUDE.md), so
  GP-200 to GP-50 could be direct, the other way only through the app's
  Restore screen. Both plugged in at once: tried 2026-11-23 from the runner
  (ports "GP-50" and "Valeton GP-200 Subdevice", each opened on its own,
  no trouble); the app's pedal detection with both not yet tried. For the
  app: decide in stage 4 (DESIGN.md plans the GP-50 in the GP-200 screens,
  not a copy screen).
- **Q24. An unknown effect code: closed 2026-12-06** (developer). For the
  developer's own pedals: review each firmware update and extend the map
  if it needs it. For other people on other firmware: a best guess, with
  the module switched off, reported, rather than refusing the patch.
  *2026-12-07:* the guess chosen (developer, option A: the target's
  default effect for that module) and built (entry "Unknown effect codes:
  the target's default, switched off"). Original question below.
  - **Q24. An unknown effect code: refuse the patch, or leave the module
    out?** (2026-12-06, from the "every patch gets a copy" rule.) The
    converter refuses a patch whose effect code isn't in the map (newer
    firmware). Leaving that module out, reported, would keep the patch's
    place in a copied range. For the developer, when the converter is next
    changed.
- **Q12. GP-200 reads from the runner needing re-reads: closed 2026-11-24**
  (entry "GP-200 back as planned"): the Windows driver. With the driver
  switched back, the runner read all 256 in 0.4 s with 0 re-reads (8.5 s and
  4 re-reads the night before); the app's slow list went too. Original
  question below.
  - **Q12. GP-200 reads from the runner: 4 of 256 got no answer at first.**
    (2026-11-23, the overnight read.) 14-B, 15-B, 19-B, 62-B each timed out
    with 0 of 7 chunks, then read fine on the second attempt; the result
    matched the September backup. The runner reads without the handshake
    (so the pedal isn't put in editor mode) and with the GP-50 also plugged
    in; the app's reads have the handshake. Not yet known whether either
    matters, or whether the app sees the same; harmless as it is (retries
    are in the rules), but worth one look before stage 4 relies on it.
    **2026-11-24: probably the Windows driver** (entry "GP-200 writes not
    stored: the Windows driver"): the app's reads had the same timeouts until
    the developer switched the driver back, then were much quicker. To close:
    one runner read of all 256 with the fixed driver, 0 re-reads expected.
- **Q10. GP-50 patch changes during the Edge run: closed 2026-11-23**
  (developer): they stepped through all the patches on the pedal to see
  their names on its screen, ending on 6; that explains the patch changes
  and the 4 seen after a power cycle. Which patch the pedal starts on isn't
  worth chasing: checks only read, and writes refuse unless one of 0-54 is
  selected. The original question:
  - **Q10.** GP-50: which patch the pedal selects after a power cycle
    (Edge run: on 6 before, 4 after), and whether the step from 4 to 6 at
    822 s was done on the pedal.

- **Q9. GP-50 late acknowledgement: closed 2026-11-22** (entry "GP-50 stage
  1"). The pedal itself holds an acknowledgement back now and then (18 in
  about 31,000 frames, from Node with no browser), and sends it only with
  its answer to the next message; Windows' own timestamps put both at the
  same millisecond. A half-sent patch is dropped, at any cut. Handled by
  starting that patch again after a read; it worked all 18 times. Why the
  pedal does it isn't known, and doesn't need to be. The original question:
  - **Q9.** GP-50: why frame 27 of slot 84's write got no acknowledgement
    (2026-11-22, write test step 3), and what the pedal does with a half-sent
    patch.

- **Q8. GP-50 effect codes vs. the GP-200's: closed 2026-11-20, mostly
  yes but not everywhere** (entry "GP-50: open-source projects; protocol
  and effect list"; counts corrected 2026-11-22). Of the GP-50's 212 effects,
  101 have the same code and name as in `gp200_catalog.csv`, 17 the same
  code and a name that differs only by an ending ("SUP Star 2x12" / "SUP
  Star"), 10 are the NAM slots, 10 share a code under a different name (some look like renames, some like different
  effects, e.g. 0x03000022: Tone Bender-based on the GP-50, Big Muff-based
  on the GP-200), and 74 aren't on the GP-200. So a converter must check
  each code against both lists. Which of the 10 are renames is left for a
  converter, if one is built. The original question, for the record:

  - **Q8. Do the GP-50's effect codes match the GP-200's everywhere?**
    *Raised 2026-11-20 (entry "GP-50 .prst files: same effect codes,
    different file").* All 10 codes in one GP-50 preset match a GP-200
    effect whose controls fit the stored values. That is one file and 10
    effects, mostly from the start of each module's list. Matters only if
    a GP-50 to GP-200 converter is built.

- **Q7. Mixed old and new files after a publish: closed 2026-10-05**
  (entry "Published: the designed UI is live"). The first publish with the
  fix (`1ae5165`) loads everything from `v/1ae5165/src/` (`app.css`,
  `app.js`, `pedal.svg`; checked with `curl` on the live page).
  The original question, for the record:

  - **Q7. Mixed old and new files for 10 minutes after a publish.** *Raised
    2026-10-02 (entry "Build step 2").* GitHub Pages sends
    `Cache-Control: max-age=600` (checked with `curl -I` on the live
    `src/core/slots.js`), so a browser may reuse cached modules for up to 10
    minutes. Right after a publish, a returning visitor can get the new
    `app.js` with an old cached `slots.js`; the page then fails to start
    ("does not provide an export named ..."). Seen locally during the
    build (Python's server, same effect). Proposed fix: CI adds `?v=<commit>`
    to every relative import and to the CSS/JS links in the published copy
    (a `sed` in the assemble step, like the version stamp), so each publish
    is a fresh set of URLs. Nothing changes in the repo files or locally.
    **Fix built** (developer's OK, 2026-10-02; entry "Usability notes"), as
    a folder per publish instead of `?v=`: dry run passes. Close it once the
    first publish shows the live page loading from `v/<commit>/`.

- **Q3-Q6.** *Closed 2026-10-02 with the developer (entry "Open questions
  Q3-Q6 closed").* Claude had raised them while setting up and porting;
  none was ever a decision for the developer. Outcomes:
  - **Q3 (`file://` page): parked** until a downloadable version is
    wanted. The hosted site is the product; trying it is a 5-minute test.
  - **Q4 (SysEx delivered whole): resolved by the evidence.** Every full
    export on both computers had 0 re-reads and matched byte for byte; a
    split or merged message would have failed the sanity checks and forced
    a re-read. The F7 warning stays in the log as a tripwire.
  - **Q5 (real read layout): resolved.** The hardware logs show 7 chunks
    at offsets 0, 185, ... 1110 (370 nibbles each, 132 in the last), 1176
    decoded bytes (entry "Hosted site, this computer"). The fake pedal had
    assumed 183-byte chunks and 1182 bytes; it now uses the real layout,
    and a test pins it.
  - **Q6 (handshake for reads): settled, keep CLI parity.** The app keeps
    sending the identity query and "enter editor mode", as the tested CLI
    does. Whether editor mode visibly changes the pedal isn't pursued.

  The original questions, for the record:

  - **Q3. Does Web MIDI SysEx work from a local `file://` page** in Chrome
    and Edge? This decides whether a downloadable single-file version is
    possible.
  - **Q4. Does the browser deliver each SysEx message whole?** Web MIDI
    should, but a split or merged message would need reassembly in the core.
    *The app logs a warning for any SysEx without a closing F7.*
  - **Q5. What do real read replies look like?** The CLI never recorded the
    exact chunk layout (offset units, payload sizes) or the decoded dump
    length. The fake pedal in the tests *assumes* the write path's layout:
    183-byte strides, offsets in decoded bytes, a 1182-byte dump. Only
    chunk order depends on the offsets, so a wrong assumption wouldn't break
    exports, but the fake should match reality. *The app logs the real
    layout on the first read of every export ("First read ...").*
  - **Q6. Is the connect handshake needed for read-only use?** The CLI always
    sends the identity query and "enter editor mode"; reads work without
    them (PROTOCOL.md §2). The web app does the same, for parity with the
    tested CLI. Open: does editor mode have any visible effect on the pedal?

- **T1. Background-tab timer throttling.** *Resolved 2026-10-02: a hidden
  tab doesn't slow the fast restore.* Two full restores on this computer
  (Edge, live site), each hidden for all but its first second or so: 27.8 s
  and 27.4 s, writes about 108 ms apart hidden vs about 124 ms visible,
  511 of 511 verified, both compares MATCH (entry "Hidden-tab round
  trip"). Not covered: a write needing re-reads while hidden (the 25 ms
  re-read pause is the one timer left; none was needed), and a hidden tab
  on laptop battery. The original question:

  Chrome slows timers in hidden tabs (to about once a second as soon as
  the tab is hidden, and after about 5 minutes hidden it can throttle chained timers to roughly once a
  minute). The write pacing (40 ms chunk gaps, 1 s settle) runs on
  `setTimeout`, so a restore in a hidden tab could slow down drastically.
  Longer gaps are probably harmless to the pedal, but this is untested.
  *Now built (see the entry "Write-timing test"): per-write timing with a
  warning when a write runs long, hidden/visible changes in the log, a
  banner after a hidden mid-write, and a screen wake lock during jobs.*
  Still to do: measure a hidden-tab restore on real Chrome; if it's slow,
  fix the remaining timers (a Web Worker clock, or timestamped
  `MIDIOutput.send(data, timestamp)`). If T2 shows the settle can be
  replaced by read-backs, only the 7 chunk gaps would still need timers.

- **Q1. Does the browser's MIDI path behave like Python's?** The CLI's
  read noise (dead bytes `0x43`/`0x9F`, about 10% of reads) is suspected to
  come from the Windows USB-MIDI driver. The browser reaches the pedal
  through a different MIDI layer, so it may be cleaner, the same, or
  different. *Resolved 2026-10-02: it produces the same backups, and
  cleaner reads.* Full exports matched the CLI's byte for byte on this
  computer (2026-09-30) and the backup from the hosted site on both
  computers (2026-10-02 entries); none needed a re-read. The dead bytes
  are normalized anyway, so this doesn't change any rule.

- **Q2. How long does reading all 256 slots take in the browser?** This
  decides how much progress/cancel UI is needed. *Resolved 2026-10-02:
  about 0.3 s (1 ms per slot), 0 re-reads, on this computer from the
  hosted site in Edge; the export matched the backup byte for byte (entry
  "Hosted site, this computer"). A full backup is effectively instant, so
  it needs no cancel button; the progress UI can stay minimal. The laptop
  log will add a second data point.*

- **T2. Restore speed.** *Resolved 2026-10-02: the fast pacing (no
  pauses, read back until it matches, then the preset change; about 0.11 s
  per patch, a full restore in about 28 s) is the restore's pacing.* Two
  full-pedal round trips (shifted from 1B, back from 1A), the second
  without `?dev`: 1,022 of 1,022 writes verified, all four `compare-zips`
  results MATCH (256 of 256 slots each), not even a pedal-managed byte
  different. The only side effect ever seen, 0x44e/0x456 reading or
  becoming 0, changes no setting in Valeton's editor. See the entries of
  2026-10-02. The original question and plan, for the record:

  T2 as it stood: *Reopened. The read-back pacing (no pauses) was
    shipped, then withdrawn after the phase 2 gate showed the pedal changing
    a byte after verify (entries of 2026-10-01). The restore is back on the
    CLI's pacing. Any speed-up needs a test that re-reads slots after moving
    on, with patches carrying nonzero 0x44e/0x456.* Original question: about 1.9 s per patch at the CLI's pacing (a full
    restore takes about 8 minutes); the 1 s settle dominates. The CLI's
    `calibrate-settle` history shows settle was once suspected in write
    failures that later traced to the dead bytes, so a shorter settle may be
    safe now. Only change it with a measured test. Agreed approach:
    - There is no write ACK (PROTOCOL.md section 2), and Web MIDI's `send()`
      is fire-and-forget, so the pedal's flash-commit time is invisible. The
      ~0.3 s is only our own chunk pacing, not the write time.
    - **Sweep:** add a developer-only timing control plus an "alternate
      set X / set Y on 64A-64D for N cycles" test mode. Every write must
      *change* the slot's content, or a write that silently didn't land
      would still verify. Try settle 1000, 500, 250, 100, 0 ms; count
      verify failures per setting; finish with export + `compare-zips`.
    - **Idea: the read-back as the ACK.** Instead of a fixed settle, start
      reading back right after the burst and repeat (bounded) until the new
      content appears, which measures the real commit time per write. Unknown:
      whether a read during the flash commit can disturb the write. Test on
      scratch slots before relying on it.
    - Scratch slots 64A-64D are factory defaults, safe to overwrite (a
      factory reset restores them). Keep the defaults unchanged until the
      data supports a change.

- **W1. Does the pedal keep what's written at 0x3E/0x40 and tail +5/+10/+11?**
  *Yes, as far as tested.* Every hardware restore on 2026-09-30 (6 writes of
  real exported patches, all with those bytes zeroed) verified, and the
  CLI's verification checks those offsets. A pedal substituting its own
  values there would have failed every one. See the entry "Write path
  confirmed on real hardware".

---

## 2026-09-30: Kickoff decisions

Context: the CLI's read path is trustworthy on real hardware and its write
path is mostly confirmed. The next step is a GUI. These decisions came out
of a planning discussion before any code was written.

**Web app instead of a native GUI.** Considered: a Python desktop GUI (Qt
or Tkinter), a Python program serving a local web page, Electron/Tauri, or
a pure web app. Only the web app avoids building per-platform executables.
The CLI already shows that cost is real: unsigned-app warnings on Windows
and macOS, and glibc limits on Linux.

**Chrome/Edge only is acceptable.** Web MIDI with SysEx works in
Chromium-based browsers on every desktop OS; Safari lacks it, and Firefox
gates it behind an unusual permission add-on. Other open-source GP-200 web
tools have the same limitation and the community knows it.

**GitHub Pages hosting.** Free, HTTPS (which Web MIDI requires), and fits
a static app.

**New repo, JavaScript, not Python.** The browser runs JavaScript. Running
Python in the browser (Pyodide) was ruled out: a download of roughly 10 MB,
and the code would still need JavaScript glue for Web MIDI. The expensive
part of the CLI was *learning the protocol*, and that lives in the protocol
notes, not in Python syntax. A separate repo keeps two toolchains and CI
setups apart; the CLI stays the stable reference.

**Plain JavaScript modules, no build step.** Simplest fit for Pages;
what's committed is what runs.

**Read-only first.** Phase 1 is connect, list, export. It's useful by
itself and can't damage anyone's patches. Writing waits until the browser's
MIDI path is proven (Q1) and the CLI's write path is fully confirmed.

**Diagnostic commands stay in the CLI.** `reread`, `drift`, `soak` and the
rest were research tools; users don't need them.

**Simpler read reliability than the CLI.** The CLI's "read until two
reads agree" (up to 7 tries) was, on the evidence, a workaround for one
quirk. From `PROTOCOL_NOTES.md`:
- Every read-to-read disagreement ever observed landed on the two dead
  bytes (`0x43`, `0x9F`), never elsewhere.
- The device persists `0x00` there even when asked to write another value,
  and Valeton Desktop shows no setting difference.
- `drift` showed it's single-read noise around a fixed `0x00`, tied to the
  number of reads rather than elapsed time.
- Once the CLI ignored and normalized those bytes, `export --all` retries
  nearly disappeared on both machines.

So the web app does one read, normalizes the known-changing bytes, runs
sanity checks, and re-reads only on a failed check. Writes (phase 2) get
one read-back compare with clear pass/fail, not retry loops. **Caveat:**
this rests on evidence gathered through Python's MIDI path; Q1 must confirm
it holds in the browser.

**Acceptance tests replace a separate diagnostics page.** Originally we
planned a hidden link-check page. The developer proposed a better test:
compare CLI and web app export-all zips, then a full round trip. That tests
the real feature end to end against a trusted reference. Refinement agreed
during discussion: the round trip must write something *different* first,
or a write that silently does nothing would still pass. Details in
`DESIGN.md`.

**Order of work.** Web MIDI layer before screen design. The transport is
the biggest risk and the UI can't fix it, and what we learn (Q2) shapes the
UI. Plan:
1. Repo with `DESIGN.md` and this journal.
2. Protocol core plus a bare page (Connect, Export All, log), published on
   Pages.
3. Run the phase 1 comparison test on both computers.
4. Clickable screen mockups.
5. Real phase 1 UI on top of the proven core.

UI ideas captured for step 4: a slot grid with select-all, an export
button disabled until something is selected; for restore, a starting slot
plus a file picker for `.prst`/`.zip`. See `DESIGN.md`, "Phases".

## 2026-09-30: Read path ported; bare test page

Built step 2 of the plan: the protocol core for reading, a bare page, and
the tooling for the phase 1 acceptance test.

**What was ported, from the CLI at commit `9a6cc68`:** slot labels, the
read request, identity query and enter-editor-mode messages, chunk
reassembly (7-bit offsets, nibble decoding), `.prst` building from the
skeleton, `normalize_export_dynamic_fields`, export file naming
(`safe_filename`), User-IR/NAM detection, and the export warnings (gap and
IR/NAM). Deliberately *not* ported: `read_dump_confirmed` (see the
reliability rules in `DESIGN.md`), all write code, all diagnostics.

**Parity is tested against the CLI's own code, not a reading of it.**
`tools/make_golden.py` imports the CLI's `gp200.py` (with `mido` stubbed,
since only pure functions are called) and runs 10 dumps through it. They
cover the dynamic fields that must be zeroed and the 0x34/0x90 slot mirrors
that must *not* be, empty and unsafe names, non-ASCII bytes, and short and
long dumps. The JS must match every output byte-for-byte.

Two porting details the golden tests pin down, either of which would have
produced different file names from the CLI:
- Python's `str.strip()` also strips `\x1c`-`\x1f`; JavaScript's `trim()`
  doesn't. Ported as an explicit character set.
- Python's `decode("ascii", "replace")` turns each non-ASCII byte into one
  U+FFFD, which ends up in the CLI's file names. The port does the same, so
  names compare equal; the zip writer sets the UTF-8 flag for such names,
  as Python's `zipfile` does.

**Verification so far.** Node.js isn't installed on the development
machine yet, so the Node suite hasn't run locally. Instead, the page was
served locally and exercised in Chromium (the desktop app's built-in
browser):
- All modules load with no console errors.
- All 10 golden cases match, plus the embedded skeleton equals the CLI's.
- A 256-slot export against the fake pedal with simulated dropped chunks
  on 5 slots: 256 of 256 read, 5 re-reads logged, zip built (343 KB).
- The real page, with the fake pedal presented as a Web MIDI port next to
  an unrelated "Microsoft GS Wavetable Synth" port: auto-detect picked
  the GP-200, Connect ran the handshake, and exporting 34A-34D saved
  `gp200_34A_to_34D.zip` with 4 entries.

None of this touches real hardware; that's the phase 1 acceptance test.

**Why `.prst` building overlays at most 1182 bytes.** The overlay stops
at the checksum (0x4C6), exactly like the CLI, even when a dump is longer.
Tested with a 1300-byte dump.

## 2026-09-30: First real-hardware run (connectivity)

Reported by the developer after running the bare page from localhost in
Chrome/Edge against the real pedal: **connecting and exporting both work.**
The full CLI comparison (phase 1 gate) is next and isn't done yet.

UI feedback from that run: with only **To** filled in, Export appeared to
do nothing. Cause: a lone To was treated as a one-slot range, so it quietly
exported just that slot. Fixed with `slotsBetween()` in `src/core/slots.js`
(tested): a blank From means 1A, a blank To means 64D. The log now names the
range it's exporting. For the designed UI (step 4): range entry should make
its meaning visible before anything runs, e.g. by highlighting the selected
slots in the grid.

**First CLI comparison: 4 of 4 identical.** The developer exported the same
four slots with the CLI and with the web app (from localhost), and
`tools/compare-zips.js` reported all 4 slots byte-identical. Small sample,
but it's the first real evidence for Q1: through the browser's MIDI layer,
the JS port produced exactly what the Python CLI did. The full 256-slot
comparison, repeated on both computers, is still the phase 1 gate.

**Full comparison, computer 1: 256 of 256 identical.** CLI `export --all`
vs. the web app's export of all slots (from localhost), one after the
other: `compare-zips.js` reported `256 slot(s) identical, RESULT: MATCH`.

The compare finished instantly, so the result was double-checked rather
than taken on trust:
- Two genuinely different files: the CLI's zip is deflated (120,444 bytes),
  the web app's stored (342,682 bytes), written 56 s apart.
- Inside: 256 entries each, all 1224 bytes, 313,344 bytes per side, and
  **256 distinct contents per side**. Slots sharing the default name
  "It's GP-200" still differ, since each carries its own slot-mirror bytes.
- Negative controls, run against the web zip modified in memory: one
  flipped bit in 35B was reported at exactly 0x144 (255 identical);
  swapping the contents of 3C and 3D under their original names was
  reported as both differing (254 identical); removing 64D was reported as
  "only in CLI" (255 identical).

Conclusion: the compare really checks every byte, and on this computer the
browser path reproduces the CLI's full backup exactly. This is strong
evidence for Q1, not yet a resolution: the plan calls for repeat runs and
the second computer. The instant finish is expected, since 313 KB is a
trivial amount to compare.

**User-IR/NAM warning confirmed on real hardware.** During the full web
export, the page warned that 2 of the developer's patches reference
User-IR/NAM (SnapTone) slots. Those are real patches using those
features, so the ported detection (`findIrNamDependencies`) works on real
dumps, not just the golden fixtures.

## 2026-09-30: Write path ported (restore, test build)

Moved phase 2 forward on the developer's call: reading was proven well
enough, and the untested half of the Web MIDI layer was writing. The
original precondition, "the CLI's write path must be confirmed on hardware
first", was re-checked against `PROTOCOL_NOTES.md` and found met for the
flash upload: since the RigSheet addressing fix, uploads persist (the
dead-byte write test verified everything except the two dead bytes), and
three soak runs recorded 0 writes that failed to store. The "live" method
has a known bug with some effect types, so it isn't ported.

**Ported from the CLI:** `build_upload_image`, `build_upload_chunks`,
`build_preset_change`, `write_slot`'s sequence and pacing (40 ms per chunk,
1 s settle, preset change, 300 ms; 300 ms between patches),
`verify_write_full`'s comparison (`diff_prst_content` + dead bytes), and
`upload`'s ordering and placement rules.

**Pinned to the CLI's own code** (golden fixtures from `make_golden.py`):
the full upload SysEx for 4 patch/slot combinations is byte-identical; the
verify comparison flags exactly the same offsets as the CLI's for 16
probed offsets; zip ordering matches for labelled and mixed names.

**Deliberate difference:** one write, then verify. A mismatch gets one
confirming re-read (to tell read noise from a bad write) but no automatic
rewrite; the CLI rewrote up to 10 times. Rationale in `DESIGN.md`.

**Negative controls, in the test suite against the fake pedal** (the fake
now models the documented write behaviour: writes discarded without
editor mode, slot mirrors recomputed, dead bytes forced to 0):
- a write without the editor-mode handshake is discarded; verify reports
  it with the name mismatch
- one wrong nibble in one upload chunk is reported as a failed write
- a glitched read-back is re-read and correctly *not* reported as failed
- export -> write elsewhere -> export: identical apart from ignored bytes

**In the browser (Chromium), real page, simulated pedal:** exported
64A-64D, picked a 1A-1D zip, restore start 64A. The plan table showed
file -> slot -> replaces "It's GP-200"; the confirm prompt appeared; 4 of
4 written and verified in 7.6 s. At the CLI's pacing that's about
1.9 s per patch, so a full 256-slot restore will take about 8 minutes.

**Not verified yet: real hardware.** Test plan agreed with the developer:
scratch slots 64A-64D (factory defaults; a factory reset restores them),
single patch first, then a range, then the full round robin (export all,
restore all, export all, compare).

## 2026-09-30: Write path confirmed on real hardware (scratch slots)

Run by the developer from localhost in Chrome/Edge against the real pedal,
using factory-default slots 64A-64D as scratch. **Everything passed:**
1. Baseline: exported 64A-64D.
2. Single patch: exported one of the developer's own patches and restored
   it to 64A. Verified; the pedal switched to 64A showing the patch.
3. Range: restored the earlier 1A-1D web export to 64A-64D. 4 of 4
   verified.
4. Put back: restored the step-1 baseline to 64A-64D, exported again, and
   `compare-zips` against the baseline reported MATCH. So the round trip
   holds per an independent tool, not just the app's own verification.

This settles W1 (see Resolved) and is the first evidence that the browser's
MIDI output behaves like Python's. No read-back needed its confirming
re-read.

Next: the full round robin (export all -> restore all -> export all ->
compare), about 8 minutes of writing at the CLI's pacing; then the second
computer; then merge and GitHub Pages.

**Retrospective note (developer):** the web port reached this point in
under a day, against many days for the CLI. The difference was the CLI's
slow, careful, documented groundwork: `PROTOCOL.md`/`PROTOCOL_NOTES.md`
were the spec, and the CLI's own code served as a byte-exact reference
through the golden fixtures. The expensive knowledge (dead bytes, device-
owned fields, upload addressing, pacing) carried over to a completely
different implementation for free.

## 2026-09-30: Full round robin passed (all 256 slots)

Run by the developer from localhost against the real pedal:
1. Web export of all slots, 3:37 PM (`gp200_all_patches.zip`).
2. Restore of that zip to all 256 slots from 1A: **256 of 256 verified.**
   The developer observed a little over a second per patch.
3. Web export of all slots again, 3:48 PM (`gp200_all_patches-roundrobin.zip`).
4. `compare-zips` (1) vs (3): 256 entries each, 313,344 bytes compared,
   **256 identical, MATCH.**

A second comparison was run against the 2:35 PM export, which predates all
of today's writing and had itself matched the CLI's `export --all`
byte-for-byte: again **MATCH**. So after every write made today (the scratch
tests on 64A-64D, putting them back, and the full restore), the pedal holds
exactly what it held this morning, per both the web reader and, by
transitivity, the CLI's.

What this does and doesn't prove: it proves 256 back-to-back writes plus
verifications through Web MIDI with no corruption and no failures. On its
own it can't prove each write *landed*, because each slot got back the
content it already had. That was proven separately on 64A-64D with
content that differed. The step-6 CLI re-export (independent reader after
the restore) wasn't run; it's optional given the transitive chain above.

**Status at end of day:** read and write paths confirmed on real hardware
on the developer's main computer. Open before UX work: T1 (background-tab
throttling), T2 (restore speed, via a settle-time sweep that alternates
two different patch sets on the scratch slots so every write changes
content, with the read-back as the evidence), and the second computer.
Then merge to GitHub Pages and start mockups.

## 2026-09-30: Write-timing test (T1/T2 tooling)

**Principle agreed with the developer:** don't risk flakiness for speed.
Pauses and steps get removed only when a measured hardware test shows
they're unnecessary; until then the shipped timing stays the CLI's.

**Why read-backs instead of a shorter fixed settle.** The pedal sends no
write ACK, so any fixed settle is a guess sized for the worst case. A read
finishes when the pedal's reply arrives, which (a) measures the real
commit time per write and (b) is a MIDI event, not a timer, so hidden-tab
throttling doesn't stretch it. The 7 chunk gaps can't be replaced this
way (no reply per chunk), so T1 still needs a small fix for those if the
hidden-tab measurement shows it matters.

**What was built** (developer-only; the panel appears only with `?dev` in
the address):
- `src/core/tuning.js`: writes to the scratch slots 64A-64D only (item i
  of each set goes to 64A+i). Before each write it picks whichever set the
  slot doesn't already hold, so every write changes the content, including
  the first (the slots are read first) and the one after a failed write.
  Two modes:
  - *fixed*: settle, preset change, verify: a restore with adjustable
    chunk gap / settle / preset-change / between-writes pauses.
  - *poll*: settle (can be 0), then read repeatedly from the end of the
    burst until the new patch appears (poll timeout and limit adjustable),
    then the same preset change and verify. Each answer is classed as the
    new patch, the old one, or "other" (neither: a partial commit, or
    chunks from two replies mixed after a timed-out poll).
  Pass/fail is exactly a restore's `verifyWrite` in both modes. Results: one
  log line per write (actual burst/settle/write times, the poll trace,
  whether the page was hidden), a summary (verify failures, re-reads,
  min/median/max times, what the first reply held), and a CSV download.
- `GP200.readOnce()` (one read attempt, its own timeout, no warnings) is
  now `readDump`'s building block; `writeSlot` is split into `sendUpload`
  and `selectSlot` (same bytes and the same pauses as before) and returns
  how long each phase really took.
- Restores now log each write's real time and warn when it took at least
  twice the plan and 500 ms over (`slowWriteWarning`), noting a hidden page.
- The page logs every hidden/visible change (a warning while writing),
  shows a banner after a hidden mid-write, and holds a screen wake lock
  during export, restore and the timing test.

**Fake pedal:** `commitMs` delays when an upload lands; reads during it get
the old patch, or no reply with `readsDuringCommit: "ignore"`. Tests cover
both, plus a write that never lands (poll limit reached, verify fails),
sets that can't show a write (same patch in X and Y), the slot that already
holds X, and cancel. Suite: 76 tests, all passing (ran three times).

**Checked in the desktop app's built-in Chromium, fake pedal as a Web MIDI
port, poll mode, settle 0, 150 ms fake commit:** 8 of 8 verified; first
reply 10-13 ms after the burst held the old patch, the new one appeared at
108-114 ms (the burst's trailing 40 ms gap counts toward the 150 ms). The
pane was hidden throughout (`document.visibilityState` "hidden") and every
row was flagged hidden, yet bursts took 328-350 ms against 280 ms planned:
no 1-per-second throttling there. That's an embedded browser, not evidence
about real Chrome.

**Hardware plan** (scratch slots 64A-64D, 4 different patches in each set):
1. Fixed mode at the CLI's timing, tab visible: the baseline (should be
   all verified, like the round robin).
2. Poll mode, settle 1000 (reads start only after today's settle): does the
   first reply already hold the new patch?
3. Poll mode, settle 0: when does the pedal first answer, and with what?
   Any "other" or verify failure here is the "can a read disturb the
   commit" answer, and a reason to stop.
4. If 3 is clean over enough writes, fixed mode at shorter settles to
   cross-check.
5. Fixed mode at the CLI's timing with the tab hidden for 5+ minutes (T1).
6. Restore the 64A-64D baseline; export and `compare-zips` against it.
Any change to the shipped timing or to DESIGN.md's "one read-back" rule
waits for these results.

**Hardware step 1 (fixed mode, CLI timing, tab visible): 16 of 16 verified.**
4 slots x 4 writes (`gp200_timing_fixed_settle1000_2026-09-30T23-49-59.csv`),
alternating the developer's own patches (Y: Hard Rock, Lead, Special,
Mandolin; X: 65 Super Reverb, Friedman BE100, GLASGOW KISS, JCM800 Recipe).
No confirming re-reads, never hidden. The slots already held set X, so the
run started with Y and every write changed content.
- Write (before verify): 1630-1664 ms against 1580 planned. The burst took
  310-342 ms against 280 (browser timer overhead on 7 chained timers);
  settle 1001-1017 ms.
- **The verify read-back took only 3-5 ms** (totalMs - writeMs). A full
  7-chunk read is nearly free, so the per-patch time is almost all our own
  pauses (1.3 s of the ~1.65 s), and poll mode can check very often.

**Hardware step 2 (poll mode, settle 1000, tab visible): 16 of 16 verified.**
(`gp200_timing_poll_settle1000_2026-09-30T23-55-01.csv`, same sets.) Every
write's first read, 1004-1019 ms after the burst, already held the new
patch: one poll each, no "old", no "other", no re-reads, never hidden. So
after the CLI's settle the patch is stored *before* the preset change; the
preset change isn't what makes it land. Reads again took 3-5 ms.

**Hardware step 3 (poll mode, settle 0, tab visible): 16 of 16 verified.**
(`gp200_timing_poll_settle0_2026-09-30T23-57-02.csv`, same sets.) The very
first read after the burst held the new patch every time: first reply
13-29 ms after the burst (median about 17), one poll each, no timed-out
polls, no "old", no "other", no re-reads. Write time before verify fell
from about 1650 ms to 651-674 ms.
- "After the burst" includes the burst's trailing 40 ms gap, so the pedal
  answered with the new patch roughly 55-70 ms after the last chunk.
- These first reads took 10-24 ms against 3-5 ms after a 1 s settle, so
  the pedal seems to hold the reply briefly while it finishes storing the
  patch, rather than ignoring the read or answering with the old one.
- **What this doesn't prove yet:** (a) that a patch read back this early is
  in flash, not just in RAM: needs a power cycle, then an export; (b) that
  the preset change, sent about 20 ms after the burst instead of 1 s, was
  honoured (the verify read passes either way; only the pedal's display
  shows it); (c) anything at scale: 16 writes. The shipped timing is
  unchanged.

**Settle-0 follow-up checks: both pass.**
- *Preset change honoured:* after the settle-0 run the pedal's display
  showed 64D "JCM800 Recipe" (developer), so the preset change sent about
  20 ms after the burst, instead of 1.3 s, was acted on.
- *The patches were stored, not just held in RAM:* the developer power-
  cycled the pedal, then exported 64A-64D (`gp200_64A_to_64D-new.zip`). Each
  entry was compared with the set X file last written to it (settle-0 run)
  using `diffPrstContent`. 64A, 64B, 64D: 0 differences, even counting the
  dead bytes. 64C (GLASGOW KISS): one difference, at 0x471 (file 1,
  export 0). That is tail block entry 1 +5, one of the bytes every export
  forces to 0 (`STUDIO_ADDITIONAL_ZEROED_OFFSETS`, as the CLI does); this
  file came from elsewhere, not from an export, and is the only one of the
  four with a non-zero value there. So it's export normalization, not the
  pedal. The verify, which isn't normalized and does check 0x471, passed all
  8 GLASGOW KISS writes; the export can't show that one byte after the power
  cycle, but every byte it does carry persisted.

**Hardware step 3b (poll mode, settle 0, 100 writes, tab visible): 100 of
100 verified.** (`gp200_timing_poll_settle0_2026-10-01T00-06-21.csv`, 25
writes per slot, same sets.) Every write's first read held the new patch:
one poll each, no "old", no "other", no timed-out polls, no re-reads,
never hidden.
- First reply after the burst: min 12, median 16, 95th percentile 27,
  max 34 ms. By slot, the medians were 16-19 ms; 64D had the slowest (34).
- Write before verify: min 625, median 657, max 677 ms (CLI timing: about
  1650). With verify: median 662 ms.
- Together with the settle-0 run, power cycle and preset-change checks:
  116 settle-0 writes, all landed and verified, all persisted (last
  write of each slot), and the preset change was obeyed. On this pedal and
  computer the 1 s settle is not needed for the write to land or for the
  read-back to see it.

**Hardware step 3c (poll mode, settle 0, after preset change 0, between
writes 0, 100 writes, tab visible): 100 of 100 verified.**
(`gp200_timing_poll_settle0_2026-10-01T00-10-01.csv`.) First read held the
new patch every time (13-34 ms, median 20), one poll each, no re-reads.
The verify read, sent right after the preset change, answered in 2-5 ms,
so the pedal doesn't ignore reads while loading a preset, and the next
upload right after the verify landed every time. Write 336-377 ms, nearly
all of it the 7-chunk burst (median 336 ms). So the two CLI 300 ms pauses
aren't needed for writes to land on this pedal and computer.

**Tool change for the chunk-gap test:** `sendUpload` with `chunkGapMs: 0`
now sends all 7 chunks at once with no timer. Before, a 0 ms gap still
went through `setTimeout`, which browsers stretch to about 4 ms after a few
nested calls, so "0" really meant about 4 ms. The shipped 40 ms is
unaffected. Test added (77 tests, all passing).

**Hardware step 4a (chunk gap 10 ms, all other pauses 0, poll mode, 100
writes, tab visible): 100 of 100 verified.**
(`gp200_timing_poll_settle0_2026-10-01T00-56-07.csv`.) First read held the
new patch every time, one poll each, no re-reads. Burst 75-83 ms (planned
70); whole write 127-201 ms (median 143) against about 356 ms with 40 ms
gaps.
- The pedal took longer to answer after a faster burst: first reply 51-121
  ms after the burst (median 63) against 13-34 ms with 40 ms gaps. Counted
  from the *first* chunk instead, it's much faster (about 145 ms against
  about 356), so the pedal seems to work through queued chunks after the
  burst rather than needing gaps between them.
- **Commit time depends on the patch.** First reply by patch: JCM800 Recipe
  106-121 ms and Friedman BE100 median 106 (one 70), the others medians
  57-72. In the 40 ms run the slowest writes were also on 64D. A fixed
  settle sized from one patch could be too short for another; reading
  until the patch appears adapts to that.

**Hardware step 4b (chunk gap 0, i.e. all 7 chunks sent at once, all other
pauses 0, poll mode, 100 writes, tab visible): 100 of 100 verified.**
(`gp200_timing_poll_settle0_2026-10-01T00-57-05.csv`.) First read held the
new patch every time, one poll each, no re-reads. The burst itself took
0 ms of page time (the sends are queued, not paced); the first reply came
67-154 ms later (median 117), and that is the whole write: 72-159 ms with
verify, median 122. At that rate a 256-slot restore is about 35 s of
writing, against about 8 minutes at the CLI's pacing.
- Per patch, the first-reply time was again patch-dependent (medians
  107-143 ms), and some patches were bimodal (JCM800 Recipe: about 80 or
  about 145-155).
- Every pause in the write path has now been run at 0 for 100 writes each,
  with no failures. The write path then has no timers at all, which would
  also settle T1 (a hidden tab can't slow a timer that isn't there), apart
  from read timeouts, which only fire when something has already gone
  wrong.
- **Limits of the evidence so far:** 0 failures in 100 writes bounds the
  failure rate at roughly 3% (95%); not yet checked at these settings: the
  pedal's display (slot switch obeyed), persistence across a power cycle,
  a hidden tab, more than 8 different patches, and the second computer.

**Hardware step 4c (repeat of 4b: chunk gap 0, all pauses 0, 100 writes):
100 of 100 verified.** (`gp200_timing_poll_settle0_2026-10-01T00-59-06.csv`.
`...00-58-08.csv` is a second download of 4b's results, byte-identical.)
First read held the new patch every time; first reply 66-156 ms. So 200
of 200 writes at the most aggressive settings, and 516 of 516 across
every no-settle run so far, with no failure, re-read or timed-out poll.
200 clean writes bounds the failure rate at these settings at roughly
1.5% (95%). The last write to every slot was set Y.

**Fastest-settings follow-up checks: both pass.**
- *Preset change honoured:* after step 4c the pedal's display showed 64D
  (developer), with no pause anywhere in the write path.
- *Stored across a power cycle:* the developer power-cycled the pedal and
  exported 64A-64D (`gp200_64A_to_64D.zip`, 18:01). Every entry matched
  the set Y file last written to it in step 4c (Hard Rock, Lead, Special,
  Mandolin): 0 differences, even counting the dead bytes.

So at chunk gap 0 with no pauses: 200 of 200 writes verified, the last
write to every slot survived a power cycle byte for byte, and the slot
switch was obeyed.

## 2026-10-01: Restore switched to read-back pacing

Agreed with the developer after the T2 runs above. The restore
(`GP200.writeSlot`) now sends all 7 chunks at once, reads the slot back
until it matches (`verifyWrite`: each read up to 500 ms, re-reads 25 ms
apart, at least one re-read, then up to 3 s in all), then sends the preset
change; no fixed pauses, and none between patches. The CLI's pacing is
kept as `CLI_WRITE_TIMING` for the timing test (new "CLI's timing"
button), whose defaults are now the restore's own timing. `DESIGN.md`'s
reliability rules are updated to match.

Why read-until-match and not a short fixed pause: the save time depends on
the patch (12-155 ms seen), so any fixed pause is a guess, and a fixed
pause is a timer a hidden tab can stretch. The 3 s limit is about 20x the
slowest save seen; it only matters when something is wrong.

Change from the old verify: before, a mismatch got exactly one confirming
re-read; now it gets re-reads until the limit. The 0-limit case still
re-reads once (tested). A write that never lands still fails, after about
3 s, with the last mismatches.

Tests (82, all passing): the shipped timing pinned to the measured values;
the order upload -> read -> preset change; a slow save (fake pedal
`commitMs`) waited for; a pedal silent while saving re-read until it
answers; a write that never lands failing after the limit with the slot
still selected; the zero-limit confirming re-read.

**Not yet verified on hardware:** the restore feature itself with this
timing (the timing test exercised the same steps, in a slightly different
order: its verify comes after the preset change). Next: the phase 2 gate
(shifted restore of all 256 slots, then restore back), then a hidden-tab
restore (T1) and the second computer.

Planning note for the gate: in the 15:48 export
(`gp200_all_patches-roundrobin.zip`), 101 of the 255 shifted writes would
put an identical patch over itself (a run of 45 "Template" patches from
36D, and neighbouring "It's GP-200" defaults), so they can't show whether
they landed. About 154 slots really change.

## 2026-10-01: Phase 2 gate, first pass: 50 bytes changed by the pedal

The developer ran the copy-and-shift gate with the new read-back pacing.
Files: `gp200_all_patches-roundrobin.zip` (15:48, "O", the state before
today's writes apart from 64A-64D), `gp200_1A_to_32D.zip` (18:13),
`gp200_all_patches.zip` (18:22, "X"), `gp200_all_patches-S.zip` (18:24, "S").
X turned out to hold 1A-32D already shifted up by one (1B = O's 1A, ...)
plus an unshifted copy of O's 1A-32D in 33A-64D, i.e. the 1A-32D zip was
apparently restored once from 1B before being restored to 33A. S is X
restored from 1B. The checks below use the files as they are.

- **Shift X -> S:** 1A unchanged; every patch landed one slot up with the
  right name. 205 of 255 shifted slots match X's patch from the slot below
  byte for byte (all content bytes except the slot mirrors). **50 differ in
  exactly one byte, always a value 2 that became 0:** 0x456 in 32 slots,
  0x44e in 18. No other offset differs anywhere.
- **Copy O -> X (33A-64D):** 0 differences in 128 slots, including the
  nonzero values at those two offsets. So the same values survived one
  restore and were reset in another.
- Not every nonzero value was reset: X had 60 slots with 2 at 0x456 and 20
  at 0x44e; S still has 28 and 2.
- The last slot written in the shift (64D, never switched away from before
  the export) matches exactly.
- The region looks like 8-byte records at 0x448, 0x450, 0x458
  (`10 00 04 00 | n p v 00`, n = 0, 1, 2); 0x44e and 0x456 are the `v`
  byte of records 0 and 1. Not mentioned in the local copy of the CLI's
  `PROTOCOL_NOTES.md` (2026-09-27).

Open: did the restore's verify pass for these slots (then the pedal
changed the byte after the read-back, e.g. on the preset change or on
switching away), or did they fail? Needs the restore log. Also whether the
first restores ran the old or the new code (the summary line's seconds
per patch tells). The developer saw "a few pauses" during the restores.

**From the log (`gp200_web_2026-10-01T01-34-27.log`), the actual steps:**
export 1A-32D (18:13 zip) -> restore it to 33A (125/128 verified) ->
export all -> restore the 1A-32D zip from 1B (125/128) -> restore it to 33A
again (125/128) -> export all (X) -> restore X from 1B (249/255) -> export
all (S). All four restores ran the new pacing (about 0.2 s per patch).

- **Verify caught 15 failures, all from three source patches:** Hi Sweety
  (1D), Twiggy Blues (4B), Classic 900 (11A). Every time one of them was
  written, the read-back right after the upload had 0 where the file has 2
  (0x456 or 0x44e). Yet the later exports show 2 in those same slots (e.g.
  X 2A, written as Hi Sweety in restore 2, failed verify but exports with
  2). So for these patches the byte reads 0 straight after the upload and
  2 later.
- **44 slots passed verify and changed afterwards** (S vs X: 50 slots
  differ, 6 of them the verify failures). Every one is a 2 that became 0.
  Values of 1 were never changed (12 slots), "I Was a Bass Am" (2/3) kept
  both, and some 2s were kept (Love Yourself, Slow Dancing, COMP Clean,
  Real Jazz, Nathania Jualim4). The same patches behaved the same way in
  both halves of the pedal (e.g. Rock Soul reset at 2C and 34B, Love
  Yourself kept at 5B and 37A), so it depends on the patch, not chance.
- 1A-32D did not change between the 15:48 and 18:13 exports (0 differences).
- With the CLI's pacing this morning, the full round robin (export,
  restore all, export) matched in all 256 slots, and those patches carry
  the same 2s. So the CLI pacing preserved these bytes and the new pacing
  doesn't.

**Conclusion so far:** the no-pause pacing lets the pedal change a byte
after the read-back, which the verify can't see. The timing test missed it
because its 8 patches have 0 in both bytes, and it never re-reads a slot
after moving on. Working hypothesis (untested): with no pause after the
preset change, the next upload arrives while the pedal is still loading
the slot it just switched to, and when it later switches away it saves a
half-initialized state of these bytes back into that slot. Next: put the
restore back on the proven CLI pacing, repair the pedal from the 15:48
export, and then test which pause matters using patches that carry these
values, with a re-read of every slot at the end of the run.

## 2026-10-01: Restore back on the CLI's pacing

On the developer's call, the restore is back to exactly the CLI's sequence
and the original verify: upload with 40 ms gaps, 1 s settle, preset change,
300 ms, one read-back (one confirming re-read on a mismatch), 300 ms
between patches. The read-until-match verify is removed. The timing test
stays (defaults: the CLI's pacing again), and its chunk gap 0 still sends
with no timer. `DESIGN.md` records the withdrawn attempt and the condition
for trying again. Tests: 80, all passing; they pin the CLI values and the
order upload -> preset change -> read-back.

Lesson for the standards skill (proposed): *a timing test must check the
state after the whole operation, not only each step's own read-back, and
its test data must cover the value ranges the real data has.* The 516
clean timing-test writes used 8 patches with 0 in the affected bytes and
never re-read a slot after moving on, so they couldn't see this.

Next: the developer restores `gp200_all_patches-roundrobin.zip` (15:48) from
1A with this pacing, exports all, and `compare-zips` against it. Expected:
MATCH, as this morning; that also re-tests the CLI pacing on the patches
with 2s at 0x44e/0x456.

**Order agreed with the developer:** get computer 1 solid first (repair
restore + compare, then any speed-up proven with the stronger test and a
full-pedal gate). The second computer comes after that, not in parallel.
The developer notes that earlier second-computer testing showed no
difference; this journal has no web-app run on that computer yet, so it
is still to do once computer 1 is solid.

**Pedal repaired: MATCH.** The developer restored
`gp200_all_patches-roundrobin.zip` (15:48) from 1A with the CLI pacing
(commit e651c97), exported all (`1-gp200_all_patches.zip`, 19:28), and
`node tools/compare-zips.js` reported 256 slots identical, MATCH (re-run
here, same result). So the pedal is back to its pre-test state, with
64A-64D at factory defaults, and the CLI pacing again kept every byte,
including the 2s at 0x44e/0x456 that the fast pacing lost, and wrote Hi
Sweety, Twiggy Blues and Classic 900 correctly. (The restore log for this
run wasn't saved; the compare is the evidence.)

## 2026-10-01: Test files moved out of the repo; purge

The repo folder had collected 22 test files (10 exports, 9 timing CSVs, 1
log, 2 stray `.prst` files), all git-ignored, because the browser
downloaded into it and test instructions used repo-relative paths. Agreed
with the developer: test output lives outside the repo, in
`C:\Users\dpark\Documents\GP-200-testing\<date>_<topic>\`; real backups in
`C:\Users\dpark\Documents\GP-200\Backups\`; rules in `CLAUDE.md` ("Files").

- Kept: `gp200_all_patches-roundrobin.zip` (15:48, the pre-test state with
  the developer's own patches) copied to
  `GP-200\Backups\2026-09-30_full-backup.zip`; same SHA-256, and
  `compare-zips` MATCH against the original.
- **Purged to the Recycle Bin on 2026-10-01:** all 22 files, including every
  export, CSV and log named in the entries above. Their results are
  recorded above; those numbers are now the record.

## Proposed additions to the standards skill

- **An offline copy stores by name only what never changes under that name.**
  A service worker serving stored files before the network may do so only
  for files whose names change with their contents (a versioned folder, a
  hash in the name); a page, a manifest or an icon keeps its name, so it
  goes to the network first. A test stores an old copy and checks that it
  doesn't win online. *Evidence:* 1.3.1 removed the manifest's shared `id`,
  but the 1.3.0 worker, still in charge until every window closed, kept
  serving its stored manifest, and Edge still offered "Open in Let's Play",
  2026-12-15.
- **Test what changes while a question is open.** After an "are you sure?"
  or any other wait, act on the thing the user was asked about, not on
  whatever is current now, and test it by changing the world during the
  wait. *Evidence:* unplugging a pedal with the write confirmation open sent
  its patches to the other pedal; every test had answered at once.
- *Promoted 2026-12-14 (developer: the rule "stands"; skill section 2,
  "Web apps sharing a host", `ai-dev-practices` `fb5ff7d`):*
  **Give an installable web app an identity of its own.** A web app
  manifest's `id` is resolved against the site's origin, not the manifest's
  folder, so two apps on one host (`user.github.io/a/`, `user.github.io/b/`)
  that both say `"id": "./"` are one app to the browser. Leave `id` out (it
  defaults to `start_url`) or give the full path. *Evidence:* Edge offered
  "Open in Let's Play" (a games app on the same host) instead of installing
  the Patch Manager, 2026-12-14.

For the developer to add to `software-project-standards` (CLAUDE.md
working standard 5). Project-specific details stay in `CLAUDE.md`.

*All three are now in the skill (checked 2026-10-01): item 1 as section 5,
item 2 as "Check the end state" in section 3, item 3 as section 6.*
*Item 4 and the general lessons from `LESSONS.md` went into the skill's
rewrite of 2026-10-06 (section 4, "When a result surprises you"; see the
entry of that date). The skill's source now lives in the private repo
`donpark2000/ai-dev-practices`. Add new proposals below as before.*

1. **Keep disposable test artifacts out of the repo.** Hardware or manual
   test runs write their outputs (exports, logs, CSVs, fixtures made for
   one run) to a dated session folder outside the repo
   (`<testing root>/<date>_<topic>/`). Real data worth keeping (e.g.
   device backups) lives in its own permanent place, never in a session
   folder. Test instructions `cd` into the session folder and refer to repo
   tools by full path, consistently from one instruction to the next.
   Once a session's results are recorded in the dev journal, its folder is
   purged, to the recycle bin and with the developer's OK, and the journal
   notes the purge.
2. **A timing or reliability test must check the end state, with
   representative data.** Verify the state after the whole operation (e.g.
   re-read every item after the run has moved on), not only each step's own
   immediate check, and make the test data cover the value ranges real
   data has. Evidence here: 516 clean timing-test writes missed a pedal
   behaviour that changed 44 patches after their per-write verify had
   passed; the 8 test patches had 0 in the affected bytes, and no slot was
   re-read after moving on.
3. **Keep sessions to a manageable length; the journal is the handoff.**
   Long AI-assisted sessions eventually get summarized automatically, and
   detail (exact numbers, file names, what was already tried) can be lost
   or blurred. At natural break points (a result recorded in the journal
   and committed), the assistant says when the session is getting long and
   suggests starting a fresh one. Before switching, it writes a short
   status entry in the journal (what's known, what's left, next steps) and
   commits, so the new session starts from the repo, not from memory.
4. **Before chasing an unexpected difference, check whether it matters.**
   When a test shows something changed that shouldn't have, first find out
   whether the change affects anything the user can see, hear or set
   (e.g. load the before and after into the official editor), *then*
   decide whether to investigate it. Write down the goal and the pass/fail
   criteria before each round of tests, so it's clear when a phase is
   done. Evidence: here, seven timing-test runs and several tool changes
   went into reproducing a byte change that, once checked in the editor,
   changed no setting at all.
5. **Locate a delay with the lowest-level timestamp there is.** Before
   blaming a layer for a late reply, log the time each layer saw it: the
   operating system's own receive time tells the device from the software
   above it. Evidence: a GP-50 acknowledgement 2.2 s late looked like a
   browser problem; Windows' driver timestamps showed it arrived in the
   same millisecond as the pedal's next answer, so the pedal held it.
6. **Give the assistant its own route to the hardware.** A small helper
   that drives the device without the user's app (here Windows' MIDI from
   Python) lets the assistant run long hardware tests unattended; keep one
   run in the real app for the end. Evidence: 1,100 GP-50 patch writes and
   4 round trips ran without the developer; the Edge page had needed them
   at each step.
7. **Look for the maker's own data before using anyone else's.** The
   vendor's installed software often ships its data as plain files
   (effect lists, parameter ranges, defaults); check those before relying
   on community lists or a manual, and confirm them against real files.
   Evidence: Valeton's two editors held every effect and control of both
   pedals; checked against 368 real patches (15,016 values, all in range),
   they settled questions two other projects' lists had left open.
8. **When something that worked fails in every tool, check what changed
   around it first.** Before suspecting the device or the code, check the
   environment: an operating-system update, a driver, a cable, a setting
   that may have been reset. Evidence: a GP-200 stopped storing writes from
   this app and the maker's editor alike; a factory reset didn't help; a
   Windows update had put back a driver the developer had replaced long
   before, and switching it back fixed both.
9. **Ask what the device's own screens allow before reading a layout from
   data alone.** One question ("how many of X can a Y hold?") can rule a
   reading in or out at once. Evidence: the GP-200's CTRL was read as one
   module per switch from 192 patches; the developer said at once that a
   CTRL can switch many modules, which pointed to four masks the reading
   had missed (Valeton's editor names CTRL 1-4).
10. **Rules come from the person, not inference.** Asked to change a rule,
   the assistant makes that change only; an extra safeguard is a separate
   proposal that waits for a yes. Every written rule says who set it, so a
   review can tell the person's rules from the assistant's. Evidence: asked
   to loosen pedal write rules and add a usage check, the assistant also
   wrote in a backup step, a threshold and a report step that the developer
   hadn't asked for (2026-11-25).
11. **Test a two-way conversion by sending it there and back, and account
   for every difference with the converter's own report.** Compare in the
   converter's terms, not raw bytes; a difference no report line explains
   is a bug or a change the user isn't told about. A second trip must
   change nothing. It can't see a mistake made the same way both ways.
   Evidence: 356 patches through the GP-50/GP-200 converter, nothing
   unexplained once the checker's own two faults were fixed; it found a
   field the converter resets (two GP-50 bytes in 48 patches) and five
   patches that change again on a second trip (2026-11-25).
12. **Tidy a folder before asking someone to look in it, and make the file
   they need easy to spot.** Only what they need at the top; superseded runs
   and reports in subfolders. Don't make them tell files apart by a few
   digits at the end of a long name. Evidence: the developer was sent to a
   24-item folder for one zip among three that differed only in the UTC
   time at the end of a 38-character name, and couldn't find it
   (2026-11-25).
13. **Test what is published, not the repo.** When the publish step copies
   only some of the files, a test assembles the site the same way and
   follows every import from its pages, failing on one the site wouldn't
   have. Evidence: the web app began importing GP-50 code from a folder
   the publish step doesn't copy; every test passed on the repo, and it
   would have failed only on the live site (2026-12-07).
14. **What the screen shows as one fact is kept as one piece of state.**
   Two variables that must always agree ("connected", "worked on") drift
   apart on some path no one tested, and the screen shows a contradiction.
   Keep one, or set both in one function with a test that finds any other
   place that sets them. Evidence: an app showed one pedal as worked on
   while only the other was connected; the path wasn't found, and the fix
   was to make them one (2026-12-07).
15. **Write text with backslashes through an editor or a quoted heredoc,
   never inside a quoted one-line script.** A Windows path like
   `testing\2026` in a string passed through shell quoting and a script's
   own string escapes came out as `testing` + an invisible control
   character + `6`. Check written notes for control characters after any
   scripted edit. Evidence: three journal folder names garbled this way,
   found only by reading (2026-12-07).
   *2026-12-08:* a quoted heredoc into a Python script didn't protect it
   either: a regex's `\b` came out as a backspace character in
   `src/core/pedals.js` (seen with `od -c` at once, rewritten with the
   editor). So: the editor for any text with backslashes, and a check for
   control characters after any scripted edit.
16. **After editing a page's ES modules, check with a hard reload.** A
   normal reload of a page served by a plain local server kept the old
   module in the browser's cache: the page's own code still took a
   GP-200LT for a GP-200 after the rule was changed and served. A
   cache-busting import showed the new rule. Evidence: 2026-12-08, journal
   "Only the two pedals". Proposed: when checking an edit in a browser,
   hard-reload (or confirm the served file changed) before trusting the
   result.
17. **When the only spec is a vendor's software, use two independent
   sources: what the software does, and what the device keeps.** Reading
   the vendor's editor or firmware (static analysis) shows which commands
   and fields exist, without sending anything unknown to the device;
   black-box tests on the device (change one thing, read back what it
   keeps) show what is real. Where they agree, the fact is settled; where
   they disagree, the device wins and the question stays open. Evidence:
   another project's static analysis of Valeton's editors named 8 bytes our
   write tests had found kept but not understood, and gave the GP-50 rule
   for two bytes we'd guessed at; it also called one byte dead that the
   pedal keeps (journal 2026-12-11).

## 2026-10-01: Status at end of day (start here next session)

**Known (evidence above):**
- Reading: the web export matches the CLI's byte for byte (all 256 slots).
- Writing at the CLI's pacing (40 ms chunk gaps, 1 s settle, preset
  change, 300 ms, verify, 300 ms between patches; about 1.9 s per patch,
  about 8 min for 256): faithful. Two full restores matched in all 256
  slots, the second one including the patches the fast pacing damaged.
  This is what the restore ships now (commit e651c97).
- Fast pacing (no pauses, about 0.13 s per patch): withdrawn. Each write
  verified, but the pedal later changed a byte (0x44e/0x456, 2 -> 0) in 44
  slots, and 3 patches (Hi Sweety, Twiggy Blues, Classic 900) read back
  wrong right after writing. The verify only checks immediately, so it
  can't see the later change.
- The pedal's save time after an upload is about 12-155 ms depending on
  the patch; with the CLI's 1 s settle, reads always see the new patch.

**Not yet known (performance vs. accuracy decision):**
- Which pause matters. Hypothesis: the pauses after the slot switch (300 ms
  after the preset change, 300 ms between patches) protect those bytes;
  the upload-side pauses (40 ms gaps, 1 s settle) don't. Dropping only the
  upload-side ones would be about 0.6 s per patch (about 2.5 min for 256).
- T1 (hidden tab) with whatever pacing we end up with.
- The second computer: deliberately last, once computer 1 is solid.

**Next steps, in order:**
1. Build the stronger timing test (plan agreed): a late check that re-reads
   each scratch slot before it's overwritten and all of them at the end
   (after switching away), and set files of patches that carry 2s at
   0x44e/0x456 (X: Hi Sweety, Rock Soul, Radio Cat, Shalala; Y: Twiggy
   Blues, Classic 900, Scotland Kiss, Love Yourself), made from
   `GP-200\Backups\2026-09-30_full-backup.zip` into the session folder.
2. Run A (CLI pacing, expect clean), B (all 0, expect late-check failures:
   proves the test can fail), C (chunk gap 0 + settle 0, keep the 300 ms
   pauses), then D (reduce the post-switch pauses one at a time) only if C
   is clean.
3. Anything that passes: the full-pedal shifted gate again, then decide the
   shipped pacing.
4. Then T1, then the second computer, then merge and GitHub Pages.

**Housekeeping:** test files now live outside the repo (`CLAUDE.md`,
"Files"); the developer's pedal will be factory-reset at the end, so its
contents don't matter for testing. At the time of writing, the `CLAUDE.md`
"Files" section and these last journal entries were not yet committed.

## 2026-10-01: Timing test gets a late check

Built as agreed, to look for a faster pacing that keeps the bytes the fast
restore lost. Test tool only (`src/core/tuning.js`, the `?dev` panel);
the restore is unchanged (CLI pacing).

- **Late check:** each write is re-read again after the test has moved on
  and compared with the file (dead bytes ignored, as verify does). Always
  at the end of a run: wait the between-writes pause (so the last slot is
  treated like the others), switch to another scratch slot, wait 1 s,
  re-read every slot used. Optionally (checkbox, on by default) also just
  before each slot is overwritten, which gives a check of every write but
  adds one read (a few ms) before each upload, i.e. slightly lengthens the
  gap under test. Results per write in the log and new CSV columns
  `late`, `lateWhen`, `lateDiff`; the summary counts changed writes and
  how many of them had passed their verify.
- **Fake pedal `fragile` model** of the 2026-10-01 fault: an upload or a
  slot switch within a window after a preset change zeroes a byte in the
  slot just switched to. Tests (84, all passing): the late check catches
  it when every verify passed; longer pauses give no changes; the
  end-of-run check alone still catches it; the final switch doesn't cause
  it.
- **In-page check (built-in browser, fake pedal, 40 ms fault window):**
  all pauses 0: 12 of 12 verified, late check 12 of 12 CHANGED (the old
  test would have reported a clean pass); pauses of 60 ms after the switch
  and between writes: 12 of 12 verified, 12 re-read, none changed.
- **Set files** (session folder
  `C:\Users\dpark\Documents\GP-200-testing\2026-10-01_timing-late-check\`),
  made from `GP-200\Backups\2026-09-30_full-backup.zip`:
  `tuning-set-X.zip` = Hi Sweety, Rock Soul, Radio Cat, Shalala;
  `tuning-set-Y.zip` = Twiggy Blues, Classic 900, Scotland Kiss, Love
  Yourself. Each carries a 2 at 0x44e or 0x456. Files are numbered 1-4 so
  the test keeps that order (64A-64D).

**Runs planned** (10 writes per slot, late check before each overwrite on):
A: CLI pacing, expect clean. B: all four pauses 0, expect late-check
failures (if B is clean, repeat with the checkbox off before trusting the
test). C: chunk gap 0, settle 0, after preset change 300, between 300.
D: only if C is clean, reduce the post-switch pauses one at a time.

## 2026-10-01: Late-check runs A-C (hardware)

Run by the developer in Edge 155 from localhost, session folder
`2026-10-01_timing-late-check\`: baseline export `gp200_64A_to_64D.zip`
(16:00, all four "It's GP-200" factory defaults) and one log for all three
runs, `gp200_web_2026-10-01T23-05-34.log`. No CSVs were downloaded; the log
has every write. **Each run did 4 writes per slot (16 in all), not the
planned 10:** the panel's default was left in place. Late check before each
overwrite on, page visible during every run.

| Run | Mode | Gap / settle / after switch / between (ms) | Verified | Late check changed | Write median (ms) |
|---|---|---|---|---|---|
| A | fixed | 40 / 1000 / 300 / 300 | 16 of 16 | 0 of 16 | 1647 |
| B | poll | 0 / 0 / 0 / 0 | 16 of 16 | 0 of 16 | 95 |
| C | poll | 0 / 0 / 300 / 300 | 16 of 16 | 0 of 16 | 382 |

No confirming re-reads anywhere.

- **A** is clean, as expected.
- **B did not reproduce the fault.** The test that should prove the late
  check can fail on hardware came back clean, so B and C prove nothing yet
  about which pause matters. Per the plan, B is to be repeated with "late
  check before each overwrite" off. That check adds a read in exactly the
  window under test (preset change -> verify read -> late-check read of the
  next slot -> upload). Also, the plan's 10 writes per slot.
- **New: "Love Yourself" never reads back as itself before the preset
  change.** In B and C, all 4 of its writes (64D, #8 and #16 each run)
  polled for the full 5 s limit: about 6,000 reads each, every one complete
  and every one "other" (neither the old patch nor the new one, compared as
  verify does). The verify read just after the preset change then matched,
  and the late check after switching away found it unchanged. The other 7
  patches read back as themselves on the first poll (64-142 ms after the
  burst). Fixed mode (A) never reads before the switch, so it can't see
  this.
- What sets Love Yourself apart in the 0x448 records (`10 00 04 00 | n p v
  00`): both records have p = 08, and record 1 has v = 2 (`01 08 02`). In
  every other set file, p = 08 comes with v = 0, and v = 2 only with p = 02.
  Factory defaults have p = ff, v = 0. *Which bytes the "other" reads
  differed in isn't logged*, so it isn't known whether this is 0x456.
  Working hypothesis (untested): v is a state value the pedal recomputes
  when a preset is loaded, and until then the stored slot reads with its
  own value there. That would also fit the fast-restore fault (bytes in
  0x44e/0x456 changed around slot switches).

**Tool change for the next run:** a poll reply classed "other" now records
where it differed from the new patch: the first such reply (`otherDiff`)
and the last one, if different (`otherDiffLast`), at most 20 offsets each.
Both appear on the write's log line and as new CSV columns. Fake pedal:
`unloadedReads: {off, value}` models the Love Yourself behaviour (reads
show `value` at `off` until a preset change selects the slot). Tests: 86,
all passing (three runs). The new test failed with the recording disabled.

**Next run:** B again, with 10 writes per slot, "late check before each
overwrite" off, log cleared first, and CSV and log both saved to the
session folder.

## 2026-10-01: Run B2 (B again, late check at the end only)

Same session folder: `gp200_timing_poll_settle0_2026-10-01T23-19-22.csv`
and `gp200_web_2026-10-01T23-19-33.log` (cleared before the run). Poll
mode, all four pauses 0, late check at the end only. **Again 4 writes per
slot (16), not 10:** the page logged and ran 4. The page reads the field
as typed and resets it only on load and on "Reset to restore's timing", so
the field held 4 when Run was pressed (cause not known; the confirmation
prompt shows the total).

- 16 of 16 verified, no re-reads. The late check (end of run, so the last
  write per slot only) re-read 4 of 16: none changed. **The fault still
  did not reproduce.**
- Love Yourself (64D, #8 and #16): every poll reply, 2,880 and 2,929 of
  them over 5 s, differed from the file in exactly one byte,
  **0x456: 2 -> 1**, the same in every reply. After the preset change
  the verify read matched (2), and the end-of-run late check found 2. The
  other 7 patches matched on the first poll (65-145 ms).
- So before the slot is selected, the pedal reads back record 1's `v` as 1
  instead of the 2 that was written (`01 08 02` reads as `01 08 01`).
  Selecting it makes it read 2. Contrast with the fast restore (journal
  "Phase 2 gate, first pass"): there Love Yourself verified *before* its
  preset change (at 5B and 37A), and Hi Sweety, Twiggy Blues and Classic
  900 read back 0 instead of 2 before theirs, but here they match on the
  first poll. So what a slot reads back before it is selected depends on
  something beyond the patch itself (perhaps what was loaded or written
  just before). Not yet understood.

**Why B may not reproduce the fault: the order differs from the fast
restore.** The withdrawn restore (commit 540109f, `writeSlot`) did upload
-> read until match -> preset change -> *next upload at once*. The timing
test does upload -> poll -> preset change -> **verify read** -> next
upload, so a full read always lands between the slot switch and the next
upload (it answered in 2-5 ms in step 3c). That's the window the working
hypothesis is about. The 2026-10-01 entry "Restore switched to read-back
pacing" already noted this order difference; it now matters.

*B2's CSV and log were deleted from the session folder by the developer
before a re-run (not a purge). The numbers above are the record.*

## 2026-10-01: Run B3 (B with 10 writes per slot)

`gp200_timing_poll_settle0_2026-10-01T23-23-51.csv` and
`gp200_web_2026-10-01T23-25-02.log`. The log confirms the settings: poll
mode, chunk gap, settle, after preset change and between patches all 0,
poll timeout 500 / limit 5000 ms, late check at the end only, 10 writes
per slot (40). The page was hidden briefly before and after the run, never
during it.

- 40 of 40 verified, no re-reads, never hidden. Late check (end of run,
  last write per slot): 4 of 40 re-read, none changed. **Fault not
  reproduced.**
- Love Yourself, all 5 writes: never read back as itself before the
  preset change (2,090-2,937 polls each), every reply **0x456: 2 -> 1**.
  Verify after the switch matched; its last write was fine at the end-of-run
  check.
- The other 35 writes matched on the first poll, 66-148 ms after the burst
  (median 127).

With the verify read still between the switch and the next upload, three
runs (B, B2, B3: 72 writes) haven't produced the fault.

**Developer's information: patch-change lag.** When changing patches with
the footswitches, the sound changes after a known lag of 3-5 ms, and during
the tests the pedal's screen visibly takes longer to change. Relevance:
(1) the verify read sent right after a preset change answered in 2-5 ms
(step 3c), about the length of that lag, so one read there could be enough
to cover the risky window, which fits B never failing; (2) the screen shows
the pedal keeps working after the sound has changed (the 0x448 records may
be part of that; unconfirmed), so the safe post-switch pause may be nearer
the screen's time than the sound's. Run D should try a range (e.g. 300,
100, 50, 20, 10, 5 ms) rather than assume a few ms is enough.

## 2026-10-01: Timing test: "verify before the switch" option

Built so the test can use the withdrawn fast restore's order: upload ->
(poll) -> verify -> preset change -> next upload, with nothing sent between
the preset change and the next upload (checkbox in the `?dev` panel,
`verifyBeforeSwitch` in `runTuning`). With it on and "late check before
each overwrite" also on, the log warns, since that check reads in the same
gap. The log's header line names the order; the CSV has a
`verifyBeforeSwitch` column and the file name gets `_vfirst`. A failed
verify's reason now lists the offsets (`... differ from the file:
0x456:2->1`). Also: "Reset to restore's timing" no longer resets Writes per
slot (it reset 10 to 4 in run A).

Fake pedal: `fragile.readEndsWindow` (a read after the preset change ends
the fault window: the working hypothesis). Tests (91, all passing, three
runs): the message order in both modes (default: a read right after each
switch; new: an upload right after each switch); under `readEndsWindow`,
the default order gives no fault and the new order gives late-check
CHANGED rows whose verifies all passed; a slot that reads differently until
selected (Love Yourself) fails a before-switch verify with `0x456:2->1`
and is fine at the late check; the warning. Checked in the built-in
browser: page loads with no console errors, checkbox present and unticked,
Reset keeps Writes per slot.

**Expect in B4 (hardware):** Love Yourself's 10 writes fail their verify
(it reads 0x456 = 1 until selected); that is the known quirk, not the
fault. The fault shows as late-check CHANGED rows.

## 2026-10-01: Run B4 (fast restore's order): fault still not reproduced

`gp200_timing_poll_settle0_vfirst_2026-10-01T23-42-02.csv`,
`gp200_web_2026-10-01T23-42-14.log` (commit 13c3222). Poll mode, all four
pauses 0, verify before the preset change, late check at the end only, 10
writes per slot (40), page visible.

- 35 of 40 verified. The 5 failures are all Love Yourself (64D), each
  `0x456:2->1` after a confirming re-read: the known quirk, now seen by a
  verify because it runs before the switch. At the end-of-run late check
  Love Yourself (#40) read as written (2).
- Late check: 4 of 40 re-read, **none changed.** The other 35 writes
  matched on the first poll (69-145 ms).

**Weakness found: the end-of-run late check only covered set Y.** With
"before each overwrite" off, only each slot's last write is re-read, and
with an even number of writes per slot those are all set Y (Twiggy Blues,
Classic 900, Scotland Kiss, Love Yourself). **Rock Soul, the one set patch
known to have been damaged by the fast restore (2C, 34B), was never
late-checked in B2, B3 or B4.** Which of the other set patches were among
the 44 damaged slots isn't known any more (the S export was purged); Hi
Sweety, Twiggy Blues and Classic 900 were the fast restore's *verify*
failures, a different symptom. So B2-B4 check too little to say the fault
is absent: 4 writes each, and the wrong ones. Runs A, B and C did check
every write (before-overwrite check on), but that check puts a read in
the gap under test.

**Proposed fix (not built):** a late check that re-reads each slot *two
writes later*, after that later write's verify and before its preset
change. That's outside the gap after a switch, and it comes after the
pedal has switched away from the slot (in case the damage happens on
switching away). With 4 slots it still comes before the slot is
overwritten. It gives every write a late check without disturbing the
order under test. Cheaper stopgap: an odd number of writes per slot (e.g.
11), so the end-of-run check covers set X including Rock Soul, but still
only 4 checks per run.

## 2026-10-01: Status (start here next session)

**Known:**
- The shipped restore (CLI pacing) is unchanged and faithful.
- Timing test runs this session (scratch slots 64A-64D, sets with 2s at
  0x44e/0x456): A clean; B, C, B2, B3, B4 never reproduced the fast
  restore's late byte change. A, B and C checked every write but with a
  read in the gap after the switch; B2-B4 checked only set Y's last writes
  (see B4).
- Love Yourself reads 0x456 as 1 (file: 2) until its slot is selected;
  after that it reads 2. Repeatable (every write in B, C, B2, B3, B4).
- The pedal's patch-change sound lag is 3-5 ms (developer); its screen
  takes visibly longer.

**Next steps, in order:**
1. Build the "two writes later" late check (above), with a test, then
   B5: poll mode, all pauses 0, verify before the switch, before-overwrite
   check off, 10 writes per slot. Expect late-check CHANGED rows; if none,
   the 4-slot test can't reproduce the fault and the next test needs more
   slots in a row (e.g. a shifted restore over a larger range of scratch
   or real slots: the developer's pedal will be factory-reset at the end).
2. Once the test can fail: C with the same checks, then D (post-switch
   pauses 300, 100, 50, 20, 10, 5 ms).
3. Then the full-pedal shifted gate for whatever passes, T1, the second
   computer, merge and Pages.

Session folder `2026-10-01_timing-late-check\` holds the baseline 64A-64D
export, the set files, and the B3 and B4 CSVs and logs; keep it until
these runs are done.

## 2026-10-01: Timing test: late check "two writes later"

Built as proposed in the B4 entry (step 1 of the Status above). Test tool
only; the restore is unchanged (CLI pacing).

- **New late-check mode:** write k's slot is re-read right after write
  k+2's verify. In the "verify before the switch" order that's before
  k+2's preset change; in the default order it's after k+2's verify read,
  which already follows the switch. Either way nothing is added between a
  preset change and the next upload, the pedal has switched away from the
  slot (at write k+1), and with 3-4 slots it comes before the slot is
  overwritten. Every write gets a late check, in both sets. The end-of-run
  check now re-reads only writes not yet checked (the last two here; in
  the other modes nothing is checked before the end, so they're
  unchanged). The late read's time is kept out of the write's
  `writeMs`/`totalMs`.
- **Change of approach in the panel:** the checkbox "Late-check each slot
  before overwriting it" became a three-way **Late check** choice: before
  each overwrite (still the default), two writes later, at the end only.
  Reason: three modes that exclude each other don't fit a checkbox. Core:
  `runTuning`'s `lateBeforeOverwrite: bool` became `late: "overwrite" |
  "twoLater" | "end"`. "Two writes later" needs 3-4 patches per set (with
  2, write k+2 overwrites the slot first) and is refused before any write
  otherwise. New CSV column `lateMode`; the CSV name gets `_late2`; the log
  header names the mode.
- **Tests: 96, all passing (three runs).** New: under the fault model with
  `readEndsWindow`, vfirst + two-later late-checks all 8 writes and finds
  all 8 CHANGED with every verify passed, while the default order finds
  none; message order in both orders (the late read is a read of the slot
  two writes back, before the switch in vfirst, after it otherwise, and a
  switch is never followed by it); refused with 2 patches per set or an
  unknown mode, nothing written; a 150 ms late read doesn't show in the
  write's times. **Each new test was shown to fail** on a deliberate break:
  late time counted in the write (1 test red), no two-later check (4 red),
  vfirst late read moved after the switch (2 red).
- **In-page check (built-in browser, fake pedal, 4 slots, 3 writes each,
  poll mode, all pauses 0, 40 ms fault window, `readEndsWindow`):** vfirst:
  12 of 12 verified, late check 12 of 12 re-read, **12 CHANGED**; default
  order: 12 of 12 re-read, none changed. Page loads with no console
  errors; the new choice shows with "Before each overwrite" selected.

**Run B5 (next, hardware).** Session folder as before. Expected: Love
Yourself's 10 writes fail their verify with `0x456:2->1` (the known quirk,
not the fault), and the late check re-reads **40 of 40**. The fault shows as
late-check CHANGED rows whose verify passed. If there are none, the 4-slot
test can't reproduce it, and the next test needs more slots in a row.

## 2026-10-01: Run B5 (two writes later): fault not reproduced

`gp200_timing_poll_settle0_vfirst_late2_2026-10-02T00-59-22.csv`,
`gp200_web_2026-10-02T00-59-34.log` (commit 9c6d098). Poll mode, all four
pauses 0, verify before the preset change, late check two writes later, 10
writes per slot (40), page visible throughout.

- 35 of 40 verified. The 5 failures are Love Yourself (64D), each
  `0x456:2->1` after a confirming re-read (2,809-2,928 polls each, every
  one "other" at 0x456 only): the known quirk.
- **Late check: 40 of 40 re-read** (38 two writes later, #39 and #40 at
  the end of the run), **none changed.** That includes all 5 Rock Soul
  writes, the patch the fast restore damaged at 2C and 34B, and Love
  Yourself, which read 2 once selected.
- The other 35 writes matched on the first poll, 73-146 ms after the burst
  (median 128); burst 0 ms; write median 128 ms, with verify 131 ms.

**Conclusion:** with the fast restore's order and pauses, and every write
re-read about 0.3 s later, 4 scratch slots written in rotation don't show
the fault. Seven runs (A, B, C, B2-B5; 152 writes) haven't produced it.
What the timing test still doesn't copy from the failing restore:
1. **Distinct slots in sequence.** The restore walked through 255
   different slots once each; the test cycles 4, so each upload goes to a
   slot it selected about 0.5 s earlier.
2. **Time.** The damage was found by an export minutes after the restore;
   the test re-reads 0.3-1 s after the write.
3. Scale and order of patches: 255 writes of real patches, shifted by one.

**Re-export minutes later: unchanged.** The developer exported 64A-64D
about 3 minutes after B5 ended (17:59 -> 18:02); it was saved as
`gp200_64A_to_64D.zip`, replacing the 16:00 baseline of that name (which
held the four factory defaults; its content is recorded above). Compared
by position with `tuning-set-Y.zip` (scratchpad script, every byte
including the dead bytes): **all 4 identical**, with the 2s at 0x44e
(Twiggy Blues, Scotland Kiss) and 0x456 (Classic 900, Love Yourself)
intact. The same export against `tuning-set-X.zip` differs in 69-97 bytes
per slot (the check can fail). So difference 2 (time) doesn't explain it
for these 4 slots; differences 1 and 3 remain.

## 2026-10-01: Does the 2 -> 0 change matter? Changed-patch pairs

Developer's direction: pursue a faster restore that's reliable, but
remember that not every byte difference changes anything the user can set
or hear; an unexpected change gets attention, then a judgement on whether
it matters. First question: what do 0x44e/0x456 control?

- **Backup survey** (`GP-200\Backups\2026-09-30_full-backup.zip`): 41 of
  256 patches have a nonzero value at 0x44e or 0x456 (all checksums
  valid). The three records at 0x448/0x450/0x458 always start
  `10 00 04 00`, then `n p v 00` with n = 0, 1, 2; p ranges 00-0b (record
  2 is always `02 0b 00`), v 0-3. Seen: v = 2 at 0x44e with p = 02 or 06;
  v = 1, 2 or 3 at 0x456 with p = 00, 02, 03, 06, 08 or 09. Guess (not
  checked): an assignment table (e.g. footswitch/EXP/CTRL), p a module, v
  a parameter or mode.
- **Pairs for the official Valeton desktop software**, session folder
  `GP-200-testing\2026-10-01_changed-patch\` (made by a scratchpad script
  from the backup): `2A_Rock Soul_original.prst` /
  `2A_Rock Soul_changed-0x456.prst` (the patch the fast restore damaged
  after a passing verify) and `4B_Twiggy Blues_original.prst` /
  `4B_Twiggy Blues_changed-0x44e.prst` (read back 0 right after its
  write). Each changed copy differs from its original only at that byte
  (2 -> 0) and the checksum (0x4c7), re-read from disk; both checksums
  valid; originals byte-identical to the backup; patch names unchanged.

Next: the developer loads each pair into the desktop software and
compares every setting, including assignments (footswitch, EXP, CTRL).

**Rule from the developer:** a restore that doesn't preserve the CTRL
button, footswitch and expression-pedal settings isn't good enough, the same
as for effect settings. Recorded in `DESIGN.md` (reliability rules, "What
counts as damage"). The pairs above answer whether the 2 -> 0 change at
0x44e/0x456 breaks that rule.

**Result (developer, Valeton desktop software):** for both pairs the
original and the changed copy **do not differ** in any setting, including
the CTRL, footswitch and expression-pedal settings. The developer has also
checked in earlier testing that uploads preserve these settings. So the
2 -> 0 change at 0x44e/0x456 that the fast pacing caused doesn't change
anything the editor shows. Caveat: the editor shows settings, not
necessarily every piece of state a patch stores; the fast restore's
damage was only ever at these two offsets (S vs X: no other offset
differed in 255 slots).

## 2026-10-01: Fast restore: goal, pass criteria, and the build

Developer's direction: pursue the faster restore; differences that don't
affect a setting don't matter, but any unexpected change gets attention.
The session had drifted into reproducing a byte change before checking
whether it mattered (proposed for the standards skill, item 4 above).

**Goal:** ship the fast pacing (about 0.2 s per patch, about 1 min for 256).
**Pass criteria:** `DESIGN.md`, "Phase 2 gate": the full-pedal round trip
with the fast pacing, both compares MATCH (pedal-managed bytes listed but
not failing), every write verified. Then it ships; otherwise only the
difference found gets investigated.

**Built** (restore still defaults to the CLI's pacing until the gate passes):
- `prst.js`: `PEDAL_MANAGED_FILE_OFFSETS` = 0x44e, 0x456; `splitManaged`;
  `describeOffset` names them.
- `device.js`: `FAST_WRITE_TIMING` (commit 540109f's values plus
  `betweenSlotsMs: 0`); `writeSlot` with fast pacing: upload ->
  `verifyUntilMatch` (540109f's read-until-match) -> preset change. Both
  verifies report pedal-managed differences in `managed` and don't fail
  on them.
- `upload.js` (`writeSlots`): logs the pacing at the start; the pause
  between patches comes from the pacing; a verified slot with managed
  changes logs them; the summary counts them.
- `?dev` restore control "Pacing (developer)": the CLI's (default) or
  fast; the confirmation names fast pacing.
- `compare-zips`: `--shift N`; pedal-managed bytes listed separately and
  not failing; checksum checked for validity instead of compared;
  slot mirrors ignored in shifted slots; the top N slots of A expected
  missing; counts slots and bytes compared.
- Timing test: uses the restore's verify, so managed bytes no longer fail
  it; recorded per write (`managedDiff` column). Its late check still
  reports every byte.
- Fake pedal: `storeAs: {off, value}`.

**Tests: 112, all passing (three runs).** New: fast pacing values; fast
order U x7, R, P; a slow save waited for; a write that never lands fails
after the limit and still selects; in both pacings a managed byte the pedal
changes passes and is reported while the byte next to it fails; fast
restore has no pause between patches, logs the pacing and the managed
changes; the CLI's pacing still pauses 300 ms; compare: managed-only
match, real difference plus managed, invalid checksum, shift with mirrors
and the top slot, a swapped pair caught, mirrors counted unshifted.
**Each was shown to fail** on a deliberate break: managed bytes not split
off (4 red), mirrors not ignored (1), checksum validity unchecked (1),
fast preset change before the read-back (1), between-patches pause not
from the pacing (1). Real data: backup vs itself MATCH (256 slots); backup
vs itself `--shift 1` DIFFERENT, 102 identical (the template runs).
Built-in browser: the pacing choice hidden without `?dev`, shown with it,
default the CLI's; no console errors.

**Gate run (next, hardware):** session folder
`GP-200-testing\2026-10-01_fast-gate\`.

## 2026-10-02: Plan for the fast pacing; confirmation reads

Pushed `read-path` to GitHub (10 commits); from now on each commit is
pushed (developer: protection against disk failure).

**Developer's two ideas, in this order:**
1. **Find out whether anything else should be ignored in verification.**
   Write aggressively over a range of slots; before calling a write
   failed, read it back a few times to see whether the difference stays
   the same or changes; the developer inspects any difference in the
   Valeton editor. Agreed form: the phase 2 gate with the fast pacing
   (511 writes of real patches over the whole pedal, nearly all changing
   the slot) is that test; any difference outside the pedal-managed bytes
   is checked at the exact setting `compare-zips` names. (Writing one
   patch to many slots was considered: a slot already holding it can't
   show a write that didn't land, and the 0x44e/0x456 change depended on
   the patch.) Harmless differences join the ignore list.
2. **Then, only if errors remain, tune the pauses one at a time.** Raise
   all four pauses (chunk gap, settle, after preset change, between
   patches) in 10% steps of their CLI values until clean, then lower one
   at a time to 0 or until errors return. Agreed refinements: all-zero is
   tested first (the gate); time limits (poll/read-back) aren't swept; each
   step is a full-pedal restore + export + compare; the shipped setting
   needs two clean full runs. The developer notes that once harmless
   differences are ignored, everything may pass and idea 2 may not be
   needed.

**Built: confirmation reads** (`device.js`, `CONFIRM_READS` = 3). When a
write's read-back still mismatches (CLI pacing: after its one re-read;
fast: after reading until the limit), the slot is read 3 more times. A full
match passes the write ("matched later"; warning in the log). Otherwise
it fails with `consistency` "stable" (same bytes and values in every read:
stored) or "varies" (read noise, or the pedal still changing it); the
reason says which ("..., the same in all 5 reads"), and for "varies" the
log lists each distinct outcome with a count. A write that matches at once
does no extra reads. `DESIGN.md` updated.

Tests: 117, all passing (twice). New: a write that never lands is
"stable" over 5 reads; in both pacings, a difference that changes from
read to read fails as "varies", and a mismatch that clears on a
confirmation read passes; a clean write does 1 read. Each shown to fail on
a deliberate break (always "stable": 2 red; a later match never passing:
2; no confirmation reads: 6).

Exports read each slot once, so a `compare-zips` difference could be read
noise in the export: before inspecting one, re-export the slots involved
and compare again.

## 2026-10-02: Phase 2 gate with the fast pacing, step 2: MATCH

Session folder `GP-200-testing\2026-10-01_fast-gate\` (commit 25a5121;
Edge 155, localhost).

- `before-gate_gp200_all_patches.zip` (11:53): the pedal before the gate.
  vs the backup: 252 identical; 64A-64D hold the timing test's set Y.
  (A first attempt at step 2 never started writing; a second ran with the
  CLI's pacing by mistake and was stopped with "Stop after this patch",
  leaving a partly shifted pedal. Neither run's log was kept.)
- **Shifted restore, fast pacing** (`after-shift_gp200_web_2026-10-02T19-01-42.log`):
  backup from 1B, 255 patches **in 29.2 s, 255 of 255 verified**, no
  confirmation reads. 3 read back with a pedal-managed byte changed:
  2A Hi Sweety 0x456 2->0, 4C Twiggy Blues 0x44e 2->0, 11B Classic 900
  0x456 2->0 (the same three patches as in the first fast restore).
- **`compare-zips --shift 1`** backup vs `after-shift_gp200_all_patches.zip`
  (12:02): **256 slots identical, RESULT: MATCH**, no pedal-managed
  differences either: the three bytes that read 0 right after writing
  export as 2. The first fast restore's late 2 -> 0 change (44 slots)
  didn't recur. (Some slots already held their shifted patch from the
  stopped CLI-pacing run; step 3 rewrites every changed slot again.)
- **Hidden page (T1), incidental:** the page was hidden 65.2-102.0 s; the
  restore finished at 73.5 s. Writes while hidden: 92, mean 90 ms apart;
  visible: 162, mean 129 ms. No slowdown, as expected with no timers;
  only 8 s of hidden writing, so not a full T1 answer.

Next: step 3, restore the backup from 1A with the fast pacing, export,
compare unshifted.

**Step 3, restore back, fast pacing**
(`after-restore_gp200_web_2026-10-02T19-06-10.log`): backup from 1A, 256
patches **in 28.5 s, 256 of 256 verified**, no confirmation reads, page
visible. The same 3 patches read back with a managed byte at 0 (1D, 4B,
11A). **`compare-zips`** backup vs `after-restore_gp200_all_patches.zip`
(12:06): **256 identical, RESULT: MATCH**, no managed differences. Step 3
changed 154 slots (after-shift vs after-restore: 102 identical, the runs
of identical templates).

**Gate result: PASS** by the criteria in `DESIGN.md` (both compares MATCH,
511 of 511 fast writes verified). No difference outside the pedal-managed
bytes appeared, so nothing new joins the ignore list, and the pause sweep
(idea 2) isn't needed. The pedal is back to the 2026-09-30 backup
exactly (64A-64D at factory defaults again).

## 2026-10-02: Fast pacing made the default (confirming run next)

Agreed with the developer: make the fast pacing the restore's default now
and run the second, confirming round trip with it, so the run tests
exactly what users get and there's no setting to forget.

- `device.js`: `CLI_WRITE_TIMING` = the CLI's values (renamed from
  `WRITE_TIMING`); `WRITE_TIMING` = `FAST_WRITE_TIMING`, also the
  `GP200` default. Fast-pacing doc corrected: the extra re-read happens
  only on a mismatch (a clean write reads once).
- `?dev` restore pacing: "Fast (about 0.1 s per patch)" first and
  selected; "The CLI's (about 1.9 s per patch; fallback)" second; the
  confirmation names the CLI's pacing when chosen. Without `?dev`: fast.
- Timing test: its defaults stay the CLI's values (`CLI_WRITE_TIMING`);
  button renamed "Reset to the CLI's timing".
- `DESIGN.md`: write method and pacing bullets updated.
- Tests: 117, all passing; the default-pacing test fails if
  `WRITE_TIMING` is set back to the CLI's values (checked). Built-in
  browser: Fast selected by default, no console errors.

**Confirming run:** the same round trip without `?dev` (the page as users
get it), files saved to `2026-10-01_fast-gate\` and renamed `confirm-...`.

## 2026-10-02: Confirming round trip (fast by default): MATCH

Page without `?dev` (developer tools off), commit 86f6b50, Edge 155,
visible throughout. Files in `2026-10-01_fast-gate\` with prefix
`confirm-`.

| Step | Writes | Time | Compare vs backup |
|---|---|---|---|
| Shifted from 1B (`confirm-after-shift_...19-15-09.log`) | 255 of 255 verified | 27.0 s | `--shift 1`: 256 identical, MATCH |
| Back from 1A (`confirm-after-restore_...19-18-16.log`) | 256 of 256 verified | 27.5 s | 256 identical, MATCH |

Same three managed-byte read-backs each time (Hi Sweety, Twiggy Blues,
Classic 900); no confirmation reads; step 3 changed 154 slots. **The fast
pacing ships** (T2 resolved). The pedal is back to the 2026-09-30 backup.

## 2026-10-02: Status (start here next session)

**Known:**
- Reading: the web export matches the CLI's byte for byte (computer 1).
- Restore: fast pacing by default, about 28 s for 256 patches; 1,022 of
  1,022 full-pedal writes verified, four compares MATCH. The CLI's pacing
  stays as a `?dev` fallback.
- Pedal-managed bytes 0x44e/0x456: change no setting; verify and
  `compare-zips` list them without failing.
- A failing read-back gets 3 confirmation reads (stable vs varies).

**Next steps, in order:**
1. T1: a deliberate hidden-tab restore (only 8 s of hidden writing seen
   so far, no slowdown). Probably a short test now that nothing waits on
   timers.
2. The second computer: export vs CLI, and a fast round trip.
3. Merge `read-path` to `main` and publish on GitHub Pages.

**Housekeeping:** session folders `2026-10-01_timing-late-check\`,
`2026-10-01_changed-patch\` and `2026-10-01_fast-gate\` have their
results recorded here and are due for purging (with the developer's OK).
The standards-skill proposal (item 4, "check whether a difference
matters") is in "Proposed additions" for the developer to add.

**Purged to the Recycle Bin on 2026-10-02** (developer's OK): `2026-10-01_timing-late-check\` (10 files), `2026-10-01_changed-patch\` (4) and `2026-10-01_fast-gate\` (10). Their results are recorded above; those numbers are now the record. `GP-200\Backups\2026-09-30_full-backup.zip` is untouched.

## 2026-10-02: Merged to main; site published on GitHub Pages

The second computer has no Python and no copy of the repo, so it needs the
hosted site; on the developer's OK the merge came before the
second-computer test instead of after it.

- PR [#1](https://github.com/donpark2000/GP-200-Patch-Manager-Web/pull/1)
  retitled ("Backup and restore over Web MIDI: read path, restore with
  fast pacing, test tools"), description updated, merged with a merge
  commit (0ef1c4f, 36 commits). `read-path` kept.
- CI on main: tests passed, deploy succeeded. Live at
  https://donpark2000.github.io/GP-200-Patch-Manager-Web/, `version.js`
  stamped `0ef1c4f (2026-10-02)`. Built-in browser: secure context, Web
  MIDI present, developer tools hidden without `?dev`, no console errors.
  (CI notes: Node 20 actions are being forced onto Node 24; ubuntu-latest
  moves to Ubuntu 26 from 2026-10-19. Neither affects the build yet.)
- Local server stopped.

Next: export all from the hosted site on this computer and compare with
the backup (session folder `2026-10-02_hosted-site\`), then the same on
the laptop (copy its export here to compare; no Python needed there).

**README:** the developer reviewed PR #2's README; the CLI-comparison
testing is behind us, so the README no longer mentions it (status, file
naming and the compare example reworded). Kept: "web companion to the
command-line GP-200 Patch Manager", the credits chain (required by the
credit rules), and the pointer to the protocol docs in the CLI repo.

**Idea (developer, undecided): backport the speed-up to the CLI.** Once
the web app is complete, the CLI's remaining use is scripted automation.
What a backport would take: the fast pacing (upload, read back until it
matches, preset change), the pedal-managed bytes 0x44e/0x456 in its
verify, and the confirmation reads. Not planned yet.

**RigSheet: credit, don't endorse** (developer, 2026-10-02). The developer
finds RigSheet's UI too hard to follow to recommend it. It still gets
credit where it earned it: the upload addressing (target slot inside the
upload's inner header, outer chunk byte a fixed 0x09) was found by
cross-checking against it, after GP200-Studio-style writes were silently
discarded, and every restore relies on that. Changes: the README and page
footer no longer recommend it as an editor (GP200 Studio only); one
factual credit line each for the addressing; `DESIGN.md` records the
rule. Code comments unchanged.

## 2026-10-02: Status (start here next session)

**Known:**
- The app is live at https://donpark2000.github.io/GP-200-Patch-Manager-Web/
  (version **d263698 (2026-10-02)**), published from `main` by CI.
  `read-path` holds the same content plus later journal entries; work
  continues on it, and each merge to `main` (a publish) needs the
  developer's OK.
- Backup: the web export matches the CLI's byte for byte (this computer,
  via localhost).
- Restore: fast pacing by default, about 28 s for 256 patches; 1,022 of
  1,022 full-pedal writes verified, four compares MATCH. The CLI's pacing
  is a `?dev` fallback.
- Pedal-managed bytes 0x44e/0x456 change no setting; verify and
  `compare-zips` report them without failing. A failing read-back gets 3
  confirmation reads.
- The pedal holds exactly `GP-200\Backups\2026-09-30_full-backup.zip`.
- README and page footer updated (site link, no CLI-testing references,
  RigSheet credited for the upload addressing but not recommended).

**Next steps, in order:**
1. **Hosted site, this computer** (session folder
   `GP-200-testing\2026-10-02_hosted-site\`, already created, empty):
   open the site in Edge, allow MIDI, check the version line, Connect,
   Export all, Save log. Compare with the backup:
   `node C:\Users\dpark\Documents\GP-200-Patch-Manager-Web\tools\compare-zips.js C:\Users\dpark\Documents\GP-200\Backups\2026-09-30_full-backup.zip gp200_all_patches.zip`.
   Expected: 256 identical, MATCH. Optionally a fast round trip from the
   hosted site too.
2. **Laptop** (no Python, no repo; that's why the site is hosted): same
   steps on the site; copy its export and log to this computer's session
   folder (renamed `laptop_...`) and compare the same way. Then a fast
   round trip there (shifted from 1B, back from 1A, export after each;
   `--shift 1` for the first compare).
3. T1: a deliberate hidden-tab restore.
4. Later: the designed UI (work on a branch; publish deliberately).
   Undecided: backport the fast pacing to the CLI.

`CLAUDE.md` now has a "Starting a session" routine, so a new session can
begin with just "start".

## 2026-10-02: Hosted site, this computer: export MATCH

The developer opened the live site in Edge on this computer, connected,
exported all slots and saved the log (session folder
`GP-200-testing\2026-10-02_hosted-site\`: `gp200_all_patches.zip`,
`gp200_web_2026-10-02T20-39-47.log`).

- `compare-zips.js` against `GP-200\Backups\2026-09-30_full-backup.zip`
  (run by the developer, then again by Claude): 256 entries each, 256
  slots and 313,344 bytes compared, **256 identical, RESULT: MATCH**.
- Log: version `d263698 (2026-10-02)`, page
  `https://donpark2000.github.io/GP-200-Patch-Manager-Web/`, Edge 155 on
  Windows, `sysex=true`, one GP-200 in and out (Microsoft driver), wake
  lock available, developer tools off. Identity query answered.
- First read (1A): 7 chunks at offsets 0, 185, ... 1110 (370 nibbles each,
  132 in the last), 1176 decoded bytes: the same layout as before.
- **Read 256 of 256 slots in 0.3 s (1 ms per slot), 0 re-reads, 0
  skipped.** The match with the backup shows the reads were real, so the
  speed is genuine.
- The User-IR/NAM warning named 48B and 48D, as on 2026-09-30.
- The page was hidden for 3.1 s about a minute after the export; nothing
  was running.

So the hosted site (served from GitHub Pages, not localhost) reads the
pedal exactly as the local copy and the CLI do. Q2 resolved (below).

Next: the laptop. Its export and log get copied into the same session
folder as `laptop_...`, so the folder is purged after that, not now.

## 2026-10-02: Hosted site, laptop: export MATCH (phase 1 gate done)

The developer exported all slots from the live site on the laptop (no
Python, no repo there) and copied the files to this computer's session
folder `GP-200-testing\2026-10-02_hosted-site\`:
`laptop_gp200_all_patches.zip` (copied as `Laptop_...`, renamed by
Claude to match the other names) and
`laptop_gp200_web_2026-10-02T20-47-38.log`.

- `compare-zips.js` against `GP-200\Backups\2026-09-30_full-backup.zip`:
  256 entries each, 256 slots and 313,344 bytes compared, **256
  identical, RESULT: MATCH**.
- It's really a second export, not a copy of this computer's: the two
  zips' MD5s differ and their entry timestamps are 13:38:30 (this
  computer) vs 13:47:02 (laptop).
- Log: version `d263698`, live site, Edge 155 on Windows, `sysex=true`,
  one GP-200 in/out (Microsoft driver), wake lock available. The laptop
  exported **twice** (at +80 s and +213 s); both read **256 of 256 in
  0.6 s (2 ms per slot), 0 re-reads, 0 skipped**. The copied zip's
  timestamp fits the second. First-read layout identical to this
  computer's. Same User-IR/NAM warning (48B, 48D).
- The laptop reads at half this computer's speed, still effectively
  instant (Q2).

**Phase 1 gate: done on both computers.** Computer 1: several full
matches with the CLI (2026-09-30) and with the backup from the hosted
site (today). Laptop: two clean full reads, one compared, MATCH. Across
every full export so far the browser needed no re-reads; the CLI's read
noise (dead bytes, about 10% of reads) hasn't appeared. Q1 resolved
(below).

Next: the fast round trip on the laptop (phase 2 on the second
computer).

## 2026-10-02: Laptop round trip, step 1 (shifted from 1B): MATCH

Live site on the laptop (`d263698`, Edge 155, no `?dev`), restoring the
laptop's own export (`laptop_gp200_all_patches.zip`, which matches the
backup byte for byte; the backup file isn't on the laptop). Files in
`GP-200-testing\2026-10-02_hosted-site\`, renamed by Claude to the agreed
names (the developer had used `shifter_...`/`shifted_upload_...`):
`laptop_after-shift-upload_gp200_web_2026-10-02T21-02-50.log` (saved
after the restore), `laptop_after-shift_gp200_web_2026-10-02T21-07-50.log`
(after the export; contains the first log plus the export),
`laptop_after-shift_gp200_all_patches.zip`.

- Preview: 64D's file doesn't fit and isn't written; User-IR/NAM
  warning for 48C and 49A (48B and 48D shifted up one).
- **Wrote 255 of 255 in 29.9 s, 255 verified, 0 not verified**, no
  confirmation reads, page visible throughout. The same three patches as
  on this computer read back with a pedal-managed byte at 0: 2A Hi Sweety
  0x456, 4C Twiggy Blues 0x44e, 11B Classic 900 0x456 (each 2->0).
- Export about 4.3 min after the restore: 256 of 256 in 0.8 s, 0
  re-reads.
- `compare-zips --shift 1` backup vs `laptop_after-shift_...zip`: **256
  identical, RESULT: MATCH**, no pedal-managed differences (the three
  bytes export as 2 again). Unshifted vs the backup: 102 identical, so
  154 slots really changed, the same count as on this computer.

Next: step 2, restore back from 1A, export, compare unshifted.

## 2026-10-02: Laptop round trip, step 2 (back from 1A): MATCH

Same page and source zip. Files: `laptop_after-restore_gp200_web_2026-10-02T21-12-11.log`,
`laptop_after-restore_gp200_all_patches.zip`.

- **Wrote 256 of 256 in 29.7 s, 256 verified, 0 not verified**, no
  confirmation reads, page visible. The same three patches read back with
  a managed byte at 0 (1D 0x456, 4B 0x44e, 11A 0x456; each 2->0).
- The log was saved before the export (saved 21:12:11Z; the zip's entries
  are stamped 14:13:28 local), so it has no export lines. The export
  itself is checked by the compare.
- `compare-zips` backup vs `laptop_after-restore_...zip`: 256 entries
  each, 313,344 bytes compared, **256 identical, RESULT: MATCH**, no
  pedal-managed differences. After-shift vs after-restore: 102 identical,
  so step 2 changed 154 slots back. All four zips in the folder are
  different files (distinct MD5s).

**Phase 2 on the second computer: PASS.** 511 of 511 fast writes
verified from the hosted site on the laptop, both compares MATCH, the
same managed-byte read-backs and timings (29.9 s / 29.7 s) as on this
computer. The pedal is back to `GP-200\Backups\2026-09-30_full-backup.zip`
exactly. With this, both phase gates have passed on both computers.

**Battery** (developer, afterwards): the laptop ran on battery for all of
its tests. So the restore runs at full speed on battery with the page
visible (29.9 s / 29.7 s, same as this computer plugged in). Not
covered: a hidden page on battery, where browsers slow background tabs
the most (T1).

**Purged** `GP-200-testing\2026-10-02_hosted-site\` (developer, by hand,
to the Recycle Bin). Claude's two attempts failed because the folder was
some program's current folder (all 9 files were free; renaming the folder
failed). That was a PowerShell window still `cd`'d into it from the
compares; once closed, the delete worked. Lesson for test instructions:
end with `cd` back out of the session folder (or close the window), or
the purge fails.

## 2026-10-02: Hidden-tab round trip (T1): MATCH, no slowdown

Pass criteria set beforehand (developer agreed): every write verified and
both compares MATCH; the time is recorded, and over about 60 s hidden
(twice the visible time) would mean removing the one slow-able wait, but
wouldn't fail the test. Session folder `GP-200-testing\2026-10-02_hidden-tab\`;
live site (`d263698`), Edge, this computer, restoring
`GP-200\Backups\2026-09-30_full-backup.zip`. After clicking Write and
confirming, the developer pressed Ctrl+T and stayed on the new tab until
the pedal's display stopped changing (it shows every write), then went
back.

| Step | Hidden | Writes | Time | Spacing hidden / visible | Compare vs backup |
|---|---|---|---|---|---|
| Shifted from 1B (`hidden-after-shift_...21-35-47.log`) | 140.8-205.5 s; restore 139.4-167.2 s | 255 of 255 verified | 27.8 s | 108 ms (244) / 125 ms (10) | `--shift 1`: 256 identical, MATCH |
| Back from 1A (`hidden-after-restore_...21-37-49.log`) | 442.8-475.8 s; restore 441.7-469.1 s | 256 of 256 verified | 27.4 s | 107 ms (247) / 123 ms (8) | 256 identical, MATCH |

- Same three managed-byte read-backs as every fast restore (2A/4C/11B,
  then 1D/4B/11A); no confirmation reads, no slow-write warnings, no
  write needed a second read. So the one timer left in the fast path
  (the 25 ms pause between re-reads) never ran: this shows the normal
  path isn't slowed, not how a re-read behaves hidden.
- Hidden writes were slightly *faster* than visible ones, as in the
  incidental 8 s on 2026-10-01. Expected: the fast pacing waits on the
  pedal's MIDI replies, which the browser doesn't throttle.
- Both restores finished while hidden, so the page logged "Page visible
  again" as INFO and showed **no banner**: the banner appears only when
  the page comes back while still writing. (Claude's instructions said to
  expect a banner; wrong.)
- The restore-back log was saved before its export; the export is
  checked by the compare. Export after the shift: 256 in 0.4 s, no
  re-reads. The pedal is back to the backup.

**Result: PASS, well inside the criteria.** T1 resolved (above).
**For the designed UI:** the banner's advice "Keep this tab in front until
writing finishes" is stronger than the evidence now supports; soften it.

**Purged** `GP-200-testing\2026-10-02_hidden-tab\` (4 files) to the
Recycle Bin, with the developer's OK; the backup is untouched.

## 2026-10-02: Status (start here next session)

**Known:**
- The app is live at https://donpark2000.github.io/GP-200-Patch-Manager-Web/
  (version `d263698`), published from `main` by CI. `read-path` is ahead
  of `main` by journal/`CLAUDE.md`/`DESIGN.md` updates only; no publish
  needed for those.
- Both gates passed on both computers, from the hosted site: backup
  matches the backup file (and the CLI) byte for byte; a full fast round
  trip (511 writes) verifies and compares MATCH. Q1 and Q2 resolved.
- A hidden tab doesn't slow the restore (27.4-27.8 s hidden, 511 writes
  verified, MATCH; T1 resolved).
- Reads: about 1-3 ms per slot (0.3-0.8 s for all 256), never a re-read.
  Restore: about 30 s for 256 patches.
- The pedal holds exactly `GP-200\Backups\2026-09-30_full-backup.zip`.

**Next steps, in order:**
1. The designed UI (on a branch; publish deliberately). Notes so far: the
   range entry should show its meaning in the grid; a backup is instant,
   so no cancel button is needed for it; soften the hidden-tab banner.
2. Optional: a hidden-tab restore on the laptop on battery.
3. Undecided: backport the fast pacing to the CLI.

## 2026-10-02: Open questions Q3-Q6 closed

The developer didn't recognise Q3-Q6: Claude had added them (Q3/Q4 in the
first commit, Q5/Q6 with the read-path port) and never brought them up.
After a plain explanation of each, with the risk of dropping it, the
developer agreed to close all four as proposed (details under "Resolved").
The only code change: the fake pedal's read replies now use the real
layout (185-byte chunks, 1176-byte dump, `tests/helpers/fake-pedal.js`,
`baseDump()` in `tests/helpers/fixtures.js`). Uploads keep the CLI's
183-byte chunks. The test "assembleChunks reorders out-of-order chunks"
now checks the offsets and length; it was run with the old 183 stride
put back and failed, then passed again with 185. Full suite: 117 of 117
pass.

On recording questions like these (developer, 2026-10-02): keep doing
it. Writing them down as they come up guards against assuming too early
that something doesn't matter, and closing them at the end of testing was
cheap. Not proposed for the standards skill.


## 2026-10-02: iPhone: no Web MIDI (as expected)

The developer opened the live site in Edge on their iPhone, with no pedal
attached: the page showed the app's "This browser doesn't support Web
MIDI" message (`navigator.requestMIDIAccess` missing). Every iOS browser
runs on Apple's WebKit engine, which has no Web MIDI, so iPhone and iPad
are unsupported whatever the browser. Android (Chrome has Web MIDI) stays
untested: the developer's tablet has only micro-USB, and an adapter isn't
worth buying just to find out.

## 2026-10-02: Designed UI: first decisions (discussion, no layout yet)

The developer's thinking had moved on from the kickoff notes; this is what
was agreed before any layout work. Recorded in `DESIGN.md`, "Designed UI".

- **Header and footer.** The developer asked for both: the name in the
  header; copyright, the GitHub link and GP200 Studio in the footer.
- **Screens, not separate pages.** The test page made the developer
  scroll up and down a lot; they suggested pages linked from the header.
  Separate HTML pages would drop the MIDI connection, the selection, picked
  files and any running restore on every click, so the app stays one page
  whose header links switch screens (each with its own address, so Back
  and bookmarks work). Agreed once that difference was explained.
- **Devices.** Desktop/laptop Chrome and Edge. iPhone confirmed
  unsupported (entry above); Android untested, not worth an adapter.
- **Logs hidden** from users; still recorded, with "Save log" in Help for
  support. The on-screen panel stays for `?dev`.
- **Progress** for anything that takes time, so the user can see it hasn't
  hung (the developer's point); a backup is under a second, a restore
  about 30 s.
- **Help** inside the app.

The developer also fixed the git author name typo ("Donld" -> "Donald",
global config); earlier commits keep the old spelling.

## 2026-10-02: Designed UI: patch list and screens (mockup)

A throwaway mockup (private Claude artifact, built from the developer's
real names in `GP-200\Backups\2026-09-30_full-backup.zip`; no app code,
nothing in the repo) settled the layout questions. Decisions, in order:

- **Ranges, not free selection.** The developer: nobody needs random
  access across 256 patches; related patches sit in one bank or
  consecutive banks. Matches the restore (consecutive from a start slot)
  and the CLI's range file names.
- **"12-A" labels.** The developer worried that a bank x A-D grid would
  confuse: Valeton always writes `<bank>-<letter>`. Of three layouts
  (A: two halves of bank rows, B: 8 x 8 bank blocks, C: one labelled
  list in 8 columns), C was kept. **Fits a full desktop screen** at 12 px
  (developer's check); the laptop wasn't checked.
- **Separate Back up and Restore screens.** With both control sets above
  one list, the developer pointed out that nothing showed which one the
  highlight belonged to, both could be filled in at once, and there was no
  Restore button. Also: controls must not appear and disappear; grey them
  out until their inputs are ready.

Mockup version 3 has: blue backup range with the CLI file name; restore
with example files, orange overwrite range, a "Pedal now / After
restore" switch, counts of real vs default patches replaced, a 64-D
overflow warning, a confirm dialog and a simulated progress bar; a Help
draft with browser compatibility. `DESIGN.md`, "Designed UI", updated.

## 2026-10-02: Designed UI: Template screen (mockup v4)

The developer still values the CLI's `apply-template` and asked for it as
its own screen. Checked against the CLI (`cmd_apply_template`,
`confirm_overwrite` in `gp200.py`): one `.prst` into every slot of a
From/To range, write-and-verify per slot, and a per-slot "overwrite? [y/N]"
showing the current name unless `--force`.

Web version agreed (details in `DESIGN.md`): one confirmation for the
range instead of per-slot prompts; by default it writes only empty slots
and old copies of the template, which is the web form of answering "N" at
your own patches. Developer's rules: only "It's GP-200" counts as empty
(the mockup had also greyed "Template"; Claude had assumed it was a
default, but the developer's 45 "Template" slots are their own); slots
holding an old template must be overwritten too, so an old copy is
recognised by the same patch name.

Mockup v4's example (the developer's real names, 44-A to 51-D, template
named "Template"): 32 slots, writes 25 (9 empty, 16 old "Template"),
keeps 7 (two "Test IR and NAM", Hard Rock, Lead, Special, Mandolin,
JImi); counts checked against the backup's names.

**Revised the same day (mockup v5): empty slots only by default.** The
developer: "Template" was only the name of their `.prst` file; different
ranges can hold different templates with different names, and nothing
tells a template from a patch made by hand. So matching old copies by
name is dropped. Default: write only "It's GP-200" slots, keep every
other patch; "Every slot in the range" is the override. In the example
range (44-A to 51-D) that now writes 9 and keeps 23.

**Wording (mockup v6).** The developer: choosing "a template" is
confusing, since the user picks an ordinary `.prst`. The screen keeps the
name Template, with a fixed intro line, a "Choose a .prst file..." button
and a "Write to range" action; Help now has three use cases (see
`DESIGN.md`). The developer confirmed the Template screen otherwise
matches what they want.

## 2026-10-02: Status (start here next session)

**Known:**
- Live site unchanged: https://donpark2000.github.io/GP-200-Patch-Manager-Web/
  (version `d263698`). `read-path` is ahead of `main` by docs and test
  helpers only (fake pedal now uses the real read layout); no publish
  needed.
- Open questions: none (Q3-Q6 closed this session).
- **The designed UI is agreed**: `DESIGN.md`, "Designed UI", is the spec.
  Reference mockup (private artifact, the developer can open it):
  https://claude.ai/artifact/6ygYs7meux9jHsqBFgfFtv (version 6). It is a
  throwaway; build the real UI on the existing core, not from the
  mockup's code.
  - Header: Back up / Restore / Template / Help, connection status.
    Footer: (c) Donald Parker, GPL-3.0, GitHub, GP200 Studio, credits,
    version, not affiliated with Valeton.
  - One page, screens switched by `#backup`/`#restore`/`#template`/
    `#help`; connection, inputs and a running job survive switching.
  - The patch list: "12-A Name", 8 columns of 8 banks, faint bank lines,
    "It's GP-200" greyed; read on connect and after any write.
  - Ranges only; clicking a patch fills the boxes. Blue = will be saved,
    orange = will be overwritten; "Pedal now / After" switch.
  - Buttons always visible, greyed with the reason until ready; the
    progress line always present ("Ready." when idle).
  - Template: any `.prst` into a range, empty slots ("It's GP-200")
    only by default, "Every slot in the range" as override.
  - Logs hidden; Save log in Help; log panel and timing test with `?dev`.
  - iPhone/iPad unsupported (confirmed); Android untested.

**Build plan, in order (on a new branch, e.g. `designed-ui`):**
1. Core, Node-tested first: "12-A" display labels (input already accepts
   both forms); the template plan (which slots get written in each mode,
   counts, kept list) and the template write, reusing the restore's
   write-and-verify and fast pacing; a full name read on connect (reuse
   the export read).
2. UI: replace the bare test page's layout with the screens, list,
   controls, progress line, confirm dialogs and Help; keep every debug
   log line. Keep the UI thin: anything testable goes in `src/core/`.
3. Check in the built-in browser (layout, both themes, narrow window),
   then the developer's hardware checks: backup compare MATCH, a restore
   round trip, a Template run on scratch slots 64-A to 64-D with
   confirmation (writes outside the restore feature need the
   developer's OK; Template is a restore-type write, so confirm the
   test plan first).
4. Publish by merging to `main` only with the developer's OK.

## 2026-10-02: Test page kept beside the designed UI

The developer asked whether to start a new repo for the designed UI, so
the interface that proved Web MIDI on hardware stays available if a
problem turns up under the hood later. Agreed instead (Claude's
recommendation, developer's OK): **one repo, both pages on one site.** A
second repo would mean two copies of `src/core/`, every core fix made
twice, and the "proven" copy drifting away from what the new UI runs, so
it would stop telling us anything about the new site.

- Tag **`test-page-proven`** on `d263698`, the published, gate-passing
  commit (pushed to GitHub).
- New branch **`designed-ui`**. The test page moved from `index.html` to
  `test.html` (`src/ui/testpage.js`, `testpage.css`), labelled as the
  developer test page with a link to the main app. CI publishes both.
  `index.html` is a placeholder pointing to `test.html` until build step
  2; this branch isn't published, so nobody sees it.
- Use: if the designed UI misbehaves, repeat the same job on `test.html`.
  Fails there too: the core. Works there: the new UI. Drawback: a change
  to the core's interface must keep the test page working, and the
  automated suite doesn't load pages, so check `test.html` in the browser
  whenever the core changes.
- **Snag:** first named `src/ui/test-page.js`, which broke `npm test`.
  Node's `node --test` with no arguments runs every file matching
  `test-*.js` (among other patterns), so it ran the page script as a test
  (1 of 118 failed). Renamed to `testpage.js`: 117 pass, 0 fail. Checked
  `test.html` in the built-in browser: loads, version stamp shown, no
  console errors.
- `DESIGN.md` "Architecture" and the README updated; the stale "64 × 4
  slot grid" in Phase 1 now points to the patch list.

## 2026-10-02: Build step 1: core for the designed UI

Added to `src/core/`, all Node-tested (`tests/template.test.js`, 11 tests;
suite 128 pass, 0 fail):

- **`slotToDisplayLabel`** (`slots.js`): "12-A" for display. All 256
  labels read back to their slot through `labelToSlot`, in either case.
  File names and the log keep the CLI's "12A".
- **`readPatchList`** (`export.js`): all 256 names via the export's read
  (`readSlots`), `null` for a slot that couldn't be read.
- **`template.js`**: `planTemplate` (empty-only or every slot; counts,
  kept list, unread slots), `templateSummary`, `templateWarnings` (nothing
  to write, unread slots, User-IR/NAM), and `recheckTemplate`. The write
  is the restore's `writeSlots`, unchanged: same verify, same fast pacing.
  - Checked against the CLI's `cmd_apply_template`: it writes the `.prst`
    bytes as they are to every slot, after reading each slot's name and
    asking y/N (`confirm_overwrite`). Same bytes here (tested: the plan
    carries the picked file's data unchanged).
  - **Unread slots** (name `null`): kept in the default mode, since they
    aren't known to be empty; written in "every slot", as the CLI's
    `--force` would.
  - **Re-check before writing (Claude's addition, for the developer to
    confirm).** The CLI reads each name right before writing it; the web
    plan comes from names read on connect, so a patch saved on the pedal
    since could be overwritten as "empty". Reading before each upload
    would change the fast write sequence that passed the gates, so
    instead the whole range is re-read once before the first write. Any
    change (planned name differs, kept slot became empty or readable,
    slot now unreadable) means nothing is written. Recorded in
    `DESIGN.md`.
- **Checks proven to fail** (standards §3): with the re-check's compare
  disabled, 3 re-check tests failed; with "empty" loosened to any name
  starting "it", the empty-name test failed. Restored: 11 pass.
- `test.html` re-checked in the built-in browser after the core change:
  loads, no console errors.

## 2026-10-02: Re-check agreed; list always matches the pedal; test page unpublished

- **Re-check before a Template write: agreed** by the developer.
- **The patch list always shows what is on the pedal** (developer):
  re-read after every restore or Template run, including one that stopped
  early or had failures, and updated with the names the pre-write
  re-check reads. `DESIGN.md` "The patch list" updated.
- **Test page kept, not published** (developer: no need to host it all
  the time). CI now leaves `test.html` and `src/ui/testpage.*` out of the
  site. To bring it back: run it on localhost (`npm run serve`, then
  `http://localhost:8000/test.html`; needs the repo and Python), or, e.g.
  for the laptop, run the CI workflow by hand on GitHub (Actions, CI,
  "Run workflow" on `main`) with "Also publish the developer test page"
  ticked. The next publish without the box ticked takes it down.
  - Checked: the assemble step, run in a scratch copy of the repo, gives
    `index.html` only when the box is unticked or absent (a normal publish
    from a merge) and adds `test.html` plus its script and CSS when ticked.
    The YAML itself is first checked by GitHub on the PR's CI run, and the
    checkbox appears only once the workflow is on `main` (GitHub reads
    `workflow_dispatch` inputs from the default branch).

## 2026-10-02: Build step 2: the designed UI (fake pedal checks)

Built `index.html`, `src/ui/app.js`, `src/ui/app.css` on the core, plus
`src/core/screens.js` (range boxes, summaries, confirmations, "After"
names; `tests/screens.test.js`, 6 tests). Suite: 134 pass, 0 fail. Clean
room (fresh copy of the repo, run twice): 134 pass both times, 71 files
before and after, no difference.

Decisions taken while building, each with its reason (in `DESIGN.md`):
- The write-timing test stays on `test.html?dev`; it isn't moved into
  the new UI, since the test page is kept. (`CLAUDE.md` updated.)
- No Google Fonts: the computer's own fonts, the list in Arial Narrow
  where installed. No outside dependency.
- "Stop after this patch" on the progress line, always visible, greyed
  unless writing.
- `?dev&fake`: the fake pedal from `tests/helpers/fake-pedal.js`, for
  checking the screens without hardware (localhost only).
- A Template plan needs both From and To (no blank meaning "everything").

**Checked in the built-in browser with `?dev&fake`** (made-up names in
banks 1-20, "Template" in 21-A to 22-D, the rest "It's GP-200"):
- Connect: the list fills in, "Ready.", Back up enabled. Before
  connecting, every button says "Connect the pedal first".
- Template 21-A to 26-D, empty only: "24 slots, 21-A to 26-D (16 empty, 8
  of your patches). Writes 16. Keeps 8: ...". Confirmation "Write Clean
  Start.prst to 16 slots between 21-A and 26-D? 8 kept." "After" shows
  the new name in italics.
- **Re-check, live:** after planning, the fake pedal got "New Song" in
  23-A. Write to range wrote nothing (fake pedal: 0 uploads), said
  "23-A "It's GP-200" is now "New Song" ... Nothing written", and the
  list and plan updated (15 to write). Pressed again: 15 written and
  verified, uploads only to those 15 slots, list re-read.
- Restore, 3 files from 64-C: "2 files go to 64-C to 64-D" plus "1 file
  doesn't fit after 64-D". From 19-D, with the fake pedal corrupting the
  upload to 20-A: "Restored 3 of 3: 2 verified, 1 NOT verified (20-A;
  marked in red, see Help)", 20-A outlined red with a cross, the list
  re-read (new names shown), "Download failed read-backs" enabled
  (`?dev`).
- Fixed on the way: empty slots now stay grey inside the blue backup
  range; the failed mark was hard to tell from the orange range (now a
  red outline and a cross); the result line and the timer disagreed by
  0.1 s (the timer is cleared at the end).
- Light and dark themes; a 624-px-wide pane gives 4 columns; Help;
  without `?dev` the log panel and pacing switch are hidden.
- **Fit:** with every name set to a 16-character name, the 8 columns need
  1,130 px (a window about 1,180 px wide). On Back up the footer ends
  about 810 px down: fits a maximized 1080p browser (about 950 px of
  page); a 1366 x 768 laptop will scroll a little. Not checked on the
  developer's screens yet.
- The fake pedal reads 256 slots in about 4 s (the real one about 0.3 s),
  so the re-read after a write is slower here than it will be on
  hardware.
- Raised **Q7** (cached files after a publish), see "Open questions".

## 2026-10-02: Status (start here next session)

**Known:**
- Branch `designed-ui` (pushed). Live site unchanged (`d263698`, the test
  page). Tag `test-page-proven` = that commit.
- Build steps 1 and 2 done (entries above). The designed UI works against
  the fake pedal; **nothing has touched real hardware yet**.
- Test page: `test.html`, not published (CI checkbox to publish it
  temporarily, available once the workflow is on `main`).
- Open question: **Q7** (cached files after a publish; fix proposed).

**Next: step 3, the developer's hardware checks.** Confirm this test plan
with the developer before any write:
1. Look: `npm run serve`, then `http://localhost:8000/` on this computer
   (the laptop needs the hosted site, so after the merge, or a clone).
   Does the list fit; is anything confusing.
2. Back up all 256 with the new UI; `compare-zips` against a fresh backup
   from the test page or the CLI: expect MATCH.
3. Restore round trip as in the phase 2 gate (shifted restore, compare,
   restore back, compare), with the new UI.
4. Template on scratch slots 64-A to 64-D (needs the developer's OK): back
   up 64-A to 64-D first; empty-only with a mix of empty and non-empty
   slots; then "Every slot"; then restore the backup. Expect the right
   slots written, all verified, and the list matching a fresh backup.
5. Decide Q7, then merge to `main` only with the developer's OK.

## 2026-10-02: Connect button made obvious

The developer saw "Connect the pedal first" but couldn't find a control
to connect: the button was a small grey outline "Connect" at the right
of the header. Now, while not connected, it's a solid orange "Connect to
pedal" (the screen's main action) and the greyed-out reason says "Press
"Connect to pedal" (top right) first"; once connected it becomes a quiet
"Reconnect". Help and the error messages use the same label. Checked in
the built-in browser (`?dev&fake`): orange before connecting, quiet
"Reconnect" after, Back up enabled. Suite 134 pass.

## 2026-10-02: Opening screen and bigger text

The developer found the Connect button and connected (fake pedal), then
asked for (1) an opening screen with one control, Connect, plus a short
summary of the app, and (2) bigger text: "very small"; a bit of
scrolling is acceptable for readability. Window-size behaviour was
working well. Both in `DESIGN.md`.

- **Welcome panel** (`#scr-connect`): shown on Back up / Restore /
  Template while not connected. One large "Connect to pedal" button,
  connect errors under it, port picker inside it. The header button is
  now a quiet "Reconnect", present only while connected (exception to
  "controls never appear or disappear", stated in `DESIGN.md`).
  Checked: the panel on load; after Connect, the Restore screen with the
  list; Reconnect shown.
- **Sizes:** were 14 px text, 13 px controls, 12 px list. Now 16 / 15 /
  14 px. The list size is computed from the window width so 8 columns of
  worst-case names (16 characters) always fit: a column measured 10.75
  font-sizes wide (129 px at 12 px, 137 px at 12.79 px).
  - First try overflowed by 13 px at a 624 px window: `100vw` includes the
    page's scrollbar (about 17 px). Allowed for it (+18 px, +2 spare).
  - Second check found 8 columns overflowing between 761 and 1,180 px
    (the 12 px floor can't fit 8 columns there): the switch to 4 columns
    moved from 760 px to 1,200 px.
  - Final, measured with every name set to a 16-character name: 1920 px:
    14 px, 8 columns; 1300: 13.4 px, 8; 1200: 12.2 px, 8; 1199: 14 px, 4;
    900: 14 px, 4; 600: 12 px, 4. Sideways scroll 0 at all of them.
  - Below about 610 px the list scrolls sideways (phones: not supported).

## 2026-10-02: Status (start here next session)

Supersedes the status entry above (adds the welcome screen, text sizes,
and the open publish question).

**Known:**
- Branch `designed-ui`, pushed, clean. The live site still has the test
  page (`d263698`, tag `test-page-proven`): **nothing published**.
  The developer expected the live site to change; it changes only when
  `designed-ui` is merged to `main`, which needs their OK.
- The designed UI is built: welcome panel with one Connect button until
  connected, Back up / Restore / Template / Help, text 16/15/14 px with
  the list sized to the window. Checked against the fake pedal only; the
  developer has looked at it on localhost ("it is working").
- `test.html`: the test page, unpublished (CI checkbox once on `main`).
- Open question **Q7** (cached files after a publish; fix proposed:
  `?v=<commit>` on the published copy's links).
- Local server: the desktop app's preview server (port 8000) can be
  stopped by the app. The developer can run their own:
  `python -m http.server 8001 --bind 127.0.0.1` in the repo folder, then
  `http://localhost:8001/`.

**Waiting on the developer (ask first thing):**
1. Publish order: Claude suggested hardware checks on localhost, then the
   Q7 fix, then merge to `main`. Alternative: publish now so the laptop
   can see it. Not decided.
2. Q7: OK to add the `?v=<commit>` stamp in CI?

**Then step 3, hardware checks** (plan in the previous status entry:
look; backup compare; restore round trip; Template on 64-A to 64-D with
the developer's OK and a backup of 64-A to 64-D first).

## 2026-10-02: Usability notes; a folder per publish (Q7)

The developer agreed to hardware checks before publishing, asked what Q7
means in practice (explained: a returning visitor within 10 minutes of a
publish can get a page that fails to start; in principle a quietly
mismatched pair; fix approved), and gave usability notes from the
localhost UI. Decisions in `DESIGN.md`. Built:

- **Back up first after connecting**, with From/To filled in as 1-A and
  64-D. They were empty boxes whose grey hint text ("1-A", "64-D") read
  as a greyed-out range; empty still means "all" (core unchanged). After
  a lost connection, back to the screen the user was on
  (`screenAfterConnect` in `src/core/screens.js`, Node-tested).
- **Home page** (`#home`, the title links to it): the welcome panel,
  with "Connected to the pedal" and links in place of the connect steps
  while connected (the developer chose this over "title goes to Back up
  when connected").
- **Reconnect removed.** The developer pointed out that a lost connection
  already brings back the welcome panel. One more case used it: the
  list's re-read failing after a write ("press Reconnect"). That case
  now drops the connection too and shows the panel, with the write's
  result and the reason under "Connect to pedal" (`dropConnection`).
  Only reviewed in the code: the fake pedal can't make that read throw.
- **Footer:** no credits (README and the source keep them; the copyright
  and GPL-3.0 notice stays); GP200 Studio links to gp200studio.com
  (checked: Kabir Tamari's GPL-3.0 editor, linking to
  `kabir0st/gp200-studio`; the `?fbclid=` tracking tag the developer's
  link carried was left off). The README's editor link too. Every link
  to another site opens in a new tab (also Help's README link).
- **Drawing of the pedal** on the welcome panel: an inline SVG
  placeholder (body, screen, 4 knobs, 4 footswitches with LEDs,
  expression pedal), beside the text, below it under 900 px. Not
  Valeton's photos (copyrighted, and could look official next to "not
  affiliated"); the developer will take photos of their own pedal later.
  Stock photos: possible, but check the licence covers this use.
- **Q7, a folder per publish.** Changed from the `?v=<commit>` proposal,
  told to the developer before building: with `?v=` the server ignores
  the tag, so an old cached page that lost part of its cache could still
  be served a new file. With `v/<commit>/src/`, an old page finds its own
  cached files or a 404, never a newer file, and only the 4 references in
  the 2 pages change (no import is rewritten). `tools/stamp-site.js`
  moves the folder, repoints the pages, and fails the publish unless
  every relative reference points into the folder at a file that exists;
  it prints how many it checked. CI runs it after the version stamp.

**Evidence:**
- Suite: 141 pass (7 new: `stampSite` on the real pages, 4 references
  and both pages; failing on a reference left outside the folder, a
  missing file, no `src/`, no pages, nothing to check, a bad stamp;
  outside links open a new tab; title links home, no Reconnect;
  `screenAfterConnect`). No `gp200-site-*` temp folders left.
- Dry run of CI's assemble step in the scratchpad (stamp `abc1234`):
  "code moved to v/abc1234/; 2 reference(s) in 1 page(s) point there, all
  present". Served it: all 15 files loaded from `/v/abc1234/`, none from
  elsewhere, version "abc1234 (dry run)"; the only 404 was `favicon.ico`
  (there is none; not new).
- Built-in browser, `?dev&fake`: from `#restore`, Connect went to
  `#backup` with 1-A / 64-D filled in, summary "All 256 slots ...",
  "Ready."; the title went to `#home` with the connected note and no
  screen link lit; light and dark, 700 px wide: no sideways scroll.

## 2026-10-02: "Not made by Valeton" moved; sessions named

- The developer asked whether "Not affiliated with Valeton" belongs in
  the footer (clean interface, not hiding it). Moved: the welcome page's
  first sentence now ends "An independent tool, not made by Valeton.",
  and Help ends with an "About" section (independent, GPL-3.0, not made,
  endorsed or supported by Valeton; the names only say which pedal it
  works with). The footer has no Valeton line. Test added (welcome and
  Help have it, the footer doesn't); it failed first on a line break in
  the Help text, then passed. Suite 142 pass. Checked in the browser.
- Sidebar: every session started with "start" was titled "Session
  start". The four were renamed from their transcripts (`Oct 2 · <topic>`)
  and this project's 8 sessions grouped as "GP-200 Patch Manager Web".
  `CLAUDE.md` start step 5: each session names itself. Old sessions kept
  (transcripts hold detail the journal doesn't); archive if crowded.

## 2026-10-02: Report a problem (Help)

The developer asked about contact/support and suggested GitHub issues,
maybe automated with the log. Agreed: GitHub issues; a fully automatic
issue needs the user's GitHub sign-in (a server), so the app does the
rest and the user posts. Built before the hardware checks so they test
it too (developer: the UX side is the untested part). Decisions in
`DESIGN.md` ("Report a problem").

- `src/core/report.js`: `issueText`/`issueUrl` (the filled-in link,
  shortened under 6,000 characters by cutting the last error), and
  `browserSummary`. `Logger.lastError`.
- Help: a "Report a problem" section (steps; what the log holds; public;
  in memory only, nothing stored or sent) with **Report a problem** and
  **Save log only**. About now points to it.
- `.github/ISSUE_TEMPLATE/problem.yml` + `config.yml` (blank issues on).
  Not checked by a YAML parser (none installed); GitHub uses the form only
  from `main`.

**Evidence:**
- Suite 147 pass (5 new). The length test was checked to bite: the
  20,000-character "é" error makes a 30,517-character link unshortened
  and 9,566 after the first cut, so the halving loop is what keeps it
  under the limit.
- Browser (`?dev&fake`, the two link clicks recorded instead of
  followed, so no file was saved and GitHub wasn't opened): one download
  (`gp200_web_..._.log`) and one new-tab link to `.../issues/new`, 641
  characters, title "Problem: ", body as designed; the message's
  fallback link is the same URL; log lines "Report a problem...", "Log
  saved: ...", "Issue link: 641 characters".
- **Bug found and fixed:** the browser line said "Not?A_Brand 24". The
  built-in browser lists only the decoy brand and "Chromium"; the code
  skipped both and fell back to the decoy. Now: real name, else
  Chromium, never the decoy (`browserSummary`, tested with Chrome, Edge,
  that case, and no brands). Re-checked: "Chromium 152 on Windows".

**To check in the hardware session:** press Report a problem in Chrome:
the GitHub tab opens filled in, the log drags in, the developer posts a
test issue (their Submit), and it's closed afterwards. After the merge:
the issue form shows on GitHub, and the app's link still opens the
filled-in blank issue (not the form chooser).

## 2026-10-02: Status (start here next session)

Supersedes the status entries above. The developer starts fresh on
2026-10-03 with the hardware checks.

**Known:**
- Branch `designed-ui`, pushed, clean. **Nothing published**: the live
  site is still the test page (`d263698`, tag `test-page-proven`). It
  changes only when `designed-ui` is merged to `main`, with the
  developer's OK.
- Decided and built today, all checked against the fake pedal only
  (entries "Usability notes", "Not made by Valeton", "Report a problem"):
  - welcome page = home (`#home`; the title links to it), with a
    placeholder drawing of the pedal (the developer's own photos later);
    "Connected" note there once connected; no header Reconnect;
  - after connecting: Back up, with 1-A to 64-D filled in; after a lost
    connection, back to the screen the user was on;
  - footer: copyright/GPL, GitHub, GP200 Studio (gp200studio.com),
    version; no credits, no Valeton line; outside links open a new tab;
    "not made by Valeton" on the welcome page and in Help's About;
  - Help: "Report a problem" (saves the log, opens a filled-in GitHub
    issue in a new tab) and "Save log only"; issue form in the repo.
  - Q7 fix: CI publishes the code in `v/<commit>/src/`
    (`tools/stamp-site.js`); dry run passed.
- Suite: 147 pass (`npm test`).
- Sessions are grouped in the sidebar ("GP-200 Patch Manager Web") and
  named `<Mon D> · <topic>` (`CLAUDE.md` start step 5).
- Local server: the desktop app's preview server can hold port 8000. The
  developer runs their own in the repo folder:
  `python -m http.server 8001 --bind 127.0.0.1`, then
  `http://localhost:8001/` in Chrome.

**Settled before leaving:** the Template screen may write to the pedal,
with the same confirmation in the app (developer, 2026-10-02;
`CLAUDE.md` project rules updated). Nothing else to ask before starting;
the developer asked for these next steps as the start-of-session
summary.

**Next: the hardware checks on localhost** (Chrome, this computer).
Session folder `C:\Users\dpark\Documents\GP-200-testing\2026-10-03_designed-ui\`;
point Chrome's downloads there for the session. Confirm the plan with
the developer before any write.
1. **Look and connect.** Welcome page, drawing, Connect; lands on Back up
   with 1-A to 64-D; the list fills in with the real names; the title
   goes to the welcome page with the "Connected" note. Anything
   confusing gets noted.
2. **Back up all 256** (new UI) -> compare with a fresh backup made the
   proven way (test page `test.html` on localhost, or the CLI):
   `node C:\Users\dpark\Documents\GP-200-Patch-Manager-Web\tools\compare-zips.js <proven>.zip <new-ui>.zip`.
   Expect MATCH. Also back up one slot and a range (file names
   `12A_Name.prst`, `gp200_12A_to_14D.zip`).
3. **Restore round trip** with the new UI, as in the phase 2 gate: backup
   A; restore A starting at 1-B; back up and compare with `--shift 1`;
   restore A at 1-A; back up and compare: both MATCH, every write
   verified. Check the preview (orange range, "After restore" view) and
   the progress line on the way.
4. **Unplug test:** unplug the USB cable while connected (not during a
   write): the welcome page comes back with the reason; plug in,
   Connect: back on the same screen.
5. **Template on 64-A to 64-D**: back up 64-A to
   64-D first; make a mix of empty and non-empty slots there; Template
   with "only empty" (the right slots written, the others kept), then
   "Every slot"; then restore the 64-A to 64-D backup and compare.
6. **Report a problem** in Chrome: the GitHub tab opens filled in (real
   browser name, version "dev"), the saved log drags in. The developer
   posts one test issue themselves; label/close it afterwards. Also
   **Save log only** (developer, 2026-10-03: test both): one log file
   saved, no GitHub tab.
7. Record results in this journal, then ask to purge the session folder.

**Then publishing** (with the developer's OK): merge `designed-ui` to
`main`. After the publish:
- Q7: the live page loads from `v/<commit>/` (check the page source or
  `curl -s https://donpark2000.github.io/GP-200-Patch-Manager-Web/ | grep v/`);
  then close Q7.
- GitHub shows the "Problem report" issue form, and the app's Report a
  problem link still opens the filled-in issue (not the template
  chooser).
- The laptop: look at the hosted site, one backup compare.

## 2026-10-03: Help: the editor may stay open; why use a template

Two Help changes from the developer before the hardware checks.
Decisions in `DESIGN.md`.

- **Valeton's editor open.** Help said to close Valeton's editor
  because "only one program can use the pedal at a time". That was an
  inference from older Windows MIDI drivers (one program per port),
  never tested with the GP-200. **Evidence against it:** the developer
  often left Valeton's desktop software open during their own testing,
  and the tests passed. The real risks: (1) both programs talking to
  the pedal at once (the pedal's replies reach every program with the
  port open; our checks would most likely catch it as a failed read or
  an unverified write); (2) the editor showing patches loaded before a
  restore and saving an old copy over a restored one (not checked
  whether the editor re-reads on its own). New text: the welcome page
  and Quick start say it can stay open but not be used while this app
  reads or writes, and to reload its patches after a restore; "Pedal
  not found" keeps "close it" as a step ("on some computers only one
  program can use the pedal's connection at a time").
  **To check in today's hardware session:** keep the editor open
  throughout; after the restore, does it show the new patches or the
  old ones?
- **Templates: why before how.** The developer wanted Help to sell the
  idea, from their own experience: patches that each work differently
  are hard to use live; shared standards (preferred wah, noise gate and
  its place in the chain, effects loop send/return placement, CTRL 1 on
  the distortion and CTRL 2 on the modulation) help, and different
  banks can have different templates (clean, metal). Help's Templates
  section now starts with that, then "How it works" (an `h3`, styled in
  `app.css`) with the use cases. The Template screen's intro line names
  the same standards.

**Evidence:** suite 149 pass (2 new in `site.test.js`: editor wording
in the welcome page, Quick start and troubleshooting, and no "only one
program can use the pedal at a time"; the Templates section has the
why before "How it works"). Both new tests failed against the previous
`index.html`. Help looked at in the built-in browser.

## 2026-10-05: Final localhost look; pedal drawing; Help wording

The developer ran the designed UI on localhost before publishing, mainly
for the interface ("very confident in the pedal control"). Claude had
pointed out first that no hardware run of the designed UI is recorded
(the last real compares are the test page's and the live site's, Oct
1-2); the developer chose a localhost check rather than a full repeat
of the 2026-10-02 plan. Their verdict: "Almost perfect", two changes.

- **Help, Templates:** the CTRL example now reads "what the switches do
  (for example, you could assign CTRL 1 to the distortion module and
  CTRL 2 to the modulation module, and choose the initial state of each
  as "on" or "off")" (developer's wording, typo and spacing fixed).
- **Pedal drawing** (`src/ui/pedal.svg`) replaces the placeholder on the
  welcome page. Drawn by hand as SVG from the developer's photo
  (`Downloads\GP-200.JPG`, taken at an angle), not a filtered photo: no
  image tools are installed, and the developer asked for "a drawing
  instead of a bad photo". Photo positions were mapped onto a
  straightened outline (inverse bilinear from the body's four corners),
  then adjusted by eye. Only the pedal; no Valeton name or logo, and no
  "X" after GP-200 (the app isn't Valeton's). Developer's correction:
  the footswitches are equally spaced and the expression pedal's top is
  about as wide as that spacing; the angle had squeezed both. Now 124
  apart, pedal stretched to match (`matrix(1.326 ...)`, lines kept at
  their width with `non-scaling-stroke`).
  An `<img>` under `src/`, so the publish stamp moves it with the code.

**Evidence:** suite 150 pass. New test in `site.test.js`: the welcome
page shows the drawing with alt text, from under `src/`; the file has
the expected `viewBox`, no "Valeton", and no outside references. It
failed on a broken `viewBox` and on "VALETON" put into the drawing. The
stamp test failed as it should when the drawing added a fifth reference
(4 expected); it now expects 5 and checks the drawing's new path.
Looked at in the built-in browser at 1,300 px, dark theme.

## 2026-10-05: Watermark tried and left out

The developer suggested the pedal drawing as a faint, angled watermark
behind the other screens. Tried on localhost, three versions:

1. The colour drawing, grey (`grayscale`), 7% then 12%, turned 30 then
   20 degrees, fixed behind the page. Light theme: visible. Dark theme:
   "a very light grey box, no details" (developer), even inverted: the
   drawing is mostly dark blue, so in grey it has little contrast.
2. Fixed below the headers (top 210 px): the list starts at a different
   height on each screen (Back up 193 px, Restore 234, Template 288 at
   1,300 px), so it ran into the Template controls; and the blue "will
   be saved" cells cover the whole Back up list, hiding anything behind.
3. **Outlines only** (`pedal-outline.svg`, turned 20 degrees in the file),
   used as a CSS `mask` painted with `var(--fg)` at 16%, as `.list::after`
   (absolutely placed, so not a grid item): exactly the list's area, over
   the cells, light lines in the dark theme. Developer: "Much better".

**Decision (developer):** leave it out for now; the colour drawing stays
on the welcome page only. Nothing of it is committed. To bring it back,
version 3 is the one to rebuild.

## 2026-10-05: Published: the designed UI is live

- PR [#4](https://github.com/donpark2000/GP-200-Patch-Manager-Web/pull/4)
  (`designed-ui` into `main`). Claude's `gh pr merge` was refused by the
  session's permission check ("merge without review"); the developer
  merged it. Merge commit `1ae5165`; CI run 37381666205: tests passed,
  deployed (42 s).
- **Q7 closed:** the live page loads `v/1ae5165/src/ui/app.css`,
  `app.js` and `pedal.svg`; `test.html` is 404 (not published, as
  intended).
- **Developer's check on the live site:** Report a problem opened the
  filled-in GitHub new-issue page and the log downloaded. Still to look
  at: GitHub's own "New issue" page offering the "Problem report" form;
  the laptop.

## 2026-10-05: Dragging across the list picks a range

From the developer's test on the live site: dragging the mouse across the
patch list highlighted the patches it passed, but From/To didn't change;
and the same highlight showed on Back up and Template, "which makes no
sense". **Cause:** the browser's own text selection, not the app's range.
All screens share one list element, so the highlight stayed when the
screen changed. The app's ranges were already separate per screen
(`from`/`to` vs `tfrom`/`tto`).

**Fix** (decisions in `DESIGN.md`, "Slots are chosen as ranges"):
- The list can't be text-selected (`user-select: none`).
- A drag sets From/To on Back up and Template, live as the pointer moves,
  either direction (`dragRange` in `src/core/screens.js`). A press and
  release on one patch stays a click; the click logic moved to
  `clickRange` (same behaviour as before). On Restore a drag does nothing.
  Logged: "Range dragged on backup: 2-A to 11-A".
- Help: "Choosing slots" after Quick start (developer's suggestion:
  they found the drag by accident because it felt natural).

**Evidence:** suite 154 pass (4 new: `clickRange`, `dragRange`, the CSS
rule, the Help section). Each of the first three failed alone when its
code was broken (drag ends unordered, click ends unordered, the CSS rule
removed). In the built-in browser with `?dev&fake`, real mouse drags:
2-A to 11-A downwards and upwards (37 slots marked, no text selection),
a click after a drag starts a new range (6-B), a second click above it
gives 2-A to 6-B; Template then shows its own empty boxes, nothing marked.
One flaw found and fixed there: a drag that reproduced the range already
in the boxes wasn't counted as a drag (not logged, and releasing on the
start patch would have acted as a click).

## 2026-10-05: Range highlight: brighter, the same on Back up and Template

Published `426cd26` (PR [#6](https://github.com/donpark2000/GP-200-Patch-Manager-Web/pull/6),
merged by the developer; CI 37386926817 passed, 48 s; live page loads
`v/426cd26/`). The developer's check of it: Help good, Back up's range
works "although the selected range is hard to see"; on Template,
choosing works by mouse and typing "but there is no highlighting at
all"; asked for the same highlighting on both.

**Cause:** the range used the pale `--save-soft` tint (light `#d6eaf1`,
dark `#173440`, little contrast with the page). Template, until a
`.prst` was chosen, marked its range only with a 1 px outline in the
divider colour (`.kept`), practically invisible; with a file, only the
slots to write were coloured.

**Change** (decisions in `DESIGN.md`):
- New list tokens `--sel-fill` (light `#a8d5ea`, dark `#1d5a74`) and
  `--over-fill` (light `#fbc49f`, dark `#7a3d1c`); range ends outlined
  1.5 px; the slot labels in a range take the text colour. Panels and
  banners keep the `-soft` tints. Restore's orange is brighter too.
- Template marks its range like Back up (`sel`, blue); once there is a
  plan, the slots it writes are `over` (orange), kept ones stay blue
  (`templateMarks` in `src/core/screens.js`). `.kept` removed.
- Help's "Choosing slots": blue is your range, orange is what will be
  overwritten.

**Evidence:** suite 155 pass (1 new: `templateMarks`; it failed when the
helper was made to mark nothing without a plan, the old behaviour). In
the built-in browser with `?dev&fake`: Back up 2-A to 11-A clearly blue
in the dark theme; Template 20-A to 24-D: 20 blue with no file; with a
`.prst` loaded, 8 empty slots orange and 12 kept blue (light theme).
Merge permission: the developer chose to allow `Bash(gh pr merge:*)` in
`.claude/settings.local.json`; Claude's attempt to add it was refused as
self-modification, so the developer adds it by hand.

## 2026-10-05: Status (start here next session)

Supersedes the status entries above.

**Known:**
- **The designed UI is live**: https://donpark2000.github.io/GP-200-Patch-Manager-Web/,
  `a1fbfb3` (PR [#7](https://github.com/donpark2000/GP-200-Patch-Manager-Web/pull/7),
  CI 37388078223 passed, page loads `v/a1fbfb3/`). Published today in
  three steps: #4 (designed UI), #6 (drag to pick a range, Help "Choosing
  slots"), #7 (brighter range, same on Back up and Template). `main` and
  `designed-ui` hold the same code.
- Checked by the developer on localhost (UX, real pedal) and on the live
  site: Help, Report a problem (GitHub issue page and log download), Back
  up range selection. Pedal control itself wasn't re-run end to end with
  the new UI (the developer is confident in it; the core is the proven
  one).
- Pedal drawing on the welcome page; the watermark was tried and left
  out (entry "Watermark tried and left out").
- No open questions (Q7 closed today).
- Suite: 155 pass (`npm test`).
- Merges: the session's permission check refuses `gh pr merge` in auto
  mode. The developer will add `Bash(gh pr merge:*)` to
  `.claude/settings.local.json` (git-ignored) themselves; until then they
  merge. Claude merges only when asked in chat.
- Local server: the developer's own on 8001 (`python -m http.server 8001
  --bind 127.0.0.1` in the repo folder); Claude's preview uses 8000.

**Not yet checked on the live site:**
1. The new range colours (#7), both themes; Template's blue range before
   a file is chosen, orange/blue once one is.
2. GitHub's own "New issue" page offers the "Problem report" form.
3. The laptop: look at the site, one backup compare.

**Next:** those checks, then anything the developer wants next. The CLI
speed-up backport (journal 2026-10-02) is not wanted for now (developer,
2026-10-05).

**Update, same day:** the developer checked #7 on the live site (both
changes good) and ran backups and writes from it: both work. Before
sharing the site with the GP-200 Facebook group, Claude's suggestions
are in the next entry.
Session folder `GP-200-testing\2026-10-05_designed-ui\` is empty: OK to
purge (ask).

## 2026-10-05: Before sharing the site: tested-with statement, backup reminder

The developer plans to share the site with the GP-200 Facebook group,
saying it was tested only with their pedal and that every write should
follow a backup. Claude suggested five things; the developer agreed to
all, and added: say it was tested on firmware 1.8.0, other Valeton
pedals untested, "use at your own risk, but please let me know if you try
it and it works".

**Finding: the app can't read the firmware or the model.** Claude had
proposed logging the firmware from the identity reply. GP200 Studio's
source (facts only, read on GitHub 2026-10-05): its
`parseIdentityResponse` notes that the reply's bytes 22 and 26 read "1.2"
whatever the firmware (probably a protocol version) and that the
firmware isn't sent in the identity reply; its own firmware check
(`sub=0x0A`) only checks that a reply arrived. Its `deviceModel.ts` says
the GP-200, R, X, JR and LT write the same 1224-byte `.prst` and speak
the same SysEx (the LT has 4 CTRL footswitches instead of 8), and that
the model isn't auto-detected: no capture from an LT shows its
`deviceType` byte (byte 18; 0x04 in its GP-200 capture). Its tested
firmware list is `['1.8']`. So the model and firmware are stated, not
detected, and a block on other models isn't possible (nor wanted:
warn, don't block).

**Done:**
1. README: "Status: test build" replaced by the tested-with statement
   (GP-200, firmware 1.8.0; others at own risk; back up first; please
   report how it went), the screens (Template, choosing slots), "nothing
   is sent anywhere", the IR/NAM note, `test.html` described as not
   published, `?dev&fake`.
2. Welcome page note and Help "Which pedals and firmware?": the same
   statement; a "tell us it worked" link opens a prefilled public issue
   ("Works on: ", headings for model and firmware, what was tried,
   anything wrong).
3. The identity reply is logged whole on connect (`device.js`), so a
   report from another model shows what its pedal answered.
4. Test issue #5 closed with a note.
5. Restore and Template confirmations end with "If you haven't already,
   back up these slots first (Back up screen)." (`BACKUP_FIRST`).
Also: the problem report (app link and the repo's issue form) has a
"Pedal model and firmware" heading.

**Evidence:** suite 156 pass. New or changed tests: the identity-reply
log line (failed against the old line), both confirmation texts (failed
until updated to the reminder), the report's model/firmware heading, the
welcome/Help statement and the works-on link (its URL decoded: GitHub's
new-issue page, title "Works on: ", body starting with the model and
firmware heading). Looked at in the built-in browser: welcome note and
Help text as intended, link opens a new tab, no console errors.

**Model wording (developer, 2026-10-05):** the developer's pedal is a
GP-200X (the red "X" in the photo the drawing came from). Kept as
"GP-200" in the tested-with text: the X is a cosmetic hardware change
plus more factory patches, and Valeton doesn't distinguish it for
manuals, firmware or desktop software.

## 2026-10-05: Published #8; "keep this tab in front" dropped

- PR [#8](https://github.com/donpark2000/GP-200-Patch-Manager-Web/pull/8)
  merged by Claude (`gh pr merge 8 --merge`) at the developer's request,
  after they added `Bash(gh pr merge:*)` to `.claude/settings.local.json`
  (git-ignored): merge `1df09c8`, CI 37391478008 passed (41 s), live page
  loads `v/1df09c8/` and shows the tested-with line. Pushing the branch
  failed three times with GitHub's "Internal Server Error" around
  23:58 UTC while the API (merge, PR view) worked; the GP-200X journal note
  stayed local until pushes worked again.
- **Developer:** Help doesn't need "Keep this tab in front while writing";
  hidden tabs were tested with no slowdown or issues, and at about 0.11 s
  per patch it no longer matters (it did at over 2 s per patch). Evidence
  on record: T1 (Resolved), two full restores hidden almost throughout,
  27.8 s and 27.4 s, 511 of 511 verified, both compares MATCH.
  Removed: the Help line and, by the same reasoning, the orange banner
  shown after a write if the tab had been hidden ("Keep this tab in front
  until writing finishes"). Kept: the log lines (page hidden/visible, a
  warning mid-write) and the slow-write log note, for support; T1 didn't
  cover a laptop on battery. The test page (`test.html`, not published)
  is unchanged.

**Evidence:** suite 157 pass; the new test (no "in front" text, no
banner element or code, the log line still there) failed against the
previous `index.html`/`app.js`.

## 2026-10-05: Status (start here next session)

Supersedes the status entries above.

**Known:**
- **Live and ready to share**: https://donpark2000.github.io/GP-200-Patch-Manager-Web/,
  PR [#9](https://github.com/donpark2000/GP-200-Patch-Manager-Web/pull/9)
  (merge `ad401aa`). Published today: #4 designed UI, #6 drag to pick a
  range, #7 brighter range on Back up and Template, #8 tested-with
  statement (GP-200, firmware 1.8.0; others at own risk), backup reminder,
  identity reply logged, README refresh, #9 no "keep this tab in front".
- The developer checked the live site: backups and writes work, Help,
  Report a problem, range selection and colours.
- The developer is about to share the site with the GP-200 Facebook
  group, saying it was tested only with their pedal (a GP-200X; the text
  says GP-200, see "Model wording") and that writes should follow a
  backup.
- No open questions. Suite 157 pass (`npm test`).
- Merges: Claude may run `gh pr merge` (rule in the developer's
  `.claude/settings.local.json`), only when the developer asks.
- Not wanted for now: the CLI speed-up backport; the watermark.

**Next:**
1. Watch for issues from the group: "Problem:" reports and "Works on:"
   reports. Note each model/firmware that works (with its identity reply
   from the log) in this journal; a GP-200LT/JR identity reply would show
   whether the models can be told apart (byte 18).
2. Still unchecked: GitHub's own "New issue" page offering the "Problem
   report" form; the laptop.
3. Purge `GP-200-testing\2026-10-05_designed-ui\` (empty) once the
   developer says OK.

**Plan agreed for the next session (developer, 2026-10-06): lessons learned.**
The site is live (`ad401aa`), no problems reported yet. Start fresh, then:
1. **`LESSONS.md` in this repo**, covering the CLI and the web work in one
   document, linked from the README's "For contributors". One to two
   pages: the story in one paragraph (writes seemed flaky, then reads,
   then parameter tuning and retry protocols, until the finding that a few
   pedal-managed bytes change and don't matter); the lessons, each with
   its evidence and a pointer to the journal or the CLI's
   `PROTOCOL_NOTES.md`; and "if you start again tomorrow", a short
   checklist. Candidate lessons (check each against the records before
   writing it): classify a difference before fighting it; re-read before
   deciding a write failed; define damage by what affects playing and
   check it in Valeton's editor; check the end state after the whole
   operation; measure worries first (hidden tabs); set pass criteria
   before tuning; build the fake device from real captures. Read the
   whole journal and the CLI's `PROTOCOL_NOTES.md` first.
2. Publish it (PR to `main`; Claude merges when asked).
3. **CLI README** (`C:\Users\dpark\Documents\GP-200-Patch-Manager`,
   commits straight to `main` as usual; each push rebuilds its "Latest
   build" exes, harmless): (a) point to the web version, site and repo;
   (b) link `LESSONS.md`; (c) say the lessons made the web version much
   faster (full restore about 30 s vs about 8 min), not back-ported;
   recommend the web version unless a command line is needed (e.g. a
   wrapper script). Also: RigSheet credited for the upload addressing but
   not recommended as a tool, as in the web repo (developer agreed).
4. Propose "classify differences before fighting them" (and any other
   generalizable lesson) as an addition to the standards skill.
**Purged** `GP-200-testing\2026-10-05_designed-ui\` (0 items) to the
Recycle Bin (developer's OK, 2026-10-06). `GP-200-testing\` is now empty.

## 2026-10-06: LESSONS.md drafted (step 1 of the plan)

`LESSONS.md` (new), linked from the README's "For contributors": the
story in one paragraph, nine lessons each with its evidence and a pointer
to this journal or the CLI's `PROTOCOL_NOTES.md` (CLI at `9a6cc68`), and
an "if you start again tomorrow" checklist. Written after reading this
whole journal and the CLI's notes. Each candidate lesson in the plan was
checked against those records; all seven held, and two were added:
"re-read before deciding a write failed" was widened to "suspect your own
side" (the CLI's noise came from the computer's MIDI path; the browser
never showed it), and "another tool's clean result is evidence only if it
checks" (GP200 Studio, CLI findings 14-15). Wording fixed on the way, so
the text claims no more than the records do: the golden fixtures "pin
down" the strip/decode details (the journal doesn't record them catching
a bug); the CLI's settle sweep went up to 1.3 s; the wake lock isn't
listed among the hidden-tab measures that were removed (it stays).
Waiting for the developer to read it before the PR to `main`.

## 2026-10-06: LESSONS.md published; CLI README updated (steps 2-3)

- The developer read `LESSONS.md` and liked it. PR
  [#10](https://github.com/donpark2000/GP-200-Patch-Manager-Web/pull/10)
  merged by Claude at the developer's request once CI passed (merge
  `ff618e7`). No app code changed. The developer noted that many of the
  lessons apply to software work in general, but doesn't want to write
  that up as a book now; step 4 (proposals for the standards skill) is
  the small version of that.
- **CLI README** (`GP-200-Patch-Manager`, `02c7231`, straight to `main`):
  a paragraph after the intro recommends the web version (site and
  source), says it restores all 256 slots in about 30 s against about
  8 min, from lessons not back-ported (link to `LESSONS.md`), and says to
  use the CLI when a command line is needed (e.g. backups from a script).
  "Download" now starts "If you need the command line". "Why this exists"
  names GP200 Studio (gp200studio.com, plus its source) as the editor and
  no longer recommends RigSheet; RigSheet's credit for the upload
  addressing stays under "Protocol notes". Links checked (HTTP 200). CLI
  suite: 27 of 27 pass under `py -3.12` (plain `python` on this computer
  has no `mido`). The push rebuilds the CLI's "Latest build" exes, as
  expected.
- Not changed, noticed: the CLI README's "Status" and "Roadmap" still say
  the flash upload hasn't been re-confirmed on hardware since the
  addressing fix. Left for the developer to decide.

**Update, same day: CLI status brought up to date** (developer's OK and
review; CLI `c3fe41f`). The README's "Status" now says the flash upload
is confirmed on real hardware since the addressing fix, with the
evidence (upload round trip, three 20-cycle soak runs with no write lost,
the 48-slot apply-template run; the web version sends the same upload
bytes and its ten full-pedal restores with before/after compares
matched). "Roadmap" drops "re-confirm the flash path" and says the speed
backport isn't planned ("ask in an issue"). The same correction in
`gp200.py`'s STATUS comment. Checked first: `soak` writes with the flash
upload (`write_slot`). CLI suite 27 of 27 (`py -3.12`).

## 2026-10-06: Standards skill rewritten; new repo `ai-dev-practices` (step 4)

- **Skill rewrite** (developer's idea, after five additions were
  proposed): the whole `software-project-standards` skill in one compact
  format (rule, reason, at most one line of evidence), repeats merged,
  2,157 -> 1,658 words, 220 -> 183 lines, with the new points. New:
  section 4 "When a result surprises you" (classify a difference; check
  whether it matters; suspect the check; goal and pass criteria first;
  measure a worry; plus two moved rules, "trust running the real thing"
  and "check every path to a symptom"); section 2 "fakes and expected
  outputs from the real thing"; section 8 on lessons, with the
  developer's meta rule: log lessons in each project's notes at once,
  review at checkpoints, and prune the skill freely, since the notes keep
  the record and a lesson that matters comes back. The developer read the
  draft and the old-to-new mapping and approved it.
- Length was weighed first: the whole skill loads every time it's used,
  and many rules dilute each one; about 3,000 tokens was judged fine.
- **New private repo**
  [`donpark2000/ai-dev-practices`](https://github.com/donpark2000/ai-dev-practices)
  (`C:\Users\dpark\Documents\ai-dev-practices`): the skill's source
  (first commit the 2026-10-01 version, second the rewrite, so the rewrite
  is a diff), `templates/CLAUDE.md` (this project's start routine,
  standards and files table, with placeholders), a README (how lessons
  arrive, how to rebuild and upload the zip) and a short `CLAUDE.md`.
  Private on Claude's recommendation (private -> public is easy, the
  reverse doesn't take back copies); the developer may make it public
  once the content settles. The temporary `Documents\Skills` folder
  (draft, zip, backup) was sent to the Recycle Bin; the repo replaces it.
- **Not yet done:** the developer uploads
  `ai-dev-practices\software-project-standards.zip` (git-ignored, built
  with the README's command; holds `software-project-standards/SKILL.md`)
  in the skills settings, replacing the old skill.

## 2026-10-06: Status (start here next session)

Supersedes the status entries above.

**Known:**
- Site live and unchanged since #9 (`ad401aa` code; `main` now
  `ff618e7` with `LESSONS.md`). No problem reports from the GP-200 group
  yet (only the developer's closed test issue #5).
- `LESSONS.md` published; CLI README points to the web version and
  `LESSONS.md`, and its Status/Roadmap and `gp200.py`'s STATUS comment
  say the flash upload is confirmed (CLI `02c7231`, `c3fe41f`).
- The standards skill's source is in `ai-dev-practices` (above).
- No open questions. Suite 157 pass.

**Next:**
1. The developer uploads the rewritten skill (zip above); the next
   session that loads it uses the new version.
2. Watch for "Problem:" and "Works on:" issues from the group; record
   each model/firmware that works, with its identity reply.
3. Still unchecked: GitHub's "New issue" page offering the "Problem
   report" form; the laptop.

## 2026-10-10: Usage stats with GoatCounter (built, not yet published)

**Developer:** add usage stats like Web-Games: an anonymous GoatCounter
counter, public dashboard, "Stats" in the footer; site code
`donpark-gp200` (set up, "Dashboard viewable by: Anyone"; checked: the
dashboard answers 200 without a login). Same approach as Web-Games: our
own few lines send the counts, only the live site counts, each count in
the debug log. Claude first proposed 14 events (backup kinds, failures,
Help, Report, Save log); the developer cut it to **a landing per screen
and one action per screen**: "I'm mostly interested in just seeing what
is used rather than debug info."

**Built** (DESIGN.md "Stats"): `src/core/stats.js` (no DOM; from
Web-Games' file: live host only, also not with `?dev`; landings as page
paths with the screen after `#`, so the dashboard's link opens that
screen; the four actions as a fixed list, anything else refused) and
`src/ui/stats.js` (`makeStats(log, {dev})`: `landing(screen)`,
`action(name)`, an image request each, logged as "Stats: counted ...",
"Stats: not counted (<why>): ...", or "count not sent (blocked or
offline)"). `app.js`: `show()` counts the screen actually shown when it
changes (a pedal screen before connecting shows the welcome panel, so
home); `connect` after connecting, `backup` when a file is saved,
`restore`/`template` in `runWrite` when at least one patch was written.
`SCREENS` moved to `src/core/screens.js` so the app and the stats share
it. Footer "GitHub project · Stats"; Help's "About" says what is counted
and links the stats. **Corrected two claims the counter made untrue:**
Help said the app "stores nothing and sends nothing anywhere" (about the
log; now "never sends it anywhere") and the README said "nothing is sent
anywhere" (now says what is counted). CLAUDE.md project rule: nothing
loaded from other sites; the one thing sent is the counts.

**Tests:** `npm test` 165 of 165 (157 before). New `tests/stats.test.js`
(8): live host only (localhost, 127.0.0.1, a file, a look-alike host,
webdriver, `?dev`: not), landing paths (index.html is its folder, an
unknown screen refused), the four actions (others refused), the referrer,
both count addresses, bad counts refused, footer and Help link the
dashboard in a new tab and Help no longer says "sends nothing", and
`app.js` counts landings in `show()` and each action once (the test page
has no counter). **Shown to fail**, one at a time: counting under `?dev`,
home as `#home`, the backup count removed, the landing count removed,
the footer without Stats, Help's old "sends nothing"; each reported by
its check; restored.

**Checked in the built-in browser** (localhost:8000, `?dev&fake`):
landings for home, backup (after connect), help, backup, restore,
template; actions `connect`, `backup` (1-A to 1-B saved), `restore`
(`skeleton.prst` to 64-D on the fake pedal), `template` (64-C to 64-D,
every slot); a restore cancelled at the confirmation counted nothing.
All logged "not counted (?dev)". Without `?dev`: no request to
goatcounter.com, no console errors (`navigator.webdriver` false in this
pane). Footer one line (38 px) at 1280 px, two lines at 480 px, no
sideways scroll. Server stopped.

**Not yet:** publishing, then a count from the live site on the
dashboard (Web-Games' lesson: GoatCounter drops a trailing slash, so
home shows as `/GP-200-Patch-Manager-Web`; still to see whether it
keeps the `#screen` part of a landing).

## 2026-10-10: Stats published (#11)

**Published** (developer: "Yes, publish it", then "Go ahead and merge and
publish. You have been given that authority" after the merge was first
held back for the developer's own hand): PR #11's tests passed, merged as
`58c0117`; live about 40 s later (the page loads from `v/58c0117/`, and
the served `stats.js` has `donpark-gp200`). **Checked on the live site**
(built-in browser, `navigator.webdriver` false, so it counts): the
footer reads "GitHub project · Stats"; the home page and Help sent
`/GP-200-Patch-Manager-Web/` and `/GP-200-Patch-Manager-Web/#help`
to `donpark-gp200.goatcounter.com/count` (655 ms and 324 ms, from the
page's resource timing; the pane's network list didn't show image
requests). The pane reports its screen as 0 x 0 (`s=0,0,1`), as on
Web-Games. So the `#` reaches GoatCounter in the request.

**Not yet seen on the dashboard:** the public view says it "is updated
once an hour", and showed 0 visits right after. Still to check there:
the two landings, and whether the `#help` part is kept (if GoatCounter
drops it, all landings would show as the home page: then switch
landings to events, `open-<screen>`). Actions can't be checked on the
live site without a pedal; they were checked on localhost with the fake
pedal. These two visits of Claude's are in the counts.

**Dashboard confirmed** (developer, 2026-10-10: "It is working"): the
dashboard shows the visits to the home page and to Help as separate
pages, so GoatCounter keeps the `#screen` part; no switch to events
needed. The actions weren't checked live (they need the pedal
connected); they show up the first time anyone connects.

## 2026-10-10: Status (start here next session)

Supersedes the status entries above.

**Known:**
- Site live at `58c0117` (#11): the designed UI plus anonymous usage
  stats (DESIGN.md "Stats"; dashboard https://donpark-gp200.goatcounter.com/,
  public, updates hourly). Landings confirmed on the dashboard; actions
  checked only on localhost with the fake pedal.
- The developer's own use of the live site counts too, unless the address
  has `?dev`.
- `ai-dev-practices` now matches the installed skill (`94b70a9`: the two
  measurement lessons from Web-Games, uploaded 2026-10-08 but not
  committed then). The "commit skill changes there" memory now exists in
  the Web-Games project too.
- No open questions. Suite 165 pass. No problem reports from the group.
  (Added 2026-11-20: Q8, GP-50 effect codes, raised and closed the same
  day; see the two GP-50 entries below.)

**Next:**
1. The first time the pedal is connected on the live site (without
   `?dev`), check the dashboard shows `connect` (and `backup` etc. as used).
2. Watch for "Problem:" and "Works on:" issues and the stats; record each
   model/firmware that works, with its identity reply.
3. Still unchecked: GitHub's "New issue" page offering the "Problem
   report" form; the laptop.

## 2026-11-20: GP-50 .prst files: same effect codes, different file

**Question** (developer): can a GP-50 preset work on a GP-200 (or the
other way round) if it only uses effects both pedals have? That depends
on whether a preset names its effects or numbers them, and whether the
numbers agree.

**Evidence:** one GP-50 preset the developer downloaded,
`Downloads\55-CGRocksYT1.prst` (552 bytes, someone else's preset, not
copied into the repo). Decoded with a scratchpad script and looked up in
`Documents\GP-200\gp200_catalog.csv`.

**The file layout is completely different from the GP-200's:**

| | GP-200 | GP-50 |
|---|---|---|
| Size | 1224 bytes, fixed offsets | 552 bytes |
| Start | `TSRP` | `GP-50` |
| Structure | fixed blocks | records of u16 tag, u16 length, value |
| Modules | 11, 15 float settings each | 10, 8 float settings each |
| Checksum | sum at 0x4C6 | none found |

GP-50 layout as read: name at 0x19 (16 bytes); record `0x00FF` (0x1 = 1,
0x2 = "GP50"); record `0x0000` (0x1001 = 10, 0x1002 = 8: perhaps module
count and settings per module); record `0x0001` with patch-wide values
0x2001-0x200A (0x2002 = 120, maybe tempo); record `0x0002` with the
effects: 0x3001 = 0x138 (one bit per module; bits 3, 4, 5, 8 set),
0x3002 = order `0 2 9 3 4 5 6 7 8 1`, 0x3003 = 10 u32 effect codes,
0x3004 = 10 x 8 float32 settings; record `0x0003` (10 bytes, unknown).

**The effect codes are numbers, and they are the GP-200's numbers.** All
10 are in the GP-200 catalog, and the stored settings fit each effect's
GP-200 controls (count, ranges, often exactly the defaults):

| Module | Code | GP-200 effect | Stored settings |
|---|---|---|---|
| 0 | 0x0000001B | NR Gate 1 | 50 |
| 1 | 0x00000001 | PRE COMP4 | 20, 40, 90, 10 (4 controls) |
| 2 | 0x03000000 | DST Green OD | 40, 70, 50 (the GP-200 defaults) |
| 3 | 0x0800007B | AMP AC Pre 2 | 50, 70, 60, 50, 50, 50 (6 controls) |
| 4 | 0x0A000019 | CAB SUP Star | 50, then 0, 0 (see below) |
| 5 | 0x01000036 | EQ Guitar EQ 2 | 0, 10, 20, 15, 10 (±50 bands), 50 |
| 6 | 0x04000000 | MOD A-Chorus | 50, 0.5 (range 0.1-10), 50 |
| 7 | 0x0B000000 | DLY Pure | 20, 500 (time), 30 |
| 8 | 0x0C000002 | RVB Church | 20, 50, 50 |
| 9 | 0x0F000000 | SnapTone 1 | 50 x 5 |

The modules that are on (amp, cab, EQ, reverb) make a plausible acoustic
patch, which also fits the codes meaning the same effects.

**What it proves and doesn't:**
- A file can't be swapped as is: the app would reject a GP-50 file, and
  the pedals' layouts don't line up. A converter is possible: copy each
  code and its settings into the matching GP-200 module, then set order
  and on/off.
- The same code can have different controls. SUP Star on the GP-200 has
  Volume, Low Cut (19-2000) and High Cut (2000-20001); the GP-50 file
  stores 0 for both cuts, outside the GP-200 ranges. A converter would
  have to fill GP-200 defaults for controls the GP-50 doesn't store, not
  copy blindly.
- One file, 10 effects: it doesn't prove the whole code list matches (Q8).
- The order and on/off fields are a reading, not confirmed: the order
  puts the compressor (module 1) last, which is odd.

No code changed; no converter planned.

## 2026-11-20: GP-50: open-source projects; protocol and effect list

**Why:** the developer is thinking of buying a GP-50 as a backup and asked
whether it talks the same protocol, and whether open-source projects for it
could tell us. Exploring feasibility only; nothing is planned.

**Sources** (read only, cloned into Claude's scratchpad, nothing run or
copied into the repo):
- [drewmerc302/valeton-gp50](https://github.com/drewmerc302/valeton-gp50)
  at `47b2b58` (MIT): browser editor for the GP-50 and GP-5 over Web MIDI.
  Its notes `re/DEVICE_READ.md` and `re/DEVICE_WRITE.md` record reads and
  writes tested on a real GP-50 (the author has since sold the pedal).
- [grzmol/VLTN-Tone-Studio](https://github.com/grzmol/VLTN-Tone-Studio)
  at `1eb3fac` (GPL-3.0): desktop editor for the GP-5/50/150/180 and the
  GP-200 family. GPL: read it for facts only; copying its code would put
  its licence on ours.

**The GP-50 connection (from drewmerc302's notes):**
- Web MIDI works: `requestMIDIAccess({sysex:true})`, the pedal appears as
  an input and an output, and Chrome read and wrote whole patches.
- The messages differ from the GP-200's (CLI `PROTOCOL.md`: header
  `F0 21 25 7E 47 50 2D 32`): a GP-50 message is `F0`, then the whole
  message split into nibbles, then `F7`, with a CRC-8 (poly 0x07). Names
  of all 100 patches come in one read (selector `0x40`); a patch body
  (`0x41`, 511 bytes) is the **currently selected** patch only, so a slot
  is chosen with Program Change first (0.30 s settle; 0.15 s corrupted
  replies). Writes are command `0x1D`, 29 packets each acknowledged.
- They warn Chrome 152 corrupts SysEx (the pedal gets `F0 F0 ... F7 F7`);
  153 and later work.
- So supporting a GP-50 here would need a second protocol layer, built
  along the same lines as the GP-200 one.

**The GP-50 file's outer layout** (corrected 2026-11-22: first written as
"now fully known"; the fields inside the body were not checked) (their `DEVICE_READ.md`; fits the
file decoded in the entry above): `GP-50` header at 0x00-0x13, a CRC-8
over `prst[0x15:]` at 0x14, `FF FF FF FF` at 0x15, name at 0x19 (16
bytes), then the 511-byte body exactly as the pedal sends it. Rebuilt
byte-for-byte for 100 of 100 of their exports.

**Effect codes (Q8):** their `app/static/data/fxid_ring.json` lists all
212 GP-50 effects with codes, names and controls. Matched by code against
`Documents\GP-200\gp200_catalog.csv` (301 entries), names compared ignoring
case and punctuation:

| | Effects |
|---|---|
| Same code, same name | 101 |
| Same code, one name contains the other | 17 |
| NAM slots (0x0F000000-09): same codes, listed as "Empty" on the GP-50 | 10 |
| Same code, different name | 10 |
| GP-50 code not on the GP-200 | 74 |

The 10 with different names: Toucher / T-Wah (0x0100000F), Crier / A-WAH
(0x01000015), Sora Fuzz (Tone Bender) / Lazaro (Big Muff) (0x03000022),
cabs L-Star 1x12 / D STAR, UK GRN 2x12 / UK GRN 1, Bellman 2x12 /
Bellman 1, EV 4x12 (Peavey 6505) / UK TD, UK GRN 4x12 / UK GRN 2,
AMPG 4x10 / AMPG 1 (0x0A000009, 13, 16, 20, 22, 38), and Air / Studio
(0x0C00000B). Some look like renames, some like different effects. The two
lists come from different sources (theirs from their reverse engineering,
ours from the manual), so a mismatch may also be a list error.
*(Corrected 2026-11-22: see the 2026-11-22 entry.)*

**How VLTN converts** (`components/write/conversion.ts`): between the GP-5
and GP-50 it rewrites the file, leaves a block empty when its effect is
missing on the target pedal, and says so in plain words ("... has no GP-5
equivalent, so that block is left empty"); it also reports dropped
expression-pedal settings and tempo sync. That is the developer's "leave it
off and flag it" idea. It refuses GP-200 family <-> GP-5 family presets
outright; the code gives no reason. It also uses the same NAM and user IR
code bases on both families (0x0F000000, 0x0A100000).

**What it proves and doesn't:** a GP-50 could be supported over Web MIDI,
and converting looks possible but not confirmed. Neither is tested by us;
all of the GP-50 evidence is other people's.

## 2026-11-20: Valeton Suite doesn't recognise the GP-200

**Background:** Valeton's desktop download for the GP-5 and GP-50 is one
program, Valeton Suite, which also handles some of their other newer
pedals (developer). The GP-200 is the oldest of the range and has its own
editor. If Suite connected, the newer pedals and the GP-200 might share a
protocol.

**Test** (developer, this computer, Valeton Suite V2.1.1):
1. First try: Suite said "no device connected". Asked whether our site
   and the GP-200 editor were closed, the developer answered "no", which
   Claude read as "not closed" (not confirmed). The GP-200 app then
   connected fine with nothing replugged, which rules out the cable and
   USB socket.
2. Re-run: GP-200 app and every tab of our site closed, pedal unplugged
   and plugged back in, then Suite started. Still "no device connected";
   it doesn't recognise the pedal at all.

Not recorded: whether a firmware update was offered, and no before/after
backup was compared. (Corrected 2026-11-22: this first said no update was
offered or taken and nothing was written; the developer hadn't said so.)

**What it shows:** Suite V2.1.1 doesn't support the GP-200. That fits the
GP-200 being on a separate, older protocol (header `F0 21 25 7E 47 50 2D
32`, vs. the GP-50's nibble-encoded messages with a CRC-8; entry above) and
VLTN-Tone-Studio treating the GP-200 family apart from the GP-5 family. It
doesn't show how Suite identifies pedals (by USB ID or by asking over
MIDI), only that a GP-200 isn't one of them.

## 2026-11-20: GP-50 plan: a test page first (on hold for the pedal)

**Decision** (developer): order a GP-50, and before touching the GP-200
app, prove the GP-50's technical details in a small test app. Only once
that is solid, consider one app for both pedals; a converter comes after
that, if at all. Same path as the GP-200: bare test page first, designed UI
later.

**Where:** a new page in this repo (e.g. `gp50-test.html`, its code in
`src/gp50/`), on its own branch, not linked from the live site, so it can
use the debug log, the test suite and the fake-pedal approach. The GP-200
code stays unchanged.

**Steps:**
1. Before the pedal (developer: "1) sure", which Claude read as a yes to
   this step; it may have answered "write the plan down"): GP-50 message encoding (nibbles,
   CRC-8), the `.prst` reader/writer and a fake GP-50, from
   drewmerc302/valeton-gp50's notes (MIT), with tests against their
   examples. No hardware needed.
2. When it arrives: note the firmware version; install Valeton Suite and
   export every patch, as Valeton-made files to compare against.
3. Read only: names (all 100), one patch, then all 100, each compared byte
   for byte with Suite's export.
4. Writing: one GP-50 scratch slot only, from the test page, after
   confirmation in the app, checked by reading back, then restored and
   checked again. **Needs a new exception in the `CLAUDE.md` write rule
   first**, with the developer's OK (not given yet; needed by step 4).
5. Then decide about one app for both pedals.

**Browser:** the developer uses Edge, currently 159.0.4402.13, and the
GP-200 app works in it. Edge is built on Chromium and its version numbers
track Chrome's, so it should be past the Chrome 152 SysEx bug the GP-50
project reports (fixed by 153). Check on the pedal anyway.

**On hold** (developer): steps 2-5 wait for the pedal. Step 1 can be done
before it arrives.

## 2026-11-20: Status (start here next session)

Supersedes the status entries above.

**Known:**
- Site live at `58c0117` (#11): the designed UI plus anonymous usage
  stats. Landings confirmed on the dashboard; actions checked only on
  localhost with the fake pedal. Suite 165 pass. No open questions.
- GP-50 research today (journal-only commits `6f34924`, `46c7c13`,
  `39c1de8`, plus this one; no code changed): its `.prst` files and MIDI
  messages differ from the GP-200's; effect codes mostly match (Q8,
  closed); open-source GP-50 projects exist; Valeton Suite V2.1.1 doesn't
  recognise the GP-200.
- The developer is ordering a GP-50. Plan in the entry above.

**Next:**
1. GP-50 step 1 (codec, file reader/writer, fake GP-50, tests) can start
   any time, on a new branch.
2. When the GP-50 arrives: steps 2-5 of the plan; agree the `CLAUDE.md`
   write exception before step 4.
3. Still from before: check the dashboard shows `connect` the first time
   the pedal is used on the live site; watch for "Problem:" and "Works
   on:" issues; GitHub's "New issue" page; the laptop.

## 2026-11-22: GP-50 arrived; corrections to the 2026-11-20 entries

**GP-50 connected** to this computer (developer). Valeton Suite imports
and exports patches and renames them, but doesn't edit them (developer).
Windows (`Get-PnpDevice`) lists it as USB `VID_84EF&PID_018A` with audio
endpoints and a MIDI endpoint "Valeton GP-50 Subdevice"; the two MIDI
ports are named "GP-50". So it is a MIDI device on this computer. Not yet
opened from a browser. Firmware version not noted yet.

**Corrections** (Claude rechecked its own entries):
- **Effect names.** The comparison counted a name as the same if one
  contained the other, which the entry didn't say. Exact matches are 101,
  not 118; the other 17 differ by an ending (mostly cabs, "SUP Star 2x12" /
  "SUP Star"). The 10 / 10 / 74 counts stand. The catalog is 318 rows with
  301 different codes (16 codes have more than one row); the first
  comparison used only the last row of each, the recheck used all.
- **Controls differ more than the one SUP Star example showed.** Of those
  118, 40 have a different number of controls: 15 cabs and 20 user IRs
  (1 on the GP-50, 3 on the GP-200), Slapback (4 / 5), and the
  reverbs Room, Hall, Church, Spring (3 / 4). The GP-50 cab has only
  Volume, so the zeros in the preset are unused places, not cuts of 0.
  Only the number of controls was compared, not their order, ranges or
  meaning.
- **"Fully known" file:** only the outer layout (header, CRC, name, body)
  is. The fields inside the body come from the 2026-11-20 decoding of one
  file.
- **Valeton Suite and the GP-200:** statements the developer hadn't made
  were written as fact (no firmware offer, nothing written). The result
  stands: Suite V2.1.1 didn't recognise it on the re-run.
- **Busy MIDI port:** Claude said Windows usually allows one program per
  MIDI device. This computer lists the GP-50 under Windows MIDI Services
  (`SWD\MIDISRV`), which is meant to let programs share a device, so that
  may not hold here. Not tested.

**Cable:** the GP-50 comes with a USB-A to USB-C cable; asked whether USB-C
to USB-C is a problem. No source found for the GP-50 either way. Not
tested.

## 2026-11-22: GP-50 read-only test page built (not yet tried on the pedal)

**Decision** (developer): first establish read-only connectivity, without
touching the working GP-200 app; consider one app for both only once we
know what the GP-50 can do. No backup of the GP-50 needed: it holds only
factory presets.

**Reported** (developer): the connectivity problem is solved (what it was
isn't recorded); Valeton Suite connects over Bluetooth from an iPhone and
an Android tablet. Two open-source web apps found: one online, which didn't
connect (name and error not recorded), and one retired because its author
no longer has a GP-50 (Claude takes this to be drewmerc302/valeton-gp50).

**Built**, branch `gp50-experiments`, no GP-200 file changed:
- `gp50/protocol.js` (messages, file layout, safety gate), `device.js`
  (reader), `index.html` + `page.js` (test page, debug log, save log),
  `fake-gp50.js` (`gp50/?fake`), `tests/gp50.test.js`. It uses the app's
  `src/core/log.js` and `src/ui/testpage.css` as they are.
- In `gp50/`, not `src/gp50/` as planned: the publish step copies all of
  `src/`, so a later merge would have put it on the live site.
- **Read only, enforced:** every message passes `assertReadOnly`, which
  allows exactly four requests (settings 0x10, names 0x40, selected patch
  0x41, selected slot 0x43), no arguments. Reads and writes differ by one
  byte (0x12 / 0x11). No Program Change, so no switching of patches.
- Not included: `[0x12, 0x4F, slot]`, said (VLTN, from static analysis of
  Suite and firmware 1.1.0) to read any slot without switching to it. The
  natural next step; 0x11 0x4F is the patch write.

**New facts from the sources** (not yet confirmed here):
- Byte 1 of a frame is the total number of frames, not a command as the
  2026-11-20 entry had it ("command `0x1D`, 29 packets": 0x1D is 29). So
  the reader knows when a reply is complete.
- Settings record (1,1) holds the firmware version.
- VLTN's connection notes: on Windows only one app can use the pedal;
  Windows 11 can give it the "USB MIDI 2.0" driver, and then the port shows
  but nothing answers. **Here** the MIDI interface (MI_03) has Microsoft's
  "USB Audio Device" (`usbaudio`), the one VLTN switches to.
- The chain order record (0x3002) is confirmed by drewmerc302's
  before/after test: each position holds the module number there. So the
  downloaded preset does have its compressor last.

**Evidence:** 14 new tests, suite 179 pass. A real Suite-to-GP-50 message
and a real pedal answer (captured by drewmerc302, MIT) decode with correct
CRCs. `buildPrst` reproduces three GP-50 presets from VLTN's fixtures byte
for byte (read from the scratchpad, not copied). The page was run against
the fake pedal in the built-in browser; no console errors. Nothing has
been sent to the real GP-50.

**Correction:** the 2026-11-20 entry warned that copying VLTN's GPL-3.0
code would put its licence on ours. This repo is already GPL-3.0, so that
is no obstacle. What does need care: VLTN's notes say the GP-50 effect
list (`fxid_ring.json`) is derived from Valeton's own data and shouldn't
be redistributed.

## 2026-11-22: rvalladares.com GP-50 editors (source read)

**Why:** the developer found two online editors by one author:
<https://rvalladares.com/gp5/gp50editor/> ("GP50 Editor v1.0") and
<https://rvalladares.com/gp5/gpeditor/> ("GP-5 / GP-50 Editor", 2.3 in its
source, the newer code). Page source read in the scratchpad; not run. No
licence stated for the author's own code, so facts only, no copying.

- **Both addresses connect over Bluetooth** (Web Bluetooth, standard BLE
  MIDI service `03b80e5a-...`), not USB. Each has a USB (Web MIDI) version
  at `usb.html` in the same folder. A failure to connect over USB at the
  plain address would be expected; which page the developer tried, over
  what, isn't recorded.
- **Our four requests match theirs byte for byte:** names
  `f0000e00010000000201020400f7`, slot `f0000700010000000201020403f7`, patch
  `f0000900010000000201020401f7`, settings `f00b0900010000000201020100f7`
  (compared with `buildRead`'s output).
- **Frame counts agree with our reading of byte 1:** names 106 (0x6A),
  GP-50 patch 27 (0x1B), settings 8 or 9. So a real reply should show
  those numbers in our log.
- Port name: ours picks "GP-50"; theirs /GP-?5/. Same pedal here ("GP-50").
- Three more reads they use when syncing: edited flag 0x45, user IR names
  0x20, SnapTone names 0x24. Not in our allowed list yet.
- Over Bluetooth the frames carry up to 100 bytes instead of 19 and each
  packet starts `80 80`. Not needed now; Web Bluetooth could be an option
  later.

Nothing sent to the real GP-50 by us yet.

## 2026-11-22: GP-50 first reads on hardware: patch MATCH with Suite

**First connection** (developer, this computer, Edge 159, USB, Suite asked to be
closed, not confirmed; page at `e1bc5b8`): connected at once, all four reads worked, no
warnings or errors. Session folder
`GP-200-testing\2026-11-22_gp50-first` (log and two `.prst`, moved there by
Claude from its parent folder).

- **Patch MATCH:** slot 51 "STD AC" read by our page
  (`gp50_51_STD AC.prst`) and exported by Valeton Suite (`51-STD AC.prst`,
  the developer's export): identical, 552 bytes, SHA-256 the same. So the
  read, the header, the CRC and the name are right for that patch.
- **Firmware 1.1.0** (settings record (1,1) = 00 01 01 01).
- **Replies:** 391 frames received, every CRC good (recounted outside the
  app). Frames per reply as expected: names 106, patch 27, settings 9.
- **Times** (send to last frame): settings 16 ms, slot 9-173 ms, patch
  81-133 ms, names 323-580 ms.
- **The slot number is the one Suite uses in its file names** (51 in both,
  counted from 0). Whether it equals the number on the pedal's display
  wasn't reported.
- **The pedal sends messages by itself:** four `12 1b 01 00 00 00` within
  0.5 s, between a read of slot 55 and one of slot 51, four slots apart.
  Probably one per patch change (VLTN: 0x1B = "a list changed", 1 =
  preset). Not checked.
- **Settings differ from VLTN's notes:** 30 records, all but (1,1) and
  (2,1) one byte long; VLTN expects 32-bit values.

**What it doesn't show:** one patch compared, read while selected. Not
tried: reading a slot that isn't selected, any write.

## 2026-11-22: GP-50 slot read added (not yet tried on the pedal)

**Go-ahead** (developer: "Yes, add it"), after being told it is unproven
and one byte from the patch write.

- `[0x12, 0x4F, slot, 0, 0, 0]`: from VLTN (static analysis); its tests use
  a simulated pedal, so no hardware evidence was seen. Our message for slot
  55 equals VLTN's test vector.
- The gate now allows the four plain reads plus exactly this form for slots
  0-99; tests refuse its write twin (`0x11 0x4F`), other lengths, other
  functions of the same shape and multi-frame forms.
- The page reads the selected slot before and after and says if the pedal
  moved, and can compare the result with a chosen `.prst`.
- **Found by its test before any use:** a slot of 1.5 was rounded instead of
  refused; `buildSlotRead` now insists on a whole number 0-99.
- 18 GP-50 tests, suite 183 pass; page checked with the fake pedal (equal,
  one byte different, the selected slot itself, slot 100 and empty).

**Hardware test to do:** pedal on another patch, read slot 51, compare with
`51-STD AC.prst`. A match with the pedal unmoved would show it works for
that slot.

## 2026-11-22: GP-50 slot read works on hardware: MATCH, pedal not moved

**Test** (developer, Edge 159, page at `c50b669`; log
`gp50_test_2026-11-22T21-08-32.log` in `2026-11-22_gp50-first`): slot 51 read
with the pedal on slot 52.

- **MATCH:** identical to Suite's `51-STD AC.prst`. Rechecked from the raw
  messages in the log without the app's code: the 29 frames' payload after
  the `12 4f` echo equals the file from 0x15 on; all CRCs good.
- **Pedal not moved:** slot 52 before and after the read, as it reported
  itself. The developer wasn't asked to confirm the display.
- **34 ms** for the read; no warnings or errors. With the 200 ms gap, all
  100 slots would take about 25 s (not tried; the gap is other projects'
  figure, not tested here).
- The pedal again sent one `12 1b 01 00 00 00` before the test, consistent
  with one per patch change (the change itself wasn't logged).

**What it doesn't show:** one slot, one read. Not tried: the other 99,
repeated reads, SnapTone or user IR patches, any write.

## 2026-11-22: GP-50 "Read all 100 slots" added (not yet tried on the pedal)

**Go-ahead** (developer: "You can"). Only the first 55 patches are factory
presets (slots 0-54 by our count); the other 45 haven't been programmed, and
the developer agreed reading all 100 is still a worthwhile test. It fits
the names read so far: slots 55 and 99 are both named "GP-50".

- `gp50/backup.js`: reads every slot with the slot read, up to 3 attempts
  each, lists slots that failed, can be stopped, reports the selected slot
  before and after, saves a zip (`gp50_all_...` or `gp50_INCOMPLETE_...`;
  files named as Suite named its export, `51-STD AC.prst`) and logs which
  slots hold identical patches.
- **A slot's reply doesn't say which slot it is**, so a late reply could be
  taken for the next slot's. Three guards: after a failed read, wait until
  the pedal has been quiet for 1 s; a frame that comes twice with different
  contents fails the read; the name must match the pedal's name list
  (re-read, then flagged). The name check is weak for the 45 slots that
  probably share a name. The first version of the late-reply test passed
  without the guard; rewritten, and shown to fail with the guard off.
- 26 GP-50 tests, suite 191 pass. Page run with the fake pedal: 100 of 100
  in 23.2 s, zip with 100 entries; stopping after 12 keeps 12.

**Hardware test to do:** read all, save the zip and log; compare with
Suite's export of all patches.

## 2026-11-22: GP-50 all 100 slots read; the 45 empty ones are identical

**Test** (developer, Edge, page at `ae69371`): "Read all 100 slots", zip
`gp50_all_2026-11-22T21-17-41.zip` in `2026-11-22_gp50-first`. No log saved for
this run, so retries, timing and whether the pedal stayed put aren't
recorded. Suite's export of all patches not done yet.

**Question** (developer): do the unprogrammed slots differ from each other?
If so, the differing bytes may not matter; on the GP-200 a long hunt for
read/write corruption ended at bytes that don't matter.

- **Zip:** 100 files of 552 bytes, every CRC good, names complete (the
  `gp50_all_` name also means every name matched the pedal's list).
- **Slots 55-99: all 45 identical, no byte differs.** The 55 factory
  patches (0-54) are all different from them and from each other.
- **Equal to another pedal's blank patch:** slot 55 is identical to VLTN's
  `gp50-blank.prst` (from drewmerc302's GP-50).
- **No slot number in the file:** 45 slots, one content. (The GP-200 has
  slot-mirror bytes at 0x2E, 0x34, 0x90.)
- **Same slots read more than once today, different ways:** slot 51 by
  selected read, slot read and Suite; slot 55 by selected read and slot
  read. All identical.
- Nothing after the end of any name; all settings are ordinary finite
  numbers; every chain order is a permutation of 0-9.

**What it doesn't show:** whether some bytes don't matter. Empty slots may
be one default the pedal hands out, so they needn't show what happens to
bytes of a stored patch. On the GP-200 the changing bytes showed up over
repeated reads, after switching patches, and after writes. Only two slots
have been read twice, and nothing has been written.

## 2026-11-22: GP-50 full read vs. Suite's export: 100 of 100 MATCH

**Suite can export in bulk** (developer: check them all; not intuitive),
corrected from "one patch at a time" above. The developer exported all 100
with Valeton Suite into `2026-11-22_gp50-first`.

- **100 of 100 slots identical**, byte for byte, between our zip
  (`gp50_all_2026-11-22T21-17-41.zip`) and Suite's files. The folder has 101
  Suite files: slot 51 twice (`51-STD AC.prst` from the first test,
  `51-STD AC(1).prst` from this one), both matching.
- **Time:** Suite wrote its 100 files over 99 s, about 1 s each (the same
  pace drewmerc302 reported); ours is about 23 s with the fake pedal. The
  developer finds ours faster on the pedal too; its time wasn't recorded
  (no log).
- **File names:** Suite drops punctuation from names (`.`, `'`, `-`): 51 of
  the 100 names differ from ours for that reason only. The name inside the
  file is the same.

**What it shows:** for these 100 patches our reads agree with Valeton's own
program. **What it doesn't:** both read the same pedal, so a byte the
pedal itself reports inconsistently would only show in repeat reads (not
done for all slots). No user IR or non-first SnapTone patch, and no write.

## 2026-11-22: Status, earlier the same day (superseded)

Supersedes the status entries above.

**Known:**
- GP-200 site unchanged, live at `58c0117`. Suite 191 pass on
  `gp50-experiments` (165 without the GP-50 tests).
- GP-50 (firmware 1.1.0): our page reads it over USB in Edge 159; slot 51
  matches Suite's export byte for byte, read both selected and unselected
  (slot read, `12 4F`); then all 100 slots, 100 of 100 identical to Suite's
  export. All read only; no writes tried.
- Not confirmed: whether the GP-200 app was open on Suite's first try
  (2026-11-20).

**Next:**
1. Stability test, read only: read all 100 again after switching through
   patches, and once more after a power cycle; compare the zips (save the
   log each time).
2. Writing needs a `CLAUDE.md` exception first (developer's OK).
3. Still from before: the dashboard's `connect` count, "Problem:" and
   "Works on:" issues, GitHub's "New issue" page, the laptop.

## 2026-11-22: GP-50 write test: plan and go-ahead (not built)

**Decisions** (developer): no further repeat reads (all 100 were read
twice, by our page and by Suite, about ten minutes apart, and agreed).
Write test: copy the first 45 slots into the last 45, read back, compare.
`CLAUDE.md` exception approved ("Yes - add it") and added: the GP-50 write
test may write only to slots 55-99, after confirmation in the app.

**Steps** (Claude's proposal around the developer's idea; stop at the
first failure):
1. Write one patch into slot 99; read it back.
2. Read all 100; against `gp50_all_2026-11-22T21-17-41.zip` only slot 99 may
   differ.
3. Copy slots 0-44 into 55-99 (n into n + 55). Read all: 55-99 equal 0-44,
   0-54 unchanged. No byte to excuse: the file holds no slot number.
4. Power cycle, read all again (are the writes stored?).
5. Write the blank patch (slot 55 of that zip) back to 55-99; read all:
   equal to the zip again.

**Safeguards to build:** a separate write-test page, so `gp50/index.html`
stays unable to write; its own gate (slots 55-99 and the patch write only);
confirmation before writing; wait for each acknowledgement; stop at the
first problem; debug log. Tests with the fake pedal, including a missing
acknowledgement and a slot outside 55-99.

**Write message, from the sources** (drewmerc302 tested it on a real GP-50
from a browser: 29 of 29 acknowledged, read back identical; VLTN has the
same form; neither tried here):
- Payload `[0x11, 0x4F, slot, 0, 0, 0]` + the `.prst` from 0x19 (name and
  body, 527 bytes) = 533 bytes, in 29 frames of up to 19 (the last has 1).
  Frames as for reads: `[crc, 29, index, len, ...]`.
- The pedal answers each frame: captured `f00b02000100000003010400080000f7`
  = payload `14 08 00` (kind 0x14 = acknowledged). drewmerc302 waits up to
  150 ms per frame, one frame at a time. No separate commit message.
- VLTN: if a frame isn't acknowledged the pedal drops the whole transfer.
  drewmerc302: guessed traffic, and opening and closing the port per
  message, locked the pedal up once each; a power cycle recovers it.
- A real 29-frame capture to test against: VLTN's
  `app/src/renderer/src/gp5/fixtures/gp50_suite_write_slot0.json` (from
  drewmerc302, MIT), at `1eb3fac`. Re-clone the two repos if needed
  (versions in the 2026-11-20 entry).

## 2026-11-22: Status before the write page was built (superseded)

**Known:**
- Branch `gp50-experiments` (pushed; from `designed-ui`, not merged). All
  GP-50 work is in `gp50/` and `tests/gp50.test.js`; no GP-200 app file
  changed. Suite 191 pass. Nothing to publish: live site unchanged at
  `58c0117`.
- GP-50 (firmware 1.1.0) over USB in Edge 159: read-only page
  `http://localhost:8000/gp50/` (launch config "site") reads names, slot,
  firmware, the selected patch, any slot without selecting it, and all 100
  into a zip. 100 of 100 identical to Suite's export. Slots 0-54 factory,
  55-99 one identical blank patch. **Nothing written to the pedal.**
- Session folder `GP-200-testing\2026-11-22_gp50-first`: the zip, Suite's 101
  files, two logs. **Needed as the reference for the write test; don't
  purge yet.**
- No open questions. Unconfirmed, minor: whether the GP-200 app was open on
  Suite's first try (2026-11-20); whether the pedal's display numbers
  patches as Suite does; what fixed the developer's connection.

**Next:**
1. Build the GP-50 write-test page (entry above), with tests.
2. Run its steps on the pedal with the developer.
3. Later: is one app for both pedals, or a converter, worth it.
4. Still from before: the dashboard's `connect` count, "Problem:" and
   "Works on:" issues, GitHub's "New issue" page, the laptop.

## 2026-11-22: GP-50 write-test page built (not yet run on the pedal)

**Built** in `gp50/`: `write.html` and `write-page.js` (the page),
`write-protocol.js` (message and gate), `writer.js` (sending),
`write-steps.js` (the test's steps). `page-common.js` is what the two pages
share (log, connecting), moved out of `page.js`; the read-only page behaves
as before and loads no write code (a test follows its imports).

**Decisions while building** (Claude):
- **First write: slot 15 into 99** (the plan said only "one patch"). Slot 15
  of our pedal, "US Lead", is byte for byte the patch in Suite's captured
  write, so our frames should equal Suite's except for the slot. They do:
  built from the real zip, 28 of 29 frames are Suite's, and frame 0 differs
  in the slot byte and CRC only. (Also shows our slot 15 and drewmerc302's
  US Lead are the same file.)
- **Gate:** made for one patch and one slot of 55-99; passes that write's 29
  frames once, in order; after refusing anything, nothing more.
- **One missing, unexpected or surplus acknowledgement stops the write**; no
  retry, and no more writes until Connect. 1 s to acknowledge (others use
  150-300 ms), 20 ms between frames, 0.5 s before and after each patch. A
  surplus acknowledgement can be taken for the next frame's, so they are
  counted before each frame and after the last.
- **Nothing can be lost:** a slot is written only if what it holds is in the
  reference zip, or this page wrote it. Never while one of 55-99 is selected
  on the pedal (what a write does to the selected patch isn't known).
- **Each write button needs a matching check of all 100** since connecting
  and since the last write. "Put the zip's patches back" needs only a
  complete check, or a copy that stopped partway couldn't be undone.
- **Putting back writes each slot's own patch** from the zip (the plan said
  slot 55's to all; they are identical, so the bytes are the same).
- Read-back difference: read three more times, to say stored or changing;
  it stops either way.

**Tests:** 19 new (`tests/gp50-write.test.js`, fixture
`tests/fixtures/gp50_suite_write.json` from drewmerc302, MIT), suite 210
pass. 28 safeguards broken one at a time in a copy: 26 caught at once; the
two missed (an import without `from`; closing between two frames) got
tests, and are now caught. Page run with the fake pedal, pauses shortened
(hidden pane): the whole sequence, a cancelled confirmation, a write
stopped by a missing acknowledgement then put back, the pedal on slot 60.
With the real zip loaded into the fake: all steps match.

**Found on the way:**
- `node --test` runs any `*-test.js` in the repo, so `write-test.js` became
  `write-steps.js`.
- The on-screen log rewrote its whole text for every message and slowed the
  page more with each read. Now in batches, the last 1,000 lines; "Save log"
  has everything.
- The browser reused an old cached `write-page.js` from localhost: Ctrl+F5
  before testing.

**What it doesn't show:** anything about the real pedal. The fake's
acknowledgements and its dropping of a half-sent write are other people's
findings, not ours.

## 2026-11-22: GP-50 write test, step 1: first write to the pedal, MATCH

**Test** (developer, Edge 159, page at `e35708a`, log
`gp50_test_2026-11-22T22-17-33.log` in `2026-11-22_gp50-write`):
1. Check "as the reference zip": MATCH, 100 of 100 identical, 0 retries, 25 s.
   So the pedal still held the earlier backup, read about an hour later.
2. Slot 15's "US Lead" written to slot 99, read back identical.
3. Check "slot 15's patch in slot 99": MATCH, 100 of 100 identical, 0
   retries. So only slot 99 changed. The pedal stayed on slot 48 throughout.

**From the log:**
- 29 write frames sent; 28 are Suite's captured ones, frame 0 differs (slot).
- 29 acknowledgements, each identical to the captured one. 1-3 ms each, the
  last 113 ms (probably the pedal storing the patch). The write took 771 ms,
  nearly all of it our 20 ms gaps.
- After the last one the pedal sent `12 1b 02 00 00 00` unasked; VLTN reads
  it as "the patch list changed".

**What it shows:** the write message works on our pedal, lands in the slot
asked for, and changes no other slot. **Not yet:** whether it survives a
power cycle, more than one patch, more than one kind of patch.

**On the pedal itself** (developer): patch 99 now shows "US Lead". So the
pedal's display numbers patches as Suite and we do (99 is our slot 99),
which settles the earlier unconfirmed point. How it sounds is not checked.

## 2026-11-22: GP-50 write test, step 2: slot 99 survived a power cycle, MATCH

**Test** (developer, read only, page at `92ca38e`): the pedal was powered
off between the sessions, so after the step 1 write (developer's report).
Check "slot 15's patch in slot 99": **MATCH**, 100 of 100 compared, 100
identical, 0 retries. The log isn't saved yet.

**The pedal was on slot 99** ("The pedal stayed on slot 99"), not on one
from 0 to 54 as asked. Harmless for a check, which only reads; the copy
would refuse. After a power cycle the selected patch too comes from the
pedal's storage, so this doesn't weaken the result.

**What it shows:** the one patch written is stored, not only held in
memory, and the other 99 slots are still unchanged. **Not yet:** more than
one patch, or more than one kind of patch; step 4 repeats the power cycle
for 45 patches.

## 2026-11-22: GP-50 write test, step 3: copy stopped at slot 84 (open)

**Result** (developer): "STOPPED ON A PROBLEM: 29 of 45 patches written and
read back identical, 85.5 s. Writing slot 84, frame 27 of 29: not
acknowledged within 1000 ms. Slot 84 may have changed. The pedal stayed on
slot 48." Log not yet saved.

**Known from the result:**
- Slots 55-83 written and read back identical (not yet re-checked after the
  whole run). 85-99 not started. 84 uncertain.
- The pedal still answered a read afterwards (which slot it is on).

**Not the patch's content:** frame 27 for slot 84 (slot 29's "Twin TREM"),
built from the reference zip, is byte for byte the frame 27 of slots 81-83,
which were acknowledged seconds earlier; 16 of its 29 frames had been
accepted in earlier slots' writes.

**From the log** (`gp50_test_2026-11-22T23-47-56.log`, in
`2026-11-22_gp50-write`, saved before unplugging):
- Frame 27 of slot 84 sent at 325.235 s; nothing came; stopped at 326.247 s.
- The next message (which slot is selected) went at 327.253 s. At
  327.405 s the acknowledgement arrived, **2.17 s after its frame and in the
  same millisecond as that read's reply**. One acknowledgement, as expected.
- That read took 153 ms; of the 32 before it, 31 took 152-154 ms and one 3 ms.
- 868 acknowledgements in the log: 867 on time (1-3 ms, now and then 25-28
  ms, the last of a patch 13 or 102-113 ms) and this one.
- Slot 84 got 27 of 29 frames. Nothing else came in between.

**So** frame 27 arrived at the pedal and was acknowledged; the
acknowledgement was held up on the way back and came out with the pedal's
next message. The next read's normal time suggests the pedal itself wasn't
stalled. Not told apart: held in the pedal's USB side, or in Windows or the
browser. Once in 868, so rare; not known whether it can be repeated.

**Seen later in the log:** from 382 s the pedal sent `12 1b 01 00 00 00` many
times unasked, up to ten a second. Probably patches being stepped through
on the pedal (not confirmed with the developer).

**On the pedal's display** (developer): 84 shows "GP-50", the blank patch's
name. "Twin TREM" was in the first frames sent, so the pedal seems to have
dropped the half-sent patch, as VLTN says. A name only; the compare of all
100 is still to be run.

## 2026-11-22: GP-50 write test, compare after the stop: as expected

**Result** (developer, new tab opened 17:00, read only): Check "slots 0-44
copied into 55-99": DIFFERENT, 100 of 100 compared, 84 identical, 0 retries,
differ: 84-99. The pedal stayed on 84.

**What it shows:** 0-54 unchanged; all 29 copies in 55-83 still right after
the run moved on and stopped; 84-99 don't hold the copies (84 was dropped
or is damaged, 85-99 were never sent). **Not yet:** what 84-99 hold exactly
(needs the saved zip). The developer did power cycle the pedal before it
(answered later). `gp50_test_2026-11-22T23-58-47.log` shows no port
disconnecting from 16:48:45 to 16:58:47; the gaps before and after it
aren't logged.

**The page that seemed hung** (16:48 to 16:58): "Read all and compare" was
off because that page load never read a reference zip: its log has no
"Reference:" line. The page had been reloaded at 16:48:45 (server log), and
nothing says why a button is off. Not tested: whether Edge puts the file's
name back in the box after a reload, without the page reading it.
**To do:** say next to the buttons what is missing; read a file already in
the box; make choosing the same file again count.

## 2026-11-22: Status before the copy step (superseded)

Supersedes the status entries above.

**Known:**
- Branch `gp50-experiments` (pushed; from `designed-ui`, not merged). All
  GP-50 work is in `gp50/`, `tests/gp50*.test.js` and one fixture; no GP-200
  app file changed. Suite 210 pass. Nothing to publish: live site unchanged
  at `58c0117`.
- GP-50 (firmware 1.1.0): read-only page `http://localhost:8000/gp50/`, 100 of
  100 identical to Suite's export. Write-test page
  `http://localhost:8000/gp50/write.html` (launch config "site").
- **Write test step 1 passed on the pedal:** slot 15's "US Lead" is in slot
  99, the other 99 slots unchanged, the pedal's display shows it too. Not
  listened to. Slots 0-54 factory, 55-98 the blank patch.
- The copy step was described to the developer but, as far as reported, **not
  run**. Ask first, don't assume.
- Session folders in `GP-200-testing`: `2026-11-22_gp50-first` (the zip is the
  write test's reference) and `2026-11-22_gp50-write` (step 1's log).
  **Don't purge either yet.**
- No open questions. Unconfirmed, minor: whether the GP-200 app was open on
  Suite's first try (2026-11-20); what fixed the developer's connection.

**Next** (with the developer, stopping at the first result that isn't MATCH
or Done). **Steps 1-2 done** (entry above); **3 stopped at slot 84**; 55-83 hold the copies (entries above):
1. Start the local server; page with Ctrl+F5; **pedal on a slot from 0 to 54**
   (it may be on 99 from looking at the patch; the page refuses otherwise).
   Connect, choose `gp50_all_2026-11-22T21-17-41.zip`.
2. Choose "slot 15's patch in slot 99", Read all and compare: MATCH. (Any
   power cycle since the write makes this a first storage test: note it.)
3. Copy slots 0-44 into 55-99 (about 2 minutes, page kept in front): "Done:
   45 of 45"; Read all and compare: MATCH.
4. Unplug 10 s, plug in, slot 0-54, Connect, Read all and compare with "slots
   0-44 copied into 55-99": MATCH. Save the zip and the log into
   `2026-11-22_gp50-write`. Good moment to listen: a copy against its
   original (e.g. 70 against 15), before going back to a slot from 0 to 54.
5. Put the zip's patches back in 55-99; Read all and compare: MATCH; save the
   log.
6. Later: is one app for both pedals, or a converter, worth it.
7. Still from before: the dashboard's `connect` count, "Problem:" and
   "Works on:" issues, GitHub's "New issue" page, the laptop.

## 2026-11-22: GP-50: a half-sent patch is dropped; plan for the late answer

**Compared** (`gp50_all_2026-11-23T00-03-25.zip` against the reference zip, by
script; log `gp50_test_2026-11-23T00-03-41.log`; both in
`2026-11-22_gp50-write`): 100 files.
- 0-54: 55 of 55 as the reference. 55-83: 29 of 29 hold the copy.
- **84: byte for byte the blank patch**, as 85-98. 99: still "US Lead".

So the pedal dropped a patch it had 27 of 29 frames of (Q9, second part;
VLTN's finding, now seen on ours, once). The developer power cycled the
pedal between the stop and this read (their report; no log covers it). So
**the 29 copies survived a power cycle**; and "dropped" could mean at once
or at the power cycle, but nothing partial was kept. Step 4 repeats the
power cycle with the page open, so the log shows it.

**Chance of finishing as it is:** one late acknowledgement in 868, and a copy
of 45 patches needs 1,305. At that rate about 1 run in 5 would finish; from
a single event, so only a rough guess, but running it again unchanged isn't
a plan.

**Proposed change to the write page** (Claude, not agreed or built):
1. Wait up to 5 s for an acknowledgement (was 1 s; nothing is sent
   meanwhile), and warn in the log above 200 ms. Shows whether a late one
   comes by itself or only with the pedal's next message. Still stops if
   none; still no automatic retry.
2. The copy can continue after a stop: skip patches that already hold their
   copy, and allow it after a complete check if every patch it would
   overwrite is in the reference zip. The user decides, by pressing it.
3. Say next to the buttons why they are off; read a file already in the
   box; make choosing the same file again count.

## 2026-11-22: Big picture for both pedals; can Claude test unattended?

**Goals** (developer):
- Read and write both pedals: single patches, ranges, full backup and
  restore. Both save `.prst`, so always know which pedal a file is for.
- Copy patches from one pedal to the other, with a mapping of effects: the
  same, a clean rename, or no match; the no-match ones are reviewed
  together, for a reasonable mapping or an error saying why it can't be
  copied.
- Don't put the existing GP-200 app at risk until we are confident.
- Work to an agreed plan instead of approval at each step: the pedal stays
  connected, Claude proves control and protocol and changes what fails. The
  GP-50 is brand new; nothing on it to lose (factory reset possible, not
  tried by us).

**Checked: how Claude could reach the pedal** (nothing sent to it):
- The app's built-in browser refuses Web MIDI ("Permission to use Web MIDI
  API was not granted").
- Windows' own MIDI calls (winmm, from Python, nothing installed) list the
  GP-50 as an input and an output, and both opened and closed without
  error. Edge was running; whether its GP-50 page was still open isn't
  known. So a small helper could let Node run the same `gp50/` code against
  the real pedal without a browser. Not built or tried beyond opening.
- It isn't the browser's MIDI path, so a browser run is still needed at the
  end of a stage. It may also help with Q9: a late acknowledgement there
  too would point away from the browser.

**Agreed** (developer: "yes to the plan"): the stages and rules, now in
DESIGN.md "Both pedals"; the `CLAUDE.md` write exception is updated. Also
from the developer: forget NAM and IR; they test actual sounds themselves
at the end; a factory reset is expected to work, else the pedal goes back
as faulty; in their own testing several programs connected at once didn't
interfere, but the other apps will be closed. Added by Claude while
recording: the write page stays at 55-99 with confirmation, since only the
runner needs more.

## 2026-11-22: Status (start here next session)

Supersedes the status entries above. Topic: **GP-50 stage 1**.

**Known:**
- Plan and rules agreed: DESIGN.md "Both pedals". Branch `gp50-experiments`
  (pushed, not merged). Live site unchanged at `58c0117`; nothing to
  publish. No code changed this session; suite 210 pass at its end.
- GP-50 write test: 99 survived a power cycle; the copy stopped at 84 after
  29 of 45 (one acknowledgement 2.2 s late, with the pedal's next message;
  Q9); the 29 copies survived a power cycle; the half-sent 84 is the blank
  patch, byte for byte.
- **On the pedal now:** 0-54 factory, 55-83 the copies of 0-28, 84-98 blank,
  99 "US Lead", as in `gp50_all_2026-11-23T00-03-25.zip` (session folder
  `2026-11-22_gp50-write`). Last on 84.
- **Reference (put this back):** `gp50_all_2026-11-22T21-17-41.zip` in
  `2026-11-22_gp50-first`. Don't purge either folder.
- Windows' winmm opens the GP-50's ports from Python without a browser; the
  app's built-in browser can't. 31 patch writes so far (1 + 29 + the
  half-sent one), of about 2,000.
- The developer leaves the pedal connected and on, with Edge's GP-50 pages
  and Suite closed, and checks back later. They say "patch", not "slot".

**Next (stage 1; go-ahead given in the developer's first message, no
approval needed at each step):**
1. Keep the computer awake. New session folder for the run's logs and zips.
2. A command-line runner: the same `gp50/` reader and writer in Node, over a
   small Python winmm helper (no installs), with the log and tests on the
   fake pedal. Not in the published site.
3. **Read only first:** all 100 must equal `gp50_all_2026-11-23T00-03-25.zip`.
   That proves the route before any write.
4. The gate opened to any patch for the runner only. What a write does to
   the selected patch isn't known: find out early, on one patch.
5. Put the reference back; compare: MATCH.
6. The late acknowledgement: find whether it comes by itself (wait 5 s), how
   often, and what to do then. A half-sent patch is dropped (seen once), so
   starting that patch again is a candidate. Interrupted writes tested on
   purpose. Page: say why buttons are off; read a file already in the box.
7. Single, range and full writes; then the 3 round trips, with the pass
   criteria in DESIGN.md; put the reference back; MATCH.
8. Report. Saved up for the developer: a power cycle and compare, one run
   in Edge, listening.

**Still from before:** the dashboard's `connect` count, "Problem:" and "Works
on:" issues, GitHub's "New issue" page, the laptop.

## 2026-11-22: GP-50 stage 1: command-line runner, the late acknowledgement, round trips

Unattended, per DESIGN.md "Both pedals" (developer's go-ahead this session:
"Yes, all closed"). Session folder `2026-11-22_gp50-stage1`: every log and
zip below. Reference: `gp50_all_2026-11-22T21-17-41.zip` (`2026-11-22_gp50-first`).

**Built** (`gp50/cli/`, never published; tests `tests/gp50-cli.test.js`):
- `midi_bridge.py`: Windows' winmm from Python (nothing installed). Opens
  only the one port named GP-50 (same rule as `isGp50Name`), sends only
  whole SysEx messages, never `midiOutReset` (it sends note-offs). Passes
  each message on with Windows' own timestamp.
- `winmm.js`: Web MIDI-like input and output over the helper; puts SysEx
  back together however Windows buffers it.
- `run.js` / `commands.js`: `info`, `backup` (all, a range, one), `check`,
  `restore` (files from a start patch), `roundtrip` (all moved by n and put
  back, every step checked over all 100). Writes need `--write`, overwrite
  only patches whose contents are in the reference zip. Log on disk line by
  line (MIDI included), the rest on screen. Ctrl+C stops after the patch.
- `gp50/restore.js`: which pedal a file is for, by its first bytes
  (`TSRP` / `GP-50\0`); order and placement as the GP-200 restore; write and
  read back each patch. The page's steps (`write-steps.js`) now use it.
- The write gate takes a range: 55-99 unless asked; only the runner asks
  for 0-99 (a test checks the pages never do).

**Read only first:** all 100 equal `gp50_all_2026-11-23T00-03-25.zip`, 0
retries, 26 s. Same reads as Edge's (a slot read 31-34 ms; "which patch is
selected" always 152-153 ms, here too). So the route works.

**Writing the selected patch** (84, the blank): stored, the pedal's list
and its current patch (`12 41`) read as the new one at once, and it stays
on 84; putting the blank back likewise. Not listened to.

**Half-sent patches** (`gp50_exp-interrupt_...`), on 70 and on the selected 84:
- Stopped after 1, 14 or 28 of 29 frames: the patch keeps its old contents
  every time (read 2 s later); the selected patch's current contents too.
- The full write right after a stop: stored. A stop on 70, then another
  patch to 71: 70 unchanged, 71 stored.
- A pause of 2 s or 10 s before frame 15, then the rest: stored. So the
  pedal doesn't give up on a slow write.
- A read (the selected patch, or patch 70) before frame 15, then the rest:
  every frame acknowledged, but the last answered **`14 08 01`**, and
  nothing stored. So a read in the middle spoils a write, and the pedal says
  so. (The fake pedal now does the same.)
- The runner killed (TerminateProcess) 450 ms into writing patch 9 of a
  move by one: 0-8 moved, 9 and everything else its own; the Python helper
  ended by itself; the next run connected at once. A kill between patches:
  the same, nothing partial.

**The late acknowledgement (Q9), without a browser.** The writer now waits
5 s (was 1 s) and warns above 200 ms. It still happened: 18 times in 31,171
frames (1,082 patch writes in the restores and round trips; 0 in the first
45, then 1-4 per 100 patches). Never by itself within 5 s: each came only
with the answer to the next message, a read sent after the timeout. In
the log, Windows' timestamp for the acknowledgement and for that answer is
the same millisecond (e.g. 118433 ms for both, 151 ms after the read was
sent), so Windows had nothing until then: the pedal held it. Frames 20-28
in 12 of the 18, the rest 1-7. Every other acknowledgement: 29,513 within
5 ms, 250 in 6-15 ms, 1 in 16-50 ms (the last frame of a patch: 13-122 ms).

**So the writer starts a patch again** (DESIGN.md "Both pedals", "GP-50
writes"): after no acknowledgement in 5 s, or `14 08 01`, it reads the
selected patch number (which brings a held one out), waits until quiet for
1 s, and sends the patch again from frame 0; up to 3 attempts. Anything else
still stops it. On the real pedal, with faults made on our side: an
acknowledgement held back (frames 6 and 29) and a frame never sent (1, 13,
29) were each written on the second attempt. Then the 18 real ones: each
written on the second attempt, read back identical.

**Results** (all `restore` and `roundtrip` logs; every check reads all 100):
- Range: 55-99 from a zip (`reference_55_to_99.zip`), 45 written; check
  MATCH. Full: the reference zip into 0-99, twice (after each kill test):
  100 of 100 written, check MATCH. One: `15-US Lead.prst` to 99, check
  DIFFERENT at 99 only, then `99-GP50.prst` back.
- **3 round trips, all moved by one and put back** (`gp50_roundtrip_2026-11-23T02-14-38.log`):
  every check MATCH, 600 writes read back identical, 12 started again. A
  move by one changes only 56 patches (the 45 blanks are alike), so one more,
  **moved by 45** (every patch different): MATCH both ways, 1 started again.
- A GP-200 backup zip given to `restore`: each of its files refused ("this
  is a GP-200 patch, and the pedal is a GP-50"), nothing sent but two reads.
- The pedal holds the reference now, on patch 84, as at the start.

**Speed:** about 3.1 s a patch, 5.2 min for all 100: the frames 1.0 s (20 ms
apart, and Windows' timer rounds up), 0.5 s before and after, and three
reads with 0.2 s after each (which patch is selected, the patch before, the
read-back). Not tuned: stage 1 was about reliability.

**Tests:** 20 new (230 in the suite, all pass). 27 safeguards broken one at a
time in a copy: 7 missed at first, tests added; now 1 missed, and it can't be
reached (a close while no frame is waiting; the read before starting again
fails anyway).

**Edge page** (`gp50/write.html`): same writer, so it starts patches again
too. It now says next to the buttons why one is off, reads a file the
browser put back after a reload, and empties the box once read so choosing
the same file counts. Checked with the fake pedal in the app's browser:
reasons shown at each stage; a lost acknowledgement started the patch again
(8 + 29 frames), stored once.

**Patch writes:** 1,124 begun this session (each attempt and half-sent one
counted), 1,155 in all of about 2,000.

**Found on the way:** the Bash tool fails on a long heredoc (it reports an
unmatched quote); files were written with the editor instead.

## 2026-11-22: Status (start here next session)

Supersedes the status entries above. Topic: **GP-50 stage 1, waiting for the
developer's Edge run.**

**Known:**
- Stage 1 done on Claude's side (entry above): runner, retries, 4 round
  trips MATCH. Branch `gp50-experiments`, pushed, not merged; live site
  unchanged at `58c0117`. Suite 230 pass. No open questions.
- **On the pedal now:** the reference zip, byte for byte; on patch 84.
- Patch writes: 1,155 of about 2,000.
- Run the runner from the session folder, e.g.
  `node C:\Users\dpark\Documents\GP-200-Patch-Manager-Web\gp50\cli\run.js check --out . --reference ..\2026-11-22_gp50-first\gp50_all_2026-11-22T21-17-41.zip`

**Saved up for the developer** (asked for at the end of this session):
1. One run in Edge on `http://localhost:8000/gp50/write.html`, with a power
   cycle in the middle: check, copy 0-44 into 55-99, unplug 10 s, check
   "copied", put back, check, save the log into `2026-11-22_gp50-stage1`.
2. Listening: not needed for stage 1 (the patches written are byte for byte
   the factory ones); saved for stage 3.
3. Speed: whether to tune it, and to what target (criteria first).

**Next:** after the Edge run, stage 2 (the effect map); no pedal writes needed
for it. Don't purge `2026-11-22_gp50-first`, `-write` or `-stage1`.

## 2026-11-23: GP-50 speed: about 0.65 s a patch, every check kept

Developer: "worth running the speed tests. At any point if errors are
detected we can back off that step", not trading integrity for speed. Run
unattended. Session folder `2026-11-23_gp50-speed`: every log below.

**Goal and pass bar** (set before the tests): faster writes and reads with
no check removed (every patch read back; overwrite only what's in the
reference). A change passes on a round trip moved by 45 and back (every patch
different) if every check over all 100 is MATCH, every read-back identical,
no warning other than held acknowledgements, and those no more than about 4
per 100 patches (stage 1: 18 in 1,082, 1-4 per 100).

**Where the time went** (stage 1, about 3.1 s a patch): 28 gaps of 20 ms
between frames, which Windows' timer made about 1.0 s; 0.5 s before and after
each patch; three reads each followed by 0.2 s (which patch is selected, 152
ms; the patch about to be overwritten; the read-back). The 29 frames are the
pedal's format (Suite's own write, byte for byte), kept: the pedal answers
each in 1-3 ms. From the stage-1 log: the pedal's unasked "patch list
changed" (`12 1b 02`) comes in the same millisecond as the last frame's
acknowledgement, 100-113 ms after it, so the 0.5 s after waited for nothing.

**1. Reads, 50 ms after each instead of 200** (read only, no writes): check
of all 100 at 200 / 100 / 50 ms: 24.5 / 15.0 / 9.8 s, MATCH each, then twice
more at 50 ms (9.9, 9.8 s). No warnings. Not tried below 50 ms: a lock-up
there would need a power cycle, with nobody here.

**2. Test A, writes: no gap between frames, 0.1 s before and after** (reads
at 200 ms; `gp50_roundtrip_2026-11-23T17-29-43.log`): PASSED, every check
MATCH, 200 of 200 read back identical. 100 patches in 165 / 158 s with 4 and
3 started again. 7 held acknowledgements (frames 7-21), more than stage 1's
rate would predict (about 3); each recovered as before (came out with the
next read, patch written on the second attempt).

**The 5 s wait buys nothing** (all logs, stage 1 and these): the only
acknowledgements later than 200 ms that came by themselves were from stage
1's own pause experiment (2 s and 10 s pauses mid-patch). Otherwise, in
about 37,000 frames, every one came within 122 ms, or not until the next
message (25 held). So 1 s, as at first; a timeout costs about 1 s instead of
5 s, and the patch is still read back.

**3. Test B, all together: A's writes, 50 ms reads, 1 s wait, and the runner
asks which patch is selected once** (before the first patch and after the
last; `gp50_roundtrip_2026-11-23T17-37-11.log`): PASSED, every check MATCH
(10-11 s each), 200 of 200 read back identical, **100 patches in 67 / 65 s**
(stage 1: about 310 s), 2 and 1 started again. 3 held acknowledgements, as
stage 1's rate. A and B sent frames at the same pace, so A's 7 was likely
chance; A and B together: 10 in 400 (2.5 per 100, stage 1: 1.7). Warnings:
only the 3 held ones. "Patch list changed" 200 times for 200 writes. Selected-
patch reads in the log: 216 in A, 14 in B. Comparison note: stage 1's round
trip moved by 45 (same test, same pedal, the day before) is the baseline; it
wasn't run again, to save writes.

**Now the defaults** (`writer.js`, `device.js`): frames 0 ms apart, 0.1 s
before and after a patch, 1 s for an acknowledgement, 50 ms after a read;
`writePatches({selectedEach: false})` from the runner only (the pages' guard
refuses while one of 55-99 is selected, so they still ask before every
patch). DESIGN.md "GP-50 writes" says so. A check with the defaults
afterwards: MATCH, 10.9 s. The pedal holds the reference, on patch 84.
Not yet run in Edge: the developer's Edge run (status below) will be the
first with these values in a browser.

**Tests:** 1 new (the pages ask before every patch and see a change made
mid-run; the runner asks twice, and reports where the pedal ended up);
suite 231 pass. The write page in the app's browser: loads, no console
errors, says "within 1 s", and loads the new values.

**Patch writes:** 410 begun (207 + 203, each attempt counted), 1,565 in all
of about 2,000.

## 2026-11-23: Status (start here next session)

Supersedes the status entries above. Topic: **GP-50 speed tuned; waiting for
the developer's Edge run.**

**Known:**
- Stage 1 done on Claude's side, now about 0.65 s a patch (entry above): 4
  round trips MATCH at the old pace, 2 at the new (A, and B with every
  change). Branch `gp50-experiments`, pushed,
  not merged; live site unchanged at `58c0117`. Suite 231 pass. No open
  questions.
- **On the pedal now:** the reference zip, byte for byte; on patch 84.
- Patch writes: 1,565 of about 2,000.
- Runner, from the session folder:
  `node C:\Users\dpark\Documents\GP-200-Patch-Manager-Web\gp50\cli\run.js check --out . --reference ..\2026-11-22_gp50-first\gp50_all_2026-11-22T21-17-41.zip`

**Saved up for the developer:**
1. One run in Edge on `http://localhost:8000/gp50/write.html`, with a power
   cycle in the middle: check, copy 0-44 into 55-99, unplug 10 s, check
   "copied", put back, check, save the log into `2026-11-23_gp50-speed`.
   The first run of the new pace in a browser.
2. Listening: saved for stage 3.

**Next:** after the Edge run, stage 2 (the effect map); no pedal writes needed
for it. Don't purge `2026-11-22_gp50-first`, `-write`, `-stage1` or
`2026-11-23_gp50-speed`.

## 2026-11-23: GP-50 Edge run with a power cycle: MATCH (stage 1 done)

The developer's run in Edge 159 on `http://localhost:8000/gp50/write.html`
(page at `4661019`), the first at the new pace in a browser. Two logs in
`2026-11-23_gp50-speed`: `gp50_test_2026-11-23T19-33-16.log` (first half)
and `gp50_test_2026-11-23T19-55-13.log` (the whole run, the first half
included). Pass bar: the same as the speed tests (entry above).

| Step | Result |
|---|---|
| Check "the same as the reference zip" | MATCH, 100 of 100, 0 retries |
| Copy 0-44 into 55-99 | 45 of 45 written and read back identical, 36.9 s; no warnings |
| Check "copied" | MATCH, 100 of 100 |
| Unplug (259-343 s), Connect | ports reported disconnected, then open again |
| Check "copied" | MATCH, 100 of 100: **the 45 copies survived the power cycle** |
| Second unplug (855-867 s), Connect | as the first |
| Check "copied" | MATCH, 100 of 100 |
| Put the zip's patches back in 55-99 | 45 of 45 read back identical, 39.2 s |
| Check "the same as the reference zip" | MATCH, 100 of 100 |

**Warnings:** only one held acknowledgement (slot 96, frame 8, during the
put-back), as in stage 1: none came for 1 s, the read before starting again
brought it out (it came in the same millisecond as that read's answer), and
the patch was written whole on the second attempt. 1 in 90 patches, within
the bar (about 4 per 100). "Patch list changed" (`12 1b 02`) 90 times for 90
writes.

**Speed in the page:** about 0.82-0.87 s a patch, against the runner's 0.65 s;
the page asks which patch is selected before every patch (its guard), the
runner only twice. As designed (DESIGN.md "GP-50 writes").

**Also in the log, from the pedal itself:** after the first power cycle the
pedal was on patch 4 (on 6 before). At 822 s it sent `12 1b 01` twice, 0.8 s
apart (one per patch change, journal 2026-11-22), and the checks after the
second power cycle found it on 6 again: likely patches stepped on the pedal,
4 to 6 (developer: yes, stepping through every patch to see its name on
the screen; Q10, closed). A check only reads, and the copy and put-back refuse
unless one of 0-54 is selected, so neither the selected patch nor the steps
affect the result (Q10).

**What it shows:** the new pace works the same from Edge as from Node: 90
patches written and read back, 2 power cycles, every check MATCH. Together
with stage 1's 4 round trips and the speed tests' 2, **stage 1's "done when"
is met** (DESIGN.md "Both pedals"). **What it doesn't:** listening (saved for
stage 3); another computer.

**Patch writes:** 91 begun (45 + 46), 1,656 in all of about 2,000. The pedal
holds the reference zip again, on patch 6.

## 2026-11-23: Status (start here next session)

Supersedes the status entries above. Topic: **GP-50 stage 1 done; stage 2
(the effect map) next.**

**Known:**
- Stage 1 done: the developer's Edge run passed with two power cycles (entry
  above), after 4 round trips at the old pace and 2 at the new. Branch
  `gp50-experiments`, pushed, not merged; live site unchanged at `58c0117`.
  Suite 231 pass.
- **On the pedal now:** the reference zip, byte for byte; on patch 6.
- Patch writes: 1,656 of about 2,000.
- Runner, from the session folder:
  `node C:\Users\dpark\Documents\GP-200-Patch-Manager-Web\gp50\cli\run.js check --out . --reference ..\2026-11-22_gp50-first\gp50_all_2026-11-22T21-17-41.zip`
- No open questions (Q10 closed by the developer's answer).

**Saved up for the developer:** listening, for stage 3.

**Next:** stage 2, the effect map: a table in both directions, each
control's order and range included; done when the developer has reviewed
the close and no-match lists. No pedal writes needed. Don't purge
`2026-11-22_gp50-first`, `-write`, `-stage1` or `2026-11-23_gp50-speed`.

## 2026-11-23: GP-50 stage 2: the effect map, from Valeton's own files

**Goal and pass bar** (set before building): (1) the map is written by a tool
from the makers' own data, and a test fails when the committed files are
stale; (2) every effect code in our real patches is in it, and every stored
value at a control's position is in range; (3) every in-scope effect has an
entry in both directions (same / rename / close / none), every control
moved, dropped or set to its default; (4) tests, the normal case and broken
input; (5) the developer has reviewed the close, conflict and no-match lists.
1-4 done; 5 is with the developer (`gp50/EFFECT_MAP.md`).

**Sources: Valeton's own installed files**, found on this computer, better
than the 2026-11-20 sources (other projects' lists and the manual):
- GP-200 editor, `C:\Program Files\Valeton\GP-200\Resource\GP-200\File\`:
  `algorithm.xml` (305 effects; each control's name, `ID`, `idx`, range,
  default, menu; four kinds, Knob, Slider, Switch, Combox) and
  `description_en.xml`. `algorithm_lt.xml` (284) is likely another model's;
  not used.
- Valeton Suite, `...\Valeton Suite\data\flutter_assets\assets\data\module50_data.json`:
  212 GP-50 effects in 10 modules, each control's `algId`, range, default,
  and which position holds its Sync switch. (Also `module_data.json`,
  `module150_data.json`: other models, not used.)
- Only facts go in the repo (codes, names, positions, ranges, defaults, and
  what an effect is "based on" where the text says so), not Valeton's text.

**Where a setting is stored** (the key question; checked on real patches):
the GP-50's `algId` is the position among its module's 8 values; the
GP-200's is the control's `ID`, not `idx` (display order; they differ in 687
of the file's 1,401 controls). Evidence, `node tools/make-effect-map.js --patches` over
102 GP-50 patches (`2026-11-22_gp50-first`: Suite's 100 exports, our zip,
one more) and 266 GP-200 ones (`GP-200\Backups\2026-09-30_full-backup.zip`,
`GP-200\Patches`): 3,946 modules, **every code known; 15,016 values at a
control's position, all in range**. With `idx` instead of `ID`, GP-200 cabs
would put Volume (40-79 in real patches) at Low Cut's place.
- **206 values only look out of range:** a delay's Time or a modulation's
  Rate holds a small whole number (4, 7, 10) when its Sync switch is on: a
  note length, not ms or Hz. Counted apart; Sync switches are named "Sync",
  "Time Sync", "Sync A/B", "Sweep Sync". None of our GP-50 patches has Sync
  on.
- Values at positions no control claims are often nonzero (mostly 50):
  left over from an effect used there before. Ignored.

**What the map says** (`gp50/effect-map.json`, review page
`gp50/EFFECT_MAP.md`):

| | same | rename | close | conflict | none | out of scope |
|---|---|---|---|---|---|---|
| GP-50 to GP-200 | 100 | 6 | 4 | 2 | 0 | 100 |
| GP-200 to GP-50 | 69 | 4 | 91 | 2 | 109 | 30 |

- **Every GP-50 effect has a place on the GP-200.** 128 of its 132 in-scope
  effects have the same code there; the other 4 (Rev Echo, Plate L, Plate,
  Sweet Space) have namesakes under other codes, suggested as close.
- **Same code, settings in other places:** the GP-50's cabs keep Volume at
  0, the GP-200's at 1 (Low/High Cut at 5/6, not on the GP-50); Ping Pong,
  Ring Echo and Sweep Echo swap Time and Feedback (1 and 2); Pitch's two
  volumes are at 3-4 on the GP-50, 4-5 on the GP-200. The map moves each.
- **Limits:** GP-50 delays' Time stops at 1000 ms (Ping Pong 500, Rev Echo
  780), the GP-200's at 4000; several GP-50 reverbs have no Pre Delay or
  Tone. Copying to the GP-50 limits or drops these, so those entries are
  "close".
- **Two conflicts**, the same code described as different effects:
  0x03000022 (GP-50: Sora Fuzz, Tone Bender; GP-200: Lazaro, Big Muff) and
  0x0A000020 (GP-50: EV 4x12 "Halen"; GP-200: UK TD, Marshall). Only
  listening settles them (stage 3).
- **The 2026-11-20 counts, explained:** its 74 "GP-50 codes not on the
  GP-200" were the 70 SnapTone places beyond the GP-200's 10, plus these 4;
  its 10 "different names" are renames (Toucher / T-Wah, Crier / A-WAH, Air /
  Studio, cab names) except the two conflicts.
- **Near matches by hand** (`gp50/effect-map-choices.json`, 4 + 58): Claude's
  suggestions, each with its reason (same amp on another channel, same
  maker's 4x12, the GP-50's only wah or gate, acoustic bodies to its one AC
  sim). The tool refuses a choice whose names no longer match Valeton's
  files, or that pairs a control one side lacks (it caught one of Claude's:
  Plate L has no Damp). 109 GP-200 effects are left as no match.
- **Module places:** GP-50 C-Wah is in the GP-200's WAH module, Detune in
  its MOD. The GP-200 has WAH and VOL modules the GP-50 lacks; where a
  GP-200 patch's PRE and WAH both hold effects, or VOL does, is for the
  converter (stage 3), with chain order, on/off, CTRL and EXP.

**Built:** `gp50/effect-map.js` (parsers, `mapControls`, `buildMap`,
`checkMap`, `renderReview`, `patchEffects`; no DOM), `tools/make-effect-map.js`
(writes the map one effect per line, 287 KB, and the review page; `--check`
exits 1 when stale; `--patches` checks real patches). Tests: 8 new (parsing
in Valeton's shapes, positions, limits, classes, refused choices, 8 kinds of
broken map, both pedals' patch layouts, the committed files; the stale check
skips where Valeton's programs aren't installed, as in CI). Shown failing:
one character added to `EFFECT_MAP.md`, `--check` exited 1 and the test
failed. Suite 239 pass.

**What it doesn't show:** that a "same" effect sounds the same on both
pedals (stage 3, listening); whether a GP-50 effect without a GP-200 control
(Pre Delay) behaves like that control at its default; the GP-50's Sync note
numbers (no synced patch to check). No pedal writes (1,656 of about 2,000).

## 2026-11-23: Status (start here next session)

Supersedes the status entries above. Topic: **GP-50 stage 2: effect map
built; the developer's review is next.**

**Known:**
- Stage 1 done (Edge run, entry before last). Stage 2 built (entry above):
  map, tool, review page, tests; suite 239 pass. Branch `gp50-experiments`,
  pushed, not merged; live site unchanged at `58c0117`.
- **On the pedal now:** the reference zip, byte for byte; on patch 6.
- Patch writes: 1,656 of about 2,000.
- Rebuild the map: `node C:\Users\dpark\Documents\GP-200-Patch-Manager-Web\tools\make-effect-map.js`
  (add `--check`, or `--patches <files, folders or zips>`).
- No open questions.

**Saved up for the developer:**
1. Review `gp50/EFFECT_MAP.md`: the close lists (sections 2 and 4; the
   hand-picked rows have a reason) and the no-match list (section 5); the
   two conflicts were closed by the developer (entry "The two conflicts
   closed"). Changes go in `gp50/effect-map-choices.json`; then run the
   tool. Stage 2 is done when this review is.
2. Listening: saved for stage 3 (the two conflicts are on that list).

**Next:** after the review, stage 3 (the converter): module places, chain
order, on/off, CTRL/EXP, and the patch-level report of what was dropped or
limited. Don't purge `2026-11-22_gp50-first`, `-write`, `-stage1` or
`2026-11-23_gp50-speed`.

## 2026-11-23: GP-50 manual checked against the effect map

The developer's copy of the GP-50 user manual
(`C:\Users\dpark\OneDrive\Documents\Manuals\GP-50.pdf`, not in the repo), its
"Effect List" (pp. 31-48), read as text with `pdftotext`, and compared with
the map. **What it adds:**
- **Cabs:** Suite's file gives no "based on" for GP-50 cabs; the manual does.
  For all 20 cab codes the pedals share, it names the same model as the
  GP-200 editor's description, except one (below). The 20 "same" cab
  entries stand.
- **EV 4x12 (0x0A000020):** the manual says a Peavey 6505 4x12, the model
  the GP-200 calls EV (0x0A000023); at 0x0A000020 the GP-200 has UK TD, a
  Marshall basketweave. Still a conflict (only listening settles it), now
  with a likely answer: if listening agrees with the manual, copy it to the
  GP-200's 0x0A000023.
- **Sora Fuzz (0x03000022):** the manual says a Fuzz Face, in text identical
  to its Red Haze entry, so probably copied by mistake; Suite says Tone
  Bender, the GP-200 Big Muff. Still a conflict.
- **No other code differs:** comparing each shared code's "based on" text on
  the two pedals found no other pair with nothing in common (the remaining
  ones are the same thing worded differently, e.g. "Boss VB-2" / "a BBD-based
  blue vibrato pedal").
- **Delays and reverbs:** the manual lists the same controls as Suite's file
  (Room, Hall, Church: Mix, Decay, Trail) and says nothing of a fixed
  pre-delay; Sync is only "switches Tap Tempo sync on/off".

**Also corrected, from the GP-200 editor's own text** (prompted by reading the
manual's Vibrato entry): Vibrato T's **Sens** sets how much playing strength
changes the depth, so the position match Sens = Depth (Claude's choice) was
wrong. A choice can now give a pair as null, which drops that control; Sens
is dropped and the GP-50's Depth set to its default. The same text confirms
the Sync reading: with Sync on, Rate sets a "tap divide value", default 1/4.

Choices file, map and review page updated; 1 test added (a null pair). No
pedal writes.

## 2026-11-23: The two conflicts closed by the developer; listening plan

**Developer:** neither conflict matters for copying. 0x0A000020: Peavey made
the EV cabs for years and later sold them as the 6505, all Marshall-style, so
"any of them" gives usable, similar sounds. 0x03000022: likewise, any of the
possible matches (Tone Bender, Fuzz Face, Big Muff) is usable and close.
**Done:** both are now close matches on the same code, with that reason, in
both directions (`effect-map-choices.json`; the conflicts list is empty). The
GP-200's EV (0x0A000023) still goes to the GP-50's EV 4x12. Counts now: GP-50
to GP-200 same 100, rename 6, close 6; GP-200 to GP-50 same 69, rename 4,
close 93, none 109.

**Listening (developer's offer):** Claude makes several patches for both
pedals and the developer plays them side by side to pick the closest. Saved
for stage 3, where listening is already planned; the GP-200 patches need the
developer's OK first (DESIGN.md "Both pedals": no GP-200 writes before stage
3, and then only after asking).

**Seen in passing: a flaky test.** `gp50 read all: the late rest of a failed
reply can't pass for the next slot's` (`tests/gp50.test.js`, from
2026-11-22) failed once in four full runs, passed alone. It uses real timers
(a reply's rest 110 ms after a 100 ms timeout, the next reply 40 ms late), so
a busy machine can reorder them: against the standards' "tests don't read
the clock". Not changed yet.

## 2026-11-23: Flaky test fixed; near matches for the no-match effects

**The flaky test** (entry above, "Seen in passing"): the rest of slot 0's
reply was sent 110 ms after the read began, so it had to land after the
100 ms timeout and inside the 20 ms quiet wait: 10 ms of slack on each side,
against Windows timers that step about 15 ms. Now it isn't timed against the
timeout: it is sent 5 ms after the read has given up, inside a 300 ms quiet
wait (this test only), and slot 1's reply stays 40 ms slow so the rest would
land in it without the wait. **Shown failing:** with the quiet wait removed
from `gp50/device.js` (temporarily), the test failed; put back, it passed 10
of 10 alone and in every full run since. `device.js` unchanged.

**Near matches by the developer's rules** ("one compressor is much like
another ... one chorus ... high-gain amps"; cabs by "brand and config", open
or closed back, number of speakers; it's easier to change one module than
build a patch; what was substituted is shown to the user, for the UI stage).
Claude picked a substitute for 102 of the 109 GP-200 effects with no match,
each with the rule as its reason in `effect-map-choices.json`: overdrives to
an overdrive of the same kind (Klon, Zendrive, TS9 to Green OD; Bluesbreaker
to Yellow OD), distortions to SM Dist or La Charger, bass drives to Bass OD,
choruses to A-Chorus, Mesa Mark leads to Mess DualV, clean channels to a
clean amp, cabs by maker and speaker layout (bass cabs to AMPG 4x10,
acoustic bodies to AC), delays to the nearest plain one (Dual Echo to Ping
Pong with its A side). **Left as no match (7):** Step Filter, Ring Mod, Auto
Swell, Hold, Freeze, Bit Smash, and the Volume module; nothing on the GP-50
is like them, so the converter will leave that module off and say so.

**Corrected while checking the picks: no position pairing between two
different effects.** Matching a control by position when the names differ
is sound for the same code (the same algorithm stores it in the same place;
J-120 CL's Gain / VOL), but between two effects it paired nonsense: S-Comp's
Threshold with COMP4's Sustain (they work opposite ways), FAT BB's Bass with
Boost's Gain, Hammy's Position with Pitch's H-VOL, G-Chorus's Volume with
A-Chorus's Tone. Now only names and pairs given in the choices count there;
10 sensible pairs are given (Saturation = Gain, Low = Bass, Gain = Gain 1 ...).
The earlier Vibrato T / Sens mistake was one of these.

**Counts now:** GP-50 to GP-200 same 100, rename 6, close 6, none 0; GP-200
to GP-50 same 69, rename 4, close 195, none 7. Real patches still all in
range (368, 15,016 values). Tests: 3 asserts added (position pairing);
suite 239 pass.

## 2026-11-23: Stand-ins for the no-match effects; EXP off on the GP-50

**Developer:** the effects with no match (Ring Mod and the like) are very
special effects they never use; a reasonable compromise is a chorus with the
module left off. The GP-50 has a jack for an external expression pedal but no
built-in one, so EXP assignments should be off. "I never expected the
conversion to be perfect", and a less-than-perfect copy has value.

**Found when checking it against Valeton Suite's `module50_data.json`:** the
GP-50's modules are fixed, and its PRE takes only Comp, Boost, Filter, Wah,
Pitch and Sim, so a chorus can't go there. Five of the seven no-match effects
sit in the GP-200's PRE, and Auto Swell, Hold and Freeze can also sit in MOD
(Auto Swell in NR too). **Agreed (developer, "yes to all"):**
- **Stand-ins, switched off, at their defaults, no setting carried:** a chorus
  (A-Chorus) in MOD, COMP4 in PRE (Crier, the GP-50's auto-wah, for Step
  Filter, a filter like it), the GP-50's only gate in NR. One per module the
  effect can sit in.
- **Volume** has no GP-50 module to go to: stays *none*, left out and reported.
- **EXP assignments off** on the GP-50; **a wah driven by EXP is switched off**
  with it (else it sits at one fixed setting); **a CTRL or footswitch
  assignment that would switch a stand-in on is dropped.** All three are
  converter rules for stage 3 (DESIGN.md "Converter rules"); where the GP-50
  file keeps EXP and CTRL isn't known yet.

**Built:** a *stand-in* class in the map (`off: true`, every source control
dropped, every target control at its default; `inModule` gives the stand-in
for another module). The tool refuses a stand-in without a reason, with
control pairs, or in a module the effect can't sit in or the stand-in isn't
from; `checkMap` reports one not switched off, carrying a setting, or missing
for a module the effect can sit in. **Shown failing:** before the MOD and NR
stand-ins were added, `make-effect-map.js` stopped with "Hold can sit in MOD
but has no stand-in there" (and Freeze, Auto Swell); the new test feeds each
broken case and checks its message. Review page: the stand-ins are a table
in section 5, with a "stand-in" column in the counts.

**Counts:** GP-200 to GP-50 same 69, rename 4, close 195, stand-in 6, none 1
(Volume); GP-50 to GP-200 unchanged. `--check --patches` over the same
sources as before: 468 patches read, every code known, 18,564 values all in
range. Tests: 1 added; suite 240 pass.

**How often it matters, in the developer's 266 GP-200 patches** (backup zip
and `GP-200\Patches`): every patch has a WAH and a VOL module (a code is
always there, often switched off), so their on/off state matters more than
the effect: WAH V-Wah 186, P-Wah 59, C-Wah 12, Hammy 5, S-Wah 3, B-Wah 1.
Stand-in effects in 14 modules: Hold 5, Step Filter 3, Bit Smash 3, Auto
Swell 2. Also seen (stage 3): boosts and overdrives that can sit in the
GP-200's PRE or DST and wahs from its WAH module all land in one GP-50 module
(22 effects), so module places need rules of their own. No pedal writes.

## 2026-11-23: Status (start here next session)

Supersedes the status entries above. Topic: **GP-50 stage 2: stand-ins and
EXP rules agreed; ready for stage 3.**

**Known:**
- Stage 1 done. Stage 2: map, near matches by kind (102 by Claude), stand-ins
  (entry above); suite 240 pass. Branch `gp50-experiments`, pushed, not
  merged; live site unchanged at `58c0117`.
- **On the pedal now:** the reference zip, byte for byte; on patch 6.
- Patch writes: 1,656 of about 2,000.
- Rebuild the map: `node C:\Users\dpark\Documents\GP-200-Patch-Manager-Web\tools\make-effect-map.js`
  (add `--check`, or `--patches <files, folders or zips>`).
- No open questions.

**Saved up for the developer:**
1. The close lists in `gp50/EFFECT_MAP.md` (sections 2 and 4), if not yet
   looked at: stage 2 is done when they are reviewed.
2. Listening: for stage 3 (GP-200 patches need the developer's OK first).

**Next: stage 3 (the converter):** module places (PRE/DST boosts and
overdrives, the WAH module into the GP-50's PRE, a patch with both), chain
order, on/off, CTRL/EXP (find where the GP-50 keeps them), the converter
rules in DESIGN.md, and the patch's report of what was substituted, dropped
or limited. Don't purge `2026-11-22_gp50-first`, `-write`, `-stage1` or
`2026-11-23_gp50-speed`.

## 2026-11-23: Stage 2 done; the developer's listening test for stage 3

**Developer:** reviewed `gp50/EFFECT_MAP.md`: "as good as it is going to get
without sound tests". Stage 2 done (DESIGN.md).

**Listening test proposed by the developer** (for stage 3, once the converter
works): convert 45 of the GP-200's factory patches into the GP-50's empty
patches (55-99, all 45 identical, entry 2026-11-22) and the GP-50's 55 factory
patches (0-54) into the GP-200's empty patches; then play both pedals side
by side and compare each pair. **Claude's notes on it:**
- **Fits:** in the 2026-09-30 GP-200 backup, 50-B to 63-D are empty ("It's
  GP-200") and exactly 55 in a row, so the 55 go there in order and 64-A to
  64-D stay as scratch. To be checked against the pedal's list on the day.
- **GP-200 writes through the app** (CLAUDE.md: the runner's exception is
  GP-50 only): Claude makes the zip, the developer restores it on the Restore
  screen from 50-B after a fresh full backup. GP-50: the runner, 45 writes
  (1,656 of about 2,000 used so far); the reference zip goes back afterwards.
- **Pick the 45 for coverage**, not the first 45: patches using close
  matches and stand-ins, plus some all-same ones as a control (a "same" pair
  that sounds different points at the converter, not the map).
- **A sheet per pair** (session folder): source, target patch, what the
  report says was substituted, dropped or limited, and a column for the
  developer's verdict (same / close / off), so each listen is recorded.
- **Things that would differ for reasons other than the conversion:** global
  settings (global EQ, output mode), the pedals' output level, EXP-driven
  wahs (off on the GP-50 by rule). Same headphones or monitor for both.
- **Hermetic test to add first:** a GP-50 patch converted to the GP-200 and
  back must come out unchanged where every effect is *same*; no ears needed.

## 2026-11-23: Two points for stage 3 from the developer

- **Patch names:** the GP-50 allows 10 characters, the GP-200 16, so a GP-200
  name may have to change when copied: plain truncation, or something better
  (to discuss in stage 3). Things to weigh then: two names that end up the
  same once cut, and words that shorten well (abbreviations).
- **The 45 GP-200 patches for listening: a consecutive run**, not picked
  across the pedal (developer): A/B is far easier stepping up one patch at a
  time on both pedals. Replaces "pick the 45 for coverage" above; coverage
  can still decide which run of 45 (Claude can count what each run uses).

## 2026-11-23: Status (start here next session)

Supersedes the status entries above. Topic: **stage 2 done; stage 3 (the
converter) next, starting with a discussion.**

**Known:**
- Stages 1 and 2 done (DESIGN.md "Both pedals"). Suite 240 pass. Branch
  `gp50-experiments`, pushed, not merged; live site unchanged at `58c0117`.
- **On the GP-50 now:** the reference zip, byte for byte; on patch 6.
- Patch writes: 1,656 of about 2,000.
- Rebuild the map: `node C:\Users\dpark\Documents\GP-200-Patch-Manager-Web\tools\make-effect-map.js`
  (add `--check`, or `--patches <files, folders or zips>`).
- No open questions.

**To discuss first in stage 3 (developer):** patch names (10 characters on
the GP-50, 16 on the GP-200; the entry above), and the listening test (entry
"Stage 2 done", with a consecutive run of 45 GP-200 patches).

**Stage 3 work:** module places (boosts and overdrives that sit in the
GP-200's PRE or DST, its WAH module into the GP-50's PRE, a patch with both),
chain order, on/off, CTRL/EXP (find where the GP-50 keeps them), the converter
rules in DESIGN.md, the patch's report of what was substituted, dropped or
limited, and the round-trip test (all-same patches unchanged). Don't purge
`2026-11-22_gp50-first`, `-write`, `-stage1` or `2026-11-23_gp50-speed`.

## 2026-11-23: GP-50 patch names: Valeton style (developer)

**Measured** on the 2026-09-30 GP-200 backup (a scratchpad script reading
each `.prst`'s name with `prstFileName`): 194 named patches (not "It's
GP-200"), **75 over 10 characters** (11: 16, 12: 18, 13: 11, 14: 6, 15: 12,
16: 12). A plain cut at 10 makes **9 groups of different names the same**,
all numbered sets whose number is cut off ("Wu Shizheng1-4" → "Wu Shizhen",
"Nathania Jualim1-4", "Angelo Paddeu1/2", ...). Valeton's own GP-50 factory
names (`2026-11-22_gp50-first`) are all 10 or fewer, and shorten by running
words together ("LuxuryRiff", "ModernCore") and with LD/CL/AC ("Smooth LD",
"Tweedy CL", "STD AC").

**Two rules tried on all 75:** (A) cut, keeping a trailing number: 0 groups
the same; (B) Valeton style: keep the number, Lead→LD, Clean→CL, drop small
words (of, the, a, and, in), run words together, cut: 0 groups the same.
Examples (cut / B): "Lack of Ox" / "LackOxygen", "Nathania J" /
"NathaniaJ3", "Modern Cle" / "Modern CL", "Slow Danci" / "SlowDancin" (B
keeps more letters, but may read less easily). One flaw found in the trial:
"Friedman BE100" came out "Friedma100", the number taken as a patch number;
only 1-2 digits after a letter count, and not when they're part of a word
like "BE100".

**Developer chose B** (DESIGN.md, "Converter rules"). Duplicates that remain
are kept and reported; the GP-200 already has some ("JCM800 Recipe" twice).

**The 10-character limit** (developer, after the above): the GP-50's display
is 10 characters wide and Valeton Suite allows only 10, though the file has
room for 16. So the converter never writes more than 10, and no test write
of a longer name is needed. Whether the pedal shows punctuation the rule
keeps (. and ') as typed shows up in the listening writes, which carry real
names. Brackets are dropped when words are run together ("FatBirdWah"), as
in the trial the developer chose from (DESIGN.md).

## 2026-11-23: Listening test: which run of 45 GP-200 patches

**Counted** on the 2026-09-30 backup (scratchpad script: each patch's
switched-on modules, enabled flag at block +5 per the CLI's `PROTOCOL.md`,
classed by `gp50/effect-map.json` `toGp50`; the Volume module left out, as
it has no GP-50 module and is on in every patch):
- Empty patches: 1-A, 45-A, 45-B, 50-B to 64-D. Runs of 45 with no empty
  patch lie in 1-B to 44-D only (131 runs). 50-B to 63-D is 55 empty in a
  row, for the GP-50's 55 factory patches; 64-A to 64-D stay scratch.
- Whole pedal, switched-on modules: close 617, same 362, rename 6, stand-in
  5. **No patch converts all-same:** every one has at least one close module
  (most often RVB Sweet Space 64, PRE S-Comp 59, DLY Digital Delay S 50,
  NR Gate 3 45). So the planned all-same control pairs don't exist; a
  same-heavy run is the nearest thing.
- Runs (close / same / stand-ins): 1-B to 12-B 135 / 117 / 3 (and four
  "(Wah)" patches, the EXP-wah rule); 16-B to 27-B 124 / 125 / 1 (most
  same); 33-D to 44-D 176 / 18 / 0 (mostly close).

**Agreed with the developer:** **1-B to 12-B first** (most kinds of change;
the four wah patches will differ by design, the wah being switched off).
Depending on the results, **33-D to 44-D next**, as a test of the near
matches. Each run is 45 GP-50 writes plus 45 to put the reference back
(1,656 of about 2,000 used so far).

## 2026-11-23: Stage 3: patch layouts, the converter, copying

**Patch layouts** (scratchpad scripts over the 2026-09-30 GP-200 backup, 256
patches, and the GP-50's factory patches in `2026-11-22_gp50-first`, 102
files). Both files are records of [u16 tag, u16 length, value].
- **GP-200**, beside what `PROTOCOL.md` has: 0x36 u16 **tempo** (120 in 246,
  250 in 6), 0x38 u16 **patch volume** (50 in 225, 30-100 in artist
  patches). 0x8C is a record (tag 8, 16 bytes) whose 0x94-0x9E is the
  **chain order**, the 11 module numbers in playing order: **160 of 256 are
  not the default order** (74 NR, VOL, PRE, WAH, DST, ...; 52 WAH, NR, DST,
  AMP, CAB, PRE, ...). `PROTOCOL.md` says 0x8C-0x9F is 0 "in every real
  sample seen"; our backup's isn't (to tell the CLI repo; nothing here
  depends on it). Effect blocks are records too (tag 0x14, 68 bytes): +4 the
  module number (always the block's own), +5 on/off. 0x3B8: 9 **EXP**
  records (tag 0x0C): id 00-02, 10-12, 20-22, module (FF none), control, two
  floats; 250-256 of 256 have EXP 1 on the volume module and EXP 2 on the
  wah's control 3, nothing else. 0x448: 3 **CTRL** records (tag 0x10): n,
  module, v (the v the pedal changes, journal 2026-10-01, is in these).
  Not known: 0x3A (1 in three "(Wah)" patches), 0x3C (0-11), 0x92-0x93.
- **GP-50**, same offsets in all 102: tag 1 holds 2001 (u8, 50 in 92: taken
  as **patch volume**), 2002 (u32, 120 in all: taken as **tempo**), 2003-200A
  (the same in all: taken as EXP); tag 2 holds 3001 (u32, a bit per module:
  **on/off**, 0 in the 45 empty patches), 3002 (**chain order**, 10 bytes;
  5 factory patches move PRE or MOD; the gate is first in all 102), 3003
  codes, 3004 values; tag 3, 10 bytes: two u32 that look like **CTRL module
  masks** (09 Solo Wah: DLY and RVB) and 2 bytes (05 05 in the empties).
- Not confirmed on the pedal: which 3001 bit is which module (taken in
  module order), 2001 and 2002, CTRL on either pedal, whether the GP-50
  takes the gate anywhere but first.

**The converter** (`gp50/convert.js`; rules in DESIGN.md). Notes from
building it:
- Run over all 256 GP-200 patches and the 101 GP-50 patch files: none
  refused. GP-200 to GP-50 orders: 100 put the gate after the amp, as the
  GP-200's default order does.
- A delay Time of 4 came out "limited 4 -> 20": the delay was synced, so 4
  is a note length. Synced Time/Rate are now carried as they are when the
  target is synced too.
- Renames ("Gate -> Gate 1") and filled defaults of same effects made every
  report long and said nothing was lost; they're left out.
- The base for a GP-50 patch is its empty patch "GP-50" (55-99 as they
  came), embedded; rebuilt, it matches `55-GP50.prst` byte for byte.

**Tests:** `tests/gp50-convert.test.js` (12) and `tests/gp50-copy.test.js`
(6): names, a GP-50 patch of same effects through the GP-200 and back
unchanged, order, the wah and stand-in rules, two modules for one, sync,
CTRL/EXP notes, refusals, the GP-200 gate, copy and convert end to end on
the fake pedals. Shown to fail: a shifted on/off bit, order ignored, values
off by one, and the GP-200 sent editor mode (each caught). Suite **258 pass**.

**Copying** (`gp50/cli/copy.js`, the runner's `copy` and `convert`; the
developer's Q11). `midi_bridge.py --pedal gp200` opens the GP-200 port and
refuses anything but its identity query and read requests; `copy.js` checks
the same, and never sends the handshake (editor mode). Ports now: only
"GP-50" (the GP-200 isn't plugged in); with `--pedal gp200` the bridge says
"0 MIDI input ports are named GP-200" and stops.

**Session `2026-11-23_stage3-listening`:**
- `check` against the reference: MATCH, 100 of 100, on patch 6.
- GP-50 factory patches 0-54, taken from the reference zip into
  `gp50_factory_00-54` (the first folder holds two exports of patch 51),
  converted: `gp200_converted_convert_2026-11-23T22-31-05.zip`, 55 patches,
  50-B to 63-D, checksums valid; sheet
  `listening_convert_2026-11-23T22-31-05.csv`. All 55 say CTRL not carried;
  other notes: Plate (5), EV 4x12 -> UK TD (4), Detune left out, no free MOD
  (2), Rev Echo and Sweet Space close (2 each). Not written anywhere yet.

## 2026-11-23: Two answers from the developer; a simpler listening plan

- **The gate's place** (developer): with digital effects it hardly matters,
  as they add no noise; it must not come after delay or reverb, where it would
  cut the repeats short. The GP-50 lets it be moved (Valeton Suite). Counted:
  none of the 256 GP-200 patches and none of the GP-50 factory patches has
  the gate after delay or reverb, and the converter keeps the source's order,
  so nothing changes. DESIGN.md "Converter rules".
- **No copy command for the listening run** (Claude, after the developer
  asked why one was needed, since the web app reads and writes the GP-200
  fine): the plan already has the developer take a fresh full GP-200 backup
  in the app before restoring to 50-B, and that backup holds 1-B to 12-B.
  So Claude converts those from the file and writes them to the GP-50 with
  the runner's `restore`, as in stage 1. Both pedals needn't be plugged in at
  once, and the new GP-200 read path isn't relied on. `copy` stays for later
  (Q11, stage 4); it's tested on the fake pedals only.

## 2026-11-23: Status (start here next session)

Supersedes the status entries above. Topic: **stage 3: converter built and
tested; next, the listening run.**

**Known:**
- Stages 1 and 2 done. Stage 3: names, run of 45, gate and plan decided
  (entries above); converter, `copy` and `convert` built. Suite 258 pass.
  Branch `gp50-experiments`, pushed, not merged; live site unchanged at
  `58c0117`.
- **On the GP-50 now:** the reference zip, byte for byte; on patch 6.
- Patch writes: 1,656 of about 2,000. The listening run adds 45, and 45 to
  put the reference back.
- Ready in `C:\Users\dpark\Documents\GP-200-testing\2026-11-23_stage3-listening`:
  `gp200_converted_convert_2026-11-23T22-31-05.zip` (the GP-50's factory
  patches 0-54 for the GP-200's 50-B to 63-D) and its sheet
  `listening_convert_2026-11-23T22-31-05.csv`.
- Open question: Q11 (copy pedal to pedal in the app, for stage 4).

**The listening run, in that folder:**
1. The developer: a full GP-200 backup in the web app, saved into the
   session folder; check in the patch list that 50-B to 63-D are empty.
2. Claude, from that backup: `node C:\Users\dpark\Documents\GP-200-Patch-Manager-Web\gp50\cli\run.js convert <the 45 files 1B to 12B> --start 55 --out .`,
   then `node C:\Users\dpark\Documents\GP-200-Patch-Manager-Web\gp50\cli\run.js restore <the converted zip> --start 55 --reference ..\2026-11-22_gp50-first\gp50_all_2026-11-22T21-17-41.zip --write --out .`
   (every patch read back).
3. The developer: Restore `gp200_converted_convert_2026-11-23T22-31-05.zip`
   from 50-B in the web app.
4. Listening, pair by pair, with the two sheets (verdict: same / close /
   off). Also: what CTRL switches on GP-50 patch 9 (Solo Wah); the file
   suggests delay and reverb, which would confirm its CTRL layout.
5. Afterwards: the reference back on the GP-50 (Claude); the GP-200's 50-B to
   63-D back from the backup if wanted (the developer).

Don't purge `2026-11-22_gp50-first`, `-write`, `-stage1`,
`2026-11-23_gp50-speed` or `2026-11-23_stage3-listening`.

## 2026-11-23: Overnight: GP-200 1-B to 12-B on the GP-50; listening roadmap

The developer, leaving for the night with both pedals plugged in: nothing on
either needs keeping ("a factory reset of either or both would be fine");
asked for whatever progress could be made towards tomorrow's listening, and a
roadmap of which patches to compare.

**Change of plan, and why:** the listening plan had the developer take the
GP-200 backup in the app first. With both pedals plugged in and the
developer away, Claude read the GP-200 itself through the runner's
read-only path (`readGp200Slots` in `gp50/cli/copy.js`, from a scratchpad
script). Everything else is the plan's commands. No GP-200 write (CLAUDE.md):
the GP-50 to GP-200 restore stays the developer's, in the app.

**Session `2026-11-23_stage3-listening`:**
- Ports: in "GP-50", "Valeton GP-200 Subdevice"; out "", "GP-50", "Valeton
  GP-200 Subdevice" (`midi_bridge.py --list`).
- GP-200 read, all 256: 8.5 s, 4 re-reads (Q12), 0 skipped:
  `gp200_all_patches.zip`. `compare-zips` against
  `GP-200\Backups\2026-09-30_full-backup.zip`: **251 identical**; 36-D to
  37-D differ, named "Template" now vs "JCM800 Recipe"/"DefaultName" then
  (the Template-screen tests of October). So the runner's GP-200 read gives
  the same bytes as the CLI-checked backup. 50-B to 63-D: 55, all "It's
  GP-200".
- `convert` of 1-B to 12-B (`gp200_1B-12B\`, 45 files) `--start 55`:
  PASSED, 45 converted, 0 refused: `gp50_converted_convert_2026-11-24T02-26-51.zip`,
  sheet `listening_convert_2026-11-24T02-26-51.csv`.
- `restore` of that zip `--start 55` with the 2026-11-22 reference: **45 of 45
  written and read back identical**, 26.5 s, 0 started again, selected 6
  before and after. One "patch list changed" (`12 1b 02`) per write, as in
  stage 1. `info` afterwards: 0-54 the factory names, 55 "50s Plexi" to 99
  "Hard Rock".
- Patch writes: **1,701** of about 2,000.
- `ROADMAP_listening.md` in the folder: the one step left for the developer
  (Restore `gp200_converted_convert_2026-11-23T22-31-05.zip` from 50-B), what
  differs by design (CTRL, EXP wahs, stand-ins), and a table per direction,
  pair by pair, with what to listen for (scratchpad script over the two
  sheets). Part A (GP-200 to GP-50): every pair has swapped modules; 3
  EXP-wah patches (2-B, 4-A, 6-D), stand-ins in 8-C, 9-C, 10-C, Detune left
  out of 4-C. Part B (GP-50 to GP-200): **42 of 55 are control pairs** (only
  CTRL not carried), so a difference there points at the converter or a
  global setting.

## 2026-11-23: Status (start here next session)

Supersedes the status entries above. Topic: **stage 3: listening run ready;
the developer listens.**

**Known:**
- Stages 1 and 2 done. Stage 3: converter built, suite 258 pass; GP-200 1-B
  to 12-B converted and on GP-50 55-99 (entry above). Branch
  `gp50-experiments`, pushed, not merged; live site unchanged at `58c0117`.
- **On the GP-50 now:** 0-54 factory (the reference), 55-99 the converted
  GP-200 patches; on patch 6. **On the GP-200:** as in `gp200_all_patches.zip`
  (50-B to 63-D empty) until the developer's restore.
- Patch writes: 1,701 of about 2,000.
- Open questions: Q11 (copy pedal to pedal in the app), Q12 (GP-200 reads
  from the runner needing re-reads).

**At the start of the next session** (developer, 2026-11-24, before a
reboot): repeat to the developer, step by step, what they are to do (1 and 2
below, with the file names and the roadmap's "Before listening" points).

**Next, from `ROADMAP_listening.md` in
`C:\Users\dpark\Documents\GP-200-testing\2026-11-23_stage3-listening`:**
1. The developer: Restore `gp200_converted_convert_2026-11-23T22-31-05.zip`
   from 50-B in the web app.
2. The developer: listen, part B (control pairs first, to level-match), then
   part A; verdicts in the sheets or in chat. CTRL on GP-50 patch 9.
3. Claude: look into anything "off"; record verdicts here.
4. Then: another run (33-D to 44-D) if wanted; the GP-50 reference back
   (optional now, developer: nothing needs keeping).

Don't purge `2026-11-22_gp50-first`, `-write`, `-stage1`,
`2026-11-23_gp50-speed` or `2026-11-23_stage3-listening`.

## 2026-11-24: GP-200 restore of the converted GP-50 patches: nothing stored

The developer ran step 1 of the listening roadmap: the live site (58c0117),
Edge, Restore from 50-B, `gp200_converted_convert_2026-11-23T22-31-05.zip`
(55 patches). Both pedals plugged in. Log:
`2026-11-23_stage3-listening\gp200_web_2026-11-24T19-36-14.log`.

**Seen:**
- **0 of 55 verified.** Each patch took the full 3 s of read-backs; every
  read-back still held the empty patch ("It's GP-200": name, chain order
  0..10, all modules off), so the pedal stored none of them. 50-B was the same
  in all 106 reads; others varied between reads (an "unreadable" read, and
  some bytes), as a slot being read with errors would.
- No patch name changed, on the pedal or in the app's list.
- **Reads were flaky too:** the patch list on connect needed 9 re-reads
  (timeouts with 0 of 7 chunks), the one after the restore 17. The app's
  reads had 0 re-reads in every run of September and October. Q12 (4
  re-reads from the runner overnight) is the same kind of thing.

**The converted files, against a real GP-200 export** (scratchpad script):
the same 1224 bytes, the same header and tail, a valid checksum. They differ
from the pedal's own empty patch only in the PC-software stamp (never sent),
the slot mirrors (the upload sets them), the name, the chain order and the
effect blocks. Block headers (`14 00 44 00 k on 0f 00`) are as in real
patches; no parameter is NaN or infinite. 49 of 55 have the chain order
`04 00 01 02 03 05 06 07 08 09 0a`, which one real patch (from 1-B to 12-B)
also has. Nothing in the files explains a pedal refusing them.

**Two explanations left:** (a) something in the converted patches' content
the pedal rejects, which a byte-level look doesn't show; (b) the GP-200 isn't
storing writes in its present state (both pedals plugged in, reads failing
now where they never did). One test tells them apart: restore one patch the
pedal itself made (`gp200_1B-12B\1B_50s Plexi.prst`, read from it overnight)
to the empty 50-B, nothing else changed.

**Follow-up (developer, same day):** the patch list loaded every name on
connect (the timeouts were first attempts; every slot read on a retry). The
developer then restored one of their own old `.prst` files to 50-B: **not
stored either.** So the converter is ruled out; the GP-200 isn't storing the
app's writes in its present state. Next: a save from Valeton's GP-200 editor,
with nothing else changed, to see whether the pedal takes writes from any
tool.
- **Valeton's GP-200 editor** (developer, nothing else changed): it reported
  the patch imported successfully, but the name on the pedal didn't change.
  So the pedal isn't storing writes from any tool. The GP-50 was plugged in
  the whole time, switched off and charging; its USB ports still show up
  (the app's log lists "GP-50" in and out).
- Next, before any factory reset: unplug the GP-50, power-cycle the GP-200,
  then repeat the one-patch restore from the app.
- **GP-50 unplugged, GP-200 power-cycled, other USB cables and power
  supplies** (developer): still not stored, from the app or Valeton's editor.
  The app's patch list took about 10 s to fill on connect (it took 0.3 s in
  October: journal, Resolved). So the GP-200 itself is slow to answer reads and
  doesn't store writes, with nothing else plugged in.
- Next: save a patch from the pedal's own controls (no USB involved). If that
  fails too, the fault is in the pedal's storage; factory reset next. Backups:
  `gp200_all_patches.zip` (2026-11-23, this folder) and
  `GP-200\Backups\2026-09-30_full-backup.zip`.
- Valeton's editor's slot-to-slot copy: the editor shows it done, the pedal
  doesn't (still USB). Firmware 1.8.0, unchanged. The developer recalls a
  similar fault long before these apps (the software said done, the pedal
  didn't have it); what fixed it then isn't remembered.
- **Factory reset** (developer): didn't help; writes from the app and
  Valeton's editor still not stored, after a power cycle and another USB port.
  But the reset itself did rewrite the patches (the names went back to the
  defaults), so the pedal can still write its own storage: the fault looks
  like the pedal's handling of writes over USB, not its memory. Reads still
  work in both tools. Next: the developer is considering reinstalling
  firmware 1.8.0 with Valeton's own updater.

## 2026-11-24: GP-200 writes not stored: the Windows driver (fixed)

**Cause and fix (developer):** a known incompatibility between the driver
Windows usually gives the Valeton pedals and Web MIDI. The developer had
switched the driver by hand in Device Manager long ago; a Windows update
seems to have put the old one back. Switching it again fixed the GP-200:
writes are stored again from Valeton's editor and from this app, and the
patch list on connect fills much quicker. The developer switched the GP-50's
driver too. (Journal 2026-11-22 has VLTN's note on the same thing: Windows 11
can give the pedal the "USB MIDI 2.0" driver; the one to use is Microsoft's
"USB Audio Device", `usbaudio`.) The earlier, similar fault the developer
remembers was probably the same.

**So the troubleshooting above was chasing the wrong thing.** The converter
and the app were never at fault; the factory reset wasn't needed.

**What still holds, and why:**
- The overnight GP-200 read (`gp200_all_patches.zip`) was made under the
  wrong driver, but it matched the September backup in 251 of 256 patches and
  the 5 others are the October Template tests. Its data is good.
- The GP-50 writes overnight were each read back identical (and the GP-50
  sounds were never in doubt). The converted files of both directions were
  made from good data and stay valid.
- **Changed:** the GP-200 was factory reset, so its patches are now the
  factory set, not those in `gp200_all_patches.zip`, and part A of the
  listening needs the GP-200's 1-B to 12-B back as they were.

**Signs to remember** if it comes back: the list on connect slow (about 10 s
instead of under a second) with first-attempt read timeouts, and every write
"not verified" with the read-back still the old patch, in Valeton's editor
too (it says done; the pedal doesn't change). Check the driver in Device
Manager first. Open questions: Q12 (probably this), Q13 (tell users).

## 2026-11-24: GP-200 back as planned; Q12 closed

With the driver fixed, the developer ran the two restores in the web app:
`gp200_all_patches.zip` (last night's read) from 1-A, then
`gp200_converted_convert_2026-11-23T22-31-05.zip` from 50-B. Both without
errors and fast; the names changed on the pedal and in the app.

**Claude's check, reads only** (scratchpad script over `readGp200Slots`, as
overnight), into `2026-11-23_stage3-listening\after-driver-fix_2026-11-24\`:
- Ports now "GP-200" in and out (was "Valeton GP-200 Subdevice" under the
  other driver); the app and the runner both found it.
- **All 256 read in 0.4 s, 0 re-reads, 0 skipped** (8.5 s and 4 re-reads
  last night): `gp200_all_patches.zip`. Q12 closed.
- Against the expected state (last night's read with 50-B to 63-D replaced by
  the 55 converted files), by the write verify's rule (PC-software stamp, slot
  mirrors, tail live bytes and dead bytes ignored; 302,592 bytes): **252
  identical, 4 with pedal-managed bytes only, 0 different.** The check can
  fail: against last night's read it reports the 55 converted slots.
- Small, harmless: the converter's GP-200 files carry the skeleton's
  PC-software stamp (`4d 52 41 50 94 04`) and slot mirrors (`0x92`), not a
  patch's (`00 00 04 00 01 00`); neither is sent in an upload. Left as is.

**Now on the pedals:** GP-200 1-A to 50-A and 64 as last night (1-B to 12-B
the sources of part A), 50-B to 63-D the converted GP-50 factory patches.
GP-50 as last night (0-54 factory, 55-99 converted). Ready for listening.

## 2026-11-24: First listening verdicts; CTRL wanted

**Verdicts (developer):** the first 4 pairs tried: "the feel and vibe of the
conversions is great". Not expected to be perfect ("the two units will always
have their own colour"), "but the algorithm is definitely working". Swapping
the guitar between the pedals is slow and risks loud pops (volume down before
every swap); there's no A/B switch here.

**CTRL (developer):** both pedals have two CTRL switches by default. The
developer's own convention: CTRL 1 switches the DST module, CTRL 2 the MOD
module. Asked why the converter doesn't at least carry CTRL 1 and 2.

**Why it doesn't yet, and what's known** (Claude): the converter leaves CTRL
out because the GP-50's CTRL layout is a guess (stage 3 entry: tag 3, two
u32 that look like module masks), and so is which bit of a mask is which
module. A wrong guess would put a switch on the wrong module, silently.
Claude should have put this to the developer as a question, not only a note.
The GP-200 side reads plainly from the September backup (192 patches with a
CTRL, scratchpad tally): three records at 0x448, each naming **one module**
(record 3 always module 11); records 1 and 2 are CTRL 1 and 2: PRE/DST 43,
PRE/DLY 14, DST/DLY 14, DST/MOD 13 (the developer's convention), PRE/MOD 9,
and 18 other pairs. Their third byte (0, 1 or 2) is the pedal-managed byte of
2026-10-01, so probably the switch's state, not a setting.

**To confirm the GP-50 side:** one patch on the GP-50 with CTRL 1 = DST and
CTRL 2 = MOD, saved by the developer (on the pedal or in Valeton Suite); Claude
reads it (reads only) and compares it with the file written there. That shows
both masks and two modules' bits; factory patch 09 (DLY and RVB, if the guess
is right) is a second check. Then the converter carries CTRL 1 and 2 both ways,
reporting any it can't (a module the other pedal lacks, a stand-in).
- **Developer's better plan, taken:** start from a GP-50 patch that already
  has CTRL assignments, copied to a free patch; the developer reads its CTRL
  settings off the pedal, changes them, saves; the diff gives two known states
  instead of one. Claude: GP-50 backup of all 100 as the reference
  (`after-driver-fix_2026-11-24\gp50_all_2026-11-24T22-05-39.zip`, 0
  retries), then factory **47 Bass Drive copied to patch 99** (was the
  converted 12-B Hard Rock): written and read back identical, 1.0 s, selected
  47 before and after. Patch writes: 1,702.

## 2026-11-24: CTRL confirmed on the GP-50; the converter carries CTRL 1 and 2

**The test (developer's plan):** GP-50 patch 99 held a copy of factory 47
Bass Drive. The developer read its CTRL off the pedal: CTRL 1 = PRE, CTRL 2
= DST, the same as 47 itself (so the copy carried CTRL). They changed it to
CTRL 1 = NR, CTRL 2 = EQ and saved. Claude read 99 back (reads only;
`after-driver-fix_2026-11-24\99-Bass Drive.prst`) and compared it with the
factory file: **3 bytes differ**: 0x14 (the header CRC), 542 `02 -> 01`, 546
`04 -> 20`. So tag 3 is CTRL 1 and CTRL 2 as u32 masks, **bit m = module m**
in the GP-50's module order (NR 1, PRE 2, DST 4, AMP 8, CAB 16, EQ 32, MOD 64,
DLY 128, RVB 256). Factory 09 Solo Wah is 128/256, DLY and RVB, as guessed
before. 8 of the 55 factory patches put two modules on one CTRL (e.g. 01 Neo
Soul: CTRL 2 = DLY + RVB). The 2 bytes after the masks (5 or 6) didn't change;
not known, kept as they are.

**GP-200 side** (from the September backup, entry above): records 0 and 1 at
0x448 are CTRL 1 and 2, one module each. Not yet checked on the pedal; 7
patches have PRE on both (e.g. 9-C Step Up 1), which is odd but may be real.

**Converter** (`gp50/convert.js`; rule in DESIGN.md): CTRL 1 and 2 go to the
module the effect went to. Left out, with a note: a module whose effect didn't
go over, a stand-in, a wah switched off for EXP; and on the GP-200, every
module after the first (in playing order) on one CTRL. **Tests:** 4 new, 1
changed; suite **262 pass**. Each new check shown to fail: a mask bit off by
one (2 tests fail), the playing order reversed (1), masks written one byte off
(4).

**Re-converted** into `2026-11-23_stage3-listening\ctrl_2026-11-24\`:
- GP-200 1-B to 12-B -> GP-50: `gp50_converted_convert_2026-11-24T22-19-57.zip`,
  45, 0 refused. CTRL notes: only 6-D (CTRL 1 on PRE, which lost the GP-50's
  PRE to the wah) and 9-C (both on PRE, a stand-in).
- GP-50 0-54 -> GP-200: `gp200_converted_convert_2026-11-24T22-19-50.zip`, 55, 0
  refused. CTRL notes: 01, 02, 11, 21, 43 (a second module on one CTRL), 02 and
  43 (CTRL 1 on PRE, not carried over).
- **Tool fault:** both converts ran in the same second and the second
  overwrote the first's sheet (the names carry a stamp to the second; the log
  is appended to). The first was run again a few seconds later. To fix: a
  name that's taken gets a suffix.
- GP-50 backup (100, 0 retries) as the reference, then the 45 written to
  **GP-50 55-99: 45 of 45 read back identical**, 27.9 s. Patch writes: 1,747.
  (Patch 99 is Hard Rock again; the CTRL test patch is kept as the file above.)

**For the developer:** restore `ctrl_2026-11-24\gp200_converted_convert_2026-11-24T22-19-50.zip`
to the GP-200 from 50-B, then check CTRL on a few pairs, including one of
the GP-200's own (1-B to 12-B) against the pedal's screen, to confirm the
GP-200 side.

## 2026-11-24: GP-200 CTRL: probably four masks, not the 0x448 records

**The developer (2026-11-24):** a CTRL switch can turn several modules on or
off together. On the GP-200 all 11 modules look assignable to one CTRL; on the
GP-50 up to 3 per switch. So GP-200 to GP-50 can't always be exact, the other
way should be; heuristics needed when a GP-200 CTRL has more than 3. The
GP-50 test (entry above) had one module on each CTRL.

**What that showed (Claude, reads of files only):** the converter's GP-200
CTRL (three 8-byte records at 0x448, one module byte each) can't hold several
modules, so that reading is in doubt. Scanning which bytes vary across the
September backup (`GP-200\Backups\2026-09-30_full-backup.zip`, 256 patches)
found **four 12-byte records at 0x460**: `0f 00 08 00`, an index 0-3,
`00 00 00`, then a u32 whose low 11 bits read as one bit per GP-200 module
(PRE 0, WAH 1, DST 2 ... VOL 10). Valeton's GP-200 editor names "CTRL 1" to
"CTRL 4" (`English.lng`, beside "Stomp Mode" and "Footswitch"). So these are
very probably CTRL 1-4, and the 0x448 records something else (record 2's
module is always 11, which isn't a module).
- In 1,024 masks: at most **3 modules on one CTRL**; 14 have 2 or more (e.g.
  1-C Clean FUZZ CTRL 1 = PRE + DLY, 7-B Dizzy Devil CTRL 1 = EQ + RVB). 72
  patches have no CTRL at all.
- **Bits 11-15 are set in 73 masks**, all in patches 1-4 and 33-35 (A-D),
  the empty patch "It's GP-200" among them (CTRL 1 `0x3001`). Not modules
  (there are 11); meaning unknown.
- The two readings disagree often: 1-C old PRE/DST, masks PRE+DLY / DST / MOD
  / RVB; 3-B old PRE/MOD, masks PRE / EQ+MOD / DLY / none; 7-B old PRE/RVB,
  masks EQ+RVB / none / none / none.
- On the pedal now, 50-B to 63-D (converted before CTRL was carried) have
  no CTRL in either reading: the masks are 0, as in the converter's skeleton.
- **So yesterday's CTRL conversion is probably wrong in the GP-200 half:**
  GP-200 to GP-50 took CTRL from the 0x448 records; GP-50 to GP-200 wrote
  there. The GP-50 half (tag 3, bit per module) stands: confirmed on the
  pedal, and 8 factory patches already hold two modules on one CTRL.

**To settle it (asked of the developer, reads only, nothing saved):** CTRL 1
to 4 on the GP-200 for 1-C, 3-B and 7-B (they're as in the September backup
on the pedal now). The masks predict the lists above; the old records predict
one module on CTRL 1 and 2 only.

**Proposed rules if the masks are confirmed** (for the developer's OK):
- GP-200 to GP-50: CTRL 1 and 2 go to the GP-50's CTRL 1 and 2; CTRL 3 and 4
  have nowhere to go (the GP-50 has two) and are reported. Each module goes to
  the module its effect went to, left out as now (not carried, a stand-in, a
  wah switched off for EXP); two that land on one GP-50 module (PRE and WAH)
  count once. **More than 3 left: the first 3 in playing order are kept**, the
  rest reported. Never needed in the backup (at most 3), so a simple rule is
  enough.
- GP-50 to GP-200: every module carried bit for bit (a GP-200 mask holds
  them all); CTRL 3 and 4 none; bits 11-15 as the skeleton has them until
  their meaning is known.
- The old 0x448 records left as the skeleton has them.
- No more GP-50 samples needed for the format: bit per module is confirmed,
  and factory patches already hold two per CTRL.

**Held:** the restore of `ctrl_2026-11-24\gp200_converted_...22-19-50.zip`
(yesterday's next step) until this is settled; it would write CTRL into the
wrong place. Tool fault from yesterday (sheets overwritten in the same
second) still to fix.

## 2026-11-24: GP-200 CTRL: eight masks, confirmed on the pedal; converter changed

**The developer's readings** (GP-200, nothing saved): all 8 footswitches can
be CTRL switches; in patch select mode (the only mode the developer uses)
just two, the others being bank up/down and the bank's 4 patches.
- 1-C Clean FUZZ: CTRL 1 PRE + DLY (both off when the patch is selected),
  CTRL 2 DST (on), CTRL 3 MOD (on), CTRL 4 RVB (on), CTRL 5-8 nothing.
- 3-B Vintage OD: CTRL 1 PRE (off), CTRL 2 EQ + MOD (both off), 3-8 nothing.
- 7-B Dizzy Devil: CTRL 1 EQ + RVB (on), 2-8 nothing.

**Against the two readings:** the masks predicted every one of these except
3-B's CTRL 3; the 0x448 records got 7-B's and 1-C's CTRL 1 wrong. So the
masks are CTRL, and there are **eight records, not four** (the entry above
missed CTRL 5-8: `0f 00 08 00 n` at 0x460 + 12n for n 0-7; 5-8 are empty in
all 256 patches of the backup). The on/off states the developer gave match
the module blocks' on bits. The 0x448 records' meaning stays unknown; kept
as they are.
- **Not explained: 3-B's CTRL 3** is `0x9900`, DLY's bit plus bits 11, 12,
  15, but the developer saw nothing there. Its CTRL 1 and 2 have high bits too
  and read right. Open (Q14); it doesn't touch copying, which carries CTRL 1
  and 2 only.

**Converter** (`gp50/convert.js`; DESIGN.md "Converter rules", CTRL):
GP-200 CTRL is read from and written to the eight masks; GP-200 to GP-50
carries CTRL 1 and 2, up to 3 modules each (the first in playing order),
reports CTRL 3-8 and any module over 3; bits 11-15 are logged, not carried.
GP-50 to GP-200 carries every module of CTRL 1 and 2; CTRL 3-8 none.
**Tests:** 4 CTRL tests rewritten, 2 new (the developer's three patches as
read; more than 3 on one CTRL); suite **265 pass**. Each new check shown to
fail: records 4 bytes off (15 tests fail), a cap of 4 (1), a mask bit off by
one (4), the playing order reversed (1), only the low byte written (4).
(A first try at that showed 0 failures for every one: the count looked for
TAP's "not ok" in Node's other report format. Counted again with
`--test-reporter=tap`.)

**Tool fault fixed:** a sheet or zip name already in the folder gets `-2`,
`-3` ... (`freeTag` in `gp50/cli/run.js`; test in `gp50-copy.test.js`, shown
to fail). It happened at once in the real run below: both converts in one
second, the second saved as `...22-46-57-2`.

**Re-converted** into `2026-11-23_stage3-listening\ctrl8_2026-11-24\`:
- GP-200 1-B to 12-B -> GP-50: `gp50_converted_convert_2026-11-24T22-46-57.zip`,
  45, 0 refused. CTRL 1/2 notes only for 4-C (MOD's effect didn't go over),
  6-D (PRE lost to the wah), 8-C and 9-C (PRE a stand-in). E.g. 1-C is now
  GP-50 56 with CTRL 1 PRE + DLY, CTRL 2 DST. 70 notes for CTRL 3-8 (most
  patches have CTRL 3 or 4 set).
- GP-50 0-54 -> GP-200: `gp200_converted_convert_2026-11-24T22-46-57-2.zip`,
  55, 0 refused; CTRL notes only 02 and 43 (CTRL 1 on PRE, which didn't go
  over).
- GP-50 backup as the reference (`gp50_all_2026-11-24T22-47-25.zip`, 100, 0
  retries), then the 45 to **GP-50 55-99: 45 of 45 read back identical**,
  28.4 s. Patch writes: **1,792**.
- Supersedes `ctrl_2026-11-24\` (CTRL from the wrong place on the GP-200
  side); don't use its GP-200 zip.

**For the developer:** restore `ctrl8_2026-11-24\gp200_converted_convert_2026-11-24T22-46-57-2.zip`
to the GP-200 from 50-B; then CTRL on a pair or two, e.g. GP-50 56 (from 1-C:
PRE + DLY / DST) against the GP-200's 1-C.


## 2026-11-24: More than one module per CTRL: data, a GP-50 test, heuristics

**The developer:** does Claude need more GP-50 data (the CTRL test had one
module per switch, a GP-50 CTRL takes up to 3)? And the heuristic for a
GP-200 CTRL with more than 3 needs discussing.

**What the data has** (reads of files only):
- GP-50 factory 0-54: 110 CTRLs; 20 empty, 84 one module, **6 two** (01 Neo
  Soul CTRL 2 DLY+RVB; 02 Star Night CTRL 1 PRE+MOD, CTRL 2 DLY+RVB; 11 Flow,
  21 Eddie Solo, 43 Nebula), **none three**. So two modules are seen only in
  the bytes, three not at all.
- GP-200 September backup: 2,048 CTRLs (8 per patch); 496 one module, 12
  two, **2 three** (28-C and 28-D, CTRL 2 DST+EQ+DLY), **none over 3**. The
  over-3 rule never applies to the developer's patches; it's for others'.
  Common pairs: DST+NR (6), PRE+DLY (3).

**GP-50 test, set up:** GP-50 backup as the reference
(`ctrl3-test_2026-11-24\gp50_all_2026-11-24T22-57-28.zip`, 100), then patch
99 (the converted 12-B Hard Rock) rewritten as **"CTRL Test"**: CTRL 1 =
PRE + DST + DLY (`0x86`), CTRL 2 = MOD + RVB (`0x140`); against the original,
only the name, the header CRC and bytes 542 and 547 differ. Written and read
back identical, 0.9 s; selected 99 before and after. Patch writes: **1,793**.
For the developer: read CTRL 1 and 2 of patch 99 off the GP-50 (select
another patch and come back first), and of factory 02 Star Night (the bytes
say PRE+MOD / DLY+RVB). That checks three modules written by this tool and
two in a patch Valeton made.

**Heuristic options for over 3** (for the developer to choose; the converter
now keeps the first 3 in playing order):
- A. Playing order (now): predictable; keeps early modules (PRE, DST, AMP),
  drops late ones (DLY, RVB), which a lead CTRL is often about.
- B. Utility modules go first: drop NR, then CAB, then EQ (small audible
  change; NR often rides along with DST), then playing order.
- C. A fixed rank by how much the switch is heard, e.g. DST, AMP, PRE, MOD,
  DLY, RVB, WAH, EQ, CAB, NR.
- D. All or nothing: carry no module of that CTRL, so a switch never does
  half of what it did.
Every option reports what was dropped. Claude's recommendation: B.

**Result (developer, GP-50 patch 99 "CTRL Test"):** "looks good". CTRL 1
switches PRE, DST and DLY (all off when the patch is selected; all three come
on with the switch); CTRL 2 switches MOD (off) and RVB (on), each changing
state when the switch is pressed. So a GP-50 CTRL written by this tool with
**three modules works, and two too**, exactly as the masks say; a CTRL
toggles each of its modules from the state the patch stores. Nothing more
needed from the GP-50 for CTRL. (02 Star Night not looked at; not needed
now.) Patch 99 stays "CTRL Test" for now (a test patch; nothing there to
keep, developer 2026-11-23). Over-3 rule: still the developer's choice.

## 2026-11-24: Over 3 modules on a CTRL: the developer's ranking

**The developer's rule** (instead of options A-D above): keep the most
important, in this order: DST, EQ, DLY, MOD, RVB, PRE, CAB, AMP, NR, VOL,
WAH. Claude agreed: it keeps what a lead or boost switch is usually for (the
drive, an EQ boost, the delay) and drops what changes the sound least. Two
points, both built in: a module that can't go over (VOL, a stand-in, a module
whose effect wasn't carried, an EXP wah) is dropped first and takes no place,
so the next in the ranking moves up; and VOL never goes over anyway (no GP-50
module), so its place in the ranking only matters for completeness.

**Built:** `CTRL_RANK` in `gp50/convert.js`; the over-3 test rewritten (two
sets of five modules, and VOL with four others); suite **265 pass**. Shown to
fail: the ranking reversed (1 test), playing order back (1), MOD and RVB
swapped (1). Re-converting both directions gives files identical to
`ctrl8_2026-11-24\`'s (45 of 45, 55 of 55), as expected (no patch has more
than 3), so GP-50 55-99 and the GP-200 zip there stay valid.

## 2026-11-24: The runner writes GP-200 patches (gp200-restore), safely

**The developer's next step** (instead of the restore): a couple of patches
with CTRL from each pedal, converted, and all put in the same order on both
pedals (each original copied too), so the developer can step from pedal to
pedal. Permission to write to both pedals. Claude raised that the runner
had blocked GP-200 writes on purpose (CLAUDE.md, a gate in `copy.js` and
`midi_bridge.py`, tests on both) and suggested the web app for the GP-200
half; **the developer:** "I would rather remove the block. Safely. We
already have a well tested working webapp that writes to the GP-200."

**Built** (`gp50/cli/gp200.js`, two runner commands):
- `gp200-restore <files> --start 63-A --reference <zip> --write` runs the
  web app's restore code unchanged: `GP200.connect()` (identity query, editor
  mode), `planUpload()`, `writeSlots()` with the fast pacing and its verify.
- **Gate** (`patchWriteGate`): reads, the identity query and editor mode
  pass; uploads only whole (7 chunks in order, nothing else in between), to a
  slot in the plan (read from inside the first chunk); preset changes only
  to planned slots; anything else throws before it's sent.
- **Bridge:** sends write-kind messages (editor mode, upload chunks, preset
  change) only when opened `--pedal gp200 --gp200-patch-writes`, which only
  `gp200-restore` asks for; otherwise read-only as before. Checked by hand in
  Python: read-only lets through only the read; with the flag, read, editor
  mode, upload and preset change, not an unknown command or a GP-50 message.
- **Before writing:** every target slot is read and must match the reference
  backup's patch for it (the write verify's rule), else nothing is written.
  **After:** every written slot is read again and must still match its file.
- `gp200-backup [--from 1-A] [--to 64-D]`: reads only, saves
  `gp200_all_<stamp>.zip` (entries named as the CLI).
- CLAUDE.md and DESIGN.md carry the permission and the rules. Claude added
  one rule of its own for the developer to check: the developer's own patches
  (1-A to 50-A) aren't touched unless the developer names them.

**Tests** (`tests/gp200-runner.test.js`, 5; one check in `gp50-copy.test.js`
updated): the gate (planned slot, unplanned slot, chunk order, a message
mid-upload, an unknown command, backup's empty plan), the bridge flag, a
backup, a restore to two slots (only they written, editor mode on, verified,
end check, then read back in label order), and the refusals (a slot changed
since the reference, a slot not in it, no `--write`: nothing written, not
even editor mode). Suite **270 pass**. Each shown to fail: any slot allowed
(1 test), chunk order unchecked (1), the reference unchecked (1), no editor
mode (1: the fake drops uploads, as the pedal does), the end check always
failing (1), the backup opened with writes (2).

## 2026-11-24: CTRL pairs on both pedals, in step (first GP-200 writes from the runner)

Session folder `C:\Users\dpark\Documents\GP-200-testing\2026-11-24_ctrl-pairs\`.
- **Backups first:** `gp200_all_2026-11-24T23-17-12.zip` (the new
  `gp200-backup`: 256 in 0.4 s, 0 re-reads), `gp50_all_2026-11-24T23-17-21.zip`.
  The GP-200 one against this afternoon's read (`compare-zips`): MATCH, with
  pedal-managed bytes changed in 4 (5-D, 13-C, 17-C ..., all 0x456). 0x456
  is the third byte of the second 0x448 record; the developer had pressed
  CTRLs while checking, so these records may hold the switches' states
  (a guess, for Q14).
- **The four** (two of each pedal's, with CTRL): GP-200 1-C Clean FUZZ and
  12-B Hard Rock, GP-50 02 Star Night and 21 Eddie Solo, converted by the
  runner's `convert` (sheets `listening_convert_2026-11-24T23-17-47.csv` and
  `...-48.csv`), originals copied from the backups.
- **GP-200 63-A to 63-D** (`gp200-restore`, reference the backup above):
  "4 slot(s) hold what the reference has", 4 of 4 verified in 0.3 s, end
  check: all 4 match. A second backup (`after\`) against the first:
  **exactly 63-A to 63-D differ, the other 252 identical** (313,344 bytes
  compared). First GP-200 writes from the runner: 4.
- **GP-50 96 to 99:** 4 of 4 read back identical, 2.7 s. GP-50 patch writes:
  **1,797**.

**For the developer to step through** (module states are as each patch is
selected):

| Step | GP-200 | GP-50 |
|---|---|---|
| 63-A / 96 | Clean FUZZ (original): CTRL 1 PRE off + DLY off; 2 DST on; 3 MOD on; 4 RVB on | converted: CTRL 1 PRE off + DLY off; 2 DST on (3 and 4 have no GP-50 switch) |
| 63-B / 97 | Hard Rock (original): CTRL 1 DST off; 2 MOD off; 3 DLY off | converted: CTRL 1 DST off; 2 MOD off |
| 63-C / 98 | Star Night converted: CTRL 1 MOD on; 2 DLY on + RVB on | original: CTRL 1 PRE on + MOD on; 2 DLY on + RVB on (its PRE effect has no GP-200 match, so CTRL 1 lost PRE) |
| 63-D / 99 | Eddie Solo converted: CTRL 1 DST on + MOD on; 2 DLY on | original: CTRL 1 DST on + MOD on; 2 DLY on |

## 2026-11-24: Status (start here next session)

Supersedes the status entries above. Topic: **stage 3: CTRL on both pedals;
the developer checks the 4 pairs.**

**Known:**
- GP-200 CTRL is 8 masks at 0x460 (confirmed on the pedal); GP-50 CTRL 2
  masks, up to 3 modules (confirmed). The converter carries CTRL 1 and 2 both
  ways; over 3 on a GP-200 CTRL: the developer's ranking. Suite 270 pass.
- **The runner writes the GP-200** now (`gp200-restore`, gated; CLAUDE.md has
  the rules) and backs it up (`gp200-backup`). First use: 63-A to 63-D, 4
  verified, nothing else changed.
- Branch `gp50-experiments`, pushed, not merged; live site unchanged at
  `58c0117`.
- **On the GP-200:** 1-A to 50-A the developer's; 50-B to 62-D the converted
  GP-50 factory patches (from before CTRL); 63-A to 63-D the 4 pairs; 64 as
  before. **On the GP-50:** 0-54 factory, 55-95 converted GP-200 1-B to 11-B
  (ctrl8, with CTRL), 96-99 the 4 pairs.
- Writes: GP-50 1,797 of about 2,000; GP-200 4 from the runner.
- Open: Q11 (copy pedal to pedal in the app), Q13 (driver note for users),
  Q14 (3-B's CTRL 3; mask bits 11-15; the 0x448 records).

**Checked (developer, end of session):** stepped through all 4 pairs:
"Everything looks as you described. So I think we have a good handle on
mapping CTRL settings now."

**Next** (developer: start the next session by reviewing next steps):
1. Review the next steps with the developer, starting from the list below.
2. 50-B to 62-D could get the ctrl8 conversions (the runner can do it
   now, with the developer's OK), and more listening if wanted.
3. Stage 3's "done when": tests pass, patches read back right on both
   pedals, the developer has listened. Then stage 4 (one app).

Don't purge `2026-11-22_gp50-first`, `-write`, `-stage1`,
`2026-11-23_gp50-speed`, `2026-11-23_stage3-listening` or
`2026-11-24_ctrl-pairs`.

## 2026-11-25: Conversion rules in one document; unmappables still open

**Developer (2026-11-25):** neither pedal holds a "precious" patch now. The
developer has backups of everything worth keeping and is happy to factory-reset
if it comes to that, so write experiments aren't a concern, as long as a
factory reset or re-flashing the firmware stays possible. Claude's note: that
holds for patch writes (a reset puts patches back); firmware, global settings
and unknown commands stay off limits, since they're what could make a reset
or re-flash necessary, or not enough. A backup before each run still costs
under a minute. CLAUDE.md's write rules are unchanged until the developer
says which to relax (they did, below).

**Asked for:** every mapping heuristic in one document. Done:
`gp50/CONVERSION_RULES.md` (written by hand, linked from DESIGN.md "Both
pedals"): principles, effect classes, near matches by kind, stand-ins,
settings (positions, name vs. position pairing, defaults, limits, sync),
module places and the two-for-one rule, chain order, on/off, EXP, CTRL,
names, tempo and volume, what isn't carried, and the open unmappables.
Gathered from DESIGN.md, `gp50/convert.js`, `EFFECT_MAP.md` and the entries
of 2026-11-23 and -24; no rule was changed. Per-effect rows stay in the
generated `EFFECT_MAP.md`.

**Unmappables still open:** six new questions, Q15-Q20 (list at the top):
synced times worked out from the tempo, lost tone controls rebuilt in a free
EQ, a second place for the loser of a shared module, the GP-200 volume
module folded into patch volume, EXP both ways, and the GP-50 fields taken
but not confirmed. No pedal writes.

## 2026-11-25: Write rules loosened; a usage check before each write run

**Developer's worry:** a 5-hour or weekly usage limit could cut Claude off
partway through a write run. A test of a cut on the GP-200 (it has never been
tested; the GP-50 keeps a half-sent patch's old contents, 2026-11-22) was
"a lot of overhead". **Chosen instead:** Claude checks usage (`get_usage`,
which reports both limits and when they reset) before every write run, and
defers the run if either limit is over 85% used. Runs take under a minute,
so headroom at the start covers them. At the time of asking, weekly was 92%
used (resets 2026-11-25 07:00 UTC), 5-hour 4%.

**CLAUDE.md** (developer: "Yes, do both"): the runner may write patches to
any slot on either pedal without asking first (the GP-200 still only through
`gp200-restore`). Each run: usage check, backup of that pedal, report of the
patches changed. Never firmware, global settings or unknown commands. The
GP-50 write budget and the GP-200 limits (planned patches only, 1-A to 50-A
off limits) are gone. The web app's own rules are unchanged (writes only
from Restore and Template, after confirmation). DESIGN.md "Working rules"
updated to match.

## 2026-11-25: Rules come from the developer, not inference

**Developer:** "back up the pedal first" has costs and wasn't asked for: skip
it, or ask first. The other limits in the entry above (85%, report the
patches changed) "seem to have been inferred rather than specified" too, and
"this is not the first time". Claude shouldn't add rules by inference without
confirming first; maybe the rules need a periodic review.

**Claude:** that's right. Asked to loosen the rules and add a usage check,
Claude added a backup step, a report step and the 85% figure on its own. The
2026-11-20 entry records another case (statements the developer hadn't made
written as fact). **Changed:** no backup before a run (CLAUDE.md, DESIGN.md);
the report step dropped; 85% kept as Claude's proposal, marked "to confirm";
the "no firmware, global settings or unknown commands" rule kept but marked
as Claude's wording, source to confirm; a CLAUDE.md rule that Claude proposes
rules and waits for a yes, and that each rule says who set it. Saved in
Claude's memory too.

**Proposed addition to the standards skill:** item 10 of "Proposed additions
to the standards skill" (*Rules come from the person, not inference*), for
the developer's review.

## 2026-11-25: Rules review list (RULES.md)

At the developer's request, `RULES.md` lists every working rule in CLAUDE.md,
DESIGN.md and Claude's memory, each with who set it (developer; Claude,
agreed; Claude, not confirmed; not traced), traced through the journal and
CLAUDE.md's history. **Found while tracing:**
- The firmware/global settings ban was in the stage plan the developer
  agreed on 2026-11-22 ("yes to the plan"); CLAUDE.md's "to confirm" note
  corrected.
- **A conflict:** "no backup before a run" (developer, 2026-11-25) vs. the
  runner's reference check (both write paths refuse to overwrite a patch
  that doesn't match a reference backup). As things stand a write run needs
  a backup or fails. Options A-C in RULES.md, for the developer.
- Two memories are partly stale ("reliability over speed": its reason and
  the 64-A to 64-D limit; "work in stages": its write limits). Left as they
  are until the developer's review.
Seven items to decide, in RULES.md section 1. No pedal writes.

## 2026-11-25: Rules reviewed by the developer

Decisions on RULES.md's seven items (now in its section 1):
1. **Usage:** a fixed 85% doesn't fit. The weekly limit's last 15% is worth
   far more than the 5-hour limit's, and which resets first changes by day.
   Goal: never begin a write run that can't finish within both limits. How to
   judge that is still to agree (Claude's proposal: measure a run's cost from
   usage read before and after, then keep a margin; ask when unsure).
2. **Reference check:** too hard, from before there was confidence. It is to
   ask for confirmation instead of refusing, and an explicit instruction
   overrides it. The code (both runner write paths) still refuses: to change,
   after the weekly reset (93% used at this entry, resets 2026-11-25 07:00
   UTC).
3. `gp200-restore`'s gate: keep. 5, 6: agreed. 7: periodic review agreed for
   now, to refine.
4. **The GP-50 write page's 55-99 limit:** the developer doesn't know its
   intent. Claude's explanation is in RULES.md (kept when the runner got
   wider rights; no other reason). Still open.

**Principle (developer):** rules made before anything was proven get too
strict; revisit them when a milestone passes (CLAUDE.md).

**Design note (developer, for later):** when copying reaches the app, show
the user the mapping rules and let them change them, kept in the browser
(DESIGN.md "Both pedals", after the stages table).

## 2026-11-25: GP-50 write page: the 55-99 limit dropped

**Developer:** "Drop the limit" (RULES.md row 4). **Done:** the write gate's
default range is every patch, 0-99 (`ALL_PATCHES` in
`gp50/write-protocol.js`; it was 55-99 unless the runner asked for more).
The page still asks for confirmation. Its three test steps still write 55-99
(their layout: copy 0-44 there and put it back). The page's guard used to
refuse while any of 55-99 was selected; it now refuses only while the pedal
is on a patch the step writes. That keeps the guard's purpose (from before
writing the selected patch was known to be safe, 2026-11-22) without the
range. Tests: 3 changed; suite 270 pass. Shown to fail: the gate at 55-99
again (2 tests), the guard switched off (1). Not run on the pedal.

## 2026-11-25: Status (start here next session)

Supersedes the status entries above. Topic: **mapping rules in one
document; the working rules reviewed and loosened.**

**Why this work:** copying patches between the GP-200 and GP-50 (stage 3)
works and sounds right to the developer. Before more write tests, the
mapping heuristics needed one place (`gp50/CONVERSION_RULES.md`), and the
working rules, many set before there was confidence, needed a review.

**Rules changed this session** (all in RULES.md, with who set each):
- The runner may write patches anywhere on both pedals without asking, and
  with no backup first (developer: no patch is precious; a factory reset is
  the safety net).
- Never begin a write run that can't finish within both the 5-hour and the
  weekly limit. How to judge that: still to agree (RULES.md row 1).
- The runner's reference check is to ask for confirmation instead of
  refusing, overridable by explicit instruction. **The code still refuses**
  (RULES.md row 2).
- The GP-50 write page's 55-99 limit is dropped (done).
- Rules come from the developer; Claude proposes, doesn't infer; revisit
  rules at milestones. The session-start summary now includes why and rules
  changed (here, in the ai-dev-practices template, and in Web Games).

**Known:** suite 270 pass. Branch `gp50-experiments`, pushed, not merged;
live site unchanged at `58c0117`. Pedals as in the 2026-11-24 status. No
pedal writes this session. Open: Q11, Q13, Q14, and the new unmappables
Q15-Q20.

**Next** (developer: start with next steps):
1. Change the reference check in both runner write paths to ask, with an
   override (RULES.md row 2); tests.
2. Agree how to judge whether a write run can finish (RULES.md row 1).
3. Then stage 3's remaining items: 50-B to 62-D could get the conversions
   with CTRL; pick from Q15-Q20 (Q15 needs no pedal); then stage 4.
4. Two memories are partly stale (RULES.md section 4); review with the
   developer.

Don't purge the folders listed in the 2026-11-24 status entry.

## 2026-11-25: The runner's reference check asks instead of refusing

**Developer:** go ahead with RULES.md row 2 (the check asks, an explicit
instruction overrides it). **Done,** in both runner write paths
(`gp50/cli/commands.js` for restore and copy to the GP-50,
`gp50/cli/gp200.js` for `gp200-restore`; options in `gp50/cli/run.js`):
- **Asks before anything is written.** The GP-50 runner used to find a
  patch not in the reference only when it reached it, so a restore stopped
  partway with the patches before it already written (the old test: 0-3
  written, stopped at 4). Now every patch to be overwritten is read first;
  if any isn't in the reference, nothing is written and the log lists them
  all (`patch 4 "My own", patch 9 "Mine too"`), so one question covers the
  run. `gp200-restore` already read its slots first; a mismatch or a slot
  the reference lacks now asks instead of failing. A slot that couldn't be
  read is still a plain failure (not a question).
- **Exit code 2** ("NEEDS AN ANSWER") when nothing was written and the
  developer is to be asked; 1 stays for failures, 0 for passes.
- **No `--reference`** for restore, copy or `gp200-restore` asks too, found
  before any port is opened (copy reads the GP-200 only after that).
- **`--skip-reference-check`** writes without the check, logged as a
  warning. Claude uses it only on the developer's explicit instruction
  (CLAUDE.md). Refused with `--reference` too ("not both"), and for check
  and roundtrip (a round trip's reference is its data).
- **Kept:** the check during the write (a patch changed after the first
  read is still never overwritten), and a round trip's own check of all 100
  before it starts, so a round trip has no extra reads.
- **Cost:** the first read adds one read per patch to a restore or copy on
  the GP-50 (the write loop already read each patch once, for its guard;
  left as it is, per "reliability over speed"). Not timed on the pedal.

**Tests:** 2 changed, 3 new; suite 273 pass. Shown to fail, one at a time:
the first read finding nothing (1 test), the guard during the write off
(1), the GP-200 mismatch ignored (1), exit 2 dropped (3), both options
allowed (2). Not run on either pedal. CLAUDE.md, DESIGN.md (GP-50 writes,
GP-200) and RULES.md row 2 updated.

## 2026-11-25: How to judge whether a write run can finish (RULES.md row 1)

**Claude proposed, the developer agreed ("Yes, agreed"):**
- Read both limits (`get_usage`) before every write run.
- Measure a run's cost: both limits read before and after, Claude's turns
  reading the logs included; recorded in the journal. The figures are whole
  percents, so it may take a few runs to show a cost.
- Until there are figures: start only when both limits have at least 10
  points left; otherwise ask.
- With figures: start only when each limit has at least twice the run's
  cost left.
- In the weekly limit's last 15%: always ask first.

Not checked, noted with the proposal: a run is one local command of under a
minute, so a limit reached mid-run probably wouldn't stop it, only Claude
reading the result; the margin matters most for runs spread over several
commands. At the time: 5-hour 6% used (resets 22:30 UTC), weekly 1% (resets
2026-12-02 07:00 UTC). CLAUDE.md, RULES.md row 1 and Claude's memory
updated.

## 2026-11-25: Two out-of-date memories updated (RULES.md section 4)

**Developer:** "Yes, update both." Claude's memory (outside the repo):
- *Reliability over speed:* the tuning rule kept (remove a pedal I/O step
  only when a hardware test proves it unneeded; a fast but flaky restore is
  worse than a slow reliable one), now for both pedals. Dropped: the reason
  "the pedal holds the user's real patches" and the limit to 64-A to 64-D
  (CLAUDE.md's write rules say where to write). The web app's dev timing
  test is still limited to 64-A to 64-D by CLAUDE.md; that rule is apart.
- *Work in stages:* working through a stage without asking at each step
  kept; its write limits replaced by a pointer to CLAUDE.md and RULES.md.
RULES.md section 4 marks both updated.

## 2026-11-25: Round trips with no pedal; A/B pairs for the GP-200

**Developer's two ideas** (both agreed, with Claude's suggestions):
1. GP-50 patches to GP-200 and back, compared: a consistency check of the
   converter, no pedal.
2. GP-200 patches that exercise the heuristics, each put on the GP-200
   twice side by side: A unchanged, B converted to the GP-50 format and
   back. B carries what the GP-50 copy loses or substitutes, so the
   developer can listen on one pedal. Claude prepares the zip; the
   developer loads it with the web app's Restore.

**Built:**
- `gp50/roundtrip.js`: a patch there and back, compared in the converter's
  terms (name, tempo, volume, each module's effect, on/off and settings,
  chain order, CTRL, EXP, the unknown GP-50 CTRL bytes), not raw bytes.
  Each difference is *explained* (a note in one of the two reports names it:
  the module for an effect, the control for a setting, "left out" for a
  whole module, the CTRL number), *by rule* (a written rule says it isn't
  carried and it isn't reported: the GP-200 volume module, CTRL bits 11-15,
  GP-200 EXP, the GP-50 CTRL bytes) or *unexplained*. A second trip from
  what came back must change nothing. `mapAsymmetries()` checks the map on
  its own. `gp50/convert.js` now also returns `placed` (which module each
  effect went to); conversion itself unchanged.
- `gp50/ab-pairs.js` and `tools/round-trip.js` (below).
- Tests: `tests/gp50-roundtrip.test.js`, 9 tests; suite 282 pass. Shown to
  fail, one at a time: a tempo change explained, "left out" no longer
  explaining settings, CTRL bits 11-15 not compared, settings compared
  loosely, map asymmetries not found (2 tests), open cut filters counted as
  heard, the cleanest patch not taken (caught only after a test was added
  where the choice arises), user IR patches not skipped, B's checksum not
  redone, a refused patch passing.

**Two faults in the checker, found on the real backups and fixed:** a module
left out came back as the blank patch's effect, and when that was the same
effect its settings showed as unexplained (366 of them, all off wahs); and a
module left out on the way could move in the chain without being the
"changed" kind (18). Neither was the converter's.

**Results** (session folder `GP-200-testing\2026-11-25_round-trip`, the
`18-13-29` files; the `18-11-55` set is an earlier run, superseded):
- **GP-50, factory backup (2026-11-22), 100 patches:** 0 unexplained, all
  settle, 52 unchanged. Explained: 2 patches (Star Night, Nebula) lose a
  Detune in PRE ("no free MOD module on the GP-200": their MOD is taken);
  2 (70 Britain, SRV) come back with Plate instead of Plate L. By rule: Q22's
  bytes in 48. The converted-patches backup (2026-11-24) gives the same,
  plus 3 patches whose off C-Wah in PRE is lost (below).
- **GP-200, the developer's 2026-09-30 backup (the originals; 36-D to 37-D
  and 50-B on hold test patches now), 256 patches:** 0 unexplained, 251
  settle. 911 effect differences, all explained: an effect with no exact
  GP-50 twin comes back as its near match's own GP-200 twin (G-Chorus ->
  A-Chorus in 173, mostly off; S-Comp -> COMP4 in 70, 59 on; Digital Delay
  S -> Pure in 50, all on). No module that is on changes place in the chain
  (checked apart; the volume module goes to the end, at full).
- **The map alone:** every exact GP-50 effect comes back as itself (33 come
  back "close" only because a setting such as a cab's cut filters is
  dropped). The one GP-50 effect that comes back as another: **Plate L ->
  Plate -> the GP-50's small Plate** (the GP-200 has one plate).

**For the developer to decide** (mapping choices, not changed):
1. Plate L: should the GP-200's Plate go to the GP-50's Plate L instead of
   Plate? Then GP-50 Plate L patches would come back as they went, and
   Plate ones wouldn't.
2. A Detune in the GP-50's PRE is left out when the patch's MOD is in use
   (the GP-200's Detune is a MOD effect only). Nothing to change unless
   another GP-200 module could hold it.
3. An off wah loses a shared module to an off effect in its own module (the
   rule: on before off, then the module's own effect). Five GP-200 wah
   patches don't settle for it: the first trip switches the wah off (the
   EXP rule), the second then loses it to an off COMP. And a GP-50 patch
   with an off wah in PRE loses it on the way back to the blank patch's
   COMP. Prefer the wah when both are off?
4. The converter notes a cab's Low Cut / High Cut as "dropped" even when the
   filter is off (19 / 20001 Hz, the default, in most patches): noise in
   the report. Only note it when the filter is on?
5. Q22 (the GP-50 CTRL bytes).

**A/B pairs** (`gp200_ab_pairs_2026-11-25T18-13-29.zip`, sheet
`listening_ab_2026-11-25T18-13-29.csv`): 11 pairs, 22 patches, labelled 51-A
to 56-B, from the 2026-09-30 backup (read only; no pedal touched).
- **Picked by Claude (for review):** every kind of heard change in the
  reports (18: close matches by module, stand-in, lost shared module, wah
  off for EXP, synced time, limited, dropped, CTRL 3-8, the volume module at
  full) at least once; close amps, cabs and drives twice. Rarest kind first,
  each from the patch where it comes with the fewest other changes. Not
  heard, so not counted: a module that's off, and a cab that is the same cab
  on both pedals with its cut filters off. Patches with a user IR or
  SnapTone left out. First pair: a check pair (Pop Bass, 23-B) with nothing
  heard changed; A and B should sound alike. B is named with "~50" (not yet
  seen on the pedal's display).
- An earlier pick had 5 pairs each changing up to 10 things, and a check
  pair with every module off; both changed as above.
- Checked as Restore reads it: ordered by slot label, 22 items from 51-A, no
  warnings; every A byte for byte the backup's; every B a valid .prst.
- One pair (14-C Glory Moment) is marked "way back also guessed": its Rev
  Echo is a close match both ways, so B has two substitutions stacked.
- **Assumes** the same effect at the same settings sounds alike on both
  pedals. Can't show: the two pedals' volume scales (Q20), hardware.
- Close cab matches and dropped settings are in most pairs: nearly every
  GP-200 cab loses its cut filters on the GP-50.

**For the developer, to listen:** in the web app, Restore, pick the zip,
start at 51-A (or any A patch: each pair then stays in one bank; it writes
22 patches from there), and fill in the sheet's verdict column. No pedal
writes by Claude.

## 2026-11-25: The developer's decisions on the round-trip findings

Taken one by one with the developer (the list in the entry above; item 5,
Q22, stays open).
1. **Plate L: keep as is** (developer). The GP-200's Plate goes to the
   GP-50's Plate (Small Plate): the only GP-50 plate with a Damp, so every
   setting carries. A GP-50 Large Plate patch comes back as Small Plate
   after a round trip (2 factory patches); changing it would only move the
   loss to Small Plate patches and drop the GP-200's High Damp.
2. **Detune: keep as is** (developer). Left out, and reported, when the
   GP-50 patch's MOD is in use (Star Night: V-Roto; Nebula: A-Chorus; both
   Detunes on). Checked: the GP-200's Pitch (PRE) can't stand in, it shifts
   by semitones (0-24), Detune by cents (-50 to 50).
3. **Rank by the state on the target pedal** (developer: "keep an effect the
   pedal supports (and its state) and just document the effect that was
   dropped. Keeping something that can't be heard seems less useful";
   Claude's reading, agreed: on the target, not the source; stand-ins
   included, agreed). When two effects want one module, one that will be on
   there wins; a stand-in, and a wah the expression pedal worked going to
   the GP-50, are off there, so they rank as off. Their note: "left out (on,
   but would be off on the GP-50, the expression pedal worked it)". Off
   against off is unchanged (the module's own effect). Before asking, Claude
   checked: in the developer's backup no CTRL switches a wah that is lost
   (0 of 249).
4. **Cab cut filters: note only when set** (developer). Counted in the
   2026-09-30 backup: 137 of 256 patches have both off, 119 have one set
   (Low Cut in 66, High Cut in 61; the cab on in 74). At the off ends (19 /
   20001 Hz) they're dropped, or set (GP-50 to GP-200), with no note; one
   that is set is noted with its value ("Low Cut (120 Hz) dropped"). A cab
   that is a close match only for them, with no reason given in the map, is
   said no more about than a rename. Claude also applied it to the GP-50 to
   GP-200 side ("set to 19 / 20001"), the same noise.

**Code:** `gp50/convert.js` (`place()` ranks by `onThere`; `wasState()` for
the note; `atOffEnd()` for the cuts); `gp50/ab-pairs.js` (`cutsOffOnly()`
reads the new cab note, which names no change when the cuts are off);
DESIGN.md (converter rules).

**Tests:** 284 pass (2 new: a stand-in loses the PRE to a wah that will be
on; cut filters off, set, a cab mapped to another, and the GP-50 side; 3
changed for decision 3). Shown to fail with each change put back, one at a
time: ranking by the source state (3 tests), off cuts noted (3), the value
left out (1), stand-ins counted on (1).

**Round trips rerun** (session folder, the `21-53-17` / `21-53-18` files):
- GP-50 factory backup: 0 unexplained, 100/100 settle, 52 unchanged (as
  before).
- GP-200 2026-09-30 backup: 0 unexplained, **256/256 settle** (251 before).
  The rule changed 7 patches, all wahs on the expression pedal (Wild Fruit,
  CAT CAT, Fart Voice, Fat Bird, Pair Of Pandas1, both Specials): the GP-50
  copy keeps the off PRE effect. No stand-in competed for a module.
  "Cut" in the log: 169 lines (316 before).
- **A/B pairs:** the pick is now 9 pairs (`gp200_ab_pairs_2026-11-25T21-53-18.zip`,
  `listening_ab_2026-11-25T21-53-18.csv`, 51-A to 55-B). Every patch the two
  zips share is byte for byte the same (A and B); the new one drops Funky,
  Hard Rock (their cab notes are gone, so fewer are needed for coverage) and
  Special (its "wah switched off" kind is gone), and adds Summer Bass.
  Checked as Restore reads it: 18 items from 51-A, no warnings, every A the
  backup's, every B valid. The 18-13-29 zip is still a fair test for the
  pairs it shares; its Special B differs from today's converter (the wah
  off, not left out: sounds the same).

## 2026-11-25: A/B pairs loaded; the session folder tidied

- **Developer:** loaded `gp200_ab_pairs_2026-11-25T21-53-18.zip` with the
  web app's Restore from 51-A (Pop Bass): "It looks good." The listening
  test (the sheet's verdicts) is for tomorrow.
- **Developer's feedback:** the right zip was hard to find: 24 items in the
  folder, three zips told apart only by the end of a long name (the time in
  it is UTC, 7 hours ahead of the file's time in Explorer). Asked: clean up
  before asking the developer to look, and make what matters easy to see.
  Kept as a memory ("easy-to-see files"); proposed for the standards skill
  (item 12).
- **Done:** in `GP-200-testing\2026-11-25_round-trip`, the two earlier runs
  (`18-11-55`, `18-13-29`: 16 files) moved to `older runs\`, and the latest
  round-trip reports (`21-53-17` / `21-53-18`: 6 files) to
  `round-trip reports\`. Top level now: the zip and its sheet. Moved, not
  deleted; the file names in the entries above are unchanged.
- **The tools' file names: UTC stays** (developer: "UTC is fine. It sorts
  well. So does sort by date modified. Having 'significant differentiators'
  at the front of a file name might help."). No change to the tools now.
  When a tool gets a new kind of output, or two outputs must sit side by
  side, Claude proposes a name with what tells them apart at the front.

## 2026-11-26: A/B listening, pairs 1-2; two candidate changes, held

The developer is listening to the A/B pairs (`gp200_ab_pairs_2026-11-25T21-53-18.zip`,
51-A to 55-B on the GP-200) one pair at a time, tweaking B on the pedal.

- **Pair 1, 51-A/51-B Pop Bass (check pair):** "seemed fine".
- **Pair 2, 51-C/51-D Radio Cat:** CTRL kept; amp and cab choices good;
  patch level the same, but **B much louder**. With amp, cab, PRE and EQ
  switched off on both, still hard to get the same sound (still on and
  different then, Claude's reading: A's Detune in MOD, lost in B; the
  Slapback synced in A, 150 ms in B, Q15). The developer's tweaks on B:
  - **PRE:** A has Saturate (Saturation 100, Mix 50, Volume 50). B has
    Boost at Gain 100, +3dB on, Bright on (Saturation paired to Gain by
    Claude, by hand; Mix and Volume dropped; +3dB and Bright at the
    Boost's defaults). **Boost at Gain 20 (its default) is much closer**
    than at 100.
  - **AMP:** SUPDual CL -> SUPDual OD fills Gain 2 (the second channel,
    which CL lacks) at its default, 50. **Gain 2 at 0 to 10 is closer.**
- Claude's reading of the dump (`readGp200` on both, scratch script):
  other differences that could add level, not yet heard on their own: the
  cab's Low Cut 150 / High Cut 5000 dropped, Hyper EQ's -12 dB at 31 and
  63 Hz dropped. Saturate is in 4 backup patches (3-C, 4-C, 8-B, 14-A).

**Candidate changes, not made** (developer: track both, but go through
the other pairs first before changing the approach; more may turn up
that points to a general rule):
1. Saturate -> Boost: don't carry Saturation into Gain; Gain at 20.
2. SUPDual CL -> SUPDual OD: Gain 2 at 0, not its default 50.

A possible general pattern to watch for in the other pairs (Claude, not
a rule): both came from a control filled in or paired on a close match
that adds gain or level (a second channel, a boost's gain, +3dB). The
target's default may be the wrong fill for such a control; the setting
that adds least may be better.

**Developer's aim for the rules:** "good enough" rules that apply to any
patch, including custom patches made in future, not a hundred
patch-specific rules; a conversion is never expected to be perfect.

**Recorded as a standing rule** (developer: "Yes, record it"): conversion
rules are general and good enough for any patch; no patch-specific rules;
listening findings are held as candidates until a general rule shows.
In CLAUDE.md (project rules) and RULES.md section 2.

**Pair 3, 52-A/52-B Step Up 2** (stand-in): with A's PRE switched off,
"almost identical". As designed: A's PRE is Step Filter, on; B's is the
stand-in (the GP-50's Crier, back on the GP-200 as A-WAH), off at its
defaults. A's CTRL 1 switched the Step Filter; B's CTRL 1 is empty (the
rule: a stand-in stays off, so its CTRL is dropped). Nothing to change.

**Pair 4, 52-C/52-D Warm Plexi:** "pretty good"; B a little louder. The
only module on that differs: DST, Swarm (Gain 30, Tone 90, Volume 50) ->
Super OD at the same values (same three controls, so all carried; PRE is
an off COMP in both). The developer tried the other GP-50 drives with
Gain, Tone and VOL that the GP-200 also has (Green OD, SM Dist, La
Charger): **Super OD is the closest pick, but with Gain at 20 instead of
30 the overall sound is closer.** Candidate 3: Swarm -> Super OD with a
lower Gain.

**The pattern so far** (three of four heard changes, all on close
matches, all a gain set too high on B): Boost Gain 100 -> 20, SUPDual OD
Gain 2 50 -> 0-10, Super OD Gain 30 -> 20. Scaling a carried Gain by the two
effects' defaults (target default / source default) doesn't explain it:
30 x 50/40 = 37.5 here (Swarm's default 40, Super OD's 50), higher, not
lower; 100 x 20/50 = 40 for Saturate -> Boost, not 20. A general rule is
for the end of the listening.

**Pair 5, 53-A/53-B Glory Moment:** "really close" with MOD off on both,
so the chorus substitute made the most difference. A: M-Chorus (three
voices) Mix 81, Rate 4 synced, Filter 82, Depth L/C/R 53/34/50. B:
A-Chorus Depth 50 (set: no Depth on M-Chorus), Rate 4 synced, Tone 82.
PRE is taken (COMP4, on), so the GP-50's Detune wasn't an option. Claude
suggested A-Chorus with less Depth, B-Chorus, M-Vibe. **Developer: A-Chorus
at Depth 20, Rate 1/2D, "sounds pretty good".** Candidate 4: M-Chorus ->
A-Chorus at Depth 20 (and the Rate, below). The fourth heard change of
five that is a close match set too strong on B.

Rate: both patches hold 4, a synced note length; which note 4 is isn't
known (the pedals' note menus aren't in Valeton's files read so far).
Asked the developer what A's Rate shows.
**Developer: A's M-Chorus Rate shows 1/4.** So synced value 4 = 1/4 on
M-Chorus (one point toward Q15's note table; A-Chorus's menu assumed the
same, not checked). B carried 1/4, and the developer slowed it to 1/2D
(three times as long). Candidate 4 is then: A-Chorus at Depth 20 and a
slower Rate than the M-Chorus's. Both tweaks make the single chorus
gentler, the same direction as the gain findings.

## 2026-11-26: A new approach: one module, one effect at a time (developer)

**Developer:** pause the whole-patch pairs; each pair changes many things
at once. Instead, go module by module (amps, then cabs, MOD, PRE and so
on) through every GP-200 effect the GP-50 lacks, and find by ear the
closest GP-50 effect, using effects both pedals have. Not ranked by the
backup (it is mostly Valeton's sample patches, not what people design).
Done once, for safer, more predictable results; firmware updates that
add effects are rare (and `tools/make-effect-map.js`'s staleness test
would show them). **No text review of the candidates** ("hearing is
believing"): if nothing is close, try other candidates; where a found
match needs a gain, EQ or volume tweak, extrapolate a ratio for the
mapping. Not perfect, a really good starting point.

**Agreed format** (Claude's proposal, the developer's yes): one bank per
GP-200 effect. A = the GP-200 effect; B, C, D = three GP-50 alternatives
at the same settings (the current pick and two others of the same kind),
all of which the GP-200 also has, so the test runs on the GP-200 alone.
A neutral chain: the module under test, plus what it needs to be heard
(for amps, one cab; a bass cab for bass amps), everything else off. The
developer picks the closest, tweaks it, and reports its settings. At each
effect's defaults first; a second setting only where the tweak is large.
Batches of about 10, loaded with the web app's Restore.

**Size** (from `gp50/effect-map.json`, GP-200 effects whose GP-50 copy is
another effect): CAB 49, AMP 39, DST 18, PRE 14 (plus 5 stand-ins), DLY
13, MOD 12, RVB 8, WAH 4, NR 2, EQ 1; about 160. Another 34 keep the
effect and lose only a setting (21 cabs' cut filters, 8 delays, mostly
sync, 5 reverbs): a separate question, later.

The four pairs not heard (Mad Bass, Summer Bass, Marcelo Roascio2,
Clean) are kept for the end: rebuilt with the new rules, they become the
check that the module rules add up to close patches. Candidates 1-4
(above) stand until their module's turn.

## 2026-11-26: Status (start here next session)

Supersedes the status entries above. Topic: **A/B listening; the
module-by-module sound tests planned.**

**Why this work:** copying patches between the pedals works, but by ear
several close matches came out too strong on the copy (gain, chorus
depth). Testing one effect at a time, by ear, gives general mapping
rules that hold for any patch, including ones made in future (the
developer's standing rule, 2026-11-26, CLAUDE.md and RULES.md).

**Rules changed this session:** conversion rules are general and "good
enough" for any patch, no patch-specific rules; listening findings are
held as candidates until a general rule shows (developer).

**Known:** suite 284 pass (not rerun; no code changed this session).
Branch `gp50-experiments`, pushed, not merged; live site unchanged at
`58c0117`. No pedal writes by Claude. The developer heard pairs 1-5 of 9
(entries above); candidates 1-4 held: Saturate -> Boost Gain 20;
SUPDual CL -> OD Gain 2 at 0; Swarm -> Super OD lower Gain (30 -> 20);
M-Chorus -> A-Chorus Depth 20 and a slower Rate. Synced value 4 = 1/4
(M-Chorus). Open: Q11, Q13-Q22.

**Next:**
1. Build a tool for the module test banks (no pedal; tests; the zip as
   Restore reads it, checked as for the A/B pairs): for each GP-200
   effect in a module whose GP-50 copy is another effect, a bank of A +
   three GP-50 alternatives the GP-200 also has, in a neutral chain.
   Pick the alternatives by kind (maker, gain level, layout); the current
   map pick is always one of them.
2. Amps first: 39, in batches of about 10, into a session folder
   (`GP-200-testing\2026-11-26_amp-tests\` or the day's date). Tell the
   developer which patches the Restore will overwrite.
3. Record each verdict and tweak; once a module is done, propose its
   rules (ratios where tweaks repeat), then on to cabs, MOD, PRE.

Don't purge `GP-200-testing\2026-11-25_round-trip` (the four pairs kept
for the end) or the folders listed in the 2026-11-24 status entry.

## 2026-11-26: Module sound tests built: 12 zips, 162 tests

**Developer** (before leaving for the day): put all the zips in one new
folder; make every module's tests now, to go through one by one tomorrow;
load at 32-A and above (the user patches start there), splitting a module
that doesn't fit; the next module may overwrite the last one's patches. No
backup wanted (everything worth keeping was backed up before the project;
a factory reset or re-flash is acceptable). The pedal can be off: nothing
here touches it.

**Built:**
- `gp50/sound-tests.js` (no DOM): resolves the choices against the map,
  builds each bank, splits, writes the sheet and read-me, and checks.
  `tools/sound-tests.js --out <folder> [--start 32-A]` writes the files and
  a log (Node, OS, every bank, every check), exit 0 / 1 / 2.
- `gp50/sound-test-choices.json`: Claude's judgments, kept apart as for the
  effect map: the alternatives per effect (by kind: maker, gain level,
  speaker layout, sort of effect), the neutral chains, and what isn't
  tested and why. Named as Valeton's files name them; the tool refuses a
  name that isn't there, an effect tested twice, the pick listed again, an
  alternative the GP-200 lacks, more than three.
- **What a bank holds:** A = the GP-200 effect at its defaults. B = the
  map's current pick, C and D = others, each at what a copy carries: A's
  settings through the map's entry for the pick (its hand pairings, e.g.
  Saturation -> Gain), by control name for the others (DESIGN.md), then
  back on the GP-200 by the map's GP-50 -> GP-200 entry. Fewer than three:
  the empty patch ("It's GP-200"). Patch names start with the letter.
- **Neutral chains** (Claude's, in the choices file): clean = Dark Twin +
  Dark Twin 2x12; crunch = UK 800 + UK GRN 4x12; high = Mess DualV + Mess
  4x12; bass = Classic Bass + AMPG 4x10; acoustic = AC Pre1 + AC. The
  tested amp or cab takes the chain's place; everything else off but the
  volume pedal (the empty patch's, on at 100, EXP 1 on it, EXP 2 on the wah).
  Amps and cabs get the chain of their kind (one per bank); drives, MOD,
  DLY, RVB, PRE, WAH the clean one (bass drives the bass one); gates the
  high-gain one, so the gate has noise to cut. An effect sits in the
  test's module where it can (a PRE/DST boost in DST), else its own
  (Ring Echo in DLY for Ring Mod).

**Tests:** `tests/sound-tests.test.js`, 11; suite 295 pass. The checks
shown to fail: two files swapped in a zip, a module on that should be off,
the zip restored from the wrong start, B's settings changed by one (against
the real converter), an effect left out of the choices (the tool exits 1),
a name not in the map (exits 2), and ten kinds of bad choices. The cut
filter fix (below) was seen failing in the sheet first.

**Made** (folder `GP-200-testing\2026-11-26_module-tests`): `00_READ ME.txt`,
then `01_AMP-1` (20 tests) and `02_AMP-2` (19), `03_CAB-1` (25) and
`04_CAB-2` (24), `05_MOD` (12), `06_PRE` (7), `07_DST` (25, the PRE/DST
boosts and overdrives with the drives), `08_DLY` (13), `09_RVB` (8),
`10_WAH` (4), `11_NR` (2), `12_SPECIAL` (3, optional): a .zip and a .csv
sheet each. Tool: "12 zips, 162 tests; checked 648 files, 6886 modules as
Restore reads them from 32A; 0 problem(s). PASSED". Each zip: ordered by
slot label, every file to the slot its name gives, no warning, every patch
the one built, only the tested module differs within a bank. Every B is
what the real converter makes of A, but the four wahs: the converter leaves
an EXP-worked wah out (as designed); the test keeps it on, so it can be
heard.

**Claude's calls, for the developer to know:**
1. B is always the map's pick; the sheet says so (not a blind test).
2. Three picks can't be heard on the GP-200 (its effect at that code is
   another, or none): Rev Echo (DLY), Plate and Sweet Space (RVB). Their
   banks have three other alternatives; the GP-50's own needs the GP-50.
3. Not tested: Hyper EQ (flat at its defaults, and no band shares a name
   with a GP-50 EQ: it needs a band rule, Q23) and three stand-ins with
   nothing to try (Auto Swell, Hold, Freeze). The other three stand-ins
   (Step Filter, Ring Mod, Bit Smash) are in the optional SPECIAL zip.
4. Bass cabs (9) have one bass cab to try (AMPG 4x10); the others are
   Bellman 2x12 (the Bassman's 2x10) and Mess 4x12. Acoustic cabs (7): the
   GP-50's one acoustic cab, AC, and two flat guitar cabs (J-120, TWD CP).
   Wahs (4) and gates (2): one each to try.
5. Foxy 15TB: Valeton's description says a Vox AC-100 bass amp, which is
   why the map picked Foxy Bass; its controls (Gain, Tone Cut, Volume,
   Bass, Treble) and name read as an AC15 top boost, so it plays through
   the clean guitar chain, against Foxy 30TB and 30N.
6. A cab's cut filters at their off ends aren't listed as lost on the
   sheet (decision 4); the first run listed them in every cab row.

**For the developer, to listen:** in the web app, Restore, one zip at a
time, start at 32-A. Fill in the sheet: closest (B / C / D / none), the
tweak that made it closer. No pedal writes by Claude.

## 2026-11-26: Status (start here next session)

Supersedes the status entries above. Topic: **module sound tests built**.

**Why this work:** copying patches between the pedals works, but by ear
several close matches came out too strong on the copy (gain, chorus
depth). Testing one effect at a time, by ear, gives general mapping rules
that hold for any patch, including ones made in future (the developer's
standing rule, 2026-11-26).

**Rules changed this session:** none (the developer's loading range for
the tests, 32-A and above, is a choice for these tests, recorded in the
entry above).

**Known:** suite 295 pass. Branch `gp50-experiments`, pushed, not merged;
live site unchanged at `58c0117`. No pedal writes by Claude. The tests are
in `GP-200-testing\2026-11-26_module-tests` (entry above). Candidates 1-4
(2026-11-26, A/B pairs) still held for their modules. Open: Q11, Q13-Q23.

**Next:**
1. The developer listens, zip by zip, from `01_AMP-1`, and fills in the
   sheets.
2. Claude reads each finished sheet into the journal (verdicts and tweaks
   as evidence), and once a module is done proposes its rules: a new pick
   where another is closer; a ratio where tweaks repeat (as the gain
   findings so far: Boost 100 -> 20, SUPDual OD Gain 2 50 -> 0-10, Super
   OD 30 -> 20).
3. Then: the 34 effects that keep the effect and lose a setting; Q23; the
   four held A/B pairs, rebuilt, as the end check.

Don't purge `GP-200-testing\2026-11-26_module-tests`,
`GP-200-testing\2026-11-25_round-trip` (the four pairs kept for the end) or
the folders listed in the 2026-11-24 status entry.

## 2026-11-27: Listening, AMP-1 (banks 32-51); how a tweak becomes a rule (developer)

The developer is listening to `01_AMP-1.zip` (session folder
`2026-11-26_module-tests`) and giving results in chat instead of filling
in the sheets; Claude writes them into `01_AMP-1.csv` (developer,
2026-11-27: "Is it OK if I just give you feedback as I test").

| Bank | GP-200 amp | Closest | Tweak from the copy |
|---|---|---|---|
| 32 | Dark DLX | B Dark Twin (pick) | Gain +10, Volume +10, Bass +10, Middle 30 (default 40), Treble +5 |
| 33 | Dark Vibra | B Dark Twin (pick) | Gain +10, Volume +10, Middle 50 (default 40) |
| 34 | Silver Twin | B Dark Twin (pick) | Gain 0, Bass -20, Treble +20 |
| 35 | SUPDual CL | B SUPDual OD (pick) | none |
| 36 | Foxy 15TB | D Foxy 30N (pick was Foxy Bass) | Gain +5, Tone Cut -28 |
| 37 | BogSV CL | none of B-D; Foxy 30N closer (developer: very like bank 36) | not given |
| 38 | Z38 CL | D Match CL (pick was Foxy 30N) | Gain 0, Presence 30 (default 65), Bass +15, Middle -10, Treble -10 |
| 39 | Knights CL | C Match CL (pick was Foxy 30N) | none |
| 40 | Knights CL+ | C Match CL (pick was Foxy 30N) | none |
| 41 | Bad-KT CL | B Match CL (pick) | Presence +10, Volume +10, Middle 60 (default 50) |
| 42 | Solo100 CL | D L-Star CL (pick was Dark Twin) | Gain +10, Presence +10, Middle +10, Treble +10, Bass -5 |
| 43 | UK 45+ | D Bellman 59B (pick was UK 45) | Gain -5, Middle -10, Treble +15, Presence +10 |
| 44 | UK 45JP | C UK 50JP (pick was UK 45) | Gain 1 -10, Bass -10, Treble +10 |
| 45 | UK 50 | B UK 50JP (pick) | Bass +10, Treble -10 |
| 46 | UK 50+ | C UK 800 (pick was UK 50JP) | Gain -5, Bass +10, Middle -20, Treble -20 |
| 47 | UK SLP | D UK 45 (pick was UK 50JP) | Volume -5, Bass -20 |
| 48 | Match OD | B Foxy 30TB (pick) | Gain +10, Volume +10, Treble +10, Char Hot (default Cool) |
| 49 | Knights OD | B Foxy 30TB (pick) | Gain +11, Tone Cut 70 (default 50), Volume +10, Bass +10 |
| 50 | Juice30 OD | C UK 800 (pick was Juice R100) | Volume -20, Treble -20 |
| 51 | BogSV OD | B Bog RedV (pick) | Gain -15, Presence -50 (to 0), Volume -10 |

AMP-1 done (2026-11-28): the map's pick won 9 of 20 banks (32-35, 41, 45,
48, 49, 51) and lost 11. Results were given in chat, with a few slips the
developer corrected or Claude read from context (bank 41's settings first
typed under 42; "64" for 46, "50" for 51, Gain "600" for 60), each noted
in the sheet's comment. No change is common to a whole group: Gain went up
on most clean amps and down on most crunch amps, and EQ moved both ways
from amp to amp. Bank 51's Presence 0 is below the 5-95 limit, so as an
offset it would stop at 5; a menu (bank 48's Char) is a chosen value, not
an offset.

Candidate picks (held until the module is done): Foxy 15TB -> Foxy 30N,
BogSV CL -> Foxy 30N, Z38 CL, Knights CL and Knights CL+ -> Match CL,
Solo100 CL -> L-Star CL, UK 45+ -> Bellman 59B, UK 45JP -> UK 50JP,
UK 50+ and Juice30 OD -> UK 800, UK SLP -> UK 45. Foxy 15TB plays as a guitar amp,
as its controls suggested (not the bass amp Valeton's text says). Developer
on the amps: "so many choices but the differences are subtle".
Watching: Match CL's Presence default (65) was too bright where the GP-200
amp has no Presence (one case).

**How a tweak becomes a rule: as an offset** (developer, 2026-11-27). The
developer asked whether Claude assumed the controls are linear; Claude
said no (one point per setting can't tell an offset, a ratio or a fixed
level apart) and proposed lining up the defaults while keeping 0 and 100
at the ends. The developer: no more sound testing than planned; assume
the controls are linear, so a tweak from 30 to 40 means "add 10" in the
mapping, which is a better guess than copying the level. So a rule from
the tests adds the difference found at the defaults to whatever the
patch's setting is, per pair of effects and per setting, limited to the
control's range. A setting the GP-200 effect lacks gets the value chosen
in the test (the GP-50 default plus the difference). Rules still wait
until each module's listening is done (2026-11-26 rule: candidates first).
**Never above 95 or below 5** (developer, 2026-11-27: "I've heard some
settings have issues at the extreme ends"): an offset stops at 5 and 95
instead of the control's ends. Scope (Claude's reading; developer "Yes,
only those", 2026-11-27): only for a
setting an offset moves, on a 0-100 knob; a value copied unchanged (a
patch's own 0 or 100) stays as it is, and switches and menus aren't
touched.

## 2026-11-28: Listening, AMP-2 (banks 32-50)

Same way as AMP-1 (results in chat, Claude writes `02_AMP-2.csv`).
Settings are given as the change from the copy; every B-D here carried
all of A's settings at 50 unless noted.

| Bank | GP-200 amp | Closest | Tweak from the copy |
|---|---|---|---|
| 32 | L-Star OD | D Solo100 OD (pick was UK 800) | Gain +10, Volume +10, Bass +10 (Input lost) |
| 33 | UK 900 | B UK 800 (pick) | Gain -10, Middle -10, Treble -10 |
| 34 | Flagman 1 | B Flagman+ (pick) | Middle +10, Treble +10 |
| 35 | Flagman 2 | B Flagman+ (pick) | Volume +10, Middle +10, Treble +10 |
| 36 | Flagman+ 2 | B Flagman+ (pick) | Volume +10, Treble +10 |
| 37 | Bog BlueV | B Bog RedV (pick) | Gain -20, Presence -30, Treble -10 |
| 38 | Bog BlueM | B Bog RedV (pick) | Gain -30, Bass +10, Treble +10 |
| 39 | Bog RedM | B Bog RedV (pick) | none |
| 40 | Mess2C+ 1 | B Mess DualV (pick) | Volume +10 |
| 41 | Mess2C+ 2 | C Mess DualM (pick was Mess DualV) | Gain -10, Presence -20, Bass +10 |
| 42 | Mess2C+ 3 | B Mess DualV (pick) | none |
| 43 | Mess4 LD | C Mess DualM (pick was Mess DualV) | Gain +10, Presence -30, Bass +10, Middle -20, Treble -10 |
| 44 | Mess4 LD 2 | C Mess DualM (pick was Mess DualV) | Presence -25, Volume +10, Bass +10, Middle +10, Treble -15 |
| 45 | Mess4 LD 3 | C Mess DualM (pick was Mess DualV) | as bank 44 (developer: the two amps are pretty close) |
| 46 | Eagle 120+ | B Eagle 120 (pick) | none |
| 47 | Dizz VH S | C Dizz VH+ (pick was Dizz VH) | Volume +10 |
| 48 | Dizz VH+ S | C Dizz VH (pick was Dizz VH+) | Volume +10 |
| 49 | Mini Bass | B Classic Bass (pick) | none |
| 50 | Bass Pre | B Classic Bass (pick) | none |

AMP-2: the pick won 12 of 19 and lost 7. **AMP module overall: the pick
won 21 of 39 and lost 18.** Candidate picks from AMP-2: L-Star OD ->
Solo100 OD; Mess2C+ 2, Mess4 LD, Mess4 LD 2 and Mess4 LD 3 -> Mess DualM;
Dizz VH S -> Dizz VH+ and Dizz VH+ S -> Dizz VH (the two Dizz amps look
swapped). Repeats seen, per GP-50 amp: copied to Mess DualM, Presence
-20 to -30 and Bass +10 every time (4 amps); copied to Bog RedV, Gain down
for 3 of 4 amps (-15, -20, -30; Bog RedM as copied); copied to Flagman+,
Treble +10 for all 3. Under the developer's rule these stay per pair of
effects (offsets), not per GP-50 amp; a shared offset per GP-50 amp is a
possible simplification to propose once all modules are in.

## 2026-11-28: Listening, CAB-1 (banks 32-56)

Same way (results in chat, Claude writes `03_CAB-1.csv`). A GP-50 cab has
one setting, Volume; every B-D was copied at Volume 50. Amp: Dark Twin for
banks 32-41 and 43-49, UK 800 for 42 and 50-56.

| Bank | GP-200 cab | Closest | Volume |
|---|---|---|---|
| 32 | SUP ZEP | B TWD CP 1x8 (pick) | as copied |
| 33 | TWD PRC | D L-Star 1x12 (pick was Dark VIT 1x12) | as copied |
| 34 | TWD LUX | B Dark VIT 1x12 (pick) | as copied |
| 35 | DARK LUX | B Dark VIT 1x12 (pick) | as copied |
| 36 | ROUT | B Dark VIT 1x12 (pick) | as copied |
| 37 | TOM OPEN | D L-Star 1x12 (pick was Dark VIT 1x12) | as copied |
| 38 | US STO | B L-Star 1x12 (pick) | as copied |
| 39 | ACE | C L-Star 1x12 (pick was Foxy 1x12) | as copied |
| 40 | BogSV | B L-Star 1x12 (pick) | +10 |
| 41 | Bad-KT | D L-Star 1x12 (pick was Foxy 1x12) | as copied |
| 42 | UK G12 | B UK GRN 2x12 (pick) | as copied |
| 43 | Match | B Foxy 2x12 (pick) | +20 |
| 44 | MATT TWD | D SUP Star 2x12 (pick was Foxy 2x12) | as copied |
| 45 | TWD SUP | D Dark Twin 2x12 (pick was Dark CS 2x12) | +15 |
| 46 | SUP | D Dark Twin 2x12 (pick was Dark CS 2x12) | +20 |
| 47 | BOUTI | B Dark CS 2x12 (pick) | +5 |
| 48 | Bellman 2 | B Bellman 2x12 (pick), not close | as copied |
| 49 | Dumb | B UK GRN 4x12 (pick) | +20 |
| 50 | Blue SK | D Dark CS 2x12 (pick was Foxy 2x12) | as copied |
| 51 | Freed | none of B-D; TWD CP 1x8 closer (pick was SUP Star 2x12) | -10 |
| 52 | DB Rock | D SUP Star 2x12 (pick was Dark CS 2x12) | +10 |
| 53 | UK LD | B UK GRN 4x12 (pick) | as copied |
| 54 | UK MD | B UK GRN 4x12 (pick) | as copied |
| 55 | UK Dark | B UK GRN 4x12 (pick) | +5 |
| 56 | UK 75 | B UK GRN 4x12 (pick) | as copied |

CAB-1: the pick won 15 of 25 and lost 10. Candidate picks: TWD PRC, TOM
OPEN, ACE and Bad-KT -> L-Star 1x12; MATT TWD and DB Rock -> SUP Star
2x12; TWD SUP and SUP -> Dark Twin 2x12; Blue SK -> Dark CS 2x12; Freed ->
TWD CP 1x8. L-Star 1x12 won all 6 banks it was in as pick or winner.
Volume: changed in 9 banks, up in 8 (+5 to +20) and down only for Freed
(-10, "lower volume and tiny sounding"); a cab-wide Volume offset is a
possible simplification to propose at the end.

Two GP-200 cabs have no close GP-50 cab (developer's listening):
- **Bellman 2** is a 4x10; the GP-50's guitar cabs are 1x8, 1x12, 2x12 and
  4x12. Its only 4x10, AMPG 4x10 (bass; GP-200 AMPG 1), tried by the
  developer: worse. The pick stays Bellman 2x12, the closest of those
  heard.
- **Freed** sounds quieter and tiny; the 2x12s had "more body, less high
  end". Claude suggested the GP-50's smallest cab, TWD CP 1x8 (GP-200 TWD
  CP), which the developer found closer at Volume 40.

## 2026-11-28: Listening, CAB-2 (banks 32-55); CAB module done

Same way (results in chat, Claude writes `04_CAB-2.csv`).

| Banks | GP-200 cabs | Result |
|---|---|---|
| 32-37 | H-WAY, Way, EV, Uban, TRP, King (4x12s, amp UK 800) | the pick won all 6; EV (to EV 4x12, which is GP-200 UK TD) Volume -5 |
| 38-46 | ADM 1, ADM 2, Workman 1, Workman 2, F-TOP, US BASS, MATT, HACK, AMPG 2 (bass, amp Classic Bass) | the pick (AMPG 4x10, the GP-50's only bass cab) won only F-TOP; Mess 4x12 closer for ADM 1, ADM 2, US BASS, MATT, HACK; Bellman 2x12 for Workman 1, Workman 2, AMPG 2 (Volume +10) |
| 47-53 | AC Dream, OM, JUMBO, Bird, GA, Classic AC, Mandolin (acoustic, amp AC Pre1) | the pick (AC) won all 7 |
| 54-55 | Fretless Bass, Double Bass (amp Classic Bass) | the pick (AC) won both |

CAB-2: the pick won 16 of 24 and lost 8. **CAB module: the pick won 31 of
49 and lost 18.** All heard with a guitar: for the bass cabs a guitar cab
was closer 8 times of 9, which a bass player might hear differently; to
decide with the CAB rules (copy bass cabs as a guitar cab, or keep AMPG
4x10). Claude misstated this count in chat once (7 of 9) and corrected it
from the sheet.

**Sound tests so far: 88 banks (AMP and CAB), the pick won 52 and lost
36.** Of the 36, another GP-50 effect was close in all but a few (Bellman 2,
Freed, BogSV CL had nothing close among B-D). The developer asked whether
the many differences come from the GP-50 having fewer effects or from the
effects being different; Claude's answer: every test is by design an
effect the GP-50 lacks, and the picks lost mostly because they were
chosen from names and descriptions, not by ear; the GP-50 nearly always
had a close sound under another name.

## 2026-11-28: Listening, MOD (banks 32-43); MOD module done

Same way (results in chat, Claude writes `05_MOD.csv`).

| Bank | GP-200 effect | Closest | Tweak from the copy |
|---|---|---|---|
| 32 | G-Chorus | B A-Chorus (pick) | none |
| 33 | C-Chorus | C B-Chorus (pick was A-Chorus) | none |
| 34 | M-Chorus | C B-Chorus (pick was A-Chorus) | none |
| 35 | G-Roto | D A-Chorus (pick was V-Roto) | none |
| 36 | Vibrato T | B Vibrato (pick) | Rate 5 Hz (middle) |
| 37 | B-Jet | B Jet (pick) | Rate 1 Hz |
| 38 | Trem Jet | B Jet (pick) | Rate 1 Hz |
| 39 | G-Phase | B O-Phase (pick) | none; **rule (developer): G-Phase maps to O-Phase, always switched off** (very subtle, hard to hear unless Depth is 100) |
| 40 | S-Phase | D Jet (pick was O-Phase) | Rate about 30% of its range |
| 41 | Pan Phase | B O-Phase (pick) | none |
| 42 | Vibe | B M-Vibe (pick) | none |
| 43 | Triangle Trem | D Bias Trem (pick was Sine Trem) | Depth 40 |

MOD: the pick won 7 of 12 and lost 5.

**Finding: Rate was too slow in the test patches.** The copies carried
the GP-50's default Rate, 0.5 Hz (the knob runs 0.1-10 Hz in 0.1 steps, so
0.5 is 4% of the range), and the effects could hardly be heard. The
developer set Rate by ear in banks 36-38 and 40 (5 Hz, 1 Hz, 1 Hz, about
30% of the range) and suggested testing modulation effects at 30%. Open:
how Rate is stored in the patch bytes (to check on a real patch), and a
general Rate rule for modulation effects (to propose with the MOD map
changes). Claude had written bank 39's rule only in the sheet; the map and
a test come with the other changes.

**Sound tests so far: 100 banks (AMP, CAB, MOD), the pick won 59 and lost
41.**

## 2026-11-28: Status (start here next session)

Supersedes the status entries above. Topic: **listening to the module
sound tests: AMP, CAB and MOD done**.

**Why this work:** copies between the pedals came out wrong by ear in
places. Hearing each GP-200 effect against GP-50 alternatives, one module
at a time, gives general rules (new picks, offsets) that hold for any
patch (developer's rule, 2026-11-26).

**Rules changed this session (developer, 2026-11-27):** a tweak heard in a
test becomes an **offset** (the controls taken as linear), per pair of
effects and per setting; an offset never takes a setting above 95 or
below 5, and that limit applies only to settings an offset moves. No more
sound testing than planned. (DESIGN.md "Module sound tests".)

**Known:** results in `GP-200-testing\2026-11-26_module-tests\01-04_*.csv`
and the entries above (AMP-1, AMP-2, CAB-1, CAB-2, MOD). Results come in chat;
Claude writes them into the sheets with a scratchpad helper (not in the
repo). Nothing in the converter or the map is changed yet. Q21 (IR and
SnapTone backup) is parked waiting on outside answers. Suite 295 pass;
branch `gp50-experiments`, pushed, not merged; no pedal writes by Claude.

**Next:**
1. The developer listens on from `06_PRE` (7 banks), then 07_DST,
   08_DLY, 09_RVB, 10_WAH, 11_NR; 12_SPECIAL is optional.
2. When all are in, Claude proposes the map changes module by module: new
   picks from the candidates, offsets from the tweaks, and simpler shared
   offsets where one GP-50 effect repeats (Mess DualM Presence about -25,
   Bass +10; Bog RedV Gain down; Flagman+ Treble +10; cab Volume up) for
   the developer to decide; plus the bass-cab question.
3. Then: the 34 effects that keep the effect and lose a setting; Q23; the
   four held A/B pairs, rebuilt, as the end check.

Don't purge `GP-200-testing\2026-11-26_module-tests`,
`GP-200-testing\2026-11-25_round-trip` or the folders listed in the
2026-11-24 status entry.

## 2026-12-05: Listening, PRE (banks 32-38); PRE module done

Same way (results in chat, Claude writes `06_PRE.csv`). Banks 32-35 were
heard on 2026-11-28 after the last commit (in the sheet, not the journal
until now); 36-37 today; 38 settled by rule, not heard (developer).

| Bank | GP-200 effect | Closest | Tweak from the copy |
|---|---|---|---|
| 32 | S-Comp | B COMP4 (pick) | none |
| 33 | AC Refiner | B AC Sim (pick) | Mode standard |
| 34 | Saturate | B (pick) | Bright off, 3dB off, Gain 35 |
| 35 | P-Bend | B Pitch (pick) | Hi Pitch 7 (was 12): GP-200 Range scales the pitches (Range 50 with Hi 12 is about a 5th up); offset tied to Range |
| 36 | Hammy | B Pitch (pick) | rule (below) |
| 37 | Harmonizer 1 | B Pitch (pick) | rule (below) |
| 38 | Harmonizer 2 | B Pitch (pick), not heard | rule (below) |

PRE: the pick won 7 of 7 (36-38 by rule).

**Hammy -> Pitch (developer, candidate).** Hammy needs an expression pedal
to do anything; Position (the pedal's control, also a knob) sets the shift.
How Position works (developer, by ear): for -2, -1, +1, +2 Oct, 0 = no
shift, 100 = the full Range; for +/-1 and +/-2 Oct, 50 = no shift, 0 = the
full Range down, 100 = the full Range up, one pitch at a time. Pitch (High
0..+24, Low -24..0 semitones, two voices) reaches every note Hammy can; the
GP-50's OCTA only octaves. Rule: no shift -> copy switched off; otherwise
shift in semitones = Range x Position / 100 (one-way) or Range x
(Position - 50) / 50 (+/-), rounded; up -> High, down -> Low, the other
voice's volume 0; Hammy Volume -> that voice's volume; Harmony off -> Dry
0, on -> Dry kept. Lost: Hammy's glide between semitones.

**Harmonizer 1/2 -> Pitch (developer, rule).** The GP-200's harmonizers
follow Key and Mode, so the interval changes with each note; Pitch is a
fixed interval. 3rds can't be copied; 4ths, 5ths and octaves work
(developer; 4ths being 5ths inverted). Rule: Interval +/-Oct, +/-5th,
+/-4th -> a fixed pitch of +/-12, 7, 5 semitones on the High (up) or Low
(down) voice, the other voice at volume 0; any other interval -> copy
switched off. Harmonizer 2: Interval 1 and 2 each to one voice by the same
rule; one that doesn't qualify -> its voice at volume 0; neither -> off;
both qualifying the same way -> the second dropped. Claude's note: in the
seven church modes a fixed 5th or 4th is wrong on one note of seven (B-F
in C major), in Harmonic Minor on three; good enough by the "general,
good enough" rule.

**Sound tests so far: 107 banks (AMP, CAB, MOD, PRE), the pick won 66 and
lost 41.**

Also fixed: control characters had replaced `\20` in five folder paths in
the journal (entries 2026-11-25 and the 2026-11-28 status), e.g.
`GP-200-testing\2026-11-26_module-tests`.

## 2026-12-05: Listening, DST (banks 32-56); DST module done

Same way (results in chat, Claude writes `07_DST.csv`). Tweaks are the
settings the developer ended at; "from" is what the copy carried (A's
value by control name, else the GP-50 effect's default).

| Bank | GP-200 effect | Closest | Tweak (from) |
|---|---|---|---|
| 32 | AC Boost | B B-Boost (pick) | none |
| 33 | P-Boost | D Micro Boost | Gain 25 (20) |
| 34 | 14 Boost | C Micro Boost | Gain 16 (20) |
| 35 | FAT BB | B Boost (pick) | Gain 15 (Boost's default 20; FAT BB has no Gain) |
| 36 | OD 9 | B Green OD (pick) | Gain 55 (40) |
| 37 | Scream OD | B Green OD (pick) | Gain 35 (30) |
| 38 | Penesas | B Green OD (pick) | Gain 30 (40) |
| 39 | Tube | D Super OD | Gain 70 (50), Tone 0 (default 50) |
| 40 | TaiChi OD | B Green OD (pick) | Gain 45 (40) |
| 41 | Precise OD | C Super OD | Gain 25 (30), Tone 70 (50) |
| 42 | Blues OD | C Green OD | none |
| 43 | Swarm | D Yellow OD | Gain 20 (40) |
| 44 | Master OD | C Green OD | none |
| 45 | Timmy OD | D B-Boost | Bass 65 (50), Treble 40 (50) |
| 46 | Blues Master | B Yellow OD (pick) | none |
| 47 | Empire OD | D Green OD | Gain 45 (50), Tone 30 (50) |
| 48 | Force | B La Charger (pick) | Gain 30 (40), Tone 80 (60) |
| 49 | Chief | B La Charger (pick) | Gain 40 (50), Volume 45 (50), Tone 65 (default 50) |
| 50 | Master Dist | C Darktale | Gain 90 (50), Volume 60 (50), Filter 20 (default 50); off the map |
| 51 | Revolt | B SM Dist (pick) | Gain 60 (50), Volume 45 (50) |
| 52 | Flex OD | C La Charger | Volume 45 (50), Tone 60 (50) |
| 53 | Flagman Dist | C La Charger | Gain 90 (50), Volume 60 (50), Tone 30 (default 50); off the map, nothing close (very bass heavy) |
| 54 | Sora Fuzz | C Red Haze | Fuzz 40 (50), Volume 60 (50) |
| 55 | Black Bass | C Darktale | Filter 20 (default 50) |
| 56 | Bass Hammer | D Plustortion | Volume 45 (50) |

DST: the pick won 10 of 25 and lost 15. Green OD won 7 (5 TS-style and
light overdrives), La Charger 4 (Tone up each time it had a Tone to
carry), Micro Boost 2. Gain offsets vary in sign (-20 to +15) outside
the two off-the-map banks; Swarm agrees with the 2026-11-26 A/B finding
(lower gain), now on a different pick. The bass drives (55-56) were heard
with a guitar, as the bass cabs were.

**Developer, on banks 50 and 53:** the GP-200 effect was "off the map";
nothing came close without cranking. Near the ends of their ranges,
controls make little difference, and with amps that saturate, more PRE
or DST volume doesn't always make the patch louder. So a linear offset
(the 2026-11-27 rule) fits poorly there; Claude's proposal for the DST
rules: treat these two as "closest effect, near the top, good enough",
not as +40 offsets. Claude suggested trying a GP-50 EQ for 53's bass (the
Q16 idea); not tried.

**Sound tests so far: 132 banks (AMP, CAB, MOD, PRE, DST), the pick won
76 and lost 56.** Left: DLY 13, RVB 8, WAH 4, NR 2 (27), SPECIAL 3
optional. The developer asked how many were left (surprised at the
number); Claude offered to settle WAH and NR by rule; not taken up.

## 2026-12-06: Listening, DLY (banks 32-44); DLY module done

Same way (results in chat, Claude writes `08_DLY.csv`).

| Bank | GP-200 effect | Closest | Tweak / note |
|---|---|---|---|
| 32 | Digital Delay S | B Pure (pick) | none |
| 33 | Vintage Rack | B Pure (pick) | none |
| 34 | Dual Echo | C Pure | none; Pure was at its defaults (Mix 20, Time 500, F.Back 30), none carried from Dual Echo |
| 35 | 999 Echo | B Analog (pick) | none |
| 36 | BBD Delay S | B Analog (pick) | none |
| 37 | Lofi Echo | B Analog (pick) | none |
| 38 | M-Echo | B Tape (pick) | Mix 10, Feedback 10; "very subtle, almost inaudible; more like a reverb than a delay" |
| 39 | Tape Delay S | C Tube | none |
| 40 | Rev Echo | the pick (GP-50 Rev Echo), not heard | developer: keep it; a same-name match, probably shouldn't have been in the test |
| 41 | Ambience 1 | B Pure (pick) | none |
| 42 | Ambience 2 | B Pure (pick) | none |
| 43 | Broken Delay | B Pure (pick) | none |
| 44 | Ice Delay | C Sweep Echo | none really close |

DLY: the pick won 10 of 13 (40 by the developer's decision, not heard)
and lost 3. The wins at 34 and 44 were Pure and Sweep Echo at their own
defaults, so they may say more about settings than about the effect.

**Developer, on bank 44:** "better to do something rather than just throw
an error and say a patch cannot be mapped." Fits the 2026-11-26 "general,
good enough" rule; asked whether it is a standing rule of its own.
**Developer: yes, for now** ("I may change my mind with experience").
Reason: when a range of patches is copied for a show, their order matters;
a skipped patch would leave a confusing gap if the GP-50 ever stood in for
the GP-200. Recorded in CLAUDE.md, RULES.md section 2 and
`gp50/CONVERSION_RULES.md` principle 2. Claude checked the converter
(`gp50/convert.js`): it already sends a stand-in for every effect in the
map, so nothing changes in the code. It still refuses a patch it can't
read: a layout it doesn't know, or an effect code missing from the map
(newer firmware). Those are unknown data, not "nothing close"; whether
the second should leave the module out and report it, instead of refusing
the whole patch, is Q24 (closed the same day: a best guess, switched
off, reported; not yet built).

To check when proposing the map changes: why the test generator listed
Rev Echo (a GP-50 effect of the same name) at all.

**Sound tests so far: 145 banks (AMP, CAB, MOD, PRE, DST, DLY), the pick
won 86 and lost 59.** Left: RVB 8, WAH 4, NR 2 (14), SPECIAL 3 optional.

## 2026-12-06: Same-name matches settled by name (developer)

At RVB bank 32 (Plate) the developer asked why a match by name was in the
listening test at all (the second, after DLY's Rev Echo). Why (Claude,
from `gp50/sound-tests.js`, `candidates`): the generator takes every
GP-200 effect whose copy goes to another effect code; it compares codes,
not names. Four map entries are the same name at another code: Rev Echo,
Plate, Sweet Space, and Sora Fuzz. For the first three the bank can't play
the pick (the GP-200 has no such effect at the GP-50's code), so the test
couldn't settle them without the GP-50. Sora Fuzz was worth hearing:
Valeton's files disagree on what that GP-50 effect is (Tone Bender, Fuzz
Face, or the GP-200's Lazaro at that code), and Red Haze won (DST bank 54).

**Rule (developer, 2026-12-06):** a same-name match is settled by its
name, not heard, unless Valeton's files disagree on what the effect is.
Developer: "It would be curious for Valeton to use the same names on two
devices if they were not at least similar." RVB banks 32 (Plate) and 33
(Sweet Space): the map's picks kept, not heard. Recorded in RULES.md
section 2 and a comment in `gp50/sound-tests.js` (the generator isn't
changed; it only matters if more tests are made).

## 2026-12-06: Listening, RVB (banks 32-39); RVB module done

Same way (results in chat, Claude writes `09_RVB.csv`). "From" is what the
copy carried (A's value by control name; every A at its GP-200 defaults).

| Bank | GP-200 effect | Closest | Tweak (from) |
|---|---|---|---|
| 32 | Plate | the pick (GP-50 Plate), not heard | settled by name (entry above) |
| 33 | Sweet Space | the pick (GP-50 Sweet Space), not heard | settled by name |
| 34 | Shimmer | B N-Star (pick) | none |
| 35 | Club | C Air | none |
| 36 | Concert | D Room | Mix 50 (25), Decay 65 (50) |
| 37 | Arena | B Hall (pick) | Mix 65 (25) |
| 38 | Amp Spring | B Spring (pick) | Mix 50 (25), Decay 75 (50) |
| 39 | Tube Spring | B Spring (pick) | Mix 50 (25), Decay 70 (50) |

RVB: the pick won 6 of 8 (32-33 by name) and lost 2. Candidate (Claude,
held): in four of the six banks heard, the GP-50 copy needed more Mix
than the GP-200 value carried (25 -> 50-65) and, where Decay was 50, more
Decay (-> 65-75); 34-35 needed nothing. Arena (Decay 70) kept its Decay.
A Mix offset for reverbs may be general; DLY bank 38 went the other way
(M-Echo, Mix and Feedback down to 10).

**Sound tests so far: 153 banks (AMP, CAB, MOD, PRE, DST, DLY, RVB), the
pick won 92 and lost 61.** Left: WAH 4, NR 2, SPECIAL 3 optional.

## 2026-12-06: WAH and NR settled without listening (developer)

WAH (V-Wah, S-Wah, B-Wah, P-Wah -> C-Wah) and NR (Gate 2, Gate 3 ->
Gate): the GP-50 has one effect in each, so every bank was A against B
alone. **Rule (developer, 2026-12-06):** "If GP-50 only has one choice,
the choice seems clear without testing." The developer said it of WAH;
Claude applied it to NR, the same case. All six banks: the map's pick,
not heard (`10_WAH.csv`, `11_NR.csv`). What isn't measured: any offset a
single-choice copy might want (e.g. P-Wah's lost EQ); none is planned.
RULES.md section 2.

**Sound tests: all listening modules done. 159 banks; the pick won 98
and lost 61.** Ten of the 98 were settled without listening: Rev Echo,
Plate and Sweet Space (by name), WAH 4 and NR 2 (one choice), PRE's
Harmonizer 2 (by rule). SPECIAL (3 banks, stand-ins for effects the GP-50 has
nothing like): skipped (developer, 2026-12-06); the switched-off
placeholders stay.

## 2026-12-05: Status (start here next session)

Supersedes the status entries above. Topic: **module sound tests: AMP,
CAB, MOD, PRE, DST done**.

**Why this work:** copies between the pedals came out wrong by ear in
places. Hearing each GP-200 effect against GP-50 alternatives, one module
at a time, gives general rules (new picks, offsets, on/off rules) that
hold for any patch (developer's rule, 2026-11-26).

**Rules changed:** none since 2026-11-27.

**Known:** results in `GP-200-testing\2026-11-26_module-tests\01-06_*.csv`
and the entries above. Nothing in the converter or map is changed yet;
held for the map: the offsets, G-Phase off, the Rate finding, the bass-cab
question, P-Bend's Range offset, the Hammy and Harmonizer rules, the
DST picks and offsets (two banks off the map). Suite 295
pass (no code changed); branch `gp50-experiments`, pushed, not merged; no
pedal writes by Claude.

**Next:**
1. The developer listens on from `08_DLY` (13 banks, Restore from 32-A),
   then 09_RVB, 10_WAH, 11_NR; 12_SPECIAL optional. **Update, later on
   2026-12-05:** `08_DLY` is loaded on the GP-50 (developer); listening
   starts next session, at bank 32. Bank 40's map pick (the GP-50's Rev
   Echo) isn't in the zip: select it by hand to compare. **Update,
   2026-12-06:** DLY and RVB done; WAH and NR settled without listening (entries above). SPECIAL skipped (developer). Next is step 2. To build when the converter
   is next changed: Q24's decision (unknown effect code -> best guess,
   switched off, reported).
2. When all are in, Claude proposes the map changes module by module, for
   the developer to decide.
3. Then: the 34 effects that keep the effect and lose a setting; Q23; the
   four held A/B pairs, rebuilt, as the end check.

Don't purge `GP-200-testing\2026-11-26_module-tests`,
`GP-200-testing\2026-11-25_round-trip` or the folders listed in the
2026-11-24 status entry.

## 2026-12-06: Status (start here next session)

Supersedes the status entries above. Topic: **listening done; DLY, RVB
heard, WAH/NR/same-name settled without listening, SPECIAL skipped**.

**Why this work:** copies between the pedals came out wrong by ear in
places. The module sound tests (all done now) say which GP-50 effect is
closest to each GP-200 one and how its settings should be nudged. Those
results go into the effect map so every conversion, for any patch, gets
them (developer's "general, good enough" rule, 2026-11-26). Then the web
app gets GP-50 support and copying (DESIGN.md stage 4, "One app").

**Rules changed this session (developer, 2026-12-06):** every patch gets
a copy (nothing close -> closest effect, reported; "for now"); in the
sound tests, a same-name match is settled by its name unless Valeton's
files disagree, and a module where the GP-50 has one choice is settled
without listening. Q24 closed (review firmware updates; for others, an
unknown effect -> best guess, switched off, reported; not yet built).
DESIGN.md: audit on connect and the unknown-effect report, for stage 4.
All in RULES.md section 2.

**Known:** results in `GP-200-testing\2026-11-26_module-tests\01-11_*.csv`
and the listening entries above (AMP 2026-11-27/28 ... RVB 2026-12-06).
159 banks; the pick won 98, lost 61. Nothing in the map or converter is
changed yet. Suite 295 pass; branch `gp50-experiments`, pushed, not
merged; no pedal writes by Claude.

**Next (developer agreed the order, 2026-12-06):**
1. Apply the listening to the map (`gp50/effect-map-choices.json`, then
   `tools/make-effect-map.js`): the 61 lost picks -> the winners. No
   decisions needed; list what changed. **Done 2026-12-06** (entry
   "Listening applied to the map"): 53 applied; the 8 bass cabs held for
   the bass-cab question, then kept on AMPG 4x10 (developer, same day).
2. Every tweak -> an offset by the 2026-11-27 rule (added to the patch's
   value, per pair of effects and setting, kept within 5-95; a setting
   the GP-200 effect lacks gets the tested value). Mechanical. Bring the
   developer only the cases the rule doesn't fit: DST banks 50/53 ("off
   the map": Claude proposed "closest, near the top"), the Hammy and
   Harmonizer rules (PRE entry), G-Phase off (MOD), the bass-cab
   question (CAB). The RVB Mix candidate and DLY 34/44 (winners at their
   own defaults) are noted in their entries. Tests for the offsets.
3. Then: the web app design for the GP-50 and copying (stage 4), with
   the DESIGN.md notes (user-customizable rules, audit on connect,
   unknown-effect report). Also open: the 34 effects that keep the
   effect and lose a setting; Q23; the four held A/B pairs, rebuilt, as
   the end check.

The developer asked whether a mapping is "a scaling thing": the map moves,
pairs, limits and defaults each setting, and tweaks become offsets (not
ratios), as agreed 2026-11-27.

Don't purge `GP-200-testing\2026-11-26_module-tests`,
`GP-200-testing\2026-11-25_round-trip` or the folders listed in the
2026-11-24 status entry.

## 2026-12-06: Listening applied to the map (step 1)

The developer's go-ahead for step 1 of the status above. The sheets
(`GP-200-testing\2026-11-26_module-tests\01-11_*.csv`) give 61 lost picks
(C 30, D 29, and 2 where the developer named another effect: BogSV CL ->
Foxy 30N, Freed -> TWD CP 1x8). Claude read them with a scratch script,
matched names to codes in `gp50/effect-map.json`, and wrote each winner
into `gp50/effect-map-choices.json` (`toGp50`), its reason citing the
module, date and bank ("closest of the three heard (was ...)"). Then
`tools/make-effect-map.js` (OK; GP-200 to GP-50 still close 195,
same 69, rename 4, stand-in 6, none 1, out of scope 30).

**Applied: 53** (AMP 18, CAB 10, MOD 5, DST 15, DLY 3, RVB 2); the list is
the `toGp50` entries whose reason starts "Developer's listening".
**Held: the 8 bass cabs** (ADM 1, ADM 2, Workman 1, Workman 2, US BASS,
MATT, HACK, AMPG 2; a guitar cab won, heard with a guitar). Moving them
would decide the open bass-cab question (2026-11-28, CAB-2), so they stay
on AMPG 4x10 until the developer decides (step 2's list).

Details worth knowing:
- **Tube (DST)** had no choice entry before (its code was taken as is,
  Green OD); it has one now (Super OD). Its name is shared with the DLY
  Tube, so the script took the DST one.
- **Control pairings from the old picks**, checked against the new target:
  UK 45JP, UK 50+ and UK SLP's Gain/Gain 1 pairings now pair by name, so
  were dropped; M-Chorus's Filter -> Tone and Black Bass's Low -> Bass have
  no place on B-Chorus or Darktale (dropped, as heard: the copies lost
  them). Dual Echo keeps its A side paired to Pure (Mix, Time, F.Back,
  Sync), the general rule; note the developer heard Pure at its own
  defaults (DLY entry).
- **Timmy OD now goes to B-Boost, a GP-50 PRE effect**, so it lands in PRE
  (rule: an effect goes to its target's module); where a patch also has a
  GP-200 PRE, the existing two-for-one rule picks one and reports the
  other. P-Boost and 14 Boost (to Micro Boost) were PRE already.
- Offsets (the tweaks) are **not** applied: step 2.

**The sound-test generator** (`gp50/sound-test-choices.json`) refused
the new map (4 tests failed): an alternative (C/D) may not be the map's
pick, and now 51 were. Fix: in each such test the winner's place among the
alternatives was given to the old pick, so each bank still holds the
same three effects heard, B now the winner. BogSV CL and Freed (the winner
wasn't among those heard) keep their alternatives; the old pick drops out
of those two banks. The generator itself isn't changed. Suite: 295 pass.

`gp50/CONVERSION_RULES.md` 2.1a added: picks heard by ear win over the
kind rules of 2.1, with examples, and the bass cabs held.

## 2026-12-06: Bass cabs stay on AMPG 4x10 (developer)

The bass-cab question (2026-11-28, CAB-2), asked after step 1: copy the
GP-200's bass cabs as the guitar cab heard closer (Mess 4x12 or Bellman
2x12, heard with a guitar), or keep AMPG 4x10? **Developer: "Keep AMPG
4x10."** The 8 held entries are unchanged in the map; their reasons in
`gp50/effect-map-choices.json` now say so, and `gp50/CONVERSION_RULES.md`
2.1a names it as the exception to "heard picks win". Map regenerated
(only the reasons changed); suite 295 pass. Step 2's list loses the
bass-cab question.

## 2026-12-06: Offsets (step 2, the mechanical part)

The developer's go-ahead for step 2. Every tweak in the sheets became an
offset by the 2026-11-27 rule, except the cases it doesn't fit (below).

**How the offsets were measured** (scratch scripts, not in the repo):
for each of the 78 sheet rows with a tweak, the value the test patch
actually held was read from the zip (`2026-11-26_module-tests\*.zip`,
bank and letter of the winner, the module holding the winner's code),
and the offset is the developer's value minus that. Every held value
matched what the sheets' comments say the copy carried. Freed (TWD CP
1x8 was tried by hand, not in the zip) is taken from the default, 50.
Written into `gp50/effect-map-choices.json` as `"offsets"` (by the GP-50
control's name) and `"heard"` (sheet, bank, date): **66 effects** (AMP 30,
CAB 10, MOD 1, PRE 1, DST 19, DLY 1, RVB 4). Zero tweaks (Gain "40 -> 40")
aren't written.

**Code:**
- `gp50/effect-map.js`: a choice's offsets go into the map entry as
  `offsets: [{ pos, name, by }]`; refused, naming it, when the control
  isn't on the target, isn't a 0-100 knob, the amount is 0, not a number
  or 100 or more, or the choice is a stand-in. `EFFECT_MAP.md` lists them
  ("tuned by ear: Gain +10").
- `gp50/convert.js`, `applyOffsets`: added after the settings are moved
  and defaults set. Stops at 5 and 95, but never moves a value the other
  way (a patch's own 0 or 100 stays; 3 with -10 stays 3): Claude's reading
  of "an offset stops at 5 and 95" and "a value copied unchanged stays".
  Skipped on a synced Time/Rate (a note length). Reported: "Gain 30 -> 40
  (tuned by ear, +10)"; a setting the source lacks: "Middle set to 30
  (tuned by ear)".
- `gp50/sound-tests.js`: B (the pick) gets the offsets too, through the
  same function, so B stays what the converter carries (its check against
  the converter failed otherwise).

**Tests** (297 pass): the map takes and refuses offsets (fixtures); Dark
DLX at its defaults converts to exactly what the developer set by ear
(Gain 40, VOL 60, Bass 60, Middle 30, Treble 55); the ends (90 +10 -> 95,
100 stays, 8 +5 -> 13, BogSV OD's Presence 50 -50 -> 5, its 0 and 3 stay);
all 66 entries checked at their defaults. The offsets test was shown to
fail with the limits removed. Saturate's sound test now carries Gain 35.

**Real data:** `tools/round-trip.js` on `GP-200\Backups\2026-09-30_full-backup.zip`
(session folder `GP-200-testing\2026-12-06_offsets`): 256 patches, 0
unexplained, 123 by rule, 1,844 explained, 0 refused, all settle on a
second trip. PASSED. "tuned by ear" in 105 report lines.

**Not offsets (for the developer):**
1. DST 50 Master Dist -> Darktale (Gain +40, VOL +10, Filter -30) and 53
   Flagman Dist -> La Charger (Gain +40, VOL +10, Tone -20): "off the map".
2. Switches and menus, all on settings the GP-200 effect lacks (so the
   rule's "gets the value chosen in the test" could cover them; the
   2026-11-27 scope said switches and menus aren't touched): Match OD ->
   Foxy 30TB Char Hot (default Cool); Saturate -> Boost Bright off, +3dB
   off (default on; only its Gain 35 is applied now); AC Refiner -> AC Sim
   Mode Standard (default Enhanced).
3. MOD Rate, in Hz, not a 0-100 knob: Vibrato T 5 Hz, B-Jet and Trem Jet
   1 Hz, S-Phase "about 30% of its range" (the GP-50 default 0.5 Hz was too
   slow to hear; journal 2026-11-28).
4. P-Bend -> Pitch Hi Pitch 7 (was 12): tied to the GP-200's Range (0-24
   semitones, not a 0-100 knob).
5. Rules decided or proposed, not built: G-Phase -> O-Phase always off
   (developer, MOD entry); Harmonizer 1/2 (developer, rule) and Hammy
   (candidate), PRE entry.
6. AMPG 2's Volume +10 was for Bellman 2x12, not the kept AMPG 4x10:
   dropped.

## 2026-12-06: Switches and menus chosen by ear (developer)

Case 2 of the list above. The developer was confused by Claude's wording
("settings the GP-200 effect lacks"): every switch and menu changed in
the tests exists on both pedals. Claude explained: the setting belongs to
the GP-50 effect (Foxy 30TB's Char), and it's the original GP-200 effect
(Match OD) that has none, so a copy has nothing to carry and gets the
GP-50 effect's default; the 2026-11-27 scope (offsets on 0-100 knobs;
switches and menus not touched) left those at the default. **Developer:
"Yes, use my choices."** A switch or menu the GP-200 effect lacks takes
the setting chosen in the test.

Built: `"set"` in `gp50/effect-map-choices.json` (Match OD Char 1 = Hot;
Saturate Bright 0, +3dB 0; AC Refiner Mode 0 = Standard); the map tool
refuses a set on a control the source effect has (its own value is
carried), a knob, a value out of range, an unknown control, or a
stand-in; `applyChosen` in `gp50/convert.js`, reported "Char set to Hot
(chosen by ear)"; the sound-test generator's B gets them too.
`CONVERSION_RULES.md` 3.8. Tests: 299 pass (the converter test fails
with the choices disabled). Round trip on the full backup: PASSED, 0
unexplained; chosen settings in 5 of the developer's patches (Saturate 4,
Match OD 1).

Left from the list: 1 (DST 50/53 off the map), 3 (MOD Rate), 4 (P-Bend),
5 (G-Phase off, Harmonizer, Hammy).

## 2026-12-06: DST 50 and 53: offsets kept (developer)

Case 1 of the list. Claude had proposed (2026-12-05) treating Master
Dist -> Darktale and Flagman Dist -> La Charger as "closest, near the
top" rather than +40 offsets; on a second look it suggested plain
offsets, since the 5-95 stop already gives "near the top". Developer:
inclined to keep the offsets, aware linear scaling pushes some values to
the end, because without them a patch with a much lower setting would be
far off. Claude agreed, correcting one point: no value goes past its
range; the cost is that settings above 55 all land at 95 (Gain 10 -> 50,
50 -> 90, 70 -> 95). **Developer: "Yes, add them."**

Added: Master Dist Gain +40, VOL +10, Filter -30; Flagman Dist Gain +40,
VOL +10, Tone -20 (68 effects with offsets now). Test: Master Dist Gain
10/50/70 -> 50/90/95. Suite 299 pass; round trip on the full backup
PASSED, 0 unexplained (the two effects in 2 report lines).

Left: 3 (MOD Rate), 4 (P-Bend), 5 (G-Phase off, Harmonizer, Hammy).

## 2026-12-06: MOD Rate: no rule (carried as it is)

Case 3 of the list. Claude checked: Rate is 0.1-10 Hz, default 0.5, on
both pedals for all four (Vibrato T -> Vibrato, B-Jet and Trem Jet's Flg
Rate -> Jet, S-Phase -> Jet), and the map carries it in Hz unchanged. So
a copy keeps the patch's own rate. Asked whether A had been at the same
faster rate when the developer raised B's. **Developer: not sure; Rate
strongly changes how deep the effect sounds, so the change was "more of
me trying to get a similar 'feel' for the amount of audible effect"** at
the slow test default, not a difference between the pedals. So no Rate
offset or rule; nothing changed in the code. (Triangle Trem's Depth -10,
a 0-100 knob, stays as an offset.) The developer's earlier suggestion
(test modulation at 30% of the Rate range) matters only if MOD is ever
tested again.

Left: 4 (P-Bend Hi Pitch tied to Range), 5 (G-Phase off, Harmonizer 1/2,
Hammy).

## 2026-12-06: Status (start here next session)

Supersedes the status entries above. Topic: **listening applied to the
map; offsets built**.

**Why this work:** the module sound tests said which GP-50 effect is
closest to each GP-200 one and how to nudge its settings. Putting that in
the map and converter makes every copy, of any patch, sound closer
(developer's "general, good enough" rule, 2026-11-26). Then the web app
gets GP-50 support and copying (DESIGN.md stage 4).

**Rules changed this session (developer, 2026-12-06):** bass cabs stay
on AMPG 4x10 (a guitar cab sounded closer with a guitar); a switch or
menu the GP-200 effect lacks takes the setting chosen by ear
(`CONVERSION_RULES.md` 3.8); DST Master Dist and Flagman Dist keep their
offsets; MOD Rate gets no rule. Offsets are built as agreed 2026-11-27
(3.7), with Claude's reading of the 5-95 limit: an offset never moves a
value the other way (a patch's own 0 stays 0).

**Known:** 53 picks changed to the ones heard (entry "Listening applied
to the map"); 68 effects with offsets, 3 with chosen switches/menus
(entries "Offsets" and after). Suite 299 pass; round trip on the full
backup PASSED, 0 unexplained (session folder
`GP-200-testing\2026-12-06_offsets`). Branch `gp50-experiments`, pushed,
not merged; no pedal writes.

**Next:**
1. The rest of the list, each needing code and the developer's view:
   P-Bend -> Pitch Hi Pitch 7 at Range 50 (PRE entry: Range scales the
   pitch; an offset tied to Range); G-Phase -> O-Phase always off
   (developer's rule, MOD entry); Harmonizer 1/2 -> Pitch (developer's
   rule, PRE entry); Hammy -> Pitch (candidate, PRE entry).
2. Then the stage 4 design (web app: GP-50 and copying), with the
   DESIGN.md notes (user-customizable rules, audit on connect,
   unknown-effect report, Q24). Also open: the 34 effects that keep the
   effect and lose a setting; Q23; the four held A/B pairs, rebuilt, as
   the end check; possible simplifications (a cab-wide Volume offset, an
   RVB Mix offset) only if the developer wants them.

Don't purge `GP-200-testing\2026-11-26_module-tests`,
`GP-200-testing\2026-11-25_round-trip`, `GP-200-testing\2026-12-06_offsets`
or the folders listed in the 2026-11-24 status entry.

## 2026-12-06: G-Phase, Hammy and Harmonizer carried by rule

The developer's go-ahead ("Yes, all four"), which also made Hammy's
candidate rule (PRE entry, 2026-12-05) a rule. P-Bend comes separately: its
Range offset needs a design first.

**Code:**
- `gp50/effect-map-choices.json`: `"rule"` on four entries (G-Phase
  `always off` with `ruleWhy`; Hammy `hammy`; Harmonizer 1 and 2
  `harmonizer`). `gp50/effect-map.js` carries it into the map
  (`RULE_NAMES`), refusing an unknown rule, a rule on a stand-in, a rule
  GP-50 to GP-200, and `always off` without a reason. `EFFECT_MAP.md`
  lists "by rule: ...".
- `gp50/convert.js`, `EFFECT_RULES` and `applyRule`: each rule reads the
  GP-200 settings by name and sets the GP-50 Pitch/O-Phase settings by name,
  after the moves, choices and offsets; its text goes first in the report
  and names the settings it used, so they aren't also listed as "dropped",
  and the Pitch settings it set aren't listed as "set to". The rules as
  written in `CONVERSION_RULES.md` 3.9. Hammy's shift is rounded with
  halves away from 0 (Claude: the rule says "rounded").
- A copy a rule switches off is treated like a stand-in (Claude, following
  the existing stand-in rule, 2.4 and 6.4; for the developer to confirm or
  change): it counts as off when two effects want one module (so an on wah
  takes the GP-50's PRE from an off-by-rule harmonizer), and a CTRL that
  switched it isn't carried (it stays off). A Hammy the expression pedal
  worked gives the pedal as the reason, not "no shift": its Position was
  the pedal's.
- `gp50/sound-tests.js`: the pick (B) gets the rule too, as the converter
  does, so its check against the converter still holds.
- Fixed on the way: the stand-in path returned the bare values (a test
  caught it at once).

**Tests** (303 pass; 4 new, 1 changed): G-Phase on -> O-Phase off, Rate
still carried, CTRL not carried, nothing said when it was off; Hammy at
every kind of Range (+1 Oct 100 -> High +12 at Volume 70, L-VOL 0, Dry 0;
-2 Oct 50 -> Low -12; +2 Oct 30 -> +7; +/-1 Oct 25 -> Low -6; +/-2 Oct 100
-> +24), no shift (50 on a +/- range, 2 on +1 Oct) -> off, from the WAH
module, on the expression pedal; Harmonizer 1 at all six intervals that
carry and five that don't; Harmonizer 2 at its defaults (+3rd, +5th ->
High +7, Low muted), both voices, two up (second dropped), none; an off
harmonizer loses PRE to an on wah; the map refusals; every rule name has
code. The test of two effects wanting PRE had taken Hammy as its wah; it
now takes a wah with no rule. Shown to fail: +4th as 6 semitones, G-Phase
not off, and Hammy's +/- ranges read as one-way each failed their test.

**Real data:** `tools/round-trip.js` on `GP-200\Backups\2026-09-30_full-backup.zip`
(session folder `GP-200-testing\2026-12-06_pitch-rules`): 256 patches, 0
unexplained, 123 by rule, 1,844 explained, 0 refused, all settle on a
second trip. PASSED; the same counts as before. The backup's only uses of
these effects are four Hammys in WAH, all left out (two off, two on the
expression pedal, losing PRE as before), so no copy of the backup changes.

## 2026-12-06: P-Bend carried by rule (option A)

Claude proposed two readings of the one P-Bend finding (PRE bank 35: Range
50 with Hi Pitch 12 sounded about a 5th up, and the developer set the copy
to High 7): **A**, Range scales each voice's pitch ratio, ratio = 1 +
(2^(pitch/12) - 1) x Range/100, which gives exactly 1.5, a 5th (+7.02); **B**,
Range scales the semitones, Hi x Range/100 = +6, one off what was heard.
Plus: both voices at 0 -> the copy switched off, as for Hammy. Developer:
"Yes, option A".

**Code:** rule `p-bend` (`gp50/effect-map.js` `RULE_NAMES`;
`gp50/convert.js` `EFFECT_RULES`; `effect-map-choices.json`). Hi Pitch and
Low Pitch each go through the formula, rounded (halves away from 0), to
High and Low. Wet is still dropped and reported; the voice volumes stay at
Pitch's defaults. Reported: "Hi Pitch +12, Low Pitch 0 at Range 50 -> High
+7, Low 0 semitones (Range scales the pitch)". `CONVERSION_RULES.md` 3.9
(and 3.7, which listed P-Bend as "not an offset, so far").

**Tests** (304 pass; 1 new): the heard case (Range 50, Hi 12 -> +7); Range
100 -> the full pitches; Hi 7 / Low -12 at 50 -> +4 / -5; Range 0 -> off;
one voice shifted keeps it on. Shown to fail: with option B's formula in
its place, the test failed.

**Real data:** round trip on `GP-200\Backups\2026-09-30_full-backup.zip`
(`GP-200-testing\2026-12-06_pitch-rules`): PASSED, the same counts (0
unexplained, 123 by rule, 1,844 explained); no patch in the backup uses
P-Bend.

The listening list is now done: every finding from the module sound tests
is in the map or the converter, or settled as no rule (MOD Rate).

## 2026-12-06: Status (start here next session)

Supersedes the status entries above. Topic: **pitch rules (G-Phase,
Hammy, Harmonizer, P-Bend); listening findings all built**.

**Why this work:** the module sound tests said which GP-50 effect is
closest to each GP-200 one and how to nudge it. With every finding now in
the map and converter, any copy of any patch sounds closer (developer's
"general, good enough" rule, 2026-11-26). Next the web app gets GP-50
support and copying (DESIGN.md stage 4).

**Rules changed this session (developer, 2026-12-06):** Hammy's candidate
rule made a rule; P-Bend by option A (Range scales the pitch ratio).
**Claude's, agreed** (developer, "Yes, keep it", later the same day): a
copy a rule switches off is treated like a
stand-in (counts as off when two effects want one module; a CTRL that
switched it isn't carried). Entry "G-Phase, Hammy and Harmonizer carried
by rule".

**Known:** `CONVERSION_RULES.md` 3.9 holds the four rules. Suite 304 pass;
round trip on the full backup PASSED, 0 unexplained (session folder
`GP-200-testing\2026-12-06_pitch-rules`; none of the backup's copies
changed). Branch `gp50-experiments`, pushed, not merged; no pedal writes.

**Next:**
1. The stage 4 design (web app: GP-50 and copying), with the DESIGN.md
   notes: user-changeable rules, audit on connect, unknown-effect report
   (Q24), and Q11 (pedal to pedal) and Q13 (driver) to decide there.
2. Also open: the 34 effects that keep the effect and lose a setting; Q23
   (Hyper EQ bands); the four held A/B pairs, rebuilt, as the end check;
   possible simplifications (a cab-wide Volume offset, an RVB Mix offset)
   only if the developer wants them.

Don't purge `GP-200-testing\2026-11-26_module-tests`,
`GP-200-testing\2026-11-25_round-trip`, `GP-200-testing\2026-12-06_offsets`
or the folders listed in the 2026-11-24 status entry.

## 2026-12-06: Copies switched off by a rule: treated like stand-ins (agreed)

Claude's choice in the entry "G-Phase, Hammy and Harmonizer carried by
rule" (a copy a rule switches off counts as off when two effects want one
module, and a CTRL that switched it isn't carried) put to the developer:
"Keep copies switched off by a rule treated like stand-ins?" Developer:
"Yes, keep it". Recorded in `CONVERSION_RULES.md` 3.9 and `RULES.md`
section 2; the status entry above updated. No code change.

**Purged** (developer's OK, 2026-12-06): `GP-200-testing\2026-12-06_pitch-rules`
sent to the Recycle Bin. It held only the round-trip report (md, csv, log),
whose results are in the entries above; `tools/round-trip.js` remakes it.

## 2026-12-06: Stage 4: scope decided (developer)

A discussion of options before designing stage 4 (one app, three apps, or
two pedal apps that import each other's files; and how visible the file
format should be). The developer's decisions, recorded in DESIGN.md "Stage 4
scope":

1. **No screen for changing the mapping rules** (developer: "a time
   consuming and complex feature (for us and for users)"; "it may be easier
   and even preferable to just manually tweak a patch"). Revisit if feedback
   asks for it. Claude agreed: the copy's report says what to adjust, and a
   changed rule changes every later copy. Replaces the 2026-11-25 design note.
2. **Scope: the developer's own two pedals.** The GP family has many models
   (GP-5 to GP-200, GP-200LT, GP-200JR, GP-150, GP-180 and maybe more); none
   besides these two are tested, and the developer won't buy them for a free
   tool. "Making it do what I want rather than trying to envision a product
   to serve all GP customers." Others may adapt the open code; the developer
   may send Valeton the links.
3. **No pedal-to-pedal copy** (closes Q11): "completely unnecessary. If I
   can export patches to my computer and import them, and convert them back
   and forth between formats, it accomplishes the same thing." Copies are
   rare; the developer uses about 8 patches at a gig, and copies factory
   patches to user places rather than using them where they are. Making it
   too transparent risks "going the wrong way", so conversion is shown
   plainly.

Claude's notes for the design (not decisions): the direction can't go wrong
in itself (the connected pedal and the file's content fix it); what matters
is that a conversion is never missed. A same-pedal restore stays exact and
unchanged. The case that matters most for a backup pedal is a GP-200 that
has failed: only the GP-50 and a GP-200 backup file, so file-to-pedal
conversion is the essential path.

**Next, before the screens** (developer): the site's name and landing page,
which are GP-200 throughout (address, page titles, the pedal drawing, the
text).

## 2026-12-06: Stage 4: name (developer)

Claude listed where "GP-200" appears (the address, from the repo name; page
title and header, description, lead, pedal drawing, connect messages, Help,
about text, problem report, file names; the stats code and code names, not
seen by users) and four names: keep "GP-200 Patch Manager"; "GP-200 & GP-50
Patch Manager"; "GP Patch Manager"; a name of its own with the pedals in a
subtitle. Developer: **2**, "the simplest and most accurate".

On the address, the developer raised a new site for the new features, the
old one retired once the new is done, since the old site "does its job very
well" and shouldn't break during development. Options under discussion.

**Decided (developer):** a new repository for the GP-200 & GP-50 app,
started from this one with its full history; this repository and its site
left alone, so the working GP-200 app is always available, and as "a
preferred starting point for someone else wanting to base new projects on
that base". Development is tested on localhost (a hosted site is needed only
for phones and tablets, not relevant here). Claude had listed: A, rename this
repository at the end; B, a new repository now; C, a subfolder of the old
site. Later decisions: whether `gp50-experiments` stays in this repository.

**The old site isn't retired** (developer: "It does what it does very
well"): both stay up, with links to each other once both are live. Claude's
notes: GitHub's free Pages limits (1 GB a site, about 100 GB of traffic a
month) are far above these sites' needs; the costs are a fix to shared
GP-200 code made in both (or the old left as is), and stats and problem
reports in two places. The new repository: `donpark2000/GP-200-GP-50-Patch-Manager`.

## 2026-12-06: Moved to this repository

`donpark2000/GP-200-GP-50-Patch-Manager` created (public, empty; Pages not
enabled) and given `main` (the live GP-200 app, `58c0117`) and
`gp50-experiments` (`e27491a`) from `GP-200-Patch-Manager-Web`, full
history. Cloned to `C:\Users\dpark\Documents\GP-200-GP-50-Patch-Manager` on
`gp50-experiments`: suite 304 pass, 0 fail, working tree clean afterwards
(the same count as in the old folder). Claude's memory notes and the local
Claude settings copied over (memory folders compared: identical), plus a
note in both memories that the work lives here now (the desktop app tends to
open sessions in the old folder).

Changed here: CLAUDE.md (a note on where this repo came from; the two
paths to this folder), README (a "work in progress" note pointing to the
live GP-200 app). **Not changed yet, on purpose:** the app's own name, links
and stats paths (`index.html`, `src/core/report.js`, `src/core/stats.js`,
`test.html`, their tests). They still point at the old repository and site,
which is right until this app is published; they change with the stage 4
renaming.

The old repository's CLAUDE.md gets one line saying the work continues
here; nothing else there changes.

## 2026-12-06: Status (start here next session)

Supersedes the status entries above. Topic: **stage 4 scope and name; the
new repository**.

**Why this work:** the converter is done (every listening finding built
in). Stage 4 puts the GP-50 and conversion into the web app, so the GP-50
can stand in for the GP-200 (the developer's backup pedal) without Claude's
command line, above all when the GP-200 has failed and only a GP-200 backup
file and the GP-50 are at hand.

**Decided this session (developer):** no screen for changing the mapping
rules; scope is the developer's two pedals, not the GP family; no
pedal-to-pedal copy (Q11 closed): export to a file, import to the other
pedal, converted in plain view; name "GP-200 & GP-50 Patch Manager"; a new
repository (this one), the old one and its site left up for good, the two
sites cross-linked once both are live. DESIGN.md "Stage 4 scope".

**Known:** this repo is a copy of the old one plus the move (entry above).
Suite 304 pass. Branch `gp50-experiments`; `main` here is still the old GP-200
app, unpublished (Pages off). No pedal writes this session.

**Next:**
1. Draft the stage 4 screens: one address that shows which pedal is
   connected in large type; the GP-50's patch list (00-99, 10-character
   names); backup and restore for both; a file for the other pedal
   converted in plain view (notice, report, starting patch, optional save
   of the converted file); a GP-50 Template screen (probably); both pedals
   drawn on the landing page (GP-50 drawing done, entry "GP-50
   drawing" below); file names starting with the pedal. Then the renaming of
   page text, links and stats.
2. Still open: whether `gp50-experiments` stays in the old repository; the
   34 effects that keep the effect and lose a setting; Q23; the four held
   A/B pairs as the end check (stage 3 isn't marked done in DESIGN.md);
   Q13 (driver note).

Don't purge `GP-200-testing\2026-11-26_module-tests`,
`GP-200-testing\2026-11-25_round-trip`, `GP-200-testing\2026-12-06_offsets`
or the folders listed in the 2026-11-24 status entry.

## 2026-12-06: GP-50 drawing

The developer sent a straight-on photo of their GP-50 and asked for the
same treatment as the GP-200 ("a drawing rather than a photo"). Drawn by
hand as SVG, `src/ui/pedal-gp50.svg` (viewBox 340 x 480, portrait): photo
positions scaled by 0.4, then adjusted by eye against a side-by-side render
(photo, drawing, GP-200 drawing) made with headless Edge, as the built-in
browser shows local files only as snapshots. As for the GP-200: the pedal
only, the screen as in the photo (patch 14, "70 Britain"), no Valeton name
or logo, the model name "GP-50" kept (outlined, like the pedal's lettering).
One guess: the screen's right module tag is unreadable in the photo; drawn
as "WAH" (next after PRE in the chain).

Not on a page yet: where it goes is part of the stage 4 screens. The
existing `pedal.svg` keeps its name until the stage 4 renaming.

**Evidence:** suite 305 pass (304 + 1). New test in `site.test.js`: the
file's viewBox, alt label, closing tag, no "Valeton", no outside
references. Shown to fail on "VALETON" added to the drawing and on a broken
viewBox, then restored.

**Footswitches redrawn** (developer: "Almost perfect", but the caps, drawn
off centre as the camera saw them, looked "like little joysticks rather
than switches to step on"; asked for the GP-200 drawing's look). Now seen
from above: the cap centred in the chrome nut, with faint rings like the
GP-200's toppers but dark metal, as the GP-50 has no plastic toppers.

## 2026-12-06: Stage 4 screens: first draft (mockup)

A throwaway clickable mockup, as for the GP-200 screens (2026-10-02): a
private Claude design canvas, "GP-200 & GP-50 Patch Manager: stage 4
screens (draft)", https://claude.ai/artifact/6GEYLAMrdzN5VasBWucMR9. No app
code; nothing in the repo but this entry. A bar at its top (mockup only)
picks the connected pedal and the file chosen on Restore. Built from real
data: both pedals' names from the full backups of 2026-11-24
(`GP-200-testing\2026-11-24_ctrl-pairs`), and the converter's real reports
(`gp50/cli/run.js convert`): GP-200 33-A to 35-D to GP-50 50-61 (12
patches, all with changes, 4 to 9 each) and GP-50 10-19 to GP-200 45-A to
47-B (10 patches, 2 with one change each). Outputs in
`GP-200-testing\2026-12-06_stage4-mockup`.

What the draft proposes (Claude's, for the developer to decide):
1. **Which pedal:** the header shows it in large type on a chip in the
   pedal's colour; the home page says "Connected to the GP-50." and dims
   the other pedal's drawing. Connect finds out which pedal it is; to
   switch, unplug one and connect the other.
2. **The GP-50's list:** 00-99 in 10 columns of 10, "14 70 Britain";
   ranges, clicks, drags, Back up, the colours: as on the GP-200. File
   names start with the pedal: `gp50_all_patches.zip`,
   `gp50_10_to_19.zip`, one patch `14-70 Britain.prst` (the runner's
   style).
3. **A file for the other pedal, on Restore:** the file's pedal comes from
   its content. A framed panel (its own colour, purple) says "Converting
   GP-200 patches for the GP-50", "a copy is close, not exact", and lists
   each patch (source -> target, number of changes); a click opens its
   report. The report lines are the converter's, less the "(Developer's
   rule/listening ...)" notes, which say where a rule came from, not what
   changed. The button reads "Convert and restore 12 patches", and so
   does the confirmation. "Save converted file"
   (`gp50_converted_from_gp200_33-A_to_35-D.zip`) and "Save report".
4. **A file bigger than the pedal** (the failed-GP-200 case: a full
   GP-200 backup, 256 patches, onto the GP-50's 100): "Patches from the
   file: From / To", a new control. Not needed the other way.
5. **Template on the GP-50:** the same screen; a file for the other pedal
   converted as on Restore. What counts as an empty GP-50 patch: to ask
   (all 100 carry factory names; the GP-200's empty is "It's GP-200").
6. **Home and Help:** text for both pedals, both drawings; Help gains
   "Which pedals?", "Copying between the pedals" and "If the GP-200
   fails".

Not in the draft: files from both pedals in one choice (proposal:
refused, with the reason); the drawings aren't to scale with each other.

## 2026-12-06: One question at a time (developer)

The reply presenting the draft asked about six proposals and two questions
at once. Developer: "too many things for me to respond to and keep track
of. Lets just do one question at a time. It makes it much easier to ask
nuances about a specific question." And: "I often have the feeling that you
are keeping old questions open without me even knowing it, but when you
bring them up, so much context has passed by, I can't remember. I prefer to
close questions as they come up, while the context is clear. I may choose
to divert some, but I would like to control that."

Recorded in RULES.md section 4 (memories "Clear questions" and "Record open
questions", both updated): one question per reply, asked when it comes up;
several to decide (as the draft's) are a queue, asked one by one; the open
questions list holds only what the developer chose to put off, plus
technical unknowns Claude is still working on. This replaces the 2026-10-02
practice of saving questions for checkpoints. Q25 (an empty GP-50 patch),
added to the list in the entry above, came off it again: it's in the
draft's queue instead. The older ones (Q13-Q23) were listed under the old
practice.

**GP-50 firmware: 1.1.0** (developer, "the most recent"), for the welcome
page's "tested with" line.

**The draft's queue,** in order: 1 which pedal (header chip, dimmed
drawing); 2 the GP-50 list and file names; 3 the conversion panel on
Restore (and the report wording); 4 choosing patches from a file bigger
than the pedal; 5 Template on the GP-50 (what counts as empty); 6 Home
and Help text; then files from both pedals in one choice.

## 2026-12-07: Stage 4 draft, first comments (developer)

On the draft (canvas link in the entry above), the developer's first look:

- **Scale:** the drawings were sized to the same height, so the GP-50
  looked as big as the GP-200. Measured top to bottom, as the drawings show
  them: GP-200 about 26 cm, GP-50 about 12 cm. The draft now draws them at
  260 px and 120 px high. The app will use the same ratio.
- **Dark theme:** preferred, as in the GP-200 app. The draft now uses
  `app.css`'s dark colours (the app itself follows the system setting); the
  mockup-only bar at the top is black with a dashed edge to keep it apart.
  The header chip gained a grey edge so the GP-50's dark chip shows.
- **"Same pedal" / "Other pedal":** these were the mockup's stand-ins for
  choosing a file, not app buttons; explained. The developer's idea for a
  file from the other pedal: say so in a question, e.g. "This file holds 12
  GP-200 patches. Convert them for the GP-50 and restore them to patches
  50-61?", with the per-patch list under it. Held for queue item 3.
- **Factory patches aren't protected** (developer asked whether it was
  understood): writes may go to any patch on either pedal; the only
  difference is what a factory reset puts back. Already the rule
  (CLAUDE.md, 2026-11-25); the draft follows it (its example overwrites
  GP-50 50-54).

Queue item 1 (which pedal: header chip, dimmed drawing) still open.

**Later the same day (developer):** the GP-50 drawing a little bigger
than true scale, to be easier to see: 26 to 15 (260 px and 150 px), the
two drawings centred on each other. One Help, as the draft has.

**Both pedals connected, one worked on** (developer chose this over one
pedal at a time, 2026-12-07). Claude's pros and cons: one at a time keeps
every write on the only pedal there, keeps each screen simple, and loses
little (copying goes through a file anyway); against it, swapping cables
to back up one pedal and restore to the other, and a landing page that
can't show both. The developer isn't worried about writing to the wrong
pedal: a file for the other pedal is always met by the convert-or-cancel
question (queue item 3), so a wrong pick shows itself before anything is
written. Drafted:
- Home stays on the landing page after Connect (no jump to Back up); the
  drawings show each pedal as working on it, connected, or not connected
  (dimmed); clicking a connected pedal's drawing picks it.
- The header has a chip per connected pedal; the one worked on is filled
  and large, the other dashed; clicking a chip picks it. Back up, Restore
  and Template work on the picked pedal, as before; the menu is unchanged.
- The app notices a pedal plugged in or unplugged after Connect (Web MIDI
  reports port changes). Unplugging the pedal being worked on goes back to
  the home page with the chosen file cleared, and the other pedal (if
  there) is picked; nothing carries over to it.
- The write confirmation names the pedal: "Restore 10 patches to the
  GP-200?".
- To confirm when the app is built: the code finds the GP-200 by port name
  (`src/core/device.js`, `/gp/i` and `/200/`), so two pedals need two
  device objects, one per port pair.

**Queue item 1 closed** (developer, "Yes, looks good"): the connected
pedals shown as drafted above. Next: item 2, the GP-50 list and file names.

**Queue item 2 closed** (developer): the GP-50 list as drafted (00-99, 10
columns of 10, same clicks, drags and colours as the GP-200's). File
names: `gp50_all_patches.zip`, `gp50_10_to_19.zip`, one patch
`14_70 Britain.prst`; the GP-200's stay as now (`gp200_all_patches.zip`,
`gp200_12A_to_12C.zip`, `12A_Hard Rock.prst`). Single patches lead with
the patch number, as Restore reads it; the draft's `14-70 Britain.prst`
(from `gp50/backup.js`) is dropped for the underscore. Developer on why
the numbers differ: the GP-200 groups patches in banks of four, one per
footswitch; the GP-50 has no banks.

**Queue item 3 drafted** from the developer's idea (earlier today): a file
for the other pedal brings up a question as soon as it's chosen, "These
are GP-200 patches" / "... Convert them for the GP-50? ...", with Cancel
(clears the file) and Convert. Only after Convert do the per-patch report
and the Restore button ("Restore 12 converted patches") appear; the usual
write confirmation follows. Two questions in all: convert-or-cancel at the
choice, then the write.

**Queue item 4 closed** (developer): a file with more patches than fit
from the starting patch restores what fits, in order, and lists what was
left out; no error, no picker. Someone who wants other patches unzips the
backup and picks the ones they want. This is what the GP-200 app and the
CLI already do (`planUpload` in `src/core/upload.js`: files past the last
patch go to `overflow`, reported as not written). Restore also takes plain
.prst files, ordered by their leading patch number, so no new zip is
needed: choosing the unzipped files is enough. The draft's From/To row is
gone; its GP-200-to-GP-50 example is now `gp200_33A_to_35D.zip` (12
patches) and Help's "If the GP-200 fails" says how to pick others.
Proposed: the convert question names what's left out before converting.

Item 3 (convert-or-cancel) was drafted; the developer moved on to item 4
without comment, so it stands as drafted, not confirmed.

**Item 5 groundwork:** the draft said all 100 GP-50 patches carry factory
names. Wrong: 55-99 came from the factory as 45 identical empty patches
named "GP-50" (entries of 2026-11-20/22; `55-GP50.prst`, the converter's
base). So "GP-50" is the GP-50's counterpart of "It's GP-200".

**Queue item 5 closed** (developer): on the GP-50, a patch named "GP-50"
is empty, as "It's GP-200" is on the GP-200; Template's "every patch in
the range" left off writes only those. A file from the other pedal gets
the same convert-or-cancel question as on Restore. The draft now dims
"GP-50" patches in the list and gives the GP-50's firmware as 1.1.0.
Next: item 6, Home and Help text.

**Item 6, Home** (developer): the first sentence becomes "This is an
independent open-source tool (not made by Valeton) to back up, restore and
copy patches for the Valeton GP-200 and GP-50 pedals, in your browser."
(the old "An independent tool, not made by Valeton." wasn't a sentence).
The limits of conversion (no one-to-one mapping either way) go in Help:
drafted as "Why a copy isn't exact": shared effects copied with settings;
others become the closest, with missing settings dropped and new ones at
defaults; some settings tuned by ear; what has no place is left out (one
PRE for PRE and WAH, two CTRLs, no built-in expression pedal); names over
10 characters shortened; play copies before relying on them.

**Item 6, Help's conversion text** (developer's own wording, edited
together; replaces Claude's draft above): no exact copy, as the pedals'
effects differ; shared effects copied with all settings; others replaced
by the closest effect, settings as close as it can; "Some things have no
straightforward match. For example:" as a list (one PRE for PRE and WAH;
fewer CTRL assignments; no built-in expression pedal); names over 10
characters shortened; a copy is always made, so a set keeps its order;
each patch's report lists what changed; go through and listen, a better
starting point than recreating from scratch. Claude's edits: "pedal"
throughout, "as close as it can" (rules are "good enough", not best
possible), the report pointer, the PRE/WAH and name points.

**Help, last changes** (developer): names and patch counts (GP-200 256,
GP-50 100) are bullets in the "For example" list; "If the GP-200 fails"
is replaced by "A file with more patches than fit", for either pedal:
those that fit go in, in order, the rest are listed; to restore others,
copy the wanted .prst files out of the zip and choose them on Restore.

## 2026-12-07: Status (start here next session)

Supersedes the status entries above. Topic: **stage 4 screens, the
draft's decisions**.

**Why this work:** stage 4 puts the GP-50 and conversion into the web app,
so the GP-50 can stand in for the GP-200 without Claude's command line,
above all when the GP-200 has failed and only a GP-200 backup file and the
GP-50 are at hand. The screens are agreed on a mockup first, one decision
at a time, then built.

**Decided this session (developer; entries above, from "Stage 4 draft,
first comments"):** drawings to scale but the GP-50 a little bigger
(26:15), centred; the GP-200 app's dark theme; both pedals may be
connected, one worked on at a time (picked by its drawing or header chip);
home stays on the landing page after Connect; the GP-50 list (00-99, 10 x
10); file names (`gp50_all_patches.zip`, `gp50_10_to_19.zip`,
`14_70 Britain.prst`); a file too big restores what fits and lists the
rest (as the app and CLI already do); "GP-50" is the GP-50's empty patch;
the home sentence; Help's conversion text (developer's wording).

**Draft:** https://claude.ai/artifact/6GEYLAMrdzN5VasBWucMR9 (private
canvas, `project/Main.dc.html`). Suite 304 pass (no code changed this
session). Branch `gp50-experiments`, pushed.

**Next:**
1. Help confirmed as last changed (developer, "Help is good").
2. Item 3 (convert-or-cancel question on Restore) is drafted; the developer
   moved on without comment: stands as drafted, not confirmed.
3. Files from both pedals in one choice: **refused** (developer,
   2026-12-07). Each .prst shows its pedal in its content, so the app
   can tell; the message counts each pedal's patches, lists which file is
   which, and says to choose each pedal's files separately. Nothing is
   converted or written. Why not accept: the pedals number patches
   differently (12A vs 14), so the order of a mix would be hard to
   predict, and keeping a set's order is why every patch gets a copy.
   The draft's queue is now done.
4. Then build stage 4 from the agreed draft, and the renaming of page
   text, links and stats.
5. Still open from before: whether `gp50-experiments` stays in the old
   repository; the 34 effects that keep the effect and lose a setting;
   Q23; the four held A/B pairs as the end check; Q13 (driver note).

Don't purge `GP-200-testing\2026-11-26_module-tests`,
`GP-200-testing\2026-11-25_round-trip`, `GP-200-testing\2026-12-06_offsets`
or the folders listed in the 2026-11-24 status entry.
`GP-200-testing\2026-12-06_stage4-mockup` holds the converter reports the
draft uses; keep it until stage 4 is built.

## 2026-12-07: Stage 4 build, step 1: finding both pedals

The developer's go-ahead ("Yes, start") on building stage 4 from the
agreed draft. First piece: telling the pedals' ports apart, so two pedals
connected at once give two device objects (the "to confirm when the app is
built" point in "Stage 4 draft, first comments").

- `src/core/pedals.js` (no DOM): `pedalOfPortName` uses each pedal's
  existing rule, nothing new: the GP-200's is the CLI's auto-detect
  (`findGp200Ports`: "gp" and "200"), the GP-50's is `isGp50Name`
  ("GP-50" not followed by a digit). A name that fits both is neither.
  `findPedals` sorts every input and output port: a pedal with exactly one
  input and one output of its own is found; one with ports but not one of
  each is "unclear", with why, and never guessed. One debug line per port
  says what it was taken for. `pedalOfPort` says which connected pedal a
  port that changed state belongs to; `pickPedal` keeps the pedal worked
  on, else the first connected (GP-200, then GP-50), else none.
- `tests/pedals.test.js`, 6 tests: the real port names seen 2026-11-23
  (in "GP-50", "Valeton GP-200 Subdevice"; out "", "GP-50", "Valeton
  GP-200 Subdevice") give two pairs; one pedal; none; two GP-50 inputs and
  an output with no input are unclear; the unplug cases. Shown to fail:
  with the "fits both" guard and the one-of-each rule loosened, 2 of 6
  failed, naming those rules.
- Suite: 311 pass (the last status said 304; it was written before this
  session's count, and 311 - 6 new = 305, so one more test than recorded
  was already there).
- Not yet in the app: `src/ui/app.js` still connects one GP-200.

**Technical question, for when the app is wired:** the app's manual port
picker (shown when auto-detect can't pick) chooses GP-200 ports only. With
two pedals, a manual pick has to say which pedal the ports are; planned:
the picker shows only when neither pedal is found or one is unclear, and
asks for that pedal's ports.

## 2026-12-07: Stage 4 build: the pieces and their order (Claude)

What the app's pipeline needs from a pedal, from reading the code:
the GP-200 side is `GP200` (`src/core/device.js`) driven by
`readPatchList`/`readSlots` (`export.js`), `planUpload`/`writeSlots`
(`upload.js`) and `planTemplate`/`recheckTemplate` (`template.js`), with
GP-200 labels (`slots.js`, 256 patches). The GP-50 side already has its
own: `Gp50Reader` (reads; all 100 names in one read), `readAllSlots`
(`gp50/backup.js`), `planRestore`/`writePatches` (`gp50/restore.js`, same
ordering rules as `upload.js`), `Gp50Writer`, and both converters
(`gp200ToGp50`, `gp50ToGp200` in `gp50/convert.js`). `src/ui/app.js`
calls the GP-200 functions directly throughout.

Order (each with tests and debug-log lines, committed and pushed):
1. Finding both pedals' ports. **Done** (entry above).
2. One pedal interface for the app, a module per pedal over the code
   above: count, labels, empty-patch name, connect, read names, read
   patches (with the agreed file names), plan a restore, write with
   read-back, close. Tests against both fake pedals. No screen changes.
3. Files on Restore and Template: each file's pedal by its content; a file
   for the other pedal brings the convert-or-cancel question, then the
   per-patch report; files from both pedals in one choice refused (with
   the counts and which file is which). Core logic and tests first.
4. The app: both pedals connected, home drawings and header chips, picking
   a pedal, plug and unplug after Connect, the GP-50 list (10 x 10), the
   write confirmation naming the pedal.
5. Text: the home sentence, Help, the new name in page text, links and
   stats.
6. The stage's gate: suite passes; a full round trip on each pedal; one run
   in Edge (developer).

## 2026-12-07: Stage 4 build, step 2: one pedal interface; GP-50 code moved into src/

(The effort level: Claude said this session ran at low effort and
suggested high; it was already Opus 5.5 at high. Claude can't read the
effort setting, and shouldn't have said it could.)

**The interface** (`src/core/pedals.js`, described there), in two parts:
- a *kind*, `KINDS["GP-200"]` / `KINDS["GP-50"]`: count, empty-patch name,
  labels (GP-200 "12A" for files and "12-A" on screen; GP-50 "07"), label
  parsing, file checks, file ordering, restore plan and warnings, the
  backup file. No pedal needed.
- a *connection*, `openPedal(kind, ports)`: `connect`, `readNames`,
  `readNamesOf`, `readPatches`, `write`, `close`. `write` refuses unless
  passed `confirmed: true`, for both pedals (the app passes it only after
  its confirmation dialog).
- `gp200-pedal.js` wraps `device.js`, `export.js`, `upload.js` unchanged;
  `gp50-pedal.js` wraps the GP-50 writer, `readAllSlots` and
  `writePatches` unchanged. GP-50 specifics: the list is one read of all
  100 names (3 attempts, each failure logged); Connect reads the firmware
  version and the selected patch, for the log, and fails if the pedal
  doesn't answer; the first problem in a write stops the run (DESIGN.md
  "GP-50 writes"), reported as `stopped`; file names as agreed
  (`14_70 Britain.prst`, `gp50_10_to_19.zip`, `gp50_all_patches.zip`), the
  name made safe by the GP-200's own rule. The runner and the GP-50 test
  pages keep their `14-70 Britain.prst` names (`slotFileName`); Restore
  reads both.
- `template.js` takes a kind (the GP-200's by default), so Template works
  on either pedal: on the GP-50 only patches named "GP-50" are empty.
  `recheckTemplate` now takes a connection (`readNamesOf`).
- `src/ui/app.js` uses the GP-200 connection through the interface; no
  visible change.

**Change of approach: the GP-50 code moved into `src/`.** Before:
the GP-50 modules lived in `gp50/`, unpublished, and the app never loaded
them. Found while wiring: publishing copies only `index.html`, `src/` and
`LICENSE` (ci.yml), and `stamp-site.js` moves `src/` into `v/<stamp>/`, so
an app module importing `../../gp50/...` works on localhost and fails only
on the live site. Now: the six modules the app needs (`protocol`, `device`,
`writer`, `write-protocol`, `backup`, `restore`) are in `src/core/gp50/`
(`git mv`, history kept); 45 imports in 20 files were rewritten by a
script that resolves each import (a plain text search would also have hit
`src/core/device.js`, the GP-200's). The converter and effect map stay in
`gp50/` until step 3 needs them in the app (the effect map's JSON then
needs loading in the browser too). Nothing the developer runs changed
(`gp50/cli/run.js`, `gp50/index.html`, `gp50/write.html`; both pages load
on `?fake` with no console errors; the runner prints its commands).
What this means for safety: the GP-50 write code is now in the published
folder, as stage 4 needs (the app writes to either pedal on Restore and
Template, after confirmation; CLAUDE.md). The GP-50 test pages stay
unpublished (`tests/gp50.test.js`, "gp50 is not published").

**Tests** (suite 324, all pass):
- `tests/pedal-interface.test.js`, 12: labels both ways and bad labels;
  the agreed file names; which pedal a file is for, by content; GP-50
  restore plan (ordered by number, a GP-200 file keeps its place and is
  skipped, overflow past 99); GP-50 connect, names (one lost reply read
  again; three fail), a silent pedal fails Connect; GP-50 backup zip and
  single file; GP-50 write refused unless confirmed (nothing sent), then
  written and read back; a read-back difference stops the run, the rest
  unwritten; GP-50 Template ("GP-50" = empty, re-check catches a patch
  saved since); the GP-200 through the same calls.
- `tests/site.test.js`, 1 new: follows every import from the published
  pages through the assembled, stamped site; fails on a module the site
  doesn't have (shown with a planted `../../../../gp50/device.js`). The
  suite's fake pedal, imported only on localhost with `?dev&fake`, is the
  one listed exception.
- The three source-scanning safety tests now read the moved files where
  they are; the "read-only page loads no write code" check follows any
  relative import (was `./` only), shown to fail with a planted writer
  import in `gp50/page.js`.
- Shown to fail: with the GP-50 write's confirmation check removed and
  its empty-patch test always true, 3 of 12 failed.

**In the app, on the fake GP-200** (`?dev&fake`, built-in browser):
connect and list (256 names); backup 1-A to 1-C saved as
`gp200_1A_to_1C.zip`; that zip restored to 64-A to 64-C: "Restored 3
patches, all verified"; a one-patch backup (`2A_Clean 2.prst`) as a
template on 63-A to 63-D: re-check, "range unchanged", 4 written, all
verified. No console errors. (Downloads were caught in the page, not saved.)

**Lesson, proposed for the standards skill:** "Test what is published,
not the repo. When the publish step copies a subset of the files, a test
should assemble the site the same way and follow every import from its
pages; code that works locally can be missing only from the live site."
Evidence above: an app import from `gp50/` would have passed every test
and failed only once published.

Next: step 3, files on Restore and Template (each file's pedal by its
content, convert-or-cancel, the per-patch report, both pedals' files in
one choice refused); the converter moves into `src/` with it.

## 2026-12-07: Status (start here next session)

Supersedes the status entries above. Topic: **stage 4 build, steps 1-2
done**.

**Why this work:** stage 4 puts the GP-50 and conversion into the web app,
so the GP-50 can stand in for the GP-200 without Claude's command line,
above all when the GP-200 has failed and only a GP-200 backup file and the
GP-50 are at hand. The screens were agreed on the draft
(https://claude.ai/artifact/6GEYLAMrdzN5VasBWucMR9); now they're built, in
the order of "Stage 4 build: the pieces and their order".

**Done this session** (entries above): step 1, finding both pedals' ports
(`src/core/pedals.js`); step 2, one pedal interface (`KINDS`,
`openPedal`; `gp200-pedal.js`, `gp50-pedal.js`), Template for either
pedal, the app on the GP-200 through it (no visible change), and the GP-50
app code moved to `src/core/gp50/` because publishing copies only `src/`.
A site test now follows every import from the published pages. Suite 324
pass. Branch `gp50-experiments`, pushed.

**Next:** step 3, files on Restore and Template: each file's pedal by its
content (`pedalOfFile`); a file for the other pedal brings the
convert-or-cancel question, then the per-patch report; both pedals' files
in one choice refused (counts, which file is which). Core logic and tests
first. The converter (`gp50/convert.js`) and the effect map move into
`src/core/gp50/` with it; the effect map's JSON must then load in the
browser (`fetch`), which the site test's import check doesn't cover:
extend it to `fetch` paths. Then step 4 (the screens), 5 (text), 6 (the
gate).

**Open, technical:** the manual port picker with two pedals (entry "step
1"). **Still open from before:** whether `gp50-experiments` stays in the
old repository; the 34 effects that keep the effect and lose a setting;
Q23; the four held A/B pairs as the end check; Q13 (driver note); where
the renamed app is served from.

Don't purge `GP-200-testing\2026-11-26_module-tests`,
`GP-200-testing\2026-11-25_round-trip`, `GP-200-testing\2026-12-06_offsets`,
`GP-200-testing\2026-12-06_stage4-mockup` (until stage 4 is built) or the
folders listed in the 2026-11-24 status entry.

## 2026-12-07: Stage 4 build, step 3: files for either pedal (core and tests)

The developer's go-ahead ("Yes, start step 3"). Core logic and tests only;
the screens are step 4. Session: Opus 5.5.

**The converter and the effect map moved into `src/`** (`git mv`, history
kept): `gp50/convert.js`, `gp50/effect-map.js` and `gp50/effect-map.json`
are now in `src/core/gp50/`, since publishing copies only `src/` (entry
"step 2"). 29 import paths in 15 files rewritten by the same kind of
script as step 2 (each path resolved, not searched as text). One slip,
caught in its output and undone before anything ran: the script also
"tidied" `tests/helpers/fixtures.js`'s `"../fixtures/"` to drop the
trailing slash. `tools/make-effect-map.js` writes the JSON to its new
place; `gp50/EFFECT_MAP.md`, `effect-map-choices.json` and
`CONVERSION_RULES.md` stay in `gp50/`. Checked after the move: suite 324
pass, `make-effect-map.js --check` "up to date", the runner and the
round-trip and sound-test tools start.

**Change of approach: the effect map loads as a JSON module, not with
`fetch`.** The last status entry planned `fetch` and a site test extended
to `fetch` paths. Now `loadEffectMap()` (`src/core/pedal-files.js`) does
`import("./gp50/effect-map.json", { with: { type: "json" } })` the first
time a conversion needs it, then keeps it. Why: Node's `fetch` can't read
`file:` paths, so `fetch` would have needed a second loader for the tests;
the JSON import is the same code in Node and the browser, still loaded only
when a file is converted, and the site test's import follower already sees
`import(...)`. Supported by Chrome and Edge since version 123 (2024) and by
Node 22 (CI) and 24 (here). **Checked in a browser:** in the built-in
browser (Chrome 156, `localhost:8001`) the map loaded and the empty GP-200
patch converted to a GP-50 file with 6 report lines, in 60 ms; the app page
(`?dev&fake`) loaded with no console errors.

**`src/core/pedal-files.js`:**
- `sortFiles(entries, target)`: each file's pedal by its content
  (`pedalOfFile`). One log line counts each pedal's files and the ones of
  neither. Files for the pedal worked on: `convert: false`, nothing
  changes. Files for the other pedal: `convert: true` and the count, for the
  convert-or-cancel question (logged). Files for both pedals: throws
  `MixedPedalsError`, "These files hold patches for both pedals: 2 for the
  GP-200 (33A_Rock.prst, 33B_Clean.prst); 1 for the GP-50
  (14_Britain.prst). Choose each pedal's files separately; nothing was
  converted or written." Files of neither pedal keep their place, as now.
- `convertFiles(entries, {from, to, map, log})`: orders by the **source**
  pedal's rule (GP-200 labels "9D" before "10A"; GP-50 numbers), so a
  range keeps its order, then converts each. A converted entry carries
  the new .prst and a report `{source, name, notes}`; two names that come
  out the same are both kept and each report says so (as the runner's
  `convertFiles`). A patch the converter refuses keeps its data and gets
  `problem` ("can't be converted for the GP-50: ..."), logged as a warning;
  both pedals' restore plans now treat an entry with `problem` like an
  invalid file: its place kept, that patch left unchanged, the reason in
  the plan (`upload.js`, `gp50-pedal.js`; the only changes to existing
  code). Planned items carry the report through.
- `reportLine(note)`: the line as the app shows it, less the
  "(Developer's rule, ...)" and "(Developer's listening, ...)" notes,
  nested brackets included (the draft, item 3); other brackets stay
  ("(Marshall JCM900 / JCM800)", "(tuned by ear, -10)").
- Template needs nothing new: a converted file goes to `planTemplate` as
  any file (tested on the GP-50: "GP-50" patches written, "Song" kept).

**Tests** (suite 333, all pass):
- `tests/pedal-files.test.js`, 8: the map loads once; the files' pedal and
  the convert flag, both ways, neither; both pedals refused for either
  target, with the exact message; GP-200 -> GP-50 in label order, a long
  name shortened in the report, a patch with a broken chain order refused
  and kept in place, a file of neither, the GP-50's plan from 97 (one
  written, two left unchanged with their reasons, one past 99); GP-50 ->
  GP-200 in number order, the GP-200's plan from 64-C with the reports,
  and a refused patch kept in place on the GP-200; duplicate names; a
  converted Template file; `reportLine` on six real report lines.
- Shown to fail: with the mixed check loosened, the ordering taken from
  the target pedal, `reportLine` blind to nested brackets and the GP-50
  planner ignoring `problem`, 4 of 8 failed; with the GP-200 planner
  ignoring `problem`, 1 failed.
- `tests/site.test.js`, 1 new: follows the imports of **every** module in
  the published `src/` (33), not only those the pages load, since the app
  doesn't import `pedal-files.js` until step 4; it checks the effect map
  is found where `pedal-files.js` imports it. Shown to fail with the map's
  path wrong, and with a planted import of `gp50/effect-map.json`.

**Not in this step, a question for the developer:** an effect code the map
doesn't know (newer firmware) still makes the converter refuse the patch;
in the app that patch would now keep its place, left unchanged, and say
why. Q24's decision (a best guess, switched off, reported) isn't built: how
to make the guess is to ask.

**Also changed:** `.claude/launch.json` gained a second server,
`site-8001`, because another session's server held port 8000 and this
session's preview couldn't start on it.

Next: step 4, the screens.

## 2026-12-07: Unknown effect codes: the target's default, switched off (Q24)

Asked at the end of step 3: how to make Q24's "best guess" for an effect
code the map doesn't know. Claude's options: **A**, the target pedal's own
default effect for that module (the one in its empty patch), switched off,
the code named in the report; **B**, the known effect with the nearest code
in the same group, switched off (looks more specific, but codes near each
other aren't necessarily alike). Claude recommended A. Developer: **"Use A"**.

**Built** (`src/core/gp50/convert.js`, `unknownWant`; `CONVERSION_RULES.md`
2.6): the module keeps its place in the chain and gets the target's default
effect for it (the GP-50's empty patch "GP-50", the GP-200's skeleton "It's
GP-200"), switched off at its defaults. Report line, e.g. "AMP: effect code
0x07FFFFF0 (not known to this app; newer firmware?) -> <effect>, the
GP-50's default for AMP, switched off at its defaults". Also:
- No CTRL switches it on ("CTRL 1: AMP not carried: its effect isn't known,
  so the module stays off"), as for a stand-in (rule 6.4). **Claude's,
  by analogy with the agreed stand-in rule; to confirm** (RULES.md).
- Where the target has no such module (an unknown code in the GP-200's WAH,
  to the GP-50), it's left out and reported; an unknown code in the PRE
  module would anyway lose PRE to the patch's own PRE effect.
- An unknown NAM/SnapTone or user-IR code is out of scope, like a known one
  (before, the "not in the map" refusal came first).
- The converter still refuses unreadable data: a layout it doesn't know, a
  setting outside its range for a rule (Hammy's Range), a "conflict" entry
  (none in the map). In the app, such a patch keeps its place, left
  unchanged (step 3).

**Tests** (suite 334, all pass): `tests/gp50-convert.test.js`, 1 new: both
directions, the default code, off, at its defaults, first in the chain,
CTRL 1 keeps DST but not the unknown AMP, WAH left out, unknown user IR and
NAM codes out of scope. Shown to fail four ways (the copy left on in either
direction, the CTRL check removed, the GP-200 side leaving it out). Two
tests that expected the old refusal changed: "refusals say why" lost its
two unknown-code lines (now in the new test); the round-trip tool's
refusal test now uses a Hammy whose Range is outside its menu, which the
converter refuses after the patch reads (a chain order it can't read
throws before the round trip starts, out of that test's path).

**Real patches unchanged:** every patch of the 2026-09-30 GP-200 backup,
the 2026-11-24 GP-200 backup and the 2026-11-24 GP-50 backup
(`GP-200-testing\2026-11-24_ctrl-pairs`), 612 in all, converted by the
committed converter and by the new one: same bytes and same report lines
for all 612 (none has an unknown code). The comparison shown to fail: with
the patch volume limit planted at 99, it named the one patch at 100
(26-D Demetrio S).

**CTRL confirmed** (developer, on Claude's question "Should a CTRL be kept
from switching on a module whose effect the app didn't know?"): "if a
module was assigned to a ctrl, and its initial state was on, our rule for
an unknown state would make it off. And stepping on the ctrl would then
turn something on that could be completely inappropriate. Probably better
to drop the ctrl assignment - at least then stepping on it does nothing
rather than something completely unexpected. The patch conversion summary
should of course include the decision to unassign the control." Claude
confirmed the reading, adding: a CTRL toggles from the stored state, so the
copy (always stored off) would be switched on whatever the original was;
only that module leaves the CTRL, the others on it go over; the report
line ("CTRL 1: AMP not carried: its effect isn't known, so the module
stays off") was already built. RULES.md now says "Claude, agreed". No code
change.

## 2026-12-07: Status (start here next session)

Supersedes the status entries above. Topic: **stage 4 build, step 3
done** (core and tests).

**Why this work:** stage 4 puts the GP-50 and conversion into the web app,
so the GP-50 can stand in for the GP-200 without Claude's command line,
above all when the GP-200 has failed and only a GP-200 backup file and the
GP-50 are at hand. The screens were agreed on the draft
(https://claude.ai/artifact/6GEYLAMrdzN5VasBWucMR9); they're built in the
order of "Stage 4 build: the pieces and their order".

**Done:** steps 1-3. Step 3 (entry above): the converter and effect map
in `src/core/gp50/`; `src/core/pedal-files.js` sorts chosen files by
pedal, refuses both pedals' files in one choice, converts the other
pedal's in their own order with a report each, and keeps a refused
patch's place; the effect map loads as a JSON module on first use (checked
in Chrome). Suite 333 pass. Branch `gp50-experiments`, pushed.

**Also done:** Q24's guess (entry above: the target's default effect for
the module, switched off, and no CTRL switches it on, confirmed by the
developer).

**To do (developer, 2026-12-07, put off to a later session):** review a
couple of conversion reports, including the cases just built: an unknown
effect code (the target's default, switched off) and its CTRL assignment
dropped. No real patch has an unknown code (612 checked), so Claude makes
the examples: a few real patches with one module's code changed to an
unknown one, one of them on a CTRL, converted both ways, the reports as the
app will show them (`reportLine`). Listed under "Open questions" (Q25).

**Next:** step 4, the screens: both pedals connected, home
drawings and header chips, picking a pedal, plug and unplug, the GP-50
list, the convert-or-cancel question and per-patch report on Restore and
Template, the write confirmation naming the pedal. Then 5 (text) and 6
(the gate).

**Open, technical:** the manual port picker with two pedals (entry "step
1"). **Still open from before:** whether `gp50-experiments` stays in the
old repository; the 34 effects that keep the effect and lose a setting;
Q23; the four held A/B pairs as the end check; Q13 (driver note); where
the renamed app is served from.

Don't purge `GP-200-testing\2026-11-26_module-tests`,
`GP-200-testing\2026-11-25_round-trip`, `GP-200-testing\2026-12-06_offsets`,
`GP-200-testing\2026-12-06_stage4-mockup` (until stage 4 is built) or the
folders listed in the 2026-11-24 status entry.

## 2026-12-07: Stage 4 build, step 4: the screens

The developer's go-ahead ("Yes, start step 4"). Built from the agreed draft
(canvas in the entry "Stage 4 draft, first comments"), in two commits:
core first, then the app.

**Core (Node-tested, `src/core/screens.js`):** every screen text takes the
pedal worked on (GP-200 by default, so the GP-200's texts are unchanged,
word for word): range and start boxes in the pedal's own labels and
examples ("e.g. 14" on the GP-50), backup file names as agreed
(`gp50_10_to_19.zip`, `14_70 Britain.prst`), "empty" by the pedal's own
empty name, overflow "after 99". New: the write confirmation's title names
the pedal ("Restore 12 converted patches to the GP-50?", "Write Base.prst
to 4 patches on the GP-50?") and says a converted copy is close, not
exact; `homeView` (head line, other-pedal line, each drawing's state and
caption); `convertQuestion` (as drafted: "gp200_33A_to_35D.zip holds 12
GP-200 patches. Convert them for the GP-50 and restore them to patches 50
to 61?", Template's "... and use it as the template?"); `reportRows`
(source label and name -> target label and name, the lines as
`reportLine` gives them, "No changes: ..." for none), `reportHeading`,
`reportText` (Save report), `convertedZipName`. Each pedal's kind gained
`example`, `startExample`, `filePrefix`, `zipName`, `patchFileName`,
`fileSlot`. `screenAfterConnect` now keeps the screen showing (Home stays
Home, developer 2026-12-07); it was Back up.

**The app (`src/ui/app.js`, `index.html`, `app.css`):**
- Connect asks for MIDI once, then sorts the ports into pedals
  (`findPedals`), connects each one found and reads its list, the one
  worked on first. After that first Connect, a pedal plugged in is
  connected by itself; a connected pedal's port going away drops it at
  once. Unplugging the pedal worked on goes Home, clears its files, picks
  the other (draft). Events are taken 300 ms after the last one (a cable
  sends one per port); a pedal plugged in during a job is connected when
  the job ends.
- Header: "Working on" and a chip per connected pedal (worked on filled
  and large, the other dashed; click to pick). Home: the two drawings at
  260 and 150 px, centred on each other, each "working on it" (outlined),
  "connected, click to work on it" (dimmed a little) or "not connected"
  (dimmed more); the head and line from `homeView`.
- The list is built for the pedal worked on: the GP-200's 64 banks of 4,
  the GP-50's 10 columns of 10 (5 of 20 below 1200 px), no bank lines.
- Restore and Template: files for the other pedal bring the question as
  soon as they're chosen; Cancel clears the choice; Convert converts them
  (`convertFiles`) and shows the report panel (one row per patch, the
  first open, a click opens another), "Restore 12 converted patches",
  then the write confirmation. Restore's panel has Save converted file
  (the copies named for the patches they'd go to, so it needs a start)
  and Save report; Template's has Save report.
- The manual port picker gained a "Pedal" choice; it shows only when no
  pedal could be connected by its ports' names (the plan in "step 1").
- **Claude's choices, for the developer to look at:** picking the other
  pedal clears both screens' files and boxes (labels differ; a file chosen
  for one pedal would be the other's for the next; the draft reset the
  boxes, not the file); the convert question also says what won't fit
  (proposed in "Stage 4 draft, first comments", not answered); the GP-200's
  "slot" wording and the old home text are left for step 5 (text).

**Checked in the built-in browser, `?dev&fake`, both fake pedals**
(`fake-dev.js` now gives a fake MIDI access holding both, with
`fakeMidi.unplug("GP-50")` / `plug` sending the port events a cable
would; the fake GP-50 is writable, 00-19 hold the GP-200 skeleton
converted):
- Connect: both chips, Home stays, GP-200 picked; the GP-50's drawing
  picks it; its Back up shows 00-99 in 10 x 10, "All 100 slots: 00 to 99,
  saved as gp50_all_patches.zip".
- GP-50 10-12 backed up (`gp50_10_to_12.zip`, caught in the page), GP-200
  picked by its chip, zip chosen on Restore at 40-A: the question as
  drafted; Convert: report panel, "Restore 3 converted patches",
  confirmation "Restore 3 converted patches to the GP-200?"; written, all
  verified, list re-read (40-A to 40-C "Fake 10" to "Fake 12").
- GP-200 1-A to 1-D backed up, GP-50 picked (boxes and files reset), zip at
  60: 4 rows, 5 changes each; Save converted file
  (`gp50_converted_from_gp200_1A_to_1D.zip`) and Save report
  (`gp50_conversion_report_from_gp200_1A_to_1D.txt`, read back); restored,
  all verified; the saved converted zip chosen again: no question, "in
  order of patch number".
- Cancel clears the choice; a GP-200 and a GP-50 .prst in one choice:
  refused with each pedal's count and file; Template on the GP-50 with a
  GP-200 patch: its question, report, "Empty slots only (“GP-50”)",
  confirmation naming the pedal, 80-83 written, all verified.
- Unplug the pedal worked on: Home, the other picked; plug it back:
  connected by itself, the one worked on kept; both unplugged: Connect
  shows again with "The GP-50 was disconnected. Plug it back in ...";
  one plugged in: connected by itself.
- GP-50 unplugged mid-restore (3rd of 10): the write stopped ("Stopped
  after 2 of 10, all verified: ... no reply"), Home shows that result and
  "The GP-50 was unplugged during the write", the GP-200 worked on.
- No console errors from the new code.

**Found and fixed while checking (three):**
1. Cancel on one question cancelled the next one (Template's, ~1 s
   later): a dialog's close event comes a moment after `close()`, and the
   leftover one reached the next question, which shares the dialog. Now
   a close event while the dialog is open is ignored (Esc closes it
   first, so Esc still cancels). Shown again with the same sequence after
   the fix; a test reads the guard in `app.js` and was shown to fail
   without it. (Evidence for the skill's "check a screen after every way
   into it": every earlier check opened the question fresh.)
2. Both pedals unplugged offered the manual port picker: the unplugged
   ports stay listed as disconnected and were counted. Only ports still
   there count now.
3. A write cut by an unplug labelled the failed patch "9-A" (the GP-200's
   label for 32, the GP-200 being worked on by then), and Home didn't say
   what was written. Labels in a write are now the written pedal's; the
   result goes to Home.
Also: the progress line kept the other pedal's last result after a
switch; now "Ready.".

**Not checked:** real hardware and Chrome's real port events (step 6's
gate: a full round trip on each pedal and one run in Edge); the manual
picker with real odd port names; narrow windows beyond the CSS rules.

Tests: suite 342, all pass (341 + the dialog test). `screens.test.js`: the
GP-50's boxes, names, restore and template texts, the home view, the
question, the report rows and files; three rules broken by hand, two
caught (the third, a range guard, is redundant: each pedal's label parser
already refuses a patch out of range). `site.test.js`: both drawings as
buttons with captions, 260 and 150 px; the fake GP-50 listed as
localhost-only.

## 2026-12-07: Status (start here next session)

Supersedes the status entries above. Topic: **stage 4 build, step 4 done**
(the screens, on the fake pedals).

**Why this work:** stage 4 puts the GP-50 and conversion into the web app,
so the GP-50 can stand in for the GP-200 without Claude's command line,
above all when the GP-200 has failed and only a GP-200 backup file and the
GP-50 are at hand. The screens follow the agreed draft
(https://claude.ai/artifact/6GEYLAMrdzN5VasBWucMR9), built in the order of
"Stage 4 build: the pieces and their order".

**Done:** steps 1-4 (entry above for 4). Suite 342 pass. Branch
`gp50-experiments`, pushed.

**For the developer (from step 4):** two choices of Claude's in the
entry above ("Claude's choices"): the convert question names what won't
fit; wording left for step 5. (The third, pedal switch clears files and
boxes, agreed: entry below.) A look at
the screens on the fake pedals: `?dev&fake` on localhost.

**Next:** step 5, the text: the home sentence (developer's wording, entry
"Stage 4 draft, first comments", item 6), Help (the conversion text and "A
file with more patches than fit", both written with the developer), the
new name in page text, title, links and stats; "slot" or "patch" in the
screen texts. Then step 6, the gate: suite; a full round trip on each
pedal; one run in Edge (developer).

**Still to do (developer, put off):** Q25, review a couple of conversion
reports with an unknown effect code (Claude makes the examples).

**Open, technical:** the manual port picker with real odd port names
(built, not tried on hardware). **Still open from before:** whether
`gp50-experiments` stays in the old repository; the 34 effects that keep
the effect and lose a setting; Q23; the four held A/B pairs as the end
check; Q13 (driver note); where the renamed app is served from.

Don't purge `GP-200-testing\2026-11-26_module-tests`,
`GP-200-testing\2026-11-25_round-trip`, `GP-200-testing\2026-12-06_offsets`,
`GP-200-testing\2026-12-06_stage4-mockup` (until stage 4 is built) or the
folders listed in the 2026-11-24 status entry.

## 2026-12-07: Picking the other pedal clears the files (developer)

Asked: should picking the other pedal clear the chosen files (as built),
or keep the file and bring the convert question for it? Developer: "Yes,
clear them". So the step 4 behaviour stands: both screens' files and boxes
start afresh on a switch, as on an unplug. Recorded in DESIGN.md ("Both
pedals connected").

## 2026-12-07: Two pedals on real hardware: port events in Edge

**What the developer saw first** (localhost, both pedals, before this test;
not logged): an unplug not noticed until a refresh; after a refresh and
Connect with the GP-50 plugged in, "GP-50 connected" beside "GP-200:
working on it" with the GP-200 not connected; Back up then showed a full
list; after another refresh, Home asked to connect and showed the GP-50
"not connected" (true: nothing connects before Connect after a reload).
The developer leans towards a Connect button per pedal.

**Claude's theory before the test:** Edge's port list didn't change on the
unplug, and the GP-200's connect goes ahead without an identity reply
(`device.js`, "continuing anyway"), so stale GP-200 ports would make an
unplugged GP-200 "connected" and worked on. Also: the fake pedals' port
events were made up, not recorded from a browser.

**Test** (developer's hands; `GP-200-testing\2026-12-07_port-events\`,
`gp200_web_2026-12-08T00-27-00.log`): Edge 159 on Windows, fresh tab at
`localhost:8000/?dev` (the server started by Claude for this test; none was
running on 8000 before), both pedals plugged in. Connect; unplug the GP-50,
10 s, plug back; the same for the GP-200; Save log.

| Time | Edge reported | The app |
|---|---|---|
| 8.0 s | 4 ports, all `connected/open` | both connected (GP-200 answered the identity query), both lists read; GP-200 worked on |
| 45.7 s | GP-50 in and out `disconnected/pending` | GP-50 dropped at once; GP-200 stays |
| 62.1 s | GP-50 in and out `connected/open` | GP-50 connected by itself, its list read |
| 73.5 s | GP-200 in and out `disconnected/pending` | GP-200 dropped; GP-50 worked on |
| 86.2 s | GP-200 in and out `connected/open` | GP-200 connected by itself, list read; GP-50 still worked on |

Developer: "It seemed to work from what I could see on the screen."

**What it shows:** Edge reports an unplug at once, with the connection
going to `pending` (not `closed`), and on a replug reopens the same ports
itself (`connected/open`, no `open()` by the app). The app did what it was
built to do every time. **The first failure was not reproduced**; what was
different that time is not known yet (asked: the address used).
**The fake** keeps `connection: "open"` on an unplug, where Edge says
`pending`; the app reads only `state`, so it doesn't matter now, but the
fake should copy Edge.

## 2026-12-07: Two Connect buttons, one pedal at a time (developer)

*Superseded the same day: one at a time dropped by the developer (entry
"Both pedals again, each with Connect / Disconnect"). Kept: the GP-200
connected only once it answers, the port picker per button, the fake
ports' states.*

**Why:** the developer's first try with both pedals (entry above) showed
the GP-200 as "working on it" while only the GP-50 was connected, and
other confusion; the developer leaned towards a Connect button per pedal
and pointed out the cause: two things on screen (connection status and
"which pedal is worked on") that must change together. The code kept them
as two pieces of state, and the home page showed "working on it" without
checking the pedal was connected, so any path that left them out of step
showed exactly that. That path wasn't found by reading, and the test in
Edge (entry above) didn't hit it. Claude's proposal: one pedal connected at
a time, so they're one thing. Developer: "Yes, build it". Replaces "Both
pedals connected" (DESIGN.md, built in step 4).

**Built:**
- Home: under each drawing, "Connect GP-200" / "Connect GP-50"; the
  connected one's caption "GP-50: connected" (outlined), its button
  "Connected", greyed; the other dimmed, "not connected", with its button.
  Once connected: "Connected to the GP-50." and "To work on the GP-200
  instead, press “Connect GP-200” under its drawing. Both pedals can stay
  plugged in." (`homeView`, now taking the one connected pedal). The old
  single "Connect to pedal" button is gone; the three Help lines that named
  it now name the pedal's button (the rest of Help waits for step 5).
- Header: "Connected to" and the pedal's chip in its colour, or "Not
  connected" / "Connecting...". No clickable chips.
- `app.js`: one connection, `state.conn`, and `state.kind`, set only in
  `usePedal` (it closes the old connection, clears the files, boxes and
  list). A Connect lets the old pedal go only once the new one answers.
  Gone: connecting by itself on a plug-in, the 300 ms settle, the sync loop,
  `pickPedal`. An unplug of the connected pedal goes Home with the reason;
  other port events only refresh the port picker if it shows.
- The port picker belongs to the button pressed (its "Pedal" choice is
  gone): shown when that pedal's ports aren't clear by name and some port
  could be it (several named like it, or ports named like no pedal);
  otherwise "No GP-50 found. Connect it by USB and turn it on, then press
  “Connect GP-50” again."
- **The GP-200 counts as connected only once it answers:** the identity
  reply, or failing that a read of 1-A (`Gp200Pedal.connect`;
  `GP200.connect` now returns whether the identity query was answered).
  Before, it went ahead with no reply at all, so stale ports of an
  unplugged GP-200 would have looked connected.
- The fake pedals' ports now go `disconnected/pending` and back to
  `connected/open`, as Edge 159 reported them.

**Tests:** suite 343, all pass (341 before less `pickPedal`'s test, plus
three). `screens.test.js`: the home view for none and each pedal, and that
only the connected pedal is ever shown as connected (shown to fail with
the GP-200 always shown connected). `pedal-interface.test.js`: GP-200
connect with an identity reply, with only a read, with neither (rejects;
shown to fail with the old connect). `site.test.js`: each drawing has its
own Connect button naming it; `state.conn`/`state.kind` are set nowhere
but `usePedal` (shown to fail with a stray `state.kind = null`).

**Checked in the built-in browser, `?dev&fake`, 1400 x 900:** both buttons
under the drawings before Connect; Connect GP-50: its list (10 x 10, 00 to
99), header "Connected to GP-50"; Connect GP-200: the GP-50 let go, 256
patches; unplugging the pedal not connected: nothing changes; unplugging
the connected one on Back up: Home, "Not connected", "The GP-200 was
disconnected. Plug it back in and turn it on, then press “Connect
GP-200”."; plugging it back: nothing connects; Connect GP-200 while it's
unplugged: "No GP-200 found ..."; GP-50 10-12 backed up, GP-200 connected,
the zip restored converted at 40-A: question, "Restore 3 converted patches
to the GP-200?", all verified, 40-A to 40-C "Fake 10" to "Fake 12"; GP-50
unplugged at "Writing 3 of 10": "Stopped after 2 of 10, all verified ...
The GP-50 was unplugged during the write ..." on Home. No console errors.

**Not checked:** real pedals (for the developer: the same steps as the
port-events test, with the two buttons); the port picker with real odd
port names.

## 2026-12-07: Status (start here next session)

Supersedes the status entries above. Topic: **two Connect buttons, one
pedal at a time** (entry above), before step 5.

**Why this work:** stage 4 puts the GP-50 and conversion into the web app,
so the GP-50 can stand in for the GP-200 without Claude's command line. The
developer's first try with both pedals connected showed a contradiction
(one pedal worked on, the other connected); one pedal at a time makes them
one thing.

**Done:** steps 1-4, and the connect change. Suite 343 pass. Branch
`gp50-experiments`, pushed.

**Next:** the developer tries the two buttons on the real pedals (Edge,
`localhost:8000/?dev`; Save log if anything looks wrong, before any
refresh). Then step 5, the text (home sentence, Help incl. conversion and
"A file with more patches than fit", the new name, "slot" or "patch"),
then step 6, the gate.

**Still for the developer (from step 4):** the convert question names what
won't fit (Claude's choice, not answered yet). **Put off:** Q25.

**Open, technical:** the manual port picker with real odd port names.
**Still open from before:** whether `gp50-experiments` stays in the old
repository; the 34 effects that keep the effect and lose a setting; Q23;
the four held A/B pairs as the end check; Q13 (driver note); where the
renamed app is served from.

Don't purge `GP-200-testing\2026-12-07_port-events` (the record of Edge's
port events, until the real-pedal check of the two buttons), nor the
folders listed in the previous status entry.

## 2026-12-07: Both pedals again, each with Connect / Disconnect (developer)

**Tried on the real pedals** (`GP-200-testing\2026-12-07_port-events\`,
`gp200_web_2026-12-08T01-13-50.log`): one pedal at a time worked as built
(Connect GP-50, Connect GP-200 "(was the GP-50)", back), but the developer
didn't want it: "Connecting both pedals at once seems not to be possible."
The log looked to the developer as if both were connected: its header
lists the browser's ports, all four `connected/open` (Edge keeps a
plugged-in pedal's ports open once used), above the app's own one-pedal
line. Asked one or both, the developer: "Both at once along with the
toggles to control which one is being worked on like we had earlier ...
I don't recall any reason to change that. Was there a reason?" Claude: no
good one; one at a time was Claude's proposal, prompted by a symptom that
wasn't reproduced, and two buttons never required it.

**Built:** step 4's both-pedals design back (header chips, drawings to pick
the pedal worked on, the home lines), with, from the developer: a Connect /
Disconnect button under each drawing, no single "Connect to pedal" and no
connecting by itself on a plug-in. Kept from "Two Connect buttons": the
GP-200 counts as connected only once it answers; the port picker per
button. New:
- `setPedals(k, conn, work)` is the one place the connections and the
  pedal worked on change; the pedal worked on is always a connected one
  (`k` if asked and connected, else the one before if still connected,
  else the first connected). Connecting a pedal works on it (Claude's
  choice: pressing Connect GP-200 means working on it next).
- `homeView` shows a pedal as worked on only if it's connected; a stale
  `working` counts as none.
- Disconnect lets that pedal go; if it was worked on, the other (if
  connected) is. Its button turns "quiet" (less prominent) while connected.
- The saved log: "MIDI ports, as the browser sees them (not what the app is
  connected to):" and "Connected in the app: ...; working on: ...".

**Tests:** suite 343, all pass. `screens.test.js`: the home view for none,
one, both, and a stale pedal worked on, and over every combination only a
connected pedal is shown connected (shown to fail with step 4's logic,
which showed "working on it" for a pedal not connected). `site.test.js`:
each drawing a button that picks its pedal, with its own Connect button;
`state.conns`/`state.kind` set nowhere but `setPedals` (shown to fail with a
stray `state.conns[k] = null`).

**Checked in the built-in browser, `?dev&fake`, 1400 x 900:** Connect
GP-50 (worked on, 100 patches), Connect GP-200 (both, GP-200 worked on, 256);
the GP-50's drawing and the GP-200's chip pick each; Disconnect GP-200 (the
GP-50 worked on), Disconnect GP-50 (none, "Not connected"); unplugging the
pedal not worked on: its chip and button change, the screen stays; plugging
it back connects nothing; Connect it again: worked on; unplugging the one
not worked on leaves the screen; GP-50 10-12 restored converted to the
GP-200 at 40-A, all verified, 40-A to 40-C "Fake 10" to "Fake 12"; GP-50
unplugged at "Writing 3 of 10": "Stopped after 2 of 10, all verified ...
The GP-50 was unplugged during the write ...", Home, the GP-200 worked on.
The saved log's new lines read as above. No console errors.

**Also seen:** the built-in browser's navigate to the page's own address
only changed the `#` part and didn't reload, so the first check ran the
old page; a reload fixed it. Not the developer's first failure (a
different browser), but a reminder that a page left open keeps its old
code until reloaded.

**Not checked:** the real pedals with this version (for the developer).

## 2026-12-07: Status (start here next session)

Supersedes the status entries above. Topic: **both pedals, each with
Connect / Disconnect** (entry above), before step 5.

**Why this work:** stage 4 puts the GP-50 and conversion into the web app,
so the GP-50 can stand in for the GP-200 without Claude's command line. The
developer's first try with both pedals showed a contradiction (one pedal
worked on, the other connected), and wanted a button per pedal; both stay
connectable at once, and the pedal worked on is now always a connected one.

**Done:** steps 1-4, and the connect change. Suite 343 pass. Branch
`gp50-experiments`, pushed.

**Next:** the developer tries it on the real pedals (Edge,
`localhost:8000/?dev`, reload first; Save log if anything looks wrong,
before any refresh). Then step 5, the text (home sentence, Help incl.
conversion and "A file with more patches than fit", the new name, "slot"
or "patch"), then step 6, the gate.

**Still for the developer (from step 4):** the convert question names what
won't fit (Claude's choice, not answered yet). **Put off:** Q25.

**Open, technical:** the manual port picker with real odd port names.
**Still open from before:** whether `gp50-experiments` stays in the old
repository; the 34 effects that keep the effect and lose a setting; Q23;
the four held A/B pairs as the end check; Q13 (driver note); where the
renamed app is served from.

Don't purge `GP-200-testing\2026-12-07_port-events` (Edge's port events
and the developer's tries, until the real-pedal check of this version),
nor the folders listed in the 2026-12-07 step 4 status entry.

## 2026-12-07: Home after Connect, the pedal worked on kept, header buttons (developer)

**The developer tried connect / disconnect on the real pedals** ("the pedal
connect/disconnect is working now"; no backups or restores) and made three
suggestions, agreed after Claude's view ("Yes, all three"):
1. **Stay on the connect screen after connecting**, not jump to Back up.
   Claude's guess at the cause: the tab's address ended in `#backup` (a
   reload keeps it); Back up shows the welcome panel until a pedal is
   connected, so it looked like Home, and Connect then showed Back up.
   Now a Connect from the welcome panel goes to `#home`
   (`screenAfterConnect`: Home from any screen but Help, which has no
   Connect).
2. **Connecting a second pedal doesn't change the pedal worked on.** Only a
   pick does; the first pedal connected is worked on; when the one worked
   on goes, the one left is. Connecting used to work on the pedal connected
   (Claude's choice in the previous entry). `pickPedal(current, connected,
   picked)` in `pedals.js` again, now with the pick.
3. **Header: two pedal buttons always**, in place of "Not connected" and
   "Working on" (the developer: "working on" is a different concept from
   "connected", and "not connected" is plain from the only screen shown).
   Worked on: filled in its colour; connected: outlined, click to work on
   it; not connected: faded, dashed, not clickable (`aria-disabled`, so the
   hover text "GP-50: not connected. Connect it on Home" still shows).
   `headerPedals` in `screens.js`. The header's status text and its CSS
   are gone.

**Tests:** suite 345, all pass. `pedals.test.js`: `pickPedal` (a pick wins,
a second pedal keeps the one worked on, the one left takes over; shown to
fail with "keep it only while it's the only one"). `screens.test.js`: Home
after Connect from every screen but Help; the header's two buttons in every
state, never "worked on" unless connected.

**Checked in the built-in browser, `?dev&fake`, 1400 x 900**, starting at
`#restore` with nothing connected: header both faded; Connect GP-50: `#home`,
GP-50 filled; Connect GP-200: GP-50 still worked on, GP-200 outlined;
the GP-200's header button: worked on; Disconnect GP-200: GP-50 worked on,
GP-200 faded; a click on the faded GP-200 does nothing; with both
connected and the GP-50 worked on, unplugging it on Back up: Home, the
GP-200 worked on. No console errors.

## 2026-12-07: Connect / Disconnect colours swapped (developer)

The developer checked the three changes on the real pedals ("The connect
changes work on the real pedals now") and asked one more: the button
colours were backwards (Connect bright orange, "an on vibe"; Disconnect
dark, "an off vibe"); "things light up when they are on". Now a connected
pedal's "Disconnect" is lit (the accent orange), a "Connect" dark (the
quiet style). Checked on the fake pedals: before Connect both buttons dark;
after Connect GP-50, "Disconnect GP-50" orange, "Connect GP-200" dark.
Suite unchanged (no test checks button colours).

**Then traffic lights** (developer: "more like green to turn on and red to
turn off"): Connect green (`--ok`), Disconnect red (`--bad`), each theme's
own; greyed like any button while a job runs (`:not(:disabled)`, as the
colour rules would otherwise win over the grey). Checked on the fake
pedals, dark theme: before Connect both green; while connecting both grey;
after Connect GP-50, "Disconnect GP-50" red, "Connect GP-200" green. The
words still say which is which, for anyone who can't tell red from green.

## 2026-12-07: Status (start here next session)

Supersedes the status entries above. Topic: **both pedals, each with
Connect / Disconnect; Home after Connect; header buttons** (this entry and
the two above), before step 5.

**Why this work:** stage 4 puts the GP-50 and conversion into the web app,
so the GP-50 can stand in for the GP-200 without Claude's command line. The
developer's first try with both pedals showed a contradiction (one pedal
worked on, the other connected); now each pedal has its own Connect /
Disconnect, the pedal worked on is always a connected one and changes only
by a pick, and the header shows both pedals' states.

**Done:** steps 1-4, and the connect changes, all checked by the developer
on the real pedals (connect / disconnect, Home after Connect, the pedal
worked on kept, header buttons); the button colours swapped after that.
Suite 345 pass. Branch `gp50-experiments`, pushed.

**Next:** a backup and a restore with both pedals connected, on the real
pedals (not tried yet). Then step 5, the text (home sentence, Help incl. conversion
and "A file with more patches than fit", the new name, "slot" or "patch"),
then step 6, the gate.

**Still for the developer (from step 4):** the convert question names what
won't fit (Claude's choice, not answered yet). **Put off:** Q25.

**Open, technical:** the manual port picker with real odd port names.
**Still open from before:** whether `gp50-experiments` stays in the old
repository; the 34 effects that keep the effect and lose a setting; Q23;
the four held A/B pairs as the end check; Q13 (driver note); where the
renamed app is served from.

Don't purge `GP-200-testing\2026-12-07_port-events` (Edge's port events
and the developer's tries, until the real-pedal check of this version),
nor the folders listed in the 2026-12-07 step 4 status entry.

## 2026-12-07: Backup and restore with both pedals connected (developer)

**Goal:** each kind of backup and restore works on the real pedals with
both connected: a restore of the pedal's own patches on each, and a
converted restore each way. Pass criteria set beforehand: every restore
"all verified", the list shows the new names, the other pedal stays
connected, no errors in the log; then Claude compares the files (same-pedal
copies byte for byte with their source, converted ones with the saved
converted file).

**What the developer did** (Edge, `localhost:8000/?dev`; own ranges, not
Claude's listed steps): backed up GP-200 1-A to 3-A
(`gp200_1A_to_3A.zip`, 9 patches) and GP-50 00 to 09
(`gp50_00_to_09.zip`, 10), then restored to both pedals, each pedal's own
patches and converted patches both ways. "No sound test, but it all looks
good from the user interface."

**What it shows:** the restores, both conversions and both pedals
connected work on the real pedals as far as the screens show (each write's
own read-back included). **Not done:** the byte compares (no backup of
the written patches was saved, nor a log), so the end state wasn't
checked; step 6's gate (a full round trip on each pedal, compared) covers
it. The files are in the developer's Downloads; the session folder
`GP-200-testing\2026-12-07_both-pedals` was made empty and removed.

**The developer's suggestion:** a way to export the notes after a
restore, both the changes made by conversion and the patches that didn't
fit (not enough patches after the start). Today Save report is in the
conversion panel, before the write, and has only the conversion changes;
what didn't fit is a line on the screen. Being worked out with the
developer (entry to follow).

## 2026-12-07: Save notes after a write; Stop button dropped (developer)

**The developer's request** (entry above): export the notes after a
restore, both a conversion's changes and the patches that didn't fit.
Claude's proposal (a Save notes button when a restore or Template write
ends; the result, each patch and what it replaced, a converted one's
changes, what wasn't written and why; Save report kept for before the
write) agreed: "Yes - build it".

**"Stop after this patch" dropped** (developer: "Yes, drop it"). Asked
for its use case: a mistake noticed during a long restore; it stops
between patches, everything before verified. Used once (2026-10-02, a
run on the slow pacing by mistake). But restores are short (about 8
patches: about 1 s on the GP-200, 5 s on the GP-50; only full restores
give time to react: about 30 s and 65 s), and the confirmation names the
range. It was Claude's choice (October, "Decisions taken while building"),
not the developer's. The core's `isCancelled` stays (the test page and
the write-timing test use it).

**Also asked: a pedal disconnected mid-restore** (answered from the
record): the write stops, earlier patches written and verified, later
ones untouched, Home with the result, the other pedal worked on if
connected. The cut patch: the GP-50 keeps its old contents (hardware,
2026-11-22); the GP-200 untested (developer, 2026-11-25: "a lot of
overhead"). The app's handling tried on the fake pedals only.

**Built:** `writeNotesText`, `notesFileName`, `notesTime` in
`src/core/screens.js` (no clock read inside: the app passes the time).
Save notes takes Stop's place on the progress line, greyed until a write
ends ("Nothing written yet" on hover), and cleared when the next write
starts. After a write the pedal was unplugged in, the progress line is
hidden (Home), so Home shows Save notes under the result (Claude's
choice). Each patch's name before the write is taken as the write
starts, so the notes say what was replaced. A write that threw: the plan,
and that which patches were written isn't known.

**Tests:** suite 349, all pass (345 + 4 in `screens.test.js`: converted
restore with changes, an invalid file and two that don't fit; cut by an
unplug; one not verified; the write threw; a GP-200 restore of its own
patches; Template with its changes once and the kept patches; file names
and time). Four rules broken by hand (no overflow line, no "not reached",
no replaced name, no "NOT verified"): each caught.

**Checked in the built-in browser, `?dev&fake`:** GP-50 00-09 and GP-200
1-A to 3-B backed up; GP-50 zip on the GP-200 at 63-A: convert question
says 2 don't fit; 8 written, all verified; Save notes enabled:
`gp200_restore_notes_from_gp50_00_to_09.txt`, 8 patches each "replacing
"It's GP-200"", "2 files didn't fit after 64-D: 08_Fake 08.prst, 09_Fake
09.prst". GP-200 zip on the GP-50 at 90, the GP-50 unplugged at "Writing
3 of 10": Home with the result and Save notes: 2 written with their
conversion changes, 92-99 "not reached". No console errors. Not on real
pedals.

**The developer noticed:** the agreed Home text is missing (the name is
still "GP-200 Patch Manager", the old "An independent tool, not made by
Valeton." is there). Nothing was dropped: the agreed text (entry "Stage 4
draft, first comments", item 6, and Help's conversion text) is in the
draft and this journal, and was planned for step 5 (the text), not yet
built; the app still has the GP-200 app's text.

## 2026-12-07: Step 5, the agreed text; proposals for what isn't decided (overnight)

The developer, leaving for the night: "take this as far as you can while
I am gone". Pedals off; no pedal used.

**The developer's question before this:** the agreed Home text seemed to
have been dropped ("I do not recall approving these changes"). Answered:
nothing was dropped; it was step 5, not yet built (entry above).

**Applied (agreed):** from the draft (canvas, `project/Main.dc.html`, read
2026-12-07) and the journal's item 6:
- The name "GP-200 & GP-50 Patch Manager": tab title, header, page
  description, Help's About, the log's first line and saved log heading.
- Home: the first sentence (developer's), the draft's four lines (back
  up; restore exactly; put them on the other pedal, converted; Template),
  the draft's "Plug in one pedal or both by USB and turn them on" and
  Valeton's editor line, the tested line with the GP-50 on 1.1.0.
- Help: "Copying between the pedals", "Why a copy isn't exact" and "A
  file with more patches than fit", in the developer's wording; "Which
  pedals and firmware?" names both pedals and firmware, with the draft's
  "the app tells them apart when it connects".

**Changed from the draft by later decisions (Claude):** the draft's single
Connect and "The app finds out which pedal each one is, and notices one
plugged in or unplugged later" are gone (each pedal has its own Connect;
plugging in connects nothing), so Home says "then press each pedal's
Connect button". Kept from the old page, not in the draft: "The browser
will ask to allow MIDI access: choose Allow. Questions? See Help." Left
out, as the draft did: the old "Nothing is written to the pedal until you
confirm, and every patch written is read back and checked." **For the
developer to check.**

**Claude's own new text (not agreed yet), for review:** Help's Quick start
for both pedals (Connect GP-200 or GP-50; with both connected, pick by the
drawing or the header button; all 256 or 100); "on the GP-50, 05 or 5" in
choosing a range; Template's empty name on the GP-50 ("GP-50"); a "Notes on
a restore" paragraph (Save notes); a troubleshooting line "The pedal was
unplugged during a restore" (the answer given earlier today); About for
both pedals.

**Not applied (needs a decision):**
- "slot" or "patch" on screen: **proposal branch `proposal-patch-wording`**
  (pushed, not merged): "patch" in every screen and Help text, User-IR /
  SnapTone slots kept as "slot" (a different thing), logs and code names
  unchanged; suite 350 pass there.
- Links that depend on where the renamed app is served (open): GitHub
  project, LICENSE, README, "tell us it worked" and Report a problem
  (`src/core/report.js`) still point to `GP-200-Patch-Manager-Web`; the
  stats paths (`/GP-200-Patch-Manager-Web/`) and the GoatCounter site
  (`donpark-gp200`); `README.md`.
- Two draft wordings that would replace October decisions: the write
  confirmation's reminder ("Back up the GP-50 first if you may want those
  patches back." for "If you haven't already, back up these slots first
  (Back up screen).", developer 2026-10-05) and Template's shorter intro.

**Tests:** suite 350, all pass. `site.test.js`: the name in the header and
tab; the tested line with both firmware; a new test for the agreed Home
and Help text (the first sentence, the old line gone, the three Help
headings, three of the developer's sentences); shown to fail with one
heading renamed. **Checked in the built-in browser** (`?dev&fake`): Home
reads as above, tab "GP-200 & GP-50 Patch Manager", no console errors.

**Q25 examples** (put off to "a later session"; made now):
`GP-200-testing\2026-12-07_q25-reports` (README.txt there). From the
2026-11-24 full backups, by the app's own `convertFiles` and `reportText`
(script in Claude's scratchpad): GP-200 2-B Wild Fruit (Wah) (MOD on
CTRL 2) and GP-50 02 Star Night (MOD on CTRL 1), each as it is and with
its AMP and MOD codes changed to unknown ones (0x07FFFFF0, 0x04FFFFF0).
What the reports show:
- GP-200 -> GP-50: "AMP: effect code 0x07FFFFF0 (not known to this app;
  newer firmware?) -> Tweedy, the GP-50's default for AMP, switched off at
  its defaults", the same for MOD (A-Chorus), and "CTRL 2: MOD not
  carried: its effect isn't known, so the module stays off".
- GP-50 -> GP-200: the AMP line as above; the unknown MOD is **left out**
  ("on, but would be off on the GP-200, its effect isn't known: no free MOD
  module"), because the GP-50's PRE effect (Detune) also wants the
  GP-200's MOD module, and an effect that will be on wins over one that
  won't (rule of 2026-11-25). The known Detune now goes over, where the
  unchanged patch lost it. Consistent with the rules; worth the
  developer's eye.
- A copy whose amp code is unknown has its amp switched off: no amp in
  the copy until the user picks one.

**Step 6, the parts without a pedal:** suite 350 pass; clean room (the
committed tree copied to an empty folder by `git archive`, the suite run
twice: 350 of 350 both times, the file listing before and after
identical, 133 files). Still to do: a full round trip on each pedal, and
one run in Edge (developer).

Also fixed: a second folder name garbled the same way
(`GP-200-testing\2026-11-24_ctrl-pairs` in the Q24 entry).

## 2026-12-07: Status (start here next session)

Supersedes the status entries above. Topic: **Save notes; step 5's
agreed text; proposals and Q25 examples for the developer** (entries
above).

**Why this work:** stage 4 puts the GP-50 and conversion into the web app,
so the GP-50 can stand in for the GP-200 without Claude's command line.
Step 5 makes the app's words match the agreed draft; step 6 is the gate
that ends stage 4.

**Done:** steps 1-4; the connect changes; both-pedal backup and restore
checked on the real pedals by the developer (screens only, no byte
compare); Save notes; "Stop after this patch" dropped; step 5's agreed
text; step 6's suite and clean room. Suite 350 pass. Branch
`gp50-experiments`, pushed; proposal branch `proposal-patch-wording`,
pushed, not merged.

**For the developer to check** (one at a time, in this order):
1. Home and Help in Edge (`localhost:8000/?dev`, reload): the agreed text
   as applied, and the three changes from the draft (entry above).
2. Claude's own new Help lines (entry above): keep, change or drop.
3. "slot" or "patch": the proposal branch.
4. The two draft wordings not applied (backup reminder, Template intro).
5. The Q25 reports (`GP-200-testing\2026-12-07_q25-reports`).
6. Save notes after a real restore.
Then **step 6, the gate**: a full round trip on each pedal and one run in
Edge. Links and stats wait for where the renamed app is served (open).

**Still for the developer (from step 4):** the convert question names what
won't fit (Claude's choice, not answered yet).

**Open, technical:** the manual port picker with real odd port names.
**Still open from before:** whether `gp50-experiments` stays in the old
repository; the 34 effects that keep the effect and lose a setting; Q23;
the four held A/B pairs as the end check; Q13 (driver note); where the
renamed app is served from.

Don't purge `GP-200-testing\2026-12-07_q25-reports` (until the developer
has read the reports), `GP-200-testing\2026-12-07_port-events`, nor the
folders listed in the 2026-12-07 step 4 status entry.

## 2026-12-08: Help's browser line; only the two pedals; README; guide to adding a pedal

Session start: reviewing step 5's text with the developer, one item at a
time (status entry above, item 1).

**Home:** "looks good" (developer). Step 5's Home text, with the three
changes from the draft, is agreed.

**Help, Quick start point 3** (developer: "too specific. Surely there are
other browsers that support web midi"). Now: "You must use a browser that
supports Web MIDI (for example, Chrome or Edge on a computer). If yours
doesn't, the page says so as soon as it opens: "This browser can't reach
the pedal: it has no Web MIDI."" The developer had suggested "when trying
to connect"; the message shows on opening (`src/ui/app.js` checks at
start-up; seen on the developer's iPhone, 2026-10-02, with no pedal), which
Claude told the developer. "Will it work in my browser?" left as it is
(developer). New test: Quick start quotes the app's own message, so the two
can't drift; shown to fail with the quote changed.

**Only the two pedals** (developer, 2026-12-08). Claude's first draft kept
other GP-200 family pedals "at your own risk", noting that Connect GP-200
already took any port named with "gp" and "200" (the CLI's rule), so a
GP-200LT or JR would be connected as a GP-200, and that the port picker
lets anyone pick any port. Developer: "I don't like it. Even if it sort of
works", e.g. a GP-5 "will almost certainly not work" (fewer effects than
the GP-50, a whole new mapping). If other pedals were to be encouraged it
should be explicit (a "Scan for other pedals" button, a choice, a button
with that pedal's name, "all kinds of disclaimers and warnings"). Claude
recommended not building that (stage 4's scope: the developer's two
pedals) and narrowing the app instead; developer: "Yes - go ahead", and
"We should still say somewhere that it is very likely other pedals could
be made to work and if you have a different member of the GP family, you
are free to make a fork", with a README update and a guide to adding a
pedal "useful to both a human reading it and another AI agent".

Built:
- `src/core/pedals.js`: the GP-200 port rule is "GP-200" ("GP 200",
  "gp200") not followed by a letter or digit, and without the word LT or
  JR. Real names still match ("GP-200", "Valeton GP-200 Subdevice",
  "gp200 MIDI 1"); "GP-200LT", "Valeton GP-200JR Subdevice", "GP-200 LT",
  "GP-2000" don't. Those pedals' real port names are unknown. The CLI's rule
  stays in `findGp200Ports` (the test page). New test, shown to fail on the
  old rule.
- The port picker: "Pick only the GP-200's own ports: this app works with
  no other pedal." (also for the GP-50).
- Home: "other models and firmware at your own risk" -> "other firmware".
  Help, "Which pedals and firmware?": other firmware at your own risk; the
  app works with these two pedals only, don't pick another pedal's ports by
  hand; other GP pedals could very likely be made to work, fork the source
  (GitHub project link at the bottom of the page), the guide says how to
  start. "Tell us it worked" now asks about other firmware (its example
  body says "GP-200, firmware 1.9.0" instead of "GP-200LT").
- `README.md` rewritten for the new name: not published yet (the GP-200
  app's site named as staying where it is), both pedals, copying, two
  pedals only and the guide, credits for the GP-50 sources (valeton-gp50,
  VLTN Tone Studio, Valeton's installed files), contributor links.
- `ADDING_A_PEDAL.md` (new): a short outline: before you start; learn the
  messages, reads first, a fake pedal from real replies, patch writes
  only, a round trip; the file; the pedal interface; converting (facts from
  the maker's files, measure the overlap by class, closest match by kind
  with a written reason, settings by name, modules, general rules, never
  silent, listen); testing. A note at the top for AI assistants (read
  first, ask before writes, rules are the person's).
- Test: the README has the new title and no "other models"; every repo
  path the README and guide name exists (25 checked; shown to fail on one
  wrong path); Help mentions the guide.
- DESIGN.md: "Only the two pedals" and the narrower port rule (stage 4
  scope); the picker's warning.

Suite 353, all pass. Checked in the built-in browser (`?dev&fake`): Help
and Home read as above, no console errors. The browser had kept the old
`pedals.js` through a normal reload (proposed skill addition 16); a fresh
import gave GP-200LT -> none, "Valeton GP-200 Subdevice" -> GP-200.

**Links still to the old repository** (GitHub project, LICENSE, README,
"tell us it worked", Report a problem): unchanged, waiting for where the
renamed app is served (open).

**README and guide agreed** (developer, 2026-12-08: "I think it all looks
good"), after reading both; Claude had pointed out its own additions (the
GP-50 credits, "Not published yet", the guide's note for AI assistants, and
"back up with the manufacturer's own editor").

**Claude's own Help lines kept** (developer, 2026-12-08: "Keep them all"):
Quick start's end of point 3 and point 4, "on the GP-50, 05 or 5", both
pedals' empty names in Templates, the "Notes on a restore" paragraph, the
"pedal was unplugged during a restore" troubleshooting line, and About for
both pedals. Item 2 of the status entry's list is done.

## 2026-12-08: Slot and patch (developer)

Item 3 of the status entry's list. Claude showed the proposal branch
(`proposal-patch-wording`: "patch" for every on-screen "slot", 71 lines)
and its catch: "patch" would mean both the numbered place and what's in
it ("writes one patch into every patch of a range"). The developer: "I
think both have a meaning... patches load into slots. A slot can hold any
patch. When picking things to backup, "patches" is logical - it represents
the function you are preserving. When you restore patches, you restore
them to a slot... Slots only have a number - patches have a name... the
data in the prst file does not know what slot it came from. Just the patch
name." Claude agreed it's coherent and fits the data: a `.prst` holds the
name and settings, the slot goes in the write message, and Restore orders
files by the slot in their file names (`fileSlot`); an "empty" slot holds
the placeholder patch. Developer: "Yes, use that rule", for the screens,
Help and Claude's messages.

Done: DESIGN.md "Designed UI" (the rule); RULES.md section 4 row updated
(was "patch" for both, in messages, 2026-11-22); Claude's memory updated.
The proposal branch deleted on GitHub and locally (it was 4431e82, if ever
wanted). Next: Claude's list of on-screen words that don't fit the rule,
for the developer, before any change.

**The list, the developer's answers** (2026-12-08). Claude listed ten
places where the on-screen word didn't fit the rule:
- 1, Home's Template line: not "empty" ("its not really 'fill and empty
  range' - its 'fill a range'. It can overwrite existing patches"). Now
  "Fill a range of slots with one patch (Template)."
- 2, choosing a range ("from the first patch to the last"): **kept**
  ("the existing wording is more logical - you are picking what to back up
  based on the patches you are interested in").
- 4: "Patch slots" (developer). Now "The GP-200 has 256 patch slots, the
  GP-50 100."
- 3, 5, 8, 9, 10, no comment, applied as proposed: "click the slot where
  the restore should start"; "from the starting slot you choose"; the
  Back up summary "3 patches: 12-A to 12-C" / "All 256 patches"; the
  confirmation's reminder "back up the patches in these slots first" (item
  4 of the status list, the draft's other wording, still to come); "2
  patch(es) couldn't be read".
- 6, Templates' "Clearing old patches" ("Export an empty slot..."):
  developer "Not sure we need this at all". Open.
- 7, troubleshooting "A write wasn't verified": developer wants to see the
  paragraph in context. Open.
Suite 354 pass (one new test for the Help and Home wording, shown to fail
on the old text; screens tests updated to the new strings).
- 7, "A write wasn't verified": the developer: it's about restoring, and
  "back up" reads as "back up the red slot again", which makes no sense;
  try the restore again. Claude's longer draft (the whole file or just
  that patch, and templates): "Too complex. If, after applying a template
  to a range of slots, any of them look red, simply apply the template
  again to the red slots." Now: "A write wasn't verified (red slots): if,
  after a restore, any slots are red, restore the same file again. If,
  after applying a template to a range of slots, any of them are red,
  simply apply the template again to the red slots." (The restore sentence
  is Claude's, made to match.)
- 6, "Clearing old patches" in Templates: **dropped** (developer: "The
  app does not need to do that. A factory reset does it for all 'user
  slots'"; a slot you don't want can take another patch, your template, or
  simply go unused; "I'm not feeling we have a compelling use case to
  discuss making copies of 'Its GP-200' or 'GP-50'"). Claude found no
  scenario either: "Every slot in the range" overwrites directly, so
  clearing first gains nothing. Item 3 of the status list is done.

Checked in the built-in browser (`?dev&fake`, fresh load): Home's Template
line, the start slot, "256 patch slots", the red-slots line, Clearing old
patches gone, the new backup reminder served; no console errors.

**Item 4, the write confirmations' backup reminder: dropped** (developer,
2026-12-08). The developer couldn't judge it from one sentence; Claude
showed both dialogs whole (made by the app's own functions; the restore
one also in the app's dialog in the built-in browser): title, text, the
reminder, "This can't be undone except by restoring a backup.", buttons.
Choices were the current reminder, the draft's ("Back up the GP-50 first
if you may want those patches back."), a mix, or none. Developer: "none. I
understand the bias towards safety but sometimes throwing a lot more words
at someone does not help - it just turns people off. They would not be
using this tool in the first place without an understanding that it is
about reading and writing patches. We do not need to be more verbose than
Valeton's own software." Also fixed by the slot rule (Claude had missed it
in the list): the Template confirmation's title "Write X to 3 patches on
the GP-200?" now says "3 slots", as its text and button do. Suite 354
pass; the screens tests now expect no reminder.

Still in item 4: Template's intro (the draft's shorter one). Asked next.

**Standing rule** (developer, 2026-12-08, asked by Claude whether the
reason above was one): the app's text is no more verbose than Valeton's
own software. In DESIGN.md "Designed UI", RULES.md section 3 and Claude's
memory.

**Template's intro: the draft's** (developer, 2026-12-08), with "slots"
for the place: "Writes one patch (any .prst file) into a range of slots: a
starting point for new sounds." (was the longer one with the wah, gate and
switch example, which Help's Templates section already gives). Item 4 of
the status list is done. Suite 354 pass.

## 2026-12-08: Status (start here next session)

Supersedes the status entries above. Topic: **reviewing step 5's text
with the developer** (entries of 2026-12-08 above).

**Why this work:** stage 4 puts the GP-50 and conversion into the web app,
so the GP-50 can stand in for the GP-200 without Claude's command line.
Step 5 makes the app's words match what the developer agreed; step 6 (a
full round trip on each pedal, one run in Edge) is the gate that ends
stage 4.

**Rules set this session (developer):**
- **Slot and patch:** a slot is a numbered place (number only), a patch is
  what's in it (name, settings); each word for its own meaning, on
  screens, in Help and in Claude's messages (DESIGN.md "Designed UI").
- **App text no more verbose than Valeton's own software** (standing
  rule; DESIGN.md "Designed UI", RULES.md section 3).
- **Only the two pedals:** the app connects to a GP-200 or GP-50 only;
  other GP pedals are invited as forks (DESIGN.md "Stage 4 scope").

**Done today:** items 1-4 of the 2026-12-07 list: Home agreed; Help's
browser line; only the two pedals (GP-200 port rule narrowed, picker
warning, Help and Home); README rewritten and `ADDING_A_PEDAL.md` (both
agreed); Claude's own Help lines kept; slot/patch wording; red slots
line; Clearing old patches and the backup reminder dropped; Template's
intro. Proposal branch `proposal-patch-wording` deleted. Suite 354 pass.
Branch `gp50-experiments`, pushed.

**Next, for the developer (one at a time):**
5. The Q25 reports (`GP-200-testing\2026-12-07_q25-reports`, README.txt
   there; journal 2026-12-07 "Step 5, the agreed text").
6. Save notes after a real restore.
Then **step 6, the gate**: a full round trip on each pedal and one run in
Edge (hard reload, Ctrl+Shift+R: a normal reload kept an old module).

**Still for the developer:** the convert question names what won't fit
(from step 4, not answered). Where the renamed app is served from: links
(GitHub project, LICENSE, README, "tell us it worked", Report a problem)
and stats still point to `GP-200-Patch-Manager-Web`.

**Still open from before:** whether `gp50-experiments` stays in the old
repository; the 34 effects that keep the effect and lose a setting; Q23;
the four held A/B pairs as the end check; Q13 (driver note); the manual
port picker with real odd port names.

Don't purge `GP-200-testing\2026-12-07_q25-reports` (until the developer
has read the reports), `GP-200-testing\2026-12-07_port-events`, nor the
folders listed in the 2026-12-07 step 4 status entry.

## 2026-12-08: Build, then one review (developer); report tables; links

**How we work (developer, "Yes, switch"):** one question at a time across
sessions took days, and "the data I need to make a decision is no longer
present". Now: Claude builds a whole version on its own calls, then hands
over one review file where each item stands alone. RULES.md section 4,
memory "clear-questions". The developer read the Q25 reports: the effect
code isn't helpful; what was used and the module's state is; wondered about
a structured, per-module report, without much effort.

**Built:**
- Converter returns `table`: one row per source module in playing order
  (module, effect, on; target module, effect, on, or null when left out);
  an unknown effect's stand-in shows as "<effect> (default)". Unknown codes
  no longer appear in any report line ("an effect this app doesn't know
  (newer firmware?)"; an out-of-scope code with no name: "a user IR or
  SnapTone").
- The saved report prints the table (aligned plain text) above each
  patch's lines (`moduleTableText`, `src/core/screens.js`); the report
  panel shows it as an HTML table when a patch is opened.
- Links (GitHub project, LICENSE, README, tell us it worked, Report a
  problem, test page) point to `GP-200-GP-50-Patch-Manager`; stats keep
  the GoatCounter site `donpark-gp200`, told apart by path (DESIGN "Stats",
  Claude's call, in the review).
- Slot wording: the convert question ("restore them to slots 95 to 99")
  and the save hint ("Enter a start slot").

**Tests:** suite 354 pass. New checks: the table's rows, playing order and
unknown/left-out entries (convert test); no `0x........` code in any note;
the table's text layout; no table when a report has none; the table passed
through `convertFiles`. Shown to fail: iterating modules in file order
instead of playing order fails "playing order: AMP first".

**Checked in the built-in browser** (`?dev&fake`, the developer's server on
8000; the preview's own server couldn't bind 8000): the Q25 GP-200 zip
chosen on the GP-50's Restore, converted (nothing written), a patch opened:
the table shows as in the review's example; no console errors.

**Examples and review:** `GP-200-testing\2026-12-08_stage4-review`
(`review.md`, both example reports, made from the Q25 sources with the
app's own code; script in Claude's scratchpad).

**Found:** GitHub Pages isn't on for the new repository (API 404); the old
repository still has `gp50-experiments`. Both in the review.

## 2026-12-08: Status (start here next session)

Supersedes the status entries above. Topic: **stage 4 first version,
handed over for one review.**

**Why this work:** stage 4 puts the GP-50 and conversion into the web app,
so the GP-50 can stand in for the GP-200 without Claude's command line. The
first version is built; the developer reviews it once, then a check on
real pedals ends the stage.

**Waiting for the developer:** `GP-200-testing\2026-12-08_stage4-review\review.md`
(changes to look at; turning on GitHub Pages; the real-pedal check, steps
written there; what's left out of version 1; purge of
`2026-12-07_q25-reports`).

**Next for Claude:** apply the review's changes; after the developer's
real-pedal run, compare backups and read the notes; then, with the OK,
merge to `main` to publish.

**Way of working:** build, then one self-contained review (above). No
references to earlier steps or sessions in messages to the developer.

Suite 354 pass. Branch `gp50-experiments`, pushed.

Don't purge `GP-200-testing\2026-12-08_stage4-review`,
`2026-12-07_port-events`, nor the folders listed in the 2026-12-07 step 4
status entry; `2026-12-07_q25-reports` waits for the developer's OK.

## 2026-12-08: Review, first replies (developer)

- Help, the developer's wording: "In every case the converter makes a
  "best efforts" copy rather than skip a patch, so a set of patches keeps
  its order."; "When restoring patches, you can choose a single .prst file
  or a zip archive of a number of patches. On either pedal, when the
  selected zip file holds more patches than fit from the starting slot
  ...". Applied; site test updated; seen in Help (`?dev&fake`).
- Report table: preferred. Unknown effect wording: fine.
- Stats on one GoatCounter site: OK "as long as I can see which version of
  our tool each stat applies to". Landings already differ by path; events
  (connect, backup, restore, template) were plain names, the same as the
  old app's, so they'd have been counted together. Now this app's events
  are `gp200-gp50/<name>` (`EVENT_PREFIX`, `src/core/stats.js`; test
  updated, DESIGN "Stats").
- Items 3, 4, 6 needed explaining where to see them (answered in chat):
  the review should say where in the app each item shows.

**Purged** (developer's OK, 2026-12-08): `GP-200-testing\2026-12-07_q25-reports`
sent to the Recycle Bin; its examples are repeated in
`2026-12-08_stage4-review`.

**GitHub Pages on** (developer, 2026-12-08): first "Deploy from a branch"
(main), which served `main`'s raw files (still the GP-200-only app copied
from the old repository) at
`https://donpark2000.github.io/GP-200-GP-50-Patch-Manager/`, skipping
ci.yml's stamp and folder-per-publish; switched to "GitHub Actions" at
Claude's request (API: `build_type: workflow`). That raw copy stays at the
address until the first merge to `main` deploys through ci.yml.

## 2026-12-08: Step 6, the gate: round trip on both pedals, MATCH

**The developer's run** (Edge, `localhost:8000/?dev`, this version): GP-200
backed up all 256 and restored to 1-A; GP-50 all 100, restored to 00; Save
notes after each. Files copied from Downloads to
`GP-200-testing\2026-12-08_round-trip`. Notes: "256 of 256 written, all
verified" and "100 of 100 written, all verified", every patch replacing
itself.

**End state, read afterwards by Claude's runner (reads only):**
- GP-50: `run.js check --reference gp50_all_patches.zip`: "MATCH. 100 of
  100 compared, 100 identical, 0 retries" (31 ms per read).
- GP-200: `run.js gp200-backup` (256 in 0.4 s, 0 re-reads), then
  `compare-zips.js gp200_all_patches.zip after\gp200_all_...zip`: "256
  slot(s) identical", 313,344 bytes compared, MATCH.

**Runner fix found on the way:** `parseReference` (`gp50/write-steps.js`)
took only the test page's names (`00-Name.prst`) and refused the app's
GP-50 backup (`00_Name.prst`, stage 4 naming). Now both; test added (the
app's names parsed to the same bytes).

**GP-50 restore seemed slower for fewer patches** (developer; not to be
pursued). Expected from the pacing, not measured (the notes carry no time):
a GP-50 patch goes in 29 frames, each waiting for the pedal's
acknowledgement, with 100 ms before and after each patch
(`WRITE_SETTLE_MS`) and a 29-frame read back (about 30 ms) plus 50 ms
settle: roughly 0.3-0.4 s a patch, 30-40 s for 100. The GP-200's restore is
about 0.1 s a patch, about 28 s for 256 (2026-10-02). So the GP-50 taking a
little longer overall is what the settings predict.

**Stage 4's gate passed.** Suite 354 pass (the runner check is new assertions in an existing test).

## 2026-12-08: Published; review closed; cleanup (developer)

**Review, the rest** (developer): C, the items left out of version 1 (driver
note in Help, conversion improvements, report viewer or CSV, IR/SnapTone
backup): "OK to leave out". D: "yes - lets clean up files we no longer
need".

**Published** (developer: "Yes"): pull request #1 (`gp50-experiments` ->
`main`), merged 2026-12-08 as `1d481f7`. Neither the pull request nor the
push to `main` started ci.yml on their own (no run listed; GitHub's status
page: all operational), so CI was started by hand (`gh workflow run CI`):
on the branch, tests passed, deploy skipped; on `main`, tests passed but
deploy failed ("No artifacts named github-pages were found", 0.4 s after
the upload reported success); its re-run sat queued for over 10 minutes, so
a fresh run was started. **To watch:** whether pushes to `main` here start
CI by themselves next time.

**Cleanup:**
- Old repository: `gp50-experiments` deleted on GitHub. Its one commit not
  here only added a note to the old CLAUDE.md pointing to this repository;
  the old local folder (still on that branch) keeps it.
- Test folders sent to the Recycle Bin, their results recorded:
  `2026-12-06_stage4-mockup` (kept until stage 4 was built),
  `2026-12-07_port-events` (until the real-pedal check of the Connect
  buttons), `2026-12-06_offsets` (result recorded; reproducible from the
  2026-09-30 backup), `2026-12-08_round-trip` (the developer's originals
  are still in Downloads). `2026-12-08_stage4-review` couldn't be moved:
  a file in it is open; to try again later.
- Kept: `2026-11-25_round-trip` (the four A/B pairs for the end check, still
  open), `2026-11-26_module-tests` (the sound-test zips), and the
  2026-11-22 to 11-24 folders (the GP-50's first captures and factory
  patches; perhaps the only copy of the factory patches: worth moving to
  `GP-200\Backups`?).

**Live** (2026-12-08): the fresh run on `main` passed test and deploy.
`https://donpark2000.github.io/GP-200-GP-50-Patch-Manager/` serves the new
app from `v/1d481f7/src` (title "GP-200 & GP-50 Patch Manager"); opened in
the built-in browser: Home as agreed, no console errors. That visit may
show as one landing in the stats.

**Purged** (developer, 2026-12-08: "I have no GP-50 patches I care about
yet. Its all been disposable test data"): `2026-11-22_gp50-first`,
`-stage1`, `-write`, `2026-11-23_gp50-speed`, `2026-11-23_stage3-listening`,
`2026-11-24_ctrl-pairs`, to the Recycle Bin. `2026-12-08_stage4-review`
still held open by another program. Left: `2026-11-25_round-trip`,
`2026-11-26_module-tests` (open listening items).

## 2026-12-08: Status (start here next session)

Supersedes the status entries above. Topic: **stage 4 finished and
published.**

**Why this work:** stage 4 put the GP-50 and conversion into the web app,
so the GP-50 can stand in for the GP-200 without Claude's command line.
Done: the round trip on both real pedals matched byte for byte, and the app
is live at `https://donpark2000.github.io/GP-200-GP-50-Patch-Manager/`
(`main` at `1d481f7`).

**Way of working (developer, 2026-12-08):** Claude builds a whole version on
its own calls, then hands over one review file; each item stands alone and
says where to see it. No references to earlier steps or sessions.

**Next:** a milestone passed, so **review the rules** (RULES.md, developer's
rule "revisit rules when a milestone passes"), as one review file. After
that, whatever the developer picks next; the items left out of version 1
are in the "Published; review closed" entry above.

**To watch:** pushes and pull requests here didn't start ci.yml by
themselves on 2026-12-08; check on the next one.

**Test folders:** `2026-11-25_round-trip` and `2026-11-26_module-tests`
(open listening items); `2026-12-08_stage4-review` (purge when no longer
held open).

**Purged** (2026-12-08): `GP-200-testing\2026-12-08_stage4-review`, after
the developer closed the files held open (an editor's `.swp` file).

**README:** still said "Not published yet" (the developer saw it on
GitHub); now gives the live address. On the branch; on `main` with the
developer's OK.

**README on `main`** (developer: "Yes, do both"): pull request #2 merged
(`40b1cb2`); GitHub shows the live address. The repository's About box
now links to the site (`homepage`). No site publish needed: the site
holds only `index.html`, `src` and `LICENSE`. **Again no CI run on the push
to `main`** (none within 90 s): pushes and pull requests here still don't
start ci.yml; publishing needs `gh workflow run CI --ref main` until the
cause is found.

## 2026-12-08: Version 1.0.0 (developer)

The developer asked what "1d481f7" on the site meant and why GitHub said
"no releases published". Explained: the commit ID stamped by the deploy
step for support; Releases are a separate GitHub feature, never used here.
Proposed a number for people beside the commit, a GitHub Release per
publish, starting at 1.0.0 for the new app, old site left as it is.
Developer: "Yes, start at 1.0.0".

Built: `src/version.js` has `RELEASE` ("1.0.0"), `BUILD` (stamped by
ci.yml) and `VERSION` = "1.0.0 (<commit>, <date>)"; ci.yml's sed now
replaces `BUILD`, and its stamp reads "<commit>, <date>" (no nested
brackets). `tests/version.test.js`: the number's form, and the stamp done
the way ci.yml's sed does it, read back as "1.0.0 (abc1234, 2026-12-08)";
shown to fail with ci.yml's old sed (replacing VERSION). Suite 356 pass.
Seen locally: "Version 1.0.0 (dev, local, unstamped)" (after Ctrl+Shift+R;
plain reloads kept the old module). DESIGN "Platform".

**Published 1.0.0:** pull request #3 merged (`f0c0c16`); CI started by hand
again (pushes still don't start it); test and deploy passed. Live
`version.js`: RELEASE "1.0.0", BUILD "f0c0c16, 2026-12-08". GitHub
Release `v1.0.0` ("1.0.0", Latest) made at `f0c0c16` with a few lines on
what the app does.

## 2026-12-08: Conversion flow cleaned up (developer, from the live app)

The developer restored one GP-200 file to the GP-50 on the live site and
found it confusing: the report panel sat in the page (not a popup) with no
way to close it, said "converted" though nothing was written, the only
action was "Save report", "Save converted file" mixed a backup into a
restore, and the Restore controls stayed live under it (another slot could be
picked). Talked through; the developer agreed to: convert silently on
choosing the file (no Convert/Cancel question), the Restore/Write
confirmation names the conversion and has "Show changes", the report appears
after the write as the result (with Close), and "Save converted file" and
"Save report" go (Save notes already carries the changes). Same for Template.

Built: `convertChosen` replaces `askAndConvert`/`askDialog` (the `ask` dialog,
`convertQuestion`, `convertedZipName`, `reportFileName`, `reportText`,
`moduleTableText` removed with their tests); `state.<screen>.report` is set
by `runWrite` only when something was written. DESIGN "Files on Restore and
Template" rewritten.

Seen in the browser (`?dev&fake`, GP-200 file to the fake GP-50, start 10):
no question; button "Restore 1 converted patch"; confirmation with Show
changes (1 row, table and 6 changes); after OK "Restored 1 patch, all
verified"; the report panel shows, Close hides it. **Not seen: Template's
path** (same code, not driven). A missing id (paint() still listed the removed
buttons) stopped the whole page in the browser and no test noticed: new test
in `tests/site.test.js` that every id the code looks up is in `index.html`,
shown to fail with a bogus id. Suite 357 pass.

**Proposed addition to the standards skill:** a page's script and markup
drift apart silently; a test that every element id the script looks up exists
in the page catches a whole class of "app dead on load" errors.


**Published 1.0.1** (developer: "Go ahead and publish. I'll test from the live site."): pull request #4 merged (`dd294dd`); CI started by hand (pushes still don't start it); test and deploy passed. Live `version.js`: RELEASE "1.0.1", BUILD "dd294dd, 2026-12-08"; the live page has no "save-report". GitHub Release `v1.0.1`. Two slips on the way, no harm: the version tests had "1.0.0" written in (now read from RELEASE; the first pull request had them failing because my command chain didn't stop on the failure), and a CI run started before the merge went through ran the old commit (a second run published the new one). **Next:** the developer tests on the live site; then the rules review.

## 2026-12-08: After testing 1.0.1 on the live site (developer)

"Right direction." Three things: the confirmation read "Write 1 patch to 75 to
75?" (a range formatter on one slot, repeating the title); the converted
report still popped up after the write, redundant with "Show changes"; and a
big orange "Restore 1 converted patch" stayed after the write. Talked through;
developer: "Yes as recommended", with a **standing UI rule: never show a
screen with ambiguous or contradictory state information; on a screen focused
on one action, all changes on it are relevant to that action** (DESIGN
"Designed UI", RULES section 3).

Built: title "Restore 1 converted patch to slot 75 on the GP-50?" (slots 75 to
86 for several), text only "This replaces 1 empty slot. The copy is close, not
exact."; Template's text "Slots 80 to 81: writes 2." The report panel, its
Close buttons and `paintReport` are gone (the changes stay in the
confirmation and Save notes); the result line adds ", converted". `runWrite`
returns whether every patch was written and verified; a full success clears
Restore's files; Template's button waits for another range, mode or file
(`templateKey`; its plan marks aren't shown meanwhile, so no orange for a write
already done). Seen in the browser (`?dev&fake`): Restore to 75 (title, text,
result, button greyed "Choose files to restore", Save notes on) and Template
80-81 with "Every slot" (confirmation, result, button greyed, enabled again
when To changed to 82). Suite 357 pass. Not published (1.0.2 needs the
developer's OK).


**Published 1.0.2** (developer: "Yes, publish 1.0.2"): pull request #5 merged (`aa09a08`); CI started by hand after the merge, test and deploy passed. Live `version.js`: RELEASE "1.0.2", BUILD "aa09a08, 2026-12-08"; the live page has the "Show changes" fold. GitHub Release `v1.0.2`. This time the tests were checked before the commit and CI started after the merge. **Next:** the developer keeps testing on the live site; then the rules review.

## 2026-12-08: A patch refused for one unknown CTRL byte (developer, live site)

Uploading `GP-200\Patches\Glasgow_Kiss_JP_ESP_GP200.prst` to the GP-50 gave
"can't be converted for the GP-50: GP-200 CTRL 2's record isn't laid out as
expected; this patch is left unchanged." Found: `readGp200` required each CTRL
record's three bytes after its number (offsets 5-7) to be 0, as in all 256
patches of the backup; this file has `01` at CTRL 2's byte 5 (record
`0f 00 08 00 01 01 00 00 80 00 00 00`; mask 0x80 as usual). The file differs
from the skeleton also at the 0x448 records (modules 0 and 7 set, where the
backup has ff), so it was probably saved by another tool or with CTRLs in a
different state; what byte 5 means is **unknown** (a state? a flag?), the
converter never used it. With that byte zeroed the patch converts, so nothing
else in it was the cause. Checked: of the 10 `.prst` files in
`GP-200\Patches`, only this one has any of those bytes set; the 256 of the
backup have none.

Fix (a "good enough, general" rule, developer 2026-11-26): a CTRL record is
known by its first five bytes (tag, size, number); bytes 5-7 are read and
not carried, and for CTRL 1 and 2 the report says "CTRL 2: a setting the app
doesn't know (0x1) isn't carried". A wrong tag or number still refuses.
Test added (shown against the real file by hand: all 10 files in the Patches
folder convert). Suite 358 pass. **Open (Q25):** what those bytes mean; if
byte 5 is "CTRL starts engaged", the GP-50 copy starts with it off. The
developer could press CTRL 2 on this patch on the GP-200 and compare.
Not published yet.

**Q25 closed** (developer, 2026-12-08): imported `Glasgow_Kiss_JP_ESP_GP200.prst` to the GP-200 and read it in Valeton's editor: CTRL 1 = DST (on), MOD (off), DLY (on); CTRL 2 = MOD (off); CTRL 3 = DLY (on); the modules on at selection as read from the file. No setting for CTRL 2's byte 5 shows (it isn't "starts engaged": MOD is off), so it matters to nothing visible. The report line was dropped; the debug log notes the bytes. The patch was downloaded, made by someone else, perhaps with another software version.

**Published 1.0.3** (developer: "Yes - publish"): pull request #6 merged (`2d8aae0`) after merging `main` into the branch (GitHub first called it conflicting; the local merge was clean). CI started by hand after the merge, test and deploy passed. Live `version.js`: RELEASE "1.0.3", BUILD "2d8aae0, 2026-12-09". GitHub Release `v1.0.3`. One CI run went to the old commit because the first merge was refused; harmless.

**Developer's point** (2026-12-08): this patch suggests that real-world users' patches could surface things never seen with Valeton's own patches. Open for discussion: the converter's other strict layout checks in `readGp200` (module block header, EXP record, 0x448 records, chain order) could refuse a patch the same way.

## 2026-12-08: Audit of the GP-200 reader's strict checks; Status (start here next session)

**Why:** the Glasgow Kiss patch (made elsewhere) was refused for a byte the converter never reads. Developer, 2026-12-08: real-world patches will surface more; "do the audit".

**Done (not published; branch `gp50-experiments`, suite 359 pass):** `readGp200` now refuses only when a field it reads can't be read.
- Module block: the tag/size header must match; the index byte and an on flag above 1 no longer refuse (on = flag is 1).
- EXP record: tag/size header only; the id byte (never read, taken from position) is not checked.
- The three 0x448 records: not read, not checked.
- CTRL record: tag/size header only; the number byte (position) is not checked; bytes 5-7 already logged.
- Chain order that isn't each of the 11 modules once: repaired (first use kept, missing ones added in module order); the debug log says so. Not carried to the report (same reasoning as the CTRL byte: nothing the user can see in Valeton's editor decides it, but **unconfirmed**: how the GP-200 itself plays such an order is unknown).
- Still refused: wrong length or file tag, wrong record tag/size (it means a different layout).
- Tests: the old "chain order refuses" test became a repair test; new test covers each relaxed field and the tag refusals. `pedal-files.test.js` used the chain-order refusal as its failure case; it now uses a wrong EXP tag.

**Idea from the developer (to think about, not started):** make patches with deliberate glitches in fields not understood, load them on the pedal, and see whether they fail, show an unknown control, or don't matter; maybe automate it overnight. Thoughts for tomorrow: value is real (it turns "unknown bytes" into known/don't-care, and settles Q-style questions like the CTRL bytes); the GP-200 is written only via `gp200-restore` (allowed for the runner, rules in CLAUDE.md) so a runner could write one glitched patch per slot, read it back, and compare what the pedal stored; but *seeing* a new control needs Valeton's editor or the pedal's screen, which can't be automated. So automate the write + read-back (does the pedal keep, zero or reject each byte?), and keep the "what did it show" step as a short manual pass over only the bytes the pedal kept. Needs a plan, usage-limit check (CLAUDE.md), and the developer's yes before any run.

**Next session:** (1) developer's yes to publish this as 1.0.4 (behaviour change: more patches convert); (2) decide on the glitch-test idea; (3) the rules review (RULES.md) as one self-contained review file; (4) untested: the failed-write retry path in the browser; Template path only checked in `?dev&fake`. Q13-Q24 remain open.

**Version 1.0.4 prepared** (developer: "Publish 1.0.4", 2026-12-09): `RELEASE` raised to 1.0.4; the GP-200 reader relaxations above are the change. Suite 359 pass. Merge/CI/Release results follow below.

**Published 1.0.4** (developer: "Publish 1.0.4"): PR #7 merged (`561fff3`). The first CI run's deploy failed ("no artifact found"), the re-run sat queued: **GitHub Actions had been switched off on the repo** (developer found it and re-enabled it, 2026-12-09; cause unknown, earlier runs had worked). A fresh run then passed, test and deploy. Live: the site now serves files under `v/<commit>/`, and `v/561fff3/src/version.js` says RELEASE "1.0.4", BUILD "561fff3, 2026-12-09". GitHub Release `v1.0.4`. Lesson: when a CI run sits queued with no jobs, check Actions is enabled before re-running.

**Rules reviewed 2026-12-09** (developer: "All as recommended"): milestone = stage 4 published, 1.0.4 live. Review file `GP-200-testing\2026-12-09_rules-review\RULES-REVIEW.md`. Kept: usage check (still on the "10 points" setting, no run cost measured), reference check asks, every patch gets a copy ("for now"), write-timing test on 64A-D, and the nine rules with no recorded source. `RULES.md` section 5 records it; the stale "85%" note corrected. No rule changed, so CLAUDE.md and memory are unchanged. The review folder can be purged once you say so (it holds only the review file).

## 2026-12-09: Ideas (developer, overnight) and survey 1 of other GP projects

**Developer's ideas, discussed, nothing started:** (1) other GP-family pedals: find shared `.prst` files and manuals (effect lists) to judge file conversion without owning the pedals; Claude's view: files and manuals can settle layout and names but not effect codes or parameter ranges for pedals with no sample files, and writing can't be tested without the pedal, so file conversion only, with a disclaimer. (2) A reference-sound library: the same input recorded through one effect at a time, then an analytical best match instead of listening tests; Claude's view: sound, best first used to check the listening results already done (if it agrees with the ears on most modules, trust it for the rest); needs a few settings per effect, not just defaults, and a fixed test signal at a fixed level. (3) Valeton Suite's new stem-split feature: how it works is unknown (nothing found online 2026-12-09); the developer may try it. (4) A periodic survey of open-source GP projects: **agreed to start now** (developer: worth doing before the glitch test, to save rediscovery).

**Survey 1 (2026-12-09, web search plus GitHub, facts in our own words; no code copied):**
- `phash/gp200editor` ("Preset Forge", pushed 2026-11-06, licence not stated, so facts only): a browser GP-200 editor with a site and a preset gallery; a GP-200 `.prst` reference (1224 bytes; factory presets 1176); a SysEx protocol reference said to be checked on firmware 1.8.0 (14 message types, nibble encoding, 256 slots); and a USB capture catalogue. Its notes agree with ours on the file layout (TSRP, 11 blocks of 72 bytes, checksum = sum of the first 0x4C6 bytes, big-endian, as our `prst.js`). Items worth reading against ours: the effect code's high byte as module type; its note that the style name is not in the `.prst`; its warning that reading all patch names without a way to abort can bring up a firmware-update popup on the pedal; effect names and parameters taken from the official editor's `algorithm.xml` (305 effects). **Not found there:** anything on which unknown bytes the pedal keeps or ignores, so the glitch test is not answered by it. Also imports HX Stomp files (experimental).
- `OpenGP5/Launchpad` (MIT, pushed 2026-12-06): a desktop app for the GP-5 (flash firmware, captures and IRs, live editing, backup). `helvecioneto/gp5-wc` (Apache-2.0, 2025-11): a GP-5 web controller (presets, volume). Neither covers the GP-200 or GP-50.
- Found nothing on the GP-50 file format or protocol, and nothing on Valeton Suite's new feature.
- **Open:** read Preset Forge's `docs/prst-format.md` and `sysex-protocol.md` against our `PROTOCOL` notes for any difference (the unknown bytes especially); decide the survey's rhythm (suggested: monthly, or at milestones).

**Survey 1, widened (developer, 2026-12-09: the survey covers anything for the GP family, not only patch management, e.g. AI patch tools):**
- **Valeton Suite 2.2.2** (iOS, App Store listing, updated 2026-12-09, i.e. today). Its release notes: (1) GP-50 firmware V1.1.0 support; (2) **GP-150 and GP-180** firmware V1.1.1 support (two pedals not in our notes); (3) converted NAM A2 files can be loaded on the GP-5, GP-50, GP-150 and GP-180; (4) a **Stem Splitter** function; (5) bug fixes. **Why it matters here:** a new GP-50 firmware may add effects or change the patch file (our unknown-effect rule, Q24, is meant for this; DESIGN.md says to review each firmware update); GP-150 and GP-180 are candidate pedals for the "other pedals" idea. **Open:** what firmware is the developer's GP-50 on, and does 1.1.0 add effects.
- **GP Tone Builder** (third-party iOS app, 2.0.2, free with a subscription; not Valeton's): per its own listing, you give a song name and pick guitar or bass; it fetches the audio, separates the instrument track by AI, extracts spectral features, key and tone sections (clean, driven, distorted), has an AI map each section to the pedal's effects, amps and parameters, and sends the patch over Bluetooth; a choice of Amp+Cab or SnapTone chains; can save patches as files. Names the GP-50 and GP-5. Claims unverified (nothing tried). It shows the same shape as the developer's reference-sound idea: separate, analyse spectrally, map to the pedal's effects.
- Valeton's own Stem Splitter: only the one line in the release notes; how it works is unknown. Likely the same stages (separation, analysis, mapping).
- Also seen: OpenGP5 firmwares for the GP-5 (community "NAM Loader" and "Dreamcatcher"); Valeton's own GP-200 firmware 1.8.0+ takes NAM A2 captures (via Tone3000); third-party GP-200 preset packs and a preset guide spreadsheet are sold. Nothing for the GP-200 file internals beyond Preset Forge.

**Survey 1, comparison done** (2026-12-09, while the developer was away): Preset Forge's `prst-format.md` and `sysex-protocol.md` against `src/core/prst.js` and the real file `Patches\34-A Hard Rock.prst`: the file layout agrees on every point (magic, device ID, firmware field `00 01 01 00` at 0x14, `MRAP` marker and size 1172 at 0x28-0x2F (our "PC-software stamp" is those bytes), name, author, note, routing, 11 blocks, checksum); ours is more complete on dead, mirror and pedal-managed bytes. From their SysEx notes: per-patch settings are volume, tempo, **pan** and **style number**; we carry volume (0x38) and tempo (0x36), and our unknown 0x3A (1 in three "(Wah)" patches) and 0x3C (0-11) may be pan and style, **unconfirmed**: first targets for the glitch test. New pedals: **GP-150 and GP-180** (NAMM 2026, 200+ effects, 100 SnapTone slots, 20 IRs; Suite 2.2.2 supports them). No changelog found for GP-50 firmware 1.1.0. Full write-up for the developer: `GP-200-testing\2026-12-09_survey\SURVEY-1.md`. **Open:** the GP-50's firmware; a check that an effect code's high byte equals its module across our backup; the survey's rhythm.

**High-byte check done** (2026-12-09, read-only, scratch script over the 2026-09-30 backup, 256 patches, 2816 blocks): an effect code's high byte is its *family*, not its slot. Most slots hold one family (CAB 0xA, EQ 0x1, DLY 0xB, RVB 0xC, VOL 0x6, NR 0x0 all 256 or 255 of 256), but PRE holds families 0x0/0x1/0x4, DST 0x3/0x0/0xF, AMP 0x7/0x8/0xF, MOD 0x4/0x1, WAH 0x5/0x1. Preset Forge's table is a list of families; the converter correctly goes by slot. Nothing to change.

**Developer's answers and forum reports** (2026-12-09): the developer's pedals are on **GP-50 firmware 1.1.0** and **GP-200 firmware 1.8.0**. Survey rhythm: **monthly** (agreed). Forum posts brought: one report that GP-200 patches are compatible with the **GP-200LT and GP-200JR**; one report that GP-5 patches failed to load on a GP-50 through Valeton Suite (unverified; the cause unknown, no file formats given). **Next step (developer):** analyse `.prst` files from other pedals; the developer will collect samples. Folder for them, outside the repo: `C:\Users\dpark\Documents\GP-200\Samples\<pedal>\` (made 2026-12-09: GP-200LT, GP-200JR, GP-150, GP-180, GP-100, GP-5, Other), original names, a `SOURCES.txt` line where known.

## 2026-12-09: Sample files from other pedals, first analysis

Files from the developer in `Documents\GP-200\Samples\` (manuals for GP-5, GP-100, GP-150, GP-180 effect list, GP-200JR, GP-200LT; `.prst` for GP-100, GP-150, GP-180 and the GP-5 factory zip). Read-only; scratch scripts in the scratchpad. Full write-up: `GP-200-testing\2026-12-09_survey\SAMPLES-1.md`. Findings (one file per pedal, so first look only):
- **Three families:** (A) **XML text** (GP-100; the "GP-180" file is the same family), (B) binary with a `GP-5`/`GP-50` header (GP-5: 507 bytes, GP-50: 552; same head shape `GP-n`, zeros, `01 00` at 0x12), (C) binary with no header (GP-150, 1128 bytes, records 0x3011 and 0x3010 nested, name at 0x2A, chain order at 0x7C).
- **The GP-180 sample is by its own header a GP-100 file** (`product="GP-100"`, firmware 1.9, software 1.2.0, Windows): the developer's suspicion holds; whether the GP-180 uses that format is unknown.
- **XML effect codes use the GP-200's scheme** (family in the high byte): 6 of 9 (GP-100 file) and 8 of 9 (GP-180 file) effects match our GP-200 map by code and name; the others show cabinet, delay and EQ labels that differ (a cab code 0x0A000020 is "EV51 4x12" there, "UK TD" in our map: cabinet codes may differ between pedals).
- **GP-200LT/JR:** manuals only, firmware 1.5.0 (GP-200: 1.8.0); LT 256 patches, **JR 255** (first 99 factory), so a full GP-200 backup would not fit a JR exactly. No sample files: the compatibility report stays unconfirmed.
- **GP-5 on GP-50** (forum report of a failed load): related layouts of different size; cause unverified.
- **Open:** build the read-only survey script (with a test); ask the forums for LT/JR, real GP-180, another GP-150 and a Suite-exported GP-5 patch; scope decision (DESIGN.md says tested with GP-200 and GP-50).

**Developer's decision on other pedals** (2026-12-09): no survey script and no work on the GP-5, GP-100, GP-150 or GP-180 for now ("without a pedal I am uncomfortable not being able to test"); those stay out of scope. The developer's reasons for the GP-200LT and GP-200JR: a user forum report says GP-200 patches work on both, and Valeton uses the same desktop app for all three. The GP-150 and GP-180 are a newer generation (about a year old); the GP-100's vintage is unsure. **Proposal (developer's, not yet a rule):** relax the GP-200 rule to allow connecting a GP-200LT or GP-200JR, with a disclaimer that support for these models was never tested on hardware, use at your own risk. Today's code does the opposite on purpose: `isGp200Name` in `src/core/pedals.js` excludes "LT" and "JR" (developer, 2026-12-08, "Only the two pedals"). Facts for the design: the LT has 256 patches like the GP-200, the **JR has 255** (a full 256-patch restore would not fit); the real port names of both pedals have never been seen; the survey's manuals are firmware 1.5.0. Open: reads only, or writes too; where the disclaimer shows; the JR's slot count.

## 2026-12-09: GP-200LT and GP-200JR accepted as GP-200s (developer: "Reads and writes")

**Built, not published** (branch `gp50-experiments`, suite 363 pass; was 359):
- `isGp200Name` (`src/core/pedals.js`) takes "GP-200LT", "GP-200 JR" and the like; "GP-2000", "GP-200LTX", GP-150 and GP-5 still not. `gp200Variant(name)` in `src/core/device.js` says "LT", "JR" or null.
- `Gp200Pedal` (`src/core/gp200-pedal.js`): `variant`, `slotCount` (JR 255, others 256) and `notice` ("The GP-200JR has never been tested with this app; use at your own risk. It has 255 patches, so 64-D is left out."). For a JR the list, a backup and Template's check never read 64-D; a write that includes it is refused whole, before anything is sent. The app shows the notice after connecting (`src/ui/app.js`) and logs it as a warning.
- Home note, Help ("Which pedals and firmware?") and README say a GP-200LT or JR is taken as a GP-200, never tested. DESIGN.md, CLAUDE.md and RULES.md section 6 updated.
- Tests: ports (LT/JR in; GP-2000, GP-200LTX, GP-150 out), the notice, the JR's list/backup/write never touch 64-D (the fake pedal's read and write counts), the LT reads 64-D, Home and Help text. **Shown to fail:** a JR slot count of 256 failed 3 tests.
- **Not tested:** the screen itself (no fake LT or JR in `?dev&fake`), any real LT or JR, the pedals' real port names.
- **Claude's call, not confirmed:** the JR's 255 patches refuse a write of 64-D instead of a separate 255-patch kind (restoring a full 256-patch backup to a JR then needs the user to leave out 64-D; the screens still show 256 boxes).

**LT/JR detection limit** (developer's question, 2026-12-09: the port may say only "GP-200"): the model can't be told for sure. Already found 2026-10-05 (journal, "Finding: the app can't read the firmware or the model"; facts from GP200 Studio's notes): the identity reply doesn't carry firmware, and no LT or JR capture shows its device-type byte (byte 18 is 0x04 in a GP-200 capture); the app logs the reply whole on connect. So the port-name check for LT/JR is a bonus: if the port says only "GP-200", the pedal is an ordinary GP-200 to the app, the connect line and the JR's 64-D handling don't trigger, and only the always-visible Home and Help text applies. A JR owner's write to 64-D would then be tried and checked by the app's usual read-back (a failure is reported, nothing assumed). Open: ask LT and JR users to send the logged identity reply, which may settle detection.

**LT/JR scope reduced, then published as 1.1.0** (developer, 2026-12-09: "a home page warning about the other GP-200 models is good enough"; keep the connect warning if the port says LT or JR; "I assume an attempt to write into a non-existent slot will show an error"; no assumptions or cleverness without the pedals; "OK to publish"). Removed the JR's 255-patch handling (never read 64-D, refuse a write that includes it): `slotCount`, `JR_SLOT_COUNT`, `_inRange` and their tests are gone; the connect notice no longer mentions 255. Kept: the port rule takes LT and JR, `gp200Variant`, the notice on connect when the port says LT or JR, and the Home, Help and README warnings ("connect as a GP-200 but have never been tested: use them at your own risk"; Help adds that the app may not be able to tell them from a GP-200). Suite 362 pass. RELEASE 1.1.0 (new capability). The review file `LT-JR-REVIEW.md` is out of date (it describes the removed 64-D handling).

**Published 1.1.0** (developer: "OK to publish"): PR #8 merged (`f6eabfb`); CI started by itself on the merge this time (Actions had been switched back on), test and deploy passed. Live: `v/f6eabfb/src/version.js` RELEASE "1.1.0", BUILD "f6eabfb, 2026-12-09"; Home shows the LT/JR warning. GitHub Release `v1.1.0`.

**Status (start here next session), 2026-12-09:** topic: survey of other GP projects, LT/JR support published. Done today: 1.0.4 (the reader refuses only what it reads) and 1.1.0 (LT/JR connect as a GP-200, untested, warnings) published; rules reviewed, all kept; survey 1 (journal above), monthly rhythm agreed; samples from other pedals analysed (SAMPLES-1.md), other families out of scope. **Next:** (1) the glitch test (plan first; write + read-back only, usage check and the developer's yes before any run; first targets 0x3A and 0x3C, maybe pan and style); (2) "weblinks" was the developer's mishearing of my term "untested browser paths" (answered 2026-12-09: the failed-write retry in the app and the Template screen on the real pedals, both only tried with the fake pedal; say it that plainly in future); (3) those two, one short test on the real pedals, after the glitch test; (4) Q13-Q24 open; (5) first monthly survey due about 2027-01-09; (6) purge `2026-12-09_rules-review`, `2026-12-09_survey` (holds the review and survey files) when done; asks the developer's OK.

## 2026-12-09: Glitch test planned (developer: "write plan"); two folders purged

**Purged** (developer: "send the files we are done with to the recycle bin"): `GP-200-testing\2026-12-09_rules-review` (RULES-REVIEW.md) and `2026-12-09_survey` (SURVEY-1.md, SAMPLES-1.md, LT-JR-REVIEW.md) sent to the Recycle Bin; their results are in the entries above.

**Developer's idea:** glitch a known patch, restore it, go through its settings for anything visible, and read it back to see whether the glitch bytes persist. Taken as the core of the plan, with four additions: one glitch per patch, 15 at once plus an unchanged copy to compare side by side; the runner writes and reads back (its verify lists each byte the pedal didn't keep); a "look here first" per patch; a second raw read after the developer's look (selecting a patch has changed bytes before, 0x44E/0x456). Plan for review: `GP-200-testing\2026-12-09_glitch-test\PLAN.md` (base 1-A "It's GP-200" from the 2026-09-30 backup, slots 60-A to 63-D, G01-G15 plus control; nothing built or run).

**Findings from the backup, no pedal** (scratch scripts over the 2026-09-30 backup, 256 patches):
- **0x3C is very likely the patch's style:** the 12 bass patches (23-A to 25-D) all have 10 (so do four artist patches, 26-A, 26-B, 30-A, 30-B), funk patches 6, blues 8, jazz 9, the ALX-Dist ones 1; values 0-11, 0 in 125. Unconfirmed until seen in Valeton's editor (G02 sets 10).
- **0x3A** is 1 in six patches: 2-B, 4-A, 6-D, 15-A (all "(Wah)") and 34-C, 49-C ("Special"). Meaning unknown.
- **0x92-0x93** are 04 04 in 252 patches, 03 03 in 2, 00 00 in 2.
- **Correction: a backup can't show the export-zeroed bytes.** `normalizeExport` zeroes 0x3E, 0x40, each tail (CTRL) record's bytes 5, 6, 7, 10, 11, 0x2E and the dead bytes, as the CLI and Valeton's editor do. So "the 256 of the backup have none" (entry "A patch refused for one unknown CTRL byte", 2026-12-08) proved nothing about CTRL bytes 5-7: they read as 0 because the export writes 0. Q25 stays closed on the developer's look on the pedal. The write verify compares raw reads (only the stamp, slot mirrors, tail bytes 6-7 and the dead bytes ignored), so it does see 0x3E, 0x40 and CTRL bytes 5, 10, 11; a later re-read needs a raw mode (`gp200-backup --raw`, planned).
- Upload header: the gate's fixed first 14 bytes cover file 0x28-0x35, so those can't be glitched.

**Waiting on the developer:** go-ahead to build `tools/make-glitch.js` and `gp200-backup --raw` (with tests) and then the run on 60-A to 63-D; whether Valeton's editor shows a style or pan; the chain-order-with-a-duplicate test later or never.

**0x3C is the patch's Style** (developer's screenshot of Valeton's GP-200 editor, 2026-12-09: Patch List filter and Edit Info, "Style" beside Author and Note). The list, in order: "-", Metal, World, Indie, Country, Rock, Funk, Pop, Blues, Jazz, Bass, Acoustic, "00 User1" to "07 User8". Numbered from 0 it matches the backup: 23-A Slap Bass shows "Bass" and has 10; Real Jazz 9; ALX-Dist 1 (Metal); funk 6; blues 8. So 0x3C = Style, 0-11 named, 12-19 the user styles. Plan changed: G02 (3C=10) now confirms it by writing (expect "Bass" on 1-A, which is Metal); G03 tries 20, one past "07 User8" (was 12, which is "00 User1"). Developer: "I like the plan". Not decided: whether the converter should carry Style (nothing known of a style field in the GP-50 patch).

**Glitch-test tools built** (developer: "Yes, build them"; branch `gp50-experiments`, suite 366 pass, was 362):
- `tools/make-glitch.js <base.prst | backup.zip --slot 1-A> <spec.json> <out.zip>`: copies of one patch, each with the spec's bytes changed, named for the change, checksum recomputed, files `60A_<name>.prst` from the spec's start. Refuses offsets an upload doesn't carry (below 0x36, the gate's fixed header; the checksum and after), the name field, non-byte values, names over 16 characters or not ASCII, running past 64-D. Tests: each patch differs from the base only in its listed bytes, name and checksum; each refusal; the command line from a backup zip. **Shown to fail:** an extra byte changed and a header offset let through each failed a test.
- `gp200-backup --raw` (runner): `readSlots(..., { raw: true })` keeps the dump as read (`buildPrstFromDump`, no `normalizeExport`); zip `gp200_raw_<range>_<time>.zip`; `--raw` with another command is refused. The web app never passes it. Test: 0x3E, CTRL 1 byte 5, mask byte 10 and a dead byte set on the fake pedal come back as 1 raw and 0 in a normal backup. **Shown to fail:** with `raw` ignored, "raw keeps them" failed.
- Made for the run (session folder `GP-200-testing\2026-12-09_glitch-test`): `spec.json` and `glitch.zip`, 16 patches 60-A to 63-D from 1-A of the 2026-09-30 backup; 1-A's values at every changed offset checked against the plan first (all as planned). In 1-A, block 1 is WAH (off) and block 3 is AMP, so G10 sets AMP's index byte to 5 (CAB's), G11 WAH's on flag to 2, G12 AMP's +6 to 0x0E; PLAN.md updated with the module names.
- **Next:** the run (usage check first, then a normal and a raw read of 60-A to 63-D, `gp200-restore glitch.zip --start 60-A --reference <normal read> --write`, a raw read, compare), then the developer's look in Valeton's editor.

## 2026-12-09: Glitch test run 1, GP-200: what the pedal keeps (developer: "Start the run")

**Usage before:** 5-hour 28% (reset 2 min away), weekly 4%. **After** (run plus reading its logs): 28%, 4%. **Cost: under 1 point on each**, the first measured run cost (RULES.md row 1).

**Run** (session folder `GP-200-testing\2026-12-09_glitch-test`): a normal and a raw read of 60-A to 63-D (`gp200_60A_to_63D_2026-12-09T22-17-52.zip`, `gp200_raw_60A_to_63D_2026-12-09T22-17-52.zip`, 2 ms a patch, as usual); `gp200-restore glitch.zip --start 60-A --reference <normal read> --write`: reference check passed, 16 written in 19.1 s, 10 verified, 6 not (exit 1, as expected when the pedal changes a byte); raw read again (`gp200_raw_60A_to_63D_2026-12-09T22-18-37.zip`), compared per patch with its file (scratch script). Every not-verified difference was the same in all 90 reads ("stored in the pedal, not read noise"), except 61-B's, where one read in 63 also showed noise.

**Kept:** 0x3A=1; 0x3C (Style)=10 and =20 (past the list); 0x92-0x93=3; 0x3E=1, 0x40=1; 0x3B=1, 0x42=1; CTRL 1 byte 5=1; first 0x448 record's module byte=FF; CTRL 1 mask byte 10=1.
**Set back by the pedal:** 0x3D, 0x3F, 0x41 → 0 (high bytes beside Style, 0x3E and 0x40: those fields look like single bytes); third 0x448 record's v (0x45E) → 0; AMP block +6 0x0E → 0x0F; EXP 1 id 5 → 0 (taken from position); dead bytes 0x43, 0x9F → 0 (the method's check: as expected).
**Changed in a way that shows:**
- **Wrong block index (G10, AMP's set to CAB's 5): the pedal threw the block away.** It stored index 3 but AMP off, model code 0x57 → 0x01 and params 0, 2, 3, 4, 5 changed: a default block. The reader ignores this byte since 1.0.4 (takes the block's position), so for such a file the converter carries an amp the pedal itself would not have. Rare (all 256 backup patches have the right index); a candidate rule, not changed.
- **On flag 2 (G11, WAH off → 2): stored as 1, WAH on.** The reader takes "on = flag is 1" (1.0.4), so it would call this module off while the pedal plays it on. A candidate rule ("on = flag not 0"), not changed; needs the developer's yes.
- CTRL bytes 6-7 changed in all 16 patches, the control too: the known live tail bytes (verify ignores them), not a result.

**Next:** the developer compares each patch with 63-D in Valeton's editor (checklist `RESULTS.md` in the session folder); then a third raw read, and 60-A to 63-D put back from the first raw read.

**Valeton's desktop software crashes with the test patches on the pedal** (developer, 2026-12-09): opening any of the test patches crashed it (63-D, the unchanged copy, opened). After the developer selected a factory patch on the pedal and restarted it, it started but **crashed on any patch change, even to a factory patch**, from the pedal or from the software. The pedal itself was fine and showed the test patches. Claude's reading (unconfirmed): the software reads the whole patch list and probably refreshes it on each change, so one entry it can't handle anywhere in the list crashes every change; the likeliest is 60-C (Style 20, past its 20-entry list 0-19), possibly also the names ("=", "+"). The bad driver (Q13) is unlikely: reads were 2 ms a patch and every write was stored.
- **Third raw read** (`gp200_raw_60A_to_63D_2026-12-09T22-47-25.zip`) against the one just after the run: no change but the dead bytes' known noise (0x43, 0x9F in 61-A, 62-B, 62-C); 16 patches compared, live tail bytes left out. So the developer's selecting and the crashes changed nothing on the pedal.
- **Put back** (usage before: 5-hour 2%, weekly 5%): `gp200-restore gp200_raw_60A_to_63D_2026-12-09T22-17-52.zip --start 60-A --reference gp200_60A_to_63D_2026-12-09T22-47-26.zip --write`: reference check passed, 16 written in 1.5 s, all verified, end check matched. The pedal is left on 63-D "Eddie Solo".
- **Next:** the developer restarts the software. If it works now, the test patches were the cause: write 60-C alone again (one write) to see whether Style 20 does it, then the others one at a time if not. That would be a finding in itself: a byte the pedal keeps but Valeton's software can't open, so a user loading such a file would hit the crash. If it still crashes with only Valeton's patches on the pedal, check the driver (Q13), then restart the computer or reinstall the software.

**Software works again after the put-back** (developer: "It works now"), so the test patches were the cause. **Narrowing, step 1:** only 60-C "G03 3C=20" (Style 20) written back (usage 5-hour 3%, weekly 5%; reference `step2\gp200_60C_to_60C_2026-12-09T22-49-33.zip`, which holds 60-C's original "Fire Solo", to put back; verified, end check matched). The pedal is left on 60-C. Waiting on the developer: does the software crash with only this one on the pedal?

**Finding: Style 20 crashes Valeton's GP-200 software** (developer, 2026-12-09). With only 60-C "G03 3C=20" changed (every other slot Valeton's or the developer's own patches), the software crashed during the write without the developer doing anything, and crashed at once on each restart while the pedal sat on 60-C. Earlier, with the original patches back, it worked. So **0x3C (Style) past 19 crashes the software; the pedal keeps it and plays the patch.** It looks like a list lookup with no range check (Style is a byte: the pedal zeroed 0x3D beside it). Not known: whether other bytes the pedal kept also crash it (only 60-C was tried alone).
- **60-C put back:** `step2\orig_60C_Fire Solo.prst` (from the first raw read), reference `step2\gp200_60C_to_60C_2026-12-09T22-51-33.zip`; verified, end check matched. All 16 test slots now hold their originals.
- **For the app (candidate, not changed; developer's decision):** a GP-200 patch file with Style above 19, from any source, would crash Valeton's software once on the pedal, and would keep crashing it on start while selected. The app could warn before writing one, or write 0 ("-") in its place. The converter's own GP-200 files use the skeleton's Style.
- **Next:** the developer's look at the other test patches in the software, now that it can open them: write the other 14 kept/changed ones back (all but 60-C) and see whether it works.

**User style names** (developer, 2026-12-09): Style 0-11 have names (Metal ... Acoustic); 12-19 are "00 User1" to "07 User8", and the software has a separate setting to rename them. The developer renamed "07 User8" to "test" without saving the patch, power-cycled the pedal: the patch's Style was not kept (not saved), but the name "test" was. The pedal shows no Style and has no control for it; the GP-200 manual says nothing about Style. Developer's reading agrees with Claude's: Style indexes a 20-entry table, and 20 points past it.
- **Where the names live, checked on this computer (read-only):** the editor's only settings file, `%APPDATA%\GP-2007\GP-2007.settings` (written 16:00, the editor's own name is GP-2007), holds language, window size, folders and version, **no style names**. Nothing else in `%APPDATA%\GP-2007`, `%APPDATA%\Valeton`, `Program Files\Valeton\GP-200` changed in the last 3 hours; no Valeton key under `HKCU\Software`; "User8" isn't in the editor's resource files. So the names are **probably stored on the pedal** (a global setting the editor reads on connect), **unconfirmed**: not found on this computer is not proof (the program could keep them elsewhere). Settling it for sure: connect the pedal to Valeton's software on another computer and see whether "test" shows.
- Bearing on the app: none so far. The app never writes global settings (rules), the converter writes Style 0, and Style shows only in Valeton's software. Still open: the developer's decision on guarding against Style above 19 in files the app restores.

**Style above 19 written as 0, and said** (developer, 2026-12-09: "convert it to 0 and say we did it"; no dialog: Style changes no sound or order, it is only a filter in Valeton's software). Built (not published; suite 368 pass, was 366):
- `prst.js`: `STYLE_OFF` 0x3C, `STYLE_COUNT` 20, `resetBadStyle(data)` (a copy with Style 0 and the checksum recomputed; the user's file untouched), `styleResetNote(n)`: "Style 20 isn't in Valeton's list (it crashes Valeton's editor); written as none."
- Used in both GP-200 write paths: `planUpload` (restore, the test page, the runner, sound tests) adds `styleReset` to the item and `planWarnings` a line per slot ("60C: Style 20 ..."); `planTemplate` (GP-200 kind only) and `templateWarnings` once. The restore log gets the warnings as before (app.js logs `restoreWarnings`).
- Tests: restore (20 reset, 19 = "07 User8" kept as is, only 0x3C differs, checksum right, file untouched, the note) and Template (every slot 0, the note once, a good Style says nothing). **Shown to fail:** with the list length 21, both failed (the Template test first used 25, which passed either way; changed to 20 to test the edge).
- Seen in the app (`?dev&fake`, fake GP-200, a picked file "Downloaded.prst" with Style 20, start 60-C): the note shows in the restore warnings under the plan line, before anything is written.

**Where the investigation stands** (developer asked whether work is left): it began with Glasgow Kiss being refused (fixed, 1.0.3/1.0.4). The glitch test answered what the pedal keeps and found three things the app can act on: Style past the list crashes Valeton's software (done above); an on flag of 2 plays as on while the converter reads it as off (candidate: "on = flag not 0"); a wrong block index makes the pedal drop the block (never seen in a real file; candidate: leave, recorded). Not done, and not needed by the app: the developer's look at the other kept bytes in Valeton's software (the converter carries none of them).

**On flag: any value but 0 is on** (developer: "Yes, both", 2026-12-09). `readGp200` (`src/core/gp50/convert.js`) now takes a module as on when its flag isn't 0 (was: only 1), as the pedal does (it stored 2 as 1 and played the module on). New test: 0 off; 1, 2 and 0xFF on. **Shown to fail:** with the old rule, "2 plays as on" failed. The relaxed-fields test's comment no longer lists the on flag. Nothing else in the app reads the flag. The wrong-block-index case is left as recorded (never seen in a real file).

**Version 1.1.1 prepared** (developer: "Yes, both", to publish the Style reset and the on-flag rule): `RELEASE` 1.1.1 (fixes, no new feature). Suite 369 pass. Merge/CI/Release results follow below.

**Published 1.1.1** (developer: "Yes, both"): PR #9 merged (`880bfde`). The merge's CI run: test passed, deploy failed with "No artifacts named github-pages" (the upload step had run a second earlier; Actions was enabled this time). A re-run of the failed job then found **two** artifacts (the first attempt's had arrived late) and failed again. A fresh run (`gh workflow run CI --ref main`) passed, test and deploy. **Lesson (refines 1.0.4's):** when deploy says no artifact, re-running the failed job doesn't help, because the late artifact makes two; start a fresh run instead. Live: page loads `v/880bfde/`; `version.js` RELEASE "1.1.1", BUILD "880bfde, 2026-12-09"; `prst.js` has `STYLE_COUNT = 20`, `convert.js` the new on-flag rule. GitHub Release `v1.1.1`.

**Status (start here next session), 2026-12-09:** topic: glitch test on the GP-200, 1.1.1 published. Done: test folders `2026-12-09_rules-review` and `2026-12-09_survey` purged; glitch test planned and run (tools `make-glitch.js`, `gp200-backup --raw`); 0x3C is Style (20-entry list; past it crashes Valeton's software); the pedal keeps 0x3A, Style, 0x92-0x93, 0x3E, 0x40, 0x3B, 0x42, CTRL byte 5, 0x448 module byte, mask byte 10, and undoes the rest; user style names probably kept on the pedal (not found on the computer); 1.1.1 published (Style past the list written as 0 with a note; on flag not 0 = on). All test slots 60-A to 63-D hold their original patches. **Investigation closed** (developer asked; nothing the app needs is left). **Next:** (1) purge `GP-200-testing\2026-12-09_glitch-test` once the developer agrees (results are here); (2) one short test on the real pedals of the two things only tried with the fake pedal: the app retrying a failed write, and the Template screen; (3) Q13-Q24 open; (4) monthly survey due about 2027-01-09; (5) optional, the developer's: rename "07 User8" back from "test" in Valeton's software.

**Purged** (developer: "Yes, purge it"): `GP-200-testing\2026-12-09_glitch-test` sent to the Recycle Bin (plan, results, spec, glitch zip, reads, logs). The first try failed: `RESULTS.md` was open in Vim (its swap file held the folder); done after the developer closed it. The record is the entries above.

## 2026-12-09: Plan for the real-pedal checks: a failed write, and Template (developer: "Yes, write the plan")

**Why:** the app's handling of a write that fails (red marks, files kept, try again) and the Template screen have only been tried with the fake pedal (`?dev&fake`). One short test on the real pedals, in the live app (1.1.1, `?dev`), by the developer; Claude writes nothing to either pedal.

**Plan:** `GP-200-testing\2026-12-09_real-pedal-checks\PLAN.md`. Slots GP-200 60-A to 63-D, GP-50 80 to 99, backed up first in the app and put back at the end (compare-zips MATCH = pass).
- **A failed verify on purpose:** a patch with 0x3D=1. The glitch test showed the pedal sets 0x3D back to 0 in every read, so its verify fails every time. `fail.zip` (R1-R4, R2 with 0x3D=1, made with `make-glitch.js`), restored, then retried (expect the same failure), then `good.zip` (expect all verified, red cleared, files cleared). The GP-200 write goes on past a failed verify (`upload.js`), so R3 and R4 should still be written.
- **A write cut by unplugging:** GP-200 with the `?dev` CLI pacing (about 2 s a patch, time to unplug), GP-50 at its own pace (about 0.65 s a patch, 20 patches). Expect Home with the result and Save notes, files kept, a second Restore all verified.
- **Template:** Every slot with the empty patch (62-A to 63-D); Empty slots only keeping two user patches (61-C to 63-D); the re-check (a patch saved on the pedal into a planned empty slot between plan and write: nothing written, `recheckTemplate`); a GP-200 file converted on the GP-50 (90 to 99).
- **Not covered:** a failed verify on the GP-50 (no byte known that it won't store); LT/JR.

**Waiting on the developer:** a look at the plan; then Claude makes `fail.zip`, `good.zip`, `empty.prst`.

**Test files made** (developer: "Yes, make them"), in `GP-200-testing\2026-12-09_real-pedal-checks`: `fail.zip` and `good.zip` (R1-R4 for 60-A to 60-D, copies of 1-A from the 2026-09-30 backup, by `make-glitch.js`; specs in `specs\`), `empty.prst` (1-A, "It's GP-200"). Checked: the two zips differ only in R2's 0x3D (1 vs 0) and its checksum. Next: the developer runs PLAN.md.

**Developer's question** (2026-12-09): for the refused patch and the crash, did we understand the cause, or change things until the symptom went away? Claude's answer, in short:
- **The refused patch (Glasgow Kiss): the cause was understood exactly.** Our own converter refused it, because of a check we had written: CTRL byte 5 must be 0. The patch was fine on the pedal and in Valeton's editor all along. The check rested on a wrong inference: "none of the 256 backup patches have it" proved nothing, because the export zeroes that byte (correction above). The fix was to stop checking bytes the converter doesn't use. What byte 5 means is still unknown, and the app doesn't need it: the pedal keeps it, Valeton's editor shows nothing for it, and the converter doesn't carry it. 1.0.4 relaxed the other strict checks from an audit, before any of them refused a patch. One relaxation was half right: "on = flag is 1" was replaced by "on = flag not 0" in 1.1.1, on the glitch test's evidence. One known gap is recorded and left: a wrong block index, where the pedal drops the block and the converter keeps it (never seen in a real file).
- **The crash: the trigger is understood, the cause inside Valeton's software is inferred.** Isolated by writing one byte alone: Style 20 on 60-C crashed it, and the original patches didn't. "A list lookup with no range check" is a reasonable reading of the symptom, not something seen. 1.1.1 guards against that known trigger. Not tested: whether any other byte the pedal keeps also crashes the software.

**Status (start here next session), 2026-12-09 evening:** topic: real-pedal checks of a failed write and the Template screen. Done: plan `GP-200-testing\2026-12-09_real-pedal-checks\PLAN.md`; test files there (`fail.zip`, `good.zip`, `empty.prst`). **Next:** (1) **the developer runs PLAN.md** (starting tomorrow), beginning with step 0: Back up GP-200 60-A to 63-D and GP-50 80 to 99 in the live app with `?dev`, saved to that folder; Claude reminds, then reads the log and notes and compares the step-8 backups with step 0; (2) Style crash reported to Valeton support by email (developer, 2026-12-09); waiting on a reply ( Claude can remake a Style-20 test file with `make-glitch.js` if Valeton asks for one); (3) Q13-Q24 open; (4) monthly survey about 2027-01-09.

## 2026-12-10: Valeton replied; Style crash: reproduce through Valeton's own editor first

**Valeton support replied** (developer, 2026-12-10; possibly automated or translated): they agree the editor should treat an out-of-range Style as "-" instead of crashing, have passed it to their software team, and ask for the test patch file. **Developer, before sending:** reproduce it by loading the patch with Valeton's editor itself, in case it refuses or "cleans" the file on import (our crash came from a patch written by our own runner).

**Files** (`GP-200-testing\2026-12-10_valeton-style-report`, made with `make-glitch.js` from 1-A of the 2026-09-30 backup; specs in `specs\`): `Style20_test.prst` (0x3C = 20, name "Style 20 test") and `Style19_OK.prst` (0x3C = 19, the last valid entry, name "Style 19 OK", the control). Checked: they differ only in 0x3C, the name and the checksum.
- The live app 1.1.1 would write Style 20 as 0, so these must be loaded with Valeton's editor, not our Restore.
- Slot suggested: 64-A, backed up first in our app so it can be put back with our Restore even if Valeton's editor won't start.

**Style 19 crashed it too, and 64-A came out garbled** (developer, 2026-12-10): `Style19_OK.prst` imported into 64-A with Valeton's editor; the editor crashed, the patch name on the pedal is blank, and the editor still crashes after selecting another patch. **Read of 63-A to 64-D** (runner, reads only, `reads\gp200_raw_63A_to_64D_2026-12-10T20-03-48.zip`): 64-A is **not the file**: name blank, Style byte (0x3C) 0x61 = 97, chain order 0-10 in plain order, 131 bytes differ from the file. Style 97 explains the crash (the known out-of-range bug). 63-A to 63-D and 64-B to 64-D look normal (Style 7, 5, 0...).
- **Likely cause (hypothesis, not confirmed):** our files lack Valeton's file stamp. Valeton's own exports (all 10 in `GP-200\Patches`) have `4d 52 41 50 94 04` ("MRAP", size 0x494) at 0x28; files from our app's backup and the CLI have the dump's bytes there (`00 00 04 00 01 00`). Our uploads never send those bytes, so our own restores never cared ("PC-software stamp", ignored in verify). Valeton's editor apparently reads the file differently without it. If confirmed, **any patch backed up with our app or the CLI, imported into Valeton's editor, is written garbled** (and may crash the editor). Never tested before: the only file imported into Valeton's editor on record is Glasgow Kiss, a Valeton-format file.
- **Test files:** `Style19_stamped.prst`, `Style20_stamped.prst`: the same, with Valeton's stamp at 0x28-0x2D and the checksum recomputed (scratch script).

**Correction (developer, 2026-12-10):** the line above, "any patch backed up with our app or the CLI, imported into Valeton's editor, is written garbled", was overstated. Countless backups, restores and pedal-to-pedal copies were made with Valeton's editor open, and it never crashed. That is strong evidence that patches our app writes are fine for the editor. The only untested path is **Valeton's own file import** of one of our files, and it has been tried once (this file). Nothing here says our restores or our backups (when restored by our app) are at fault.

**64-A is not our file at all** (checked 2026-12-10, scratch script, the read above against the 2026-09-30 backup): 64-A is closest to the factory patch "It's GP-200" (64-A in the 2026-09-30 backup, 35 bytes apart after 0x30; 64-A to 64-D are also the timing test's scratch slots). Against that old 64-A, **38 bytes changed, and none of them took the file's value**: the name was blanked (0x44-0x4E set to 0, 0x44 = 1), 0x2E = 0xFC, 0x36 = 0x46, 0x38 = 0x55, 0x3A-0x3C = 0x55 0x68 0x61 (Style 97), 0x42 = 4, 0x54 = 0x53, 0x64 = 0x56, twenty bytes from 0x466 to 0x4BB set in pairs (0xB1 0x37, 0x63 0xB6, 0x81 0xB7, ...), and the checksum. So Valeton's editor did not write the file's contents into 64-A. It changed a few scattered bytes of the patch already there, and those values look like junk, not settings.
- What this does and doesn't show: the import failed, or crashed partway, and left junk in 64-A, and Style 97 is enough to explain why the editor keeps crashing. It doesn't show why. The missing MRAP stamp is still one candidate; a crash during the import is another.
- **To settle it:** (1) put 64-A back (Restore from a backup); (2) import a plain patch backed up by our app (unmodified, Style in range) with Valeton's editor, then read the slot; (3) import `Style19_stamped.prst` the same way. If (2) fails and (3) works, the stamp is the cause, and only Valeton's file import is affected.

**64-A restored, and a correction to the byte list above** (2026-12-10): the developer restored a normal patch ("JImi") to 64-A with our app. Runner read (`reads2\gp200_raw_64A_to_64A_2026-12-10T20-15-11.zip`): name "JImi", Style 0, the same as 64-B apart from 21 bytes, all of them bytes that differ in every patch: 0x2E, 0x34, 0x90 hold the slot (0xFC in 64-A, 0xFD in 64-B), and the pairs from 0x466 to 0x4BB differ on every patch and every write (pedal-owned, seen in all raw reads), plus the checksum. So those bytes in the garbled 64-A were **not junk** from Valeton's editor. What the failed import really changed: the name (blanked), 0x36 (0x46), 0x38 (0x55), 0x3A-0x3C (0x55 0x68 0x61, Style 97), 0x42 (4), 0x54 (0x53) and 0x64 (0x56). That's still none of the file's values.

**Style set in Valeton's editor, read back** (developer, 2026-12-10: opened the editor, fine now; set 64-A to "Style 3", saved, closed the editor). Runner read `reads3\gp200_raw_64A_to_64A_2026-12-10T20-17-56.zip` against `reads2` (the restored "JImi", minutes earlier). Apart from the pedal-owned pairs at 0x466-0x4BB and the checksum, two things changed:
- **0x3C = 0x13 = 19, not 3.** 19 is the last entry, "07 User8", the style the developer renamed "test" on 2026-12-09. Not understood yet: asked the developer which name the chosen entry showed, and where it sits in the editor's list.
- **Effect block 10, setting 0 (0x37C-0x37F, a float): 98.66 → 83.77.** Block 10 is probably the VOL module (model 0x06000003, the same in 64-B). A non-whole value suggests it's the built-in expression pedal's live position, stored when the editor saved, not a setting anyone chose. Likely unrelated to Style; unconfirmed.

**Style numbering confirmed** (developer, 2026-12-10): "07 test" (User8, renamed) is what the developer had picked; it read as 19 and stayed after a power cycle and an editor restart. Then Blues (8th from the top, counting from 0; not 2nd as assumed) was set and saved: read `reads4\gp200_raw_64A_to_64A_2026-12-10T20-29-16.zip`, **0x3C = 8**. So Valeton's editor stores Style as one byte at 0x3C, the entry's position in its list from 0, and changes nothing else in the patch, for a named style and a user style. The VOL level moved again (83.77 → 84.74): the developer's phone was resting on the expression pedal, which explains it (developer).
- **Next, the import test:** `Plain_ItsGP200.prst` (64-A's factory patch "It's GP-200" from the 2026-09-30 backup, copied unchanged; Style 0, our backup's bytes at 0x28) to be imported into 64-A with Valeton's editor, then read. Then `Style19_stamped.prst`.

**A plain backup file crashes Valeton's import too** (developer, 2026-12-10): `Plain_ItsGP200.prst`, copied unchanged from `GP-200\Backups\2026-09-30_full-backup.zip` (the CLI's `gp200_all_patches-roundrobin.zip` of 2026-09-30, journal "Kept"; the app writes the same format), was imported into 64-A with Valeton's editor: **it crashed**. Read after (`reads5\gp200_raw_64A_to_64A_2026-12-10T20-37-35.zip`): 64-A is unchanged since the Blues read (Style 8, no differences but pedal-owned bytes), so this time nothing was written.
- This file never went through `make-glitch.js` or any test code, so the cause isn't the test code (the developer's suspicion, now ruled out by this result). It's the backup file format, met only through Valeton's import: every earlier import into the pedal used our own restore.
- **File layout compared** (scratch script, 0x00-0xA0 and the end): Valeton's exports `36-A JImi.prst` and `34-A Hard Rock.prst` against our `Plain_ItsGP200.prst` and the backup's `36A_Friedman BE100.prst`. All four are 1,224 bytes, with the same magic (`TSRP`), the same header at 0x00-0x27 (apart from the per-export nonce at 0x1C), the same layout after 0x30, and no extra or line-ending bytes (binary files). **The one structural difference is 0x28-0x2F:** Valeton's `4d 52 41 50 94 04 00 00` ("MRAP", 0x494), ours `00 00 04 00 01 00 00 00` (the dump's first bytes). Read as Valeton's size field, ours says 1 instead of 0x494, enough to make a reader misread the rest.
- **Test file:** `Plain_ItsGP200_stamped.prst`: the same file with Valeton's 8 bytes at 0x28 and the checksum recomputed (big-endian, as in the source; scratch `stamp.mjs` using `prstChecksum`). It differs from `Plain_ItsGP200.prst` in 0x28-0x2D and the checksum only. If it imports as "It's GP-200", the stamp is confirmed.

**Why our files differ from Valeton's (developer: understand before fixing; a factory reset offered to compare, not needed):** the same patch in both formats, Valeton's export `GP-200\Patches\36-A JImi.prst` against our backup's `50A_JImi.prst` (2026-09-30), compared over all 1,224 bytes (scratch `full.mjs`, `describeOffset`). Every difference: the per-export nonce (0x1C, 0x1E), **the 6 stamp bytes 0x28-0x2D**, the slot mirrors 0x34 and 0x90 (36-A against 50-A), and the checksum. Every setting is the same.
- **What the stamp is (reading, partly inferred):** the file is a tagged-chunk format. `TSRP` at 0x00 and `MRAP` at 0x28 are "PRST" and "PARM" stored backwards (little-endian four-character tags). The header at 0x20 reads `28 00 00 00 94 04 00 00`: a chunk at 0x28, 0x494 bytes long. At 0x28 Valeton's file has that chunk's own header, tag "PARM" and length 0x494, and the patch data follows at 0x30 (0x30 + 0x494 = 0x4C4, where the tail begins).
- **Why ours lack it (from the code):** the CLI's mapping, which the app follows, puts dump offset 0 at file 0x28 (`CONTENT_FILE_START`), so the first 8 bytes of the pedal's dump (`00 00 04 00 01 00 00 00`) overwrite the "PARM" chunk header. Our restore never sends them, so it never mattered; the CLI's notes call them the "PC-software stamp" and verification ignores them.
- **Expected, not yet shown:** Valeton's import reads the "PARM" header, and with it missing misreads the file. `Plain_ItsGP200_stamped.prst` is the prediction test: it differs from the crashing file only in this chunk header and the checksum.

**Confirmed: the missing "PARM" header is why Valeton's import fails** (developer, 2026-12-10): `Plain_ItsGP200_stamped.prst` imported into Valeton's editor with **no crash**; the editor showed "It's GP-200", Style "-"; the developer saved it and closed the editor. Our read of 64-A still showed JImi (`reads6`, `reads7`), so all 256 slots were read (`reads8\gp200_raw_all_2026-12-10T20-47-57.zip`, 0.6 s): **the patch is in 64-B**, which matches the file in every setting. The only differences are the slot bytes (0x2E, 0x34, 0x90), the pedal-owned tail pairs, the checksum, and the VOL level (100 → 84.74, the developer's phone resting on the expression pedal). Why 64-B: the developer loaded it there ("Sorry - I loaded it into 64-B").
- **So:** the same file without the header (`Plain_ItsGP200.prst`) crashed the import and wrote nothing; with Valeton's 8 bytes at 0x28 and the checksum fixed, it imported and saved intact. The explanation (entry above) predicted this before the test.
- **Consequence:** every GP-200 file our app or the CLI has saved fails Valeton's import, and may crash it. Our own restore is unaffected (it never sends those bytes). Fixing it is a format change, the developer's decision: write "PARM" + 0x494 at 0x28 in every GP-200 file we save (the CLI's format differs there, and CLAUDE.md says match the CLI unless DESIGN.md says otherwise).
- **For Valeton's report:** the Style test files must carry the header, or the import fails before Style matters. `Style20_stamped.prst` (header, Style 20) is the one to reproduce with and to send.

## 2026-12-10: Valeton's PARM header in every GP-200 file we save (developer: "Yes for sure")

**Why** (developer): without it, a backup made with our app could only ever be restored with our app, never with Valeton's. Correct; the patch data in older files is complete, so they can be repaired by adding the 6 bytes.
- **What the 6 bytes were:** the dump's first bytes `00 00 04 00 01 00` are the pedal's message header (the same bytes our upload sends first, `buildUploadImage`). The CLI's mapping put them at file 0x28, over the file's own header.
- **Built:** `prst.js` `PARM_HEADER` / `PARM_HEADER_OFF` / `hasParmHeader`; `buildPrstFromDump` puts the header back after the overlay, so every backup, export and raw read has it. `tools/make-glitch.js` adds it too (its base may be an older backup). The converter's GP-200 files already had it (built on the skeleton, which has it), so converted patches were importable all along. A restore logs (debug) which files lack it: "restored the same (the upload never sends those bytes); Valeton's editor can't import such a file". DESIGN.md "Parity with the CLI": the exception, recorded.
- **Why no test caught it:** the CLI's golden dumps and the fake pedal's dumps were cut from `.prst` files at 0x28, so they began with "MRAP" and the overlay left it in place; a real dump never does. (An instance of the standards rule "Build fakes from the real thing", already in the skill.) Now `tests/helpers/fixtures.js` `baseDump()` and the fake pedal (`PEDAL_DUMP_HEAD`) start every dump with the real 6 bytes.
- **Tests** (`tests/parm-header.test.js`, 6; `upload.test.js`, 2; `make-glitch.test.js`, 1): the header and a right checksum in export and raw files from a real-looking dump; the rest of the dump still laid out from 0x28; an older file told apart; with and without the header the upload is byte-identical; a converted file has it; an older backup restores on the fake pedal, is logged, and backs up with the header; no log line for a file that has it; make-glitch adds it to an older base. **Shown to fail:** without the line in `buildPrstFromDump`, the export/raw test failed (and, with the fake's real head, 5 dump tests and the export-range test until `baseDump()` was fixed); without the log, the restore test failed; without make-glitch's line, its test failed. Suite **378 pass** (was 369).
- Not published yet. Still to do (developer, 2026-12-10): cross-tests of backups and restores between our app and Valeton's on the GP-200; the same question for the GP-50; and Style test files remade with the header, in case a Style bug is real as well ("two bugs at once").

**Cross-tests planned** (developer, 2026-12-10: backups and restores both ways, with our app and Valeton's, to be convinced; the same for the GP-50; Style files remade with the header, "it would not be the first time in software where two bugs happened at once"). Plan and files: `GP-200-testing\2026-12-10_valeton-cross-tests\PLAN.md`.
- GP-200 steps 1-4: our files (`gp200-ours\`: 32-A "A Plate", 36-A "A Concert", 50-A "A Master Dist", backed up by the runner with the new code, all with the header) into Valeton's editor at 64-A to 64-C; Valeton's export of them compared with ours; Valeton's files written by our restore to 64-B to 64-D; Style files `style\` (made by `make-glitch.js` from 1-A of the 2026-09-30 backup, now with the header): Style 0, 19, 20 into 64-B, 64-C, 64-D. 64-A to 64-D backed up first (`gp200-before\`).
- GP-50 steps 5-8: the same both ways at 94 to 99, once the GP-50 is connected. **Evidence so far:** all GP-50 files, backups and converted patches alike, come from `buildPrst` in `convert.js`, and on 2026-11-22 a patch read by our page was byte-identical to Valeton Suite's export of the same slot (SHA-256 the same). So the GP-50 most likely doesn't have this problem; not yet tried: one of our GP-50 files through Suite's import.
- Runner writes (steps 3 and 8): usage checked before each, as the rules say.

**Impacts, for the developer's post to the GP-200 Facebook group** (developer, 2026-12-10: after the tests, a summary of impacts and mitigations, in case users have the problem without knowing). What's known and what the tests still have to show:
- **Only files on disk are affected, never patches on the pedal.** The 6 bytes are never sent to the pedal, so every patch our restore wrote is stored exactly as it would be by Valeton's editor. Evidence: years of restores with Valeton's editor open, no crash; today, JImi restored to 64-A by our app was opened, changed and saved in Valeton's editor (Style 3, then Blues) with nothing unexpected. **Not tested yet:** Valeton's export of a patch our restore wrote (added to PLAN.md step 2: 64-D).
- **Affected:** every GP-200 `.prst` saved by our web app (1.0.0 to 1.1.1) or the CLI, singly or in a zip, when imported with Valeton's editor. Seen: it crashes and writes nothing (`Plain_ItsGP200.prst`), or crashes and writes junk into the slot (the Style 19 file: blank name, Style 97), after which the editor crashed on every patch change until that slot was replaced. Not affected: restoring those files with our app; GP-200 files converted from the GP-50 (built on the skeleton, which has the header); probably GP-50 files (byte-identical to Suite's export, 2026-11-22; to confirm, PLAN.md steps 5-8).
- **Mitigations now (before a fix is published):** restore with our app (works for every backup, old or new); to get an older backup into Valeton's editor, restore it to the pedal with our app first, then the editor sees it as a normal patch (and can export it with the header, to confirm in step 2); if a slot was garbled by an import and the editor keeps crashing, restore a normal patch to that slot with our app (done twice today).
- **After the fix:** new backups import into Valeton's editor; older ones still restore with our app; to make an older backup importable, restore it and back it up again (or, a candidate for the developer: the app could repair older files).
- **Open:** the CLI (`donpark2000/GP-200-Patch-Manager`) has the same gap; whether to fix it there is the developer's decision.

**Decisions** (developer, 2026-12-10):
- **Fix it everywhere it exists:** this app, the CLI (`donpark2000/GP-200-Patch-Manager`, "I doubt the CLI python tool is being used"), and the original web app (`donpark2000/GP-200-Patch-Manager-Web`). This is the developer's own exception to "the old repository and its live site are left alone" (CLAUDE.md). To do after the cross-tests confirm the fix.
- **No automatic repair of older files:** bug-specific "run once per user" code would pile up as dead code and confuse anyone forking the app; no issues on GitHub and little activity in the stats. Claude agreed: no repair code is needed, since every new backup has the header, and restoring an older backup and backing it up again repairs it. The debug log line for older files (4 lines in `writeSlots`) stays unless the developer says otherwise.
- **No Help note either** (developer, 2026-12-10): users can't tell which version made a backup, and listing every known bug would overwhelm and scare users; "How to report a problem" covers anyone who hits it, and the cause is now known. Claude agreed; the GitHub Release notes for the fix will say it, as release notes normally do, and the developer's Facebook post reaches current users.

**Cross-tests, GP-200 steps 1-3: all pass** (2026-12-10; files in `GP-200-testing\2026-12-10_valeton-cross-tests`, compared with scratch `full.mjs`, all 1,224 bytes):
- **Step 1, our files into Valeton's editor** (developer imported and saved `gp200-ours\` 32A "A Plate", 36A "A Concert", 50A "A Master Dist" into 64-A to 64-C): read `reads1\gp200_64A_to_64D_2026-12-10T22-31-09.zip`. Each matches its file in every byte but the slot mirrors (0x34, 0x90) and the checksum. The VOL level didn't move (phone off the pedal).
- **Step 2, Valeton's export of them** (`valeton-exports\`, developer): each is identical to our file but for the per-export nonce (0x1C-0x1F), the slot mirrors and the checksum. So our files and Valeton's are now the same format. 64-D (a patch our restore wrote) wasn't exported: the plan's added line came after the developer had read it.
- **Step 3, Valeton's files through our restore** (usage before: 5-hour 21%, weekly 10%): `gp200-restore` of the three exports to 64-B, 64-C, 64-D (each slot held a different patch; reference `reads1`), log `step3\`: 3 verified, end check matched, PASSED. Read again (`reads3\gp200_64A_to_64D_2026-12-10T22-31-43.zip`): each matches Valeton's file but for the nonce, the slot mirrors and the checksum.
- Claude deleted `.PLAN.md.swp` (an editor's swap file, 15:03) from the session folder without asking; told the developer.
- **Step 3b, a patch our restore wrote, exported by Valeton's editor: pass.** The developer exported 64-B to 64-D (written by our restore in step 3) into `valeton-exports-2\`. Each is identical to Valeton's original export of that patch but for the slot mirrors and the checksum (this time the same nonce). So patches our app restores back up normally with Valeton's editor, which settles the developer's question for the post. Developer: exporting one patch at a time in Valeton's editor is "very time consuming and tedious", which made the web app's whole-pedal backup more appreciated.
- **Step 4, Style with the header: the Style bug is real on its own** (developer: Style 0 and Style 19 imported and saved fine; Style 20 crashed Valeton's editor). Raw read `reads4\gp200_raw_64A_to_64D_2026-12-10T22-44-25.zip`: all three are on the pedal as their files (64-B Style 0, 64-C Style 19, 64-D Style 20), apart from the slot bytes and the checksum; in 64-D also the dead bytes 0x43 = 0xB6 and 0x9F = 0x37 (0 in the other two; dead bytes, not settings, which exports zero; not chased). So Valeton's import wrote Style 20 and then crashed, and the editor will keep crashing while 64-D holds it. **Two bugs, as the developer suspected:** our files lacked the header (fixed), and Valeton's editor can't handle a Style past its list (Valeton's; our app already writes such a Style as 0, 1.1.1). **The file for Valeton:** `style\64D_Style 20 hdr.prst`, with `64C_Style 19 hdr.prst` as the control that imports fine.
- **64-D put back** (developer: "Put JImi back in 64-D with the runner"; usage 5-hour 23%, weekly 11%): `gp200-restore` of 64-D "JImi" from `gp200-before\` (this morning's backup), reference a fresh backup of 64-D (`jimi-back\ref\`); verified, end check matched, PASSED. 64-A to 64-C still hold the cross-test patches ("A Plate", "Style 0 hdr", "Style 19 hdr"), all in range.

**Status (start here next session), 2026-12-10:** topic: Valeton's PARM header; Style crash report. **Found today:** two bugs behind one symptom. (1) Ours: every GP-200 file saved by our app (1.0.0-1.1.1) or the CLI lacked Valeton's "PARM" header at 0x28 (the dump's first 6 bytes overwrote it), so Valeton's editor couldn't import them (crash, or junk in the slot). Patches on the pedal were never affected; our restore never sends those bytes. **Fixed in the code** (`193ce7f`, suite 378 pass), **not published**. (2) Valeton's: a Style past its 20-entry list crashes their editor, shown cleanly with the header present; the developer is sending `GP-200-testing\2026-12-10_valeton-cross-tests\style\64D_Style 20 hdr.prst` to Valeton support. **GP-200 cross-tests all pass** (both ways, our app and Valeton's editor; entries above). Pedal: 64-A "A Plate", 64-B "Style 0 hdr", 64-C "Style 19 hdr", 64-D "JImi" (all in range; Valeton's editor works, developer confirmed). **Decided:** fix the CLI and the original web app too; no automatic repair of older files and no Help note (Report a problem, release notes and the developer's Facebook post cover it). **Next:** (1) publish the fix (developer's OK; a fix, so 1.1.2 by the 1.1.1 precedent); (2) GP-50 cross-tests, PLAN.md steps 5-8 (connect the GP-50; usage check before step 8's write); (3) the same header fix in `donpark2000/GP-200-Patch-Manager` (Python CLI) and `donpark2000/GP-200-Patch-Manager-Web`, with tests, publish with OK; (4) Claude drafts the Facebook post from the impacts entry above, for the developer to edit; (5) still open from before: the real-pedal checks (`2026-12-09_real-pedal-checks\PLAN.md`), Q13-Q24, monthly survey about 2027-01-09; (6) purge `2026-12-10_valeton-style-report` and, once done, `2026-12-10_valeton-cross-tests` (ask first).

**Version 1.1.2 prepared** (developer: "Yes - publish the header fix"): `RELEASE` 1.1.2 (a fix, no new feature, as 1.1.1). Suite 378 pass. Merge/CI/Release results follow below.

**Published 1.1.2** (developer: "Yes - publish the header fix"): PR #10 merged (`c82f88a`). The merge's CI run started by itself; test and deploy passed (merged before the PR's own test run finished: deploy needs test on `main`, and the same suite had passed locally, 378). Live: page loads `v/c82f88a/`; `version.js` RELEASE "1.1.2", BUILD "c82f88a, 2026-12-10"; `prst.js` has `PARM_HEADER` and puts it back in `buildPrstFromDump`. GitHub Release `v1.1.2` (notes: older backups, restore and back up again to make them importable). The developer is sending `style\64D_Style 20 hdr.prst` to Valeton support.

**Status (start here next session), 2026-12-10, after publishing:** the status entry above holds, except its step (1) is done: **1.1.2 is live** (the PARM header fix). **Next:** (1) GP-50 cross-tests, `GP-200-testing\2026-12-10_valeton-cross-tests\PLAN.md` steps 5-8 (connect the GP-50 first; usage check before step 8's write); (2) the same header fix in the CLI (`donpark2000/GP-200-Patch-Manager`, Python) and the original web app (`donpark2000/GP-200-Patch-Manager-Web`), with tests, publish with the developer's OK; (3) draft the Facebook post (impacts entry above; "fixed in 1.1.2"); (4) the older open items, as listed above. Suggested model for it: Sonnet, medium effort.

**The file for Valeton, remade from Valeton's own export** (developer, 2026-12-10, before sending: is it a Valeton patch with only the Style changed? "I would not want to send them something they could dismiss ... as obviously not being made by them"). **No:** `style\64D_Style 20 hdr.prst` is 1-A "It's GP-200" from our 2026-09-30 backup (our export's normalized bytes), with the header added, the name changed to "Style 20 hdr", Style 1 → 20, and the checksum. New files in `for-valeton\`, made from `GP-200\Patches\34-A Hard Rock.prst` (exported by Valeton's editor, 2026-03-27) with **only 0x3C and the checksum changed** (scratch `onebyte.js`, compared over all bytes): `34-A Hard Rock - Style 20.prst` (Style 0 → 20) and `34-A Hard Rock - Style 19.prst` (0 → 19, the control). Not yet tried on the pedal.
- **Remade again from a factory patch** (developer: patches from 32-A on are user patches, and 34-A "Hard Rock" is the developer's own; a factory patch with only Style changed is stronger proof). The developer exported factory **01-A "It's GP-200"** with Valeton's editor (`for-valeton\01-A It's GP-200.prst`, header present, Style 1). Made `01-A It's GP-200 - Style 20.prst` (Style 1 → 20) and `01-A It's GP-200 - Style 19.prst` (1 → 19, the control): each differs from Valeton's export in 0x3C and the checksum only (all bytes compared). The two Hard Rock files removed (Claude's own, minutes old). To try both on 64-D before sending.
- **Tried before sending: as expected** (developer): `01-A It's GP-200 - Style 19.prst` imported fine into 64-D; `01-A It's GP-200 - Style 20.prst` crashed Valeton's editor. Read `reads5\gp200_64D_to_64D_2026-12-10T23-45-08.zip`: 64-D held the Style 20 file in every setting (differences only in the nonce, the slot mirrors, the tail block's live bytes, which our export zeroes, and the checksum). Side note: in Valeton's own export those tail bytes look like stray text ("me", "on", "=", ...), not settings. Then JImi written back to 64-D (usage 5-hour 29%, weekly 11%; verified, end check matched). **Files for Valeton:** `for-valeton\01-A It's GP-200 - Style 20.prst`, with `...Style 19.prst` and the untouched export `01-A It's GP-200.prst` to compare.

- **Sent to Valeton** (developer, 2026-12-10: email sent with the suggested wording and the `for-valeton\` files).
- **Does the checksum change weaken the Style finding?** (developer: we changed Style and the checksum; what if only Style had changed?) **No, for three reasons:** (1) the control, `...Style 19.prst`, also has a recomputed checksum and imports fine, so the checksum change alone doesn't crash the editor; (2) the 2026-12-09 glitch test crashed the editor with no file at all: our runner wrote Style 20 to 60-C over MIDI, and the editor crashed reading the patch from the pedal, on every restart while the pedal sat on 60-C; (3) on 2026-12-10 the import wrote Style 20 to 64-D, and the editor kept crashing while 64-D held it, again reading the pedal's own copy. A file with Style 20 and the old checksum would show only whether Valeton's import checks the checksum (it would reject the file, or import it and crash). That doesn't bear on Style; not run (developer's call).
- **The developer's concern** (2026-12-10): a recomputed checksum makes it plain the file was edited by hand, which the email didn't say. Valeton could take that as a reason to set the bug aside, though their editor should handle a bad value without crashing. "Not a big deal. We'll see what they do with it." If they ask, answer openly: we found it while testing what the pedal keeps; any route to Style 20 crashes their editor, a file or the pedal's own stored patch.

**Status (start here next session), 2026-12-10, end of day:** topic: GP-50 cross-tests. The email to Valeton is sent (entries above); waiting on their reply. Nothing unpublished: 1.1.2 is live, the branch matches GitHub. **Next:** (1) GP-50 cross-tests, `GP-200-testing\2026-12-10_valeton-cross-tests\PLAN.md` steps 5-8 (the developer connects the GP-50; usage check before step 8's write); (2) the header fix in the CLI and the original web app, publish with OK; (3) draft the Facebook post; (4) older items: `2026-12-09_real-pedal-checks\PLAN.md`, Q13-Q24, monthly survey about 2027-01-09; (5) purges once done, asking first: `2026-12-10_valeton-style-report`, `2026-12-10_valeton-cross-tests`. Suggested model: Sonnet, medium effort.

## 2026-12-11: VLTN Tone Studio, looked at again (developer: "He claims to support all the GP pedals")

**Why:** the developer asked whether survey 1 covered `grzmol/VLTN-Tone-Studio`. **It didn't.** We read it on 2026-11-20 (at `1eb3fac`) for the GP-50 protocol, and it's credited in the README and `src/core/gp50/protocol.js`, but survey 1 (2026-12-09) only looked for projects we didn't already know, so it never re-checked known ones. Lesson for the monthly survey: re-check every known project too, not only new ones. Read today through the GitHub API (README, `docs/DEVICES.md`, `docs/PRODUCT-PLAN.md`, `gp200/lib/prst.mjs`, issue #136); GPL-3.0, so facts only, nothing copied.

**What it is now:** v1.0.0 (2026-11-21), 60 stars, pushed 2026-12-11. A desktop app (Electron; Windows, macOS, Linux), much wider than ours: a live editor, a library with backups, NAM captures from TONE3000 uploaded as SnapTones, songs split into stems, "Tone Match" (proposes a preset from a song's guitar track: the developer's reference-sound idea of 2026-12-09), and live-performance tools.

**"All the GP pedals" means code for them, not proof on them.** The README lists the GP-5, GP-50, GP-150, GP-180, GP-200 (R, X), GP-200LT and GP-200JR. But its own `DEVICES.md` says a mark "means the feature exists in the app, not that it has been proven on every unit"; its product plan rates "proven on real hardware" as weak ("GP-5 full, the rest partial"), sets a recorded hardware run on the GP-5, GP-50 and GP-200 as the goal for 1.1, and asks "who owns pedals for verification". The GP-150/180 support comes from someone else's GP-180 USB captures; their checksum algorithm is unknown, so it clears the checksum on presets it changes. That puts it where our LT/JR support is (written, not tested), said less plainly up front.

**Facts that bear on our work:**
- **Copying between pedals:** GP-5 to GP-50 and back, yes; between the GP-5 family (GP-5, GP-50) and the GP-200 family, **no** ("Presets don't move between the GP-5 and GP-200 families"; listed in its plan as a later idea, for when enough users own both). So our GP-200 to GP-50 conversion is something it doesn't do.
- **GP-200 files:** its writer puts the "MRAP" (PARM) chunk header at 0x28, from static analysis of Valeton's GP-200 editor 1.8.0. Its notes say the editor's import checks only the big-endian byte sum, and that the chunk's size covers the patch data plus a 4-byte word holding the data's own end position. That agrees with our 2026-12-10 finding and fix; nothing to change.
- **A real GP-200JR** (issue #136, 2026-11-21, a user, firmware 1.8.0, USB ID `84EF:0180`): the JR answers the GP-200's messages. A SnapTone upload (45 frames) failed with 10 ms between frames and worked when the user replayed it with 50 ms; the author made the pacing per model (50 ms on the JR and LT). That issue is about SnapTone uploads, not patch writes. **Relevant to us, not yet a finding:** our fast restore sends a patch's 7 chunks with no pause. If the JR drops frames when they come fast, a restore to a JR would fail its read-back check: an error the user sees, not a silent bad write. Untested; no JR here. The user's settings reply also showed that bytes VLTN had been showing as "firmware 1.6.0" aren't a firmware version (the same on a GP-200 on 1.8.0); we never read a firmware version, so nothing to change.

**The survey re-checks known projects** (developer, 2026-12-11: "It does not hurt to recheck. If there have been no updates, the check is fast. If there have been updates, its possible that bugs were fixed that could be useful for us to know"). RULES.md's survey row updated.

**Q21, from VLTN: its upload code doesn't help with backing up** (developer asked whether code that loads NAM captures and IRs gives a clue to backing them up). **No.** VLTN uploads SnapTones and user IRs to every pedal it supports (GP-200: 10 SnapTone slots, 20 IRs of 1024 samples), but its own screens say neither can be read back: when an upload replaces one, the app warns that "an IR can't be read back from the pedal", and the same for a SnapTone, so keep the original file. Its only "backup" of them is a copy of each file it uploaded, kept on the computer. This agrees with the GP-50 firmware report of 2026-11-27 (Q21: restore over USB works on stock firmware, backup doesn't, since no stock message returns the data), now with a second, independent project reaching the same answer, for the GP-200 family as well. What it adds: the GP-200's upload messages are now worked out in a GPL project, so a restore (uploading the user's own files) would be possible from facts, if ever wanted; it would be a write that isn't a patch, which needs the developer's OK. Q21 stays open on outside answers (Valeton, the firmware author).

**The open editors' code answers several of our unknowns** (developer, 2026-12-11: editors must know the effect codes and every patch setting, and read them from the pedal, so "some of our unknowns might be covered by the implementation of these editors"). Checked against VLTN's `develop` branch (`gp200/lib/prst.mjs`, `gp200/lib/protocol.mjs`, `gp5/lib/prst.mjs`, `gp5/lib/protocol.mjs`; GPL-3.0, facts only). VLTN reads the GP-200 patch as typed records (from static analysis of Valeton's GP-200 editor 1.8.0); the GP-50 layout is drewmerc302's (MIT, read 2026-11-20) plus VLTN's own reading of Valeton Suite 2.1.0. Mapped to our file offsets (patch data at 0x30; the GP-200's settings record's data at 0x34, the chain record's at 0x90):
- **GP-200 bytes the glitch test found the pedal keeps, now named:** 0x34 slot (our mirror), 0x36 tempo, 0x38 volume (as ours), **0x3B pan** (signed), **0x3C Style** (a 20-entry list, as we found), **0x3E FX-loop send level, 0x40 return level, 0x42 FX-loop mode**, and **0x92-0x93 the FX loop's send and return places in the chain** (0x90 is the slot, our other mirror). VLTN reads Style, send and return as 16-bit; the pedal set their high bytes (0x3D, 0x3F, 0x41) back to 0, which fits small values either way.
- **One disagreement:** VLTN counts 0x3A as a dead byte (like 0x43, which it also lists). Our glitch test saw the pedal keep 0x3A = 1, and three factory "(Wah)" patches have 1 there. Our hardware evidence stands; meaning still unknown.
- **GP-200 CTRL (Q14 b):** VLTN keeps 11 bits of each mask (one per module) and clears bits 11-15 when it edits a mask; two of each CTRL record's bytes it treats as junk that varies. Consistent with bits 11-15 meaning nothing; not proof.
- **GP-50 EXP (Q19):** 0x2003-0x200A are on/off, the target knob's min and max, the volume pedal's position, min and max, the target module (0 = volume, 1-10 the modules in the order VOL NR PRE DST NAM AMP CAB EQ MOD DLY RVB, which isn't the storage order) and the target knob (0-7).
- **GP-50 fields (Q20):** 0x2001 patch volume 0-100 and 0x2002 tempo 40-260, as we took them; the 0x3001 on/off bits in storage order NR PRE DST AMP CAB EQ MOD DLY RVB NAM, the same order as our `GP50_MODULES`.
- **GP-50 bytes after the CTRL masks (Q22):** not a setting. Each is worked out from the patch: **6 when that switch has modules and all of them are on, else 5** (VLTN, from Suite 2.1.0). It fits the factory patches (mostly 5 5). Our converter always writes 5 5, so a patch whose CTRL modules are all on gets 5 where Suite would write 6. Whether the pedal minds is untested; a fix would be one rule and a test.
- **What this is worth:** a second, independent reading of the same bytes, by people who had the editors' code, not proof on a pedal (VLTN's own plan rates its hardware proof as weak). Where it agrees with our hardware results (Style, tempo, volume, slot mirrors, dead byte 0x43), that's two sources; where it adds names (pan, FX loop, EXP), they're strong candidates. Nothing changed in the code.
- **What it means for copying (candidates, not rules):** the GP-50 has no FX loop and, as far as we know, no pan, so a GP-200 patch that uses the loop or pan loses it unsaid. The report could say so. Q22's 5/6 could be computed. Q19 has its layout now, if carrying EXP is ever wanted.

**Q22 rule built** (developer, 2026-12-11: "Yes, compute them"): `writeGp50` (`src/core/gp50/convert.js`) writes each CTRL's state byte from the patch, `gp50CtrlState(onMask, ctrlMask)`: 6 when the CTRL has modules and all are on, else 5. Every converted GP-50 patch goes through it; the empty patch's 5 5 is what the rule gives for no CTRL, so a patch with no CTRL is byte-for-byte as before. `CONVERSION_RULES.md` 6.6; the round-trip tool's reason for a difference there now names the rule. **Test** (`tests/gp50-convert.test.js`, "GP-50 CTRL state bytes"): all on, one off, both, no CTRL with every module on, the top module bit (NAM), and through a GP-200 conversion with DST on and off; the old test's "the 2 bytes are kept" changed to 5 5. **Shown to fail:** with the bytes not written, and with "any module on" in place of "all on", the test failed both times. Suite **379 pass** (was 378). **Still to check:** the rule against the 100 patches on the developer's GP-50 (a read, no write), at the GP-50 cross-tests' step 5. Not published (the app's restore of converted patches uses it; a publish waits for the developer's OK).

**How the other projects found their facts** (developer, 2026-12-11: any insight into how, and techniques worth keeping?). From VLTN's own docs (`docs/device-expansion-plan.md` "Tooling used" and its inputs, `ARCHITECTURE.md`, `CONTRIBUTING.md`) and the sources it cites:
- **Static analysis of Valeton's own software:** the desktop GP-200 editor 1.8.0 and Valeton Suite 2.1.0, taken apart with Ghidra (a free disassembler) driven through REA (an AI-agent bridge to reverse-engineering tools), and blutter for the mobile Suite (a Flutter app, so its GP-50 facts come from the Bluetooth version). Their code comments cite the functions read (the GP-200 editor's export and import routines, by address). Also the GP-50 1.1.0 and GP-200 1.8.0 firmware images.
- **USB captures:** other people's (a GP-180 project's, Preset Forge's catalogue), and a virtual MIDI port that lets Valeton's editor talk to their simulator, to capture what the editor sends.
- **Every public project, for facts:** the 15 GitHub repositories under the "valeton" topic plus a dozen GP-200 projects; ours (`donpark2000`) is in its list of GPL sources, facts only.
- **Users with pedals:** a JR owner replayed captured frames over raw MIDI at other pacings and reported back (issue #136); logs attached to issues.
- **Simulators that fail like the pedals**, byte-exact test vectors from captures, replays of captured sessions; vendor data (effect lists, factory patches, firmware) read from the user's own installation at run time and never committed.
- **Gating:** a write path stays experimental, or works only on the simulator, until it has passed a round trip on a real unit, by model (the LT and JR read-only there).

**Ours, for comparison:** black-box from the pedal side: the CLI's protocol notes, captures of Valeton's editor (2026-11-22), Valeton's editor as an oracle (change one setting, read the difference), the glitch test (write a byte, see what the pedal keeps), the vendor's installed files for the effect map, fakes built from real replies. The two approaches answer different questions: theirs what the software does, ours what the pedal keeps; the 0x3A disagreement is one place they differ.

**Techniques worth keeping** (Claude's suggestions, nothing adopted): (1) cross-check every unknown against static analysis where another project has it, before planning a write test; (2) for Q21-style questions (does a command exist?), static analysis answers without sending unknown commands, which fits the rule against them; doing it ourselves would mean installing Ghidra and reading Valeton's binaries: the developer's decision, and a licence-terms question for Valeton's software. Proposed as item 17 for the standards skill.

**Reading Valeton's software, the developer's concern** (2026-12-11: "Its proprietary - not open source. I'm not sure if extracting knowledge and information is considered license infringement"). Claude's answer, not legal advice: facts (a file layout, a message format) aren't protected by copyright, code is; whether taking the program apart is allowed depends on the country's law and on Valeton's licence terms (a contract). **What this project has done so far:** never decompiled or disassembled Valeton's programs. It reads Valeton's installed data files (`algorithm.xml`, `description_en.xml`, Suite's `module50_data.json`) with `tools/make-effect-map.js`, keeps only facts from them in `effect-map.json` (DESIGN.md "Effect map"), records USB traffic between Valeton's editor and our own pedal, tests the pedals as black boxes, and uses facts other projects publish. Correction made today: Q21's note credited the GP-50's IR-name reads to "Valeton Suite's code"; they came from the rvalladares.com editor's page source.

## 2026-12-11: GP-50 cross-tests, step 5; the Q22 rule confirmed on the pedal

**Why:** the GP-200 cross-tests passed on 2026-12-10; this checks the same both ways on the GP-50 (our files into Valeton Suite, Suite's into our restore), so the developer's Facebook post can say it for both pedals. Plan: `GP-200-testing\2026-12-10_valeton-cross-tests\PLAN.md` steps 5-8.

**Step 5, a full read** (developer: "GP-50 is connected"; reads only): `run.js backup --from 0 --to 99`, 100 of 100 in 10.5 s, 0 retries, `gp50-before\gp50_all_2026-12-11T22-36-09.zip`. 94-99 hold the empty patch "GP-50". Our files for step 6 (`gp50-ours\`, unchanged from the backup, three CTRL byte pairs to see): `00-GreatPedal` (6 6), `03-Power Lead` (6 5), `14-70 Britain` (5 6).

**Q22 rule checked against all 100** (scratch `q22/check.mjs`, `split.mjs`, using `readGp50` and `gp50CtrlState`): **patches 0-54, Valeton's: 55 of 55 follow the rule**, every one with a CTRL, all four pairs seen (6 6 x20, 6 5 x26, 5 6 x2, 5 5 x7). Patches 55-99: 37 of 45 follow; the 8 that don't (57-63, 76) all have 5 5 where the rule gives a 6, and all hold GP-200 patches converted by our converter before today's change (GP-200 factory names, and 76 the Glasgow Kiss upload of 2026-12-08). So VLTN's rule matches Valeton's own patches without exception, and the old 5 5 was the converter's only error here. Q22 closed. The 8 patches play the same either way as far as known (the byte isn't a setting); left as they are.

**Step 6, our GP-50 files into Valeton Suite: pass** (developer, 2026-12-11: imported `gp50-ours\` 00-GreatPedal, 03-Power Lead, 14-70 Britain into 97, 98, 99, saved, closed Suite). Read `gp50-reads6\gp50_97_to_99_2026-12-11T22-44-57.zip` (reads only, 0 retries), compared with each file over all 552 bytes (scratch `q22/cmp.mjs`): **0 bytes differ, all three**, the CTRL state bytes (6 6, 6 5, 5 6) included. A GP-50 file holds no slot number, so unlike the GP-200 there are no slot mirrors to differ. **Check shown able to fail:** the same compare of 97 against the wrong file (03-Power Lead) reported 57 differing bytes. So Suite imports our GP-50 files exactly; the GP-200's missing-header bug has no GP-50 counterpart, as expected from 2026-11-22.

**Step 7, Suite's export of 97-99: identical to our files** (developer exported them to `gp50-valeton-exports\`, Suite's names `97-GreatPedal.prst` etc.): `cmp` over all 552 bytes, **0 differ** for all three (a wrong pair: 57). Unlike the GP-200's editor, Suite's export carries no per-export number, so our GP-50 files and Suite's are the same bytes.

**Step 8, Suite's files through our restore: pass.** Usage before: 5-hour 21%, weekly 15%. `run.js restore` of the three exports to 94-96, reference `gp50-before\` (3 of 3 in it): 3 written and read back identical, 2.4 s, 0 started again (log `gp50-step8\`). Read again separately (`gp50-reads8\gp50_94_to_99_2026-12-11T22-48-38.zip`): 94-99 each identical to Suite's export, all 552 bytes. Usage after: unchanged (21%, 15%): **a 3-patch write run, its reads and compares cost under 1 point** on each limit.

**GP-50 cross-tests: all pass.** Our GP-50 files import into Suite exactly, Suite's export is byte-identical to ours, and Suite's files restore exactly through our code. So the GP-200's header bug has no GP-50 counterpart; for the Facebook post: GP-50 files from our app were never affected. GP-50 now: 94-96 and 97-99 hold copies of factory 00 GreatPedal, 03 Power Lead, 14 70 Britain (were the empty "GP-50").

**Status (start here next session), 2026-12-11:** topic: VLTN, editors' facts, Q22, GP-50 cross-tests. **Done today:** VLTN Tone Studio re-checked (survey 1 had missed it; the survey now re-checks known projects, RULES.md); its code named the GP-200 bytes the pedal keeps (pan 0x3B, FX loop 0x3E/0x40/0x42, loop places 0x92-0x93) and settled Q22, now computed by the converter and confirmed on all 55 of Valeton's GP-50 patches (Q22 closed; suite 379 pass); how other projects found their facts recorded, with the developer's decision not to take Valeton's software apart ourselves (goodwill first); GP-50 cross-tests steps 5-8 all pass. **Unpublished:** the Q22 converter change (`abef8a4`); a fix, so 1.1.3 by the 1.1.1/1.1.2 precedent, with the developer's OK. **Next:** (1) publish 1.1.3 (developer's OK); (2) the PARM header fix in the CLI (`donpark2000/GP-200-Patch-Manager`, Python) and the original web app (`donpark2000/GP-200-Patch-Manager-Web`), publish with OK; (3) draft the Facebook post (journal 2026-12-10 "Impacts", plus: GP-50 files never affected); (4) older items: `2026-12-09_real-pedal-checks\PLAN.md`, Q13-Q21, Q23, Q25, monthly survey about 2027-01-09 (re-check known projects too); candidates from today: report a GP-200 patch's FX loop and pan lost on the GP-50, Q19 EXP if ever wanted; (5) purges, asking first: `2026-12-10_valeton-style-report`, `2026-12-10_valeton-cross-tests` (both now recorded here); (6) waiting on Valeton's reply about the Style crash. Suggested model: Sonnet, medium effort (planned steps; the CLI fix is a small port with tests).
**Version 1.1.3 prepared** (developer, 2026-12-11: "Yes to all (publish and clean up"): `RELEASE` 1.1.3 (a fix: the converter's GP-50 CTRL state bytes, Q22). Suite 379 pass.

**Published 1.1.3** (developer, 2026-12-11: "Yes to all (publish and clean up"): PR #11 merged (`ddd15f0`). The merge's CI run: test passed, deploy failed with "No artifacts named github-pages" 0.6 s after the upload succeeded (githubstatus.com: all operational). Claude then re-ran the failed job, which found two artifacts and failed again: **the journal already said not to** (1.1.1, "start a fresh run instead"); Claude didn't check it first. A fresh run (`gh workflow run CI --ref main`) passed, test and deploy. **Lesson, kept:** this deploy failure has now happened on three publishes in a row (1.0.4, 1.1.1, 1.1.3); when deploy says no artifact, go straight to `gh workflow run CI --ref main`. Live: page loads `v/ddd15f0/`; `version.js` RELEASE "1.1.3", BUILD "ddd15f0, 2026-12-11"; `convert.js` has `gp50CtrlState`. GitHub Release `v1.1.3` (notes say only what was shown: converted GP-50 patches match Suite's CTRL state bytes; a first line claiming patches "play the same" was taken out, as untested).

**Cleanup** (developer: "clean up"): `GP-200-testing\2026-12-10_valeton-style-report` (294 files, 3.8 MB) and `GP-200-testing\2026-12-10_valeton-cross-tests` (65 files, 1.6 MB) sent to the Recycle Bin; their results are in this journal (2026-12-10 and 2026-12-11 entries). They held the files sent to Valeton (`for-valeton\`; also in the developer's sent email) and today's full GP-50 read (`gp50-before\`); both recoverable from the Recycle Bin until it's emptied.

**Status (start here next session), 2026-12-11, end of day:** topic for next: the PARM header fix in the CLI and the original web app. **Nothing unpublished:** 1.1.3 is live, the branch matches GitHub. Pedals: GP-200 64-A "A Plate", 64-B "Style 0 hdr", 64-C "Style 19 hdr", 64-D "JImi"; GP-50 94-99 copies of factory 00, 03, 14 (Styles and all in range; Valeton's software works with both). **Why next:** Valeton's editor can't import GP-200 files saved without the "PARM" header (journal 2026-12-10); this app was fixed in 1.1.2, but the CLI and the original web app still save such files, and the developer decided on 2026-12-10 to fix them too. **Next:** (1) the header fix in `donpark2000/GP-200-Patch-Manager` (Python CLI) and `donpark2000/GP-200-Patch-Manager-Web` (the original GP-200 site, the developer's own exception to leaving it alone), with tests shown to fail, publish each with the developer's OK; (2) draft the Facebook post (journal 2026-12-10 "Impacts", plus: GP-50 files never affected, 2026-12-11); (3) older items: `GP-200-testing\2026-12-09_real-pedal-checks\PLAN.md`, Q13-Q21, Q23, Q25, monthly survey about 2027-01-09 (re-check known projects too); candidates: report a GP-200 patch's FX loop and pan lost on the GP-50, Q19 EXP if ever wanted; (4) waiting on Valeton's reply about the Style crash. Suggested model: Sonnet, medium effort; say "start".

## 2026-12-11: Real-pedal checks, steps 0-2 (GP-200); findings (developer at the pedals)

**Run:** `GP-200-testing\2026-12-09_real-pedal-checks` (live app 1.1.3, `?dev`). Step 0 backups saved (`gp200_60A_to_63D.zip` 16 patches, `gp50_80_to_99.zip` 20; no more backups needed while all pedal data is test data, developer). Step 1 (failed verify, retry, good file) passed as expected. Step 2 (GP-200 unplugged mid-restore, CLI pacing): the unplug didn't behave as planned. Files: `gp200_web_2026-12-12T01-07-57.log`, `gp200_restore_notes_from_gp200_60A_to_63D.txt`.

**Evidence (log):** 60-A to 60-C verified; the GP-200 dropped at +547.99 s during 60-D; the app switched to the GP-50 and cleared the chosen file and start slot at once (both pedals were connected; the plan hadn't allowed for that); the write did not stop: 13 more patches, each 3 read timeouts and "WRITE NOT VERIFIED" (7.7 s each), 103 s in all, the app busy throughout (no reconnect until +651 s); "unplugged" reported only at the end. The notes say "16 of 16 written" though nothing after 60-C could have been. The port came back at +566.7 s (replugged), but the write kept using its old connection. No traffic went to the GP-50 (log, and `runWrite` keeps the connection it started with, `app.js:1112`); no test covers it.

**Decided (developer, 2026-12-11: "I agree with all proposed changes"):**
1. A write stops as soon as its own pedal's connection drops (GP-200 write too), not patch by patch.
2. It reports how many were verified and which patch wasn't confirmed; the rest aren't called "written" (notes included).
3. A write on one pedal must never continue on the other: test with two fake pedals, one drops mid-write, the write stops within a patch and the other's log shows no writes; both directions; shown to fail on the current code first.
4. The chosen file and start slot are kept after a write is cut, for a retry.
Not coded yet: GP-50 step 3 first, so one write-up covers both pedals.

**Developer, 2026-12-11:** decisions 1-4 apply to both pedals alike: a write to the GP-50 with the GP-200 connected that is cut stops, never moves to the other pedal, and keeps the chosen file and start patch. Step 3 (GP-50 unplug) checks this on the real pedal.

**Real-pedal checks, steps 3-6 (2026-12-12), developer at the pedals:**
- **Step 3 (GP-50 unplug mid-restore), log `gp200_web_2026-12-12T19-00-14.log`:** the write stopped inside patch 88 (frame 29 of 29, "the connection was closed"), 8 verified, 89-99 "not reached" in the notes (true); no GP-200 traffic after the drop; the app switched to the GP-200 and cleared the file and start patch (fails decision 4); a 3.5 s gap before the result line, cause not yet known; a second Restore of the same file: all 20 verified. So the GP-50's stop and notes are right; the GP-200's aren't (above).
- **Steps 4-6 (Template on the GP-200): all as expected** (Every slot 62-A to 63-D; Empty slots only 61-C to 63-D keeping two patches; the pedal changed after the plan: nothing written).
- **Template given a zip (developer, step 7):** Template takes one .prst; a zip (even one holding a single patch) fails the patch check and greys out Write, with "x.zip is not a valid .prst file." (GP-50: "x.zip: not a GP-50 patch file."), which never mentions zips. **Decided (developer): a better message is good enough**, e.g. "That's a zip. Template needs one .prst file; unzip it and choose one." with a test. Not accepting zips.

**Step 7 (Template, one GP-200 patch, 61-D Slap Bass, to the GP-50), 2026-12-12:** it worked and the summary said "converted", but nothing before the write said the file would be converted (developer). Code: the file is converted silently on choosing (2026-12-08 decision, "Conversion flow cleaned up"); the confirmation reads only "<range>: writes N. The copy is close, not exact." plus Show changes; Template's button says "Write to N slots" (Restore's says "Restore N converted patches"). So the plan's "names the conversion" was not what was built. **Decided (developer, "Yes, all four"), both screens, both directions:** (1) the confirmation opens with a plain sentence, e.g. "This patch is from the GP-200 and will be converted for the GP-50. The copy is close, not exact."; (2) Template's button reads "Write 1 converted patch to N slots" (as Restore's does); (3) the file line keeps "converted from the <pedal>"; (4) the same wording whichever way the conversion goes. No question before converting (the 2026-12-08 decision stands).

**Fix list so far (nothing coded yet; tests shown to fail first):** (a) both pedals' writes stop when their own pedal drops, never continue on the other, notes say only what was written; (b) file and start slot kept after a cut write; (c) the zip message on Template; (d) the conversion notice above; (e) look at the 3.5 s gap after a GP-50 stop.

**Step 8 (2026-12-12): MATCH on both pedals.** After all the writes (failed verify and retry, the cut restores, Template on both, the converted Template write), GP-200 60-A to 63-D restored from the step 0 backup and backed up again: `compare-zips` 16 slots identical, 19,584 bytes. GP-50 80 to 99 likewise: 20 identical, 11,040 bytes. (A first attempt restored the GP-200 file to 61-A by mistake, so it wasn't a match; redone from 60-A. It overwrote 64-A to 64-D, the cross-test patches, test data.) **Real-pedal checks complete:** steps 1, 4, 5, 6, 7, 8 pass as expected; steps 2 and 3 found the fault list above; the folder `GP-200-testing\2026-12-09_real-pedal-checks` stays until the fixes are retested (the same unplug steps, expecting: stop at once, nothing to the other pedal, file and start slot kept).

**Status (start here next session), 2026-12-12:** topic: fixes from the real-pedal checks. **Nothing unpublished; no code changed yet.** **Why:** the checks (journal above) showed: a cut GP-200 write kept going for 103 s and reported "16 of 16 written"; on both pedals the chosen file and start slot were cleared when the active pedal switched; Template's zip message doesn't say what to do; a converted file isn't announced before the write. **Next:** (1) the fix list above, (a) to (e), tests shown to fail first, a two-fake-pedal test in both directions (one drops, the other receives nothing), then retest the unplug steps on the real pedals (2 and 3 of PLAN.md) and publish with the developer's OK (a fix: 1.1.4); (2) the same header fix in the CLI and the original web app; (3) Facebook post draft; (4) open: Q14 (look at 3-B's CTRL 3 again; two GP-50 patches with CTRL 3 and 4 to `GP-200-testing\2026-12-11_ctrl-3-4`), Q15-Q21, Q23, Q25; (5) waiting on Valeton's reply; (6) purge the checks folder after the retest, asking first.

## 2026-12-12: Real-pedal check fixes (developer: "finish all the fixes while I am away")

The fix list (a)-(e) is done on `gp50-experiments`. **Not published, not yet
tried on the real pedals.** 395 tests pass (379 before); each new one was run first on the
old code and failed there (the Template-screen texts by a missing export, the
rest by behaviour). `app.js`'s own part (the confirmation, keeping the files)
has no automated test: checked in the browser only.

**Found while fixing, worse than the list: a write could go to the other
pedal.** With both pedals connected, unplugging the GP-50 while its Restore
confirmation was open, then pressing OK, wrote the GP-50's patch data to
GP-200 slot 21-A (shown in the browser with both fake pedals, on the old
code). The other direction was stopped only by chance (slot 236 has no GP-50
label). Cause: `runWrite` picked up the pedal worked on after the dialog
closed. **In the published app (1.1.3).** Fixed three ways: the dialog is
cancelled when its pedal drops; the write is bound to the connection the
confirmation was for; each pedal refuses the other's patches.

**Causes of the listed faults:**
- (a) GP-200: `close()` ended only the request in flight; later sends went to
  the dead port and each patch waited out its read timeouts. Now a closed
  connection fails every request at once (the CLI pacing still finishes its
  current pause, up to 1 s).
- (e) The 3.5 s GP-50 gap: after the stop, the 1 s quiet wait and a read of
  the selected patch (2.5 s timeout) ran on the unplugged port. Now 46 ms in
  the browser check.

**What the app says after a cut** (Claude's wording, for the developer's
review): "Stopped after 2 of 5, all verified: the connection was closed. 60-C
wasn't confirmed; the rest were not written." Save notes lists only verified
patches as written, and the unconfirmed one under "Not confirmed (the write
stopped during it; check it on the pedal)".

**Checked in the browser** (`?dev&fake`): confirmation cancelled on unplug,
nothing written; GP-50 and GP-200 writes cut mid-way, the other pedal's
screens empty, file and start slot back on the cut pedal, retry verified;
Template cut, its file, range and mode back; the zip message; the converted
confirmation and button.

The version isn't raised: 1.1.4 with the developer's OK at publish.

**Status (start here next session), 2026-12-12, later:** topic: fixes from
the real-pedal checks. **Why:** a cut write kept going, reported too much,
lost the chosen file, and could reach the other pedal. **Next:** (1) the
developer retests at the pedals on localhost (`GP-200-testing\2026-12-09_real-pedal-checks\RETEST.md`);
(2) publish as 1.1.4 with the developer's OK; then purge that folder, asking
first; (3) the same header fix in the CLI and the original web app; (4)
Facebook post draft; (5) open: Q14, Q15-Q21, Q23, Q25; (6) waiting on
Valeton's reply.

## 2026-12-12: Retest of the fixes on the real pedals (developer)

Branch code (`d9d2132`) on localhost in Edge, both pedals, the sheet
`RETEST.md` in `GP-200-testing\2026-12-09_real-pedal-checks\`. Log:
`gp200_web_2026-12-12T23-35-18.log` there; its only ERROR lines are the
two cut writes.

- **A, GP-200 unplugged mid-restore (CLI pacing):** reported 0.73 s after
  the drop; 4 of 16 verified, 61A not confirmed. After reconnecting, the
  file and start slot were back; the retry verified 16 of 16.
- **B, GP-50 unplugged mid-restore:** reported 70 ms after the drop (3.5 s
  before the fix); 1 of 20 verified, 81 not confirmed. No GP-200 write
  followed. Retry: 20 of 20. 81 is called not confirmed although the log
  shows its first frame was refused, so nothing was sent to it: errs on
  the safe side, left as is.
- **C, unplugged with the question open:** "Restore cancelled at the
  confirmation; nothing written", 15 ms after the drop. The file and start
  slot were cleared (the developer asked whether that is meant): it is the
  change-of-pedal rule; keeping is only for a cut write. Developer: "I
  think this is OK".
- **D:** the zip message showed. The file dialog offers `.prst` only; the
  developer picked "All files" to choose the zip. The converted Template
  write was confirmed rather than cancelled (range 90-95, Empty slots
  only): GP-50 90-93 now hold "Slap Bass", all four empty before; 94 and
  95 kept. The dialog's wording is not in the log; the developer reported
  nothing wrong with it.
- **Clearing after a success** (A and B, asked by the developer): meant
  (2026-12-08, nothing left ready to repeat).

**Status (start here next session), 2026-12-12, retest done:** topic:
fixes from the real-pedal checks. **Why:** unplug faults found before
this release, one able to write one pedal's patches to the other, and
that one is in the live 1.1.3. The fixes passed on the real pedals.
**Next:** publish as 1.1.4 with the developer's OK; then ask to purge
`2026-12-09_real-pedal-checks`.

**Version 1.1.4 prepared** (developer: "Yes, publish 1.1.4", 2026-12-12):
`RELEASE` 1.1.4 (fixes from the real-pedal checks). Suite 395 pass.

**Published 1.1.4** (developer: "Yes, publish 1.1.4", 2026-12-12): PR #12
merged (`3210ff1`); the merge's CI run passed, test and deploy (no
"No artifacts" failure this time). Live: the page loads `v/3210ff1/`;
`version.js` RELEASE "1.1.4", BUILD "3210ff1, 2026-12-12". GitHub Release
`v1.1.4`.

**Status (start here next session), 2026-12-12, end of day:** topic for
next: the PARM header fix in the CLI and the original web app. **Nothing
unpublished here:** 1.1.4 is live. Pedals (test data): GP-200 60-A to 63-D
and GP-50 80-99 restored from the day's backups, except GP-50 90-93 now
"Slap Bass". **Why next:** Valeton's editor can't import GP-200 files saved
without the "PARM" header (journal 2026-12-10); this app was fixed in
1.1.2, the CLI and the original web app were not, and the developer decided
on 2026-12-10 to fix them too. **Next:** (1) that header fix in
`donpark2000/GP-200-Patch-Manager` and `donpark2000/GP-200-Patch-Manager-Web`,
with tests shown to fail, publish each with the developer's OK; (2) draft
the Facebook post (journal 2026-12-10 "Impacts"; GP-50 files never
affected); (3) older items: Q14, Q15-Q21, Q23, Q25, monthly survey about
2027-01-09; candidates: report a GP-200 patch's FX loop and pan lost on the
GP-50, Q19 EXP if ever wanted; (4) waiting on Valeton's reply about the
Style crash.
Suggested model: Sonnet, medium effort; say "start".

**Purged** (developer: "Yes, recycle it", 2026-12-12):
`GP-200-testing\2026-12-09_real-pedal-checks` (18 files: plans, specs, test
files, the day's backups, logs and notes) sent to the Recycle Bin; results
are in this journal (2026-12-11 and 2026-12-12 entries).

**For the next session** (developer, 2026-12-12: "I want to fix that Parm
bug in the older tools and re publish"): checked the same day, neither old
repo has the fix (no "PARM" in any `.py` or `.js` on either `origin/main`);
only this app got it (1.1.2). The old web repo's local checkout is on
`gp50-experiments`: start the fix from its `main`.

## 2026-12-12: The older apps brought up to date (developer: "Yes start fixes")

**Why** (developer): bring the CLI and the original web app up to date
"without leaving bugs or limitations we already know need to be fixed",
testing as much as possible without the developer's time at the pedals
("I'm feeling more confident about replicating the fixes"). They may be
retired later; for now this app hasn't been advertised and they're in use.

**What the older apps lacked** (found by diffing the GP-200 core since the
old web app's `main`, 2026-10-10, `58c0117`, and reading the release notes
1.0.1-1.1.4). Applies to both: the PARM header (1.1.2); Style 20+ written
as 0 (1.1.1). Old web app only: a cut write stops at once and reports only
what was verified, and an unplug with the confirmation open cancels it
(1.1.4; there, OK after the unplug crashed `runWrite` on a null device and
left the app busy); connected only once the pedal answers (2026-12-07);
Template's zip message (1.1.4). CLI only: an unplug made every remaining
slot retry 10 times (about 60 s a slot), or end in a traceback if the send
raised. Not ported: conversion, both pedals, LT/JR warnings (the old
port rule already takes them), the on-flag and CTRL-byte rules (converter
only). **Pan:** no fix was ever made; 0x3B was only named (VLTN, 2026-12-11),
and "pan lost on the GP-50" is a candidate report line for conversion,
which the older apps don't have.

**CLI** (`donpark2000/GP-200-Patch-Manager`, branch `backport-fixes`,
`c5d17cc`, pushed, not merged): `build_prst_from_dump` puts the header
back; `upload` and `apply-template` reset Style 20+ and say so; they stop
when the pedal's ports leave the system's port list (checked after a send
that raises or a read-back with no answer; a pedal still listed is retried
as before). `PROTOCOL.md` / `PROTOCOL_NOTES.md`: 0x28-0x2D is the PARM
header, not a "stamp" (and the notes' "export leaves the skeleton's bytes"
was wrong); 0x3C is Style. New `tests/test_backported_fixes.py`, 30
checks, run on the old code first: 11 failed and the unplug case ended in
the traceback. Suite 28/28 files pass.
- **On the real GP-200, read-only:** `gp200.py export --start 60-A --end
  64-D` and this app's `gp200-backup` of the same slots
  (`GP-200-testing\2026-12-12_older-apps`): `compare-zips` MATCH, and every
  one of the 20 files byte-identical, names included, all with the header.
  So the CLI now saves exactly what this app saves, which Valeton's editor
  imports (2026-12-10).
- **Not tried on the pedal:** that Windows drops an unplugged pedal from
  mido's port list during a run (the fake says so; the real one needs an
  unplug).

**Original web app** (`donpark2000/GP-200-Patch-Manager-Web`, branch
`backport-fixes` from `main`, `c3f8250`, pushed, not merged; its local
checkout is now on that branch): `prst.js` taken whole (now byte-identical
to ours), `device.js` and `upload.js` the same changes less the LT/JR
helper, the raw read and the converter's fields; `template.js` the Style
reset and the zip message (said by `planTemplate` itself, so `app.js` shows
it unchanged); `screens.js` `writeResultText`; `app.js`: a write bound to
the pedal its confirmation was for, the confirmation cancelled by an
unplug, the cut result on the welcome panel, `connectAnswering`. Its
DESIGN.md and journal have a short section each. New
`tests/backported-fixes.test.js`, 15; its suite 180 pass (165 before).
- **Shown to fail:** each fix taken out alone, its tests failed. The cut
  write has three layers (a closed connection refuses sends; `close()`
  fails the request in flight; `writeSlots` checks between patches), any
  one of which stops it, so none failed alone; all three out, the unplug
  tests timed out at 5 s (a first try without a time cap hung over 8
  minutes on the 1-minute fake timeouts, and was stopped).
- **In the browser** (`.claude/launch.json` "old-web-app", port 8002,
  `?dev&fake`; `fakeUnplug()` added for it): the Style note shows on Restore
  before writing; unplugged with the confirmation open: closed, "Restore
  cancelled at the confirmation; nothing written", 0 writes; unplugged in
  the third of five (CLI pacing): stopped 1.06 s later, the welcome panel
  says "Stopped after 2 of 5, all verified: the connection was closed. 60-C
  wasn't confirmed; the rest were not written. The pedal was unplugged
  during the write, ...", file and start slot kept, the retry verified 5 of
  5; Template given a zip shows the message by the greyed button; no
  console errors. An unplug during the list read on connect says "Couldn't
  connect: the connection was closed" (seen by accident; reasonable).
- **Not tried on the real pedals:** an unplug in either older app (the fakes
  above; the same fix passed on the real pedals in this app, 2026-12-12).

**Status (start here next session), 2026-12-12, older apps:** topic: the
older apps brought up to date. **Why:** they lacked the fixes this app got
from the real-pedal tests (header, Style, cut write and more, above); the
developer wants no known bugs left in them while they're in use. **Done,
not published:** both branches `backport-fixes`, pushed, suites pass, CLI's
export checked on the real GP-200. **Next:** (1) publish both with the
developer's OK: each a PR to `main` (the CLI's CI then builds its
executables; the web app's deploys its site), then check CI and the live
site; (2) optional, the developer's call: an unplug test of either older app
at the pedal; a CLI `upload` on the real GP-200 (a write outside
`gp200-restore`, so it needs the developer's OK); (3) purge
`GP-200-testing\2026-12-12_older-apps` once recorded (asking first); (4)
the Facebook post draft; (5) the older open items (Q14-Q25, survey about
2027-01-09, Valeton's reply).

**Published both** (developer: "Yes, publish both", 2026-12-12):
- **CLI:** PR #1 merged (`3286767`); the PR's checks (suite on Ubuntu, macOS,
  Windows) and the merge's run passed: suite, the three executables, and
  the rolling "latest" release, whose three files were replaced at 01:06
  UTC from that run. Side note, not from today: the release's `latest` tag
  still points at `56f1734` (September; the publish step replaces the files
  but doesn't move an existing tag), so only its "Source code" downloads are
  old.
- **Original web app:** PR #12 merged (`8502468`); test and deploy passed.
  Live: the page loads `v/8502468/`, `version.js` "8502468 (2026-12-13)"
  (UTC), and the live `prst.js`, `template.js`, `device.js` and `app.js` have
  the fixes.
- Both local checkouts are back on `main`, up to date.

**Purged** (developer: "Yes - recycle it", 2026-12-12):
`GP-200-testing\2026-12-12_older-apps` (3 files: the two read-only exports
and the backup log) sent to the Recycle Bin; results are above.

## 2026-12-12: The older repos marked superseded; docs in step with the code (developer)

**Developer, 2026-12-12:** "The docs should be in sync with the code";
and each older repo gets a section saying no further development or bug
fixing is planned, superseded by this project; "The old stuff is there and
anyone can use it if they want and even log bug reports or requests".
Recorded in RULES.md (section 7) and CLAUDE.md.
- **Both older READMEs:** a "No further development" section near the
  top, linking this repo and its site, saying they stay usable and open to
  issues. CLI README also: Status says exports before 2026-12-12 lack the
  header (upload and export again to fix one); Roadmap and Contributing
  point to the new section (the old "actively evolving" line and roadmap
  items removed; the macOS build still noted as never tried on a Mac).
- **CLI `PROTOCOL_NOTES.md`:** a correction where a 2026-09-27 finding
  called 0x28-0x2D "the Valeton-only stamp", one of the "unavoidable"
  differences from Valeton's exports. That was the missing header, seen
  and set aside in September; a lesson already in the standards skill
  ("Build fakes from the real thing") and, here, a case of "check whether
  it matters" answered too early, without trying an import.
- **Original web app DESIGN.md:** "Lost connection" says a cut write stops
  at once and an open confirmation is cancelled.
- **This repo:** DESIGN.md "Parity with the CLI": the PARM header is no
  longer an exception (the CLI writes it since today); README: the
  earlier app has no further development planned.
- Searched all three repos' docs and pages for the fixed behaviour
  (header, stamp, Style, unplug, zip, retries): nothing else out of step.
  The older app's Help says nothing on these, and this app's Help leaves
  them out too (decided 2026-12-10: no Help note).
- **Published:** CLI PR #2 (`519391d`) and web app PR #13 (`d8ef8eb`),
  merged after their checks passed; both READMEs on GitHub show "No further
  development". This repo's README and DESIGN.md changes are on
  `gp50-experiments` and reach `main` with this app's next publish. Not
  changed: the old site's own pages (Home, Help) say nothing about being
  superseded, and the repos' GitHub descriptions are as they were.
- **The old site's Home says so too** (developer: "Yes, add it",
  2026-12-12): its first line, "No longer developed: use the GP-200 & GP-50
  Patch Manager, which does all this for the GP-200 and the GP-50.", with
  the link (new tab). A site test checks it (failed without the line); its
  suite 181 pass; seen in the browser at the top of Home; DESIGN.md notes
  it. PR #14 merged (`516aacc`), check and deploy passed; live page loads
  `v/516aacc/` and has the line. The repos' GitHub descriptions are
  unchanged.

## 2026-12-12: No bug post; what's left (developer)

- **No Facebook post about the PARM header** (developer, 2026-12-12):
  "being quiet is OK. If anyone logs a ticket I can respond"; no reports in
  the weeks since; "software projects do not discuss every bug in detail in
  public. They fix them in new releases, and deal with user questions as
  they come in. Advertising every bug fix would be intimidating, not useful
  to a lot of users, and foster undue concerns." Replaces the 2026-12-10
  plan for a post on impacts and mitigations; the release notes (1.1.2) and
  this journal carry the detail.
- **Survey and Valeton's reply** stay in the status entries for the record,
  but aren't repeated to the developer: the survey is raised when due
  (about 2027-01-09), and the developer shares Valeton's reply if one comes.
- **The CLI's "latest" release, in sync** (developer: "If we updated the
  CLI tool and released it, I expect everything to be in sync"): its tag
  and date had stayed at September 2026 while the executables were replaced
  on every push (the release step creates a tag once and only edits an
  existing release). CI now moves the tag to the commit and remakes the
  release on each publish (CLI PR #3).
- **Published** (developer allowed the merge): CLI PR #3 merged
  (`cfe99cf`); the main run passed; the "latest" release now points at
  `cfe99cf`, published 2026-12-13 02:37 UTC, with all three executables.
  Download counts restarted from zero (release remade).

## 2026-12-12: Open questions trimmed; Q19 wanted (developer)

- **Closed without a change:** Q15, Q16, Q17, Q18, Q23 (conversions are a
  starting point; reopen on a user's report). **Q25 done** (the developer
  reviewed the table-format reports: "fine"). **Q21** stays open but isn't
  raised again. Moved to Resolved with the developer's words.
- **Q19 wanted** (developer, 2026-12-12): keep what can go to an external
  expression pedal or external footswitches on the GP-50's jack (either one
  at a time, the pedal's own setting; a patch can hold both). What is known:
  - GP-200: 9 EXP records at 0x3B8 (ids 00-02, 10-12, 20-22: module,
    control and two floats each); every patch seen has EXP 1 on the volume
    module and EXP 2 on the wah, the built-in pedal's two modes. CTRL 3-8
    masks at 0x460 (layout confirmed 2026-11-24).
  - GP-50: EXP fields 0x2003-0x200A from VLTN only (on/off, the knob's
    min/max, the volume position and its min/max, one target module and
    knob); not yet confirmed on the pedal. Whether a patch holds CTRL 3
    and 4 at all: unknown (Q14 b).
  - **A choice for the developer:** a GP-200 patch's pedal drives two things
    (volume, and the wah by toe switch), the GP-50's one target. Which to
    carry, and whether a wah on the pedal then stays on (today it's
    switched off so it doesn't sit at one setting).
  - **Needed from the pedals** (one session, reads only on my side): two
    GP-50 patches made in Valeton Suite, CTRL 3 and 4 on different modules
    (the Q14 b test), and one with an EXP target and min/max changed; Q14 (a),
    a second look at GP-200 3-B's CTRL 3; Q20's loudness can ride along.
- **Published** (developer: "Yes, publish", 2026-12-12): PR #13, docs only
  (README, DESIGN, RULES, CLAUDE.md, journal); suite 395 pass; check and
  deploy passed; `main` at `d766877`. GitHub's README says the earlier app
  has no further development planned; the live site loads `v/d766877/`
  (the same app, 1.1.4, restamped).

## 2026-12-13: Project folders moved to Documents\SW-Projects (developer)

Folders moved (developer, 2026-12-13): the software projects now live under `C:\Users\dpark\Documents\SW-Projects\`: the three GP-200 repos and `GP-200-testing` in `Valeton-Pedal-Support\`, `Web-Games`, `Web-Games-testing` and `ai-dev-practices` directly under it. `Documents\GP-200` (backups, patches, reference) stays where it is. Paths in older entries are as they were then; CLAUDE.md has the current ones. Moved by `Documents\SW-Projects\move-projects.ps1` (run with the Claude app closed), which also copied Claude's memory for each project to its new folder's name. Nothing else names the old paths: git, GitHub, the live sites and
`.claude/launch.json` (relative paths, the two repos stay side by side)
are unaffected; CLAUDE.md in this repo, the original web app and Web-Games,
and the memory files, were updated before the move. The move script was
dry-run first (7 folders, 3 memory copies). **First thing in the next
session:** check the memory loaded, `git status` in each repo, and every
repo's test suite from the new place.
- **Working from the laptop too: put off** (developer, 2026-12-13: "Not
  now"). Advised: repos not in OneDrive (OneDrive syncs `.git` file by
  file; half-synced or doubly edited repos corrupt); code moves by GitHub
  (push here, pull there), the repos cloned to the same path on the laptop.
  Not carried by git: Claude's memory per project (option: the real folders
  in OneDrive, a junction from `.claude` on each computer, one computer at
  a time), the standards skill (copy from `ai-dev-practices`), each repo's
  `.claude/settings.local.json`, the tools (Node, Python with the MIDI
  packages, git, `gh` signed in). Pedal work stays on the computer the
  pedals are plugged into. The move script is unchanged (local only).
  Original web app PR #15 (CLAUDE.md paths) is open, not merged.

**Checked after the move** (2026-12-13, next session): memory loaded from
the new folder's name; all three repos clean and in step with GitHub (this
one on `gp50-experiments`, the CLI on `main`, the original web app on
`folders-moved` for its open PR #15, checks passed); suites from the new
place: this app 395 pass, the original web app 181 pass, the CLI 28/28
files pass with `py -3.12 run_tests.py`. Plain `python` is 3.14 without
mido and fails every CLI test file at import; that is the machine's default
Python, not the move (the CLI README already says to use 3.12). Each suite
left its repo unchanged. Web-Games is checked in its own sessions.

## 2026-12-13: GP-50 has only CTRL 1 and 2 (developer, from the manual)

**Developer, 2026-12-13:** re-reading the GP-50 manual, an external dual
footswitch doesn't act as CTRL 3 and 4; "I think the GP-50 only has 2 CTRL
switches". Claude hasn't seen the manual (no copy in `Documents\GP-200`).
This matches DESIGN.md and the converter as they are (GP-200 CTRL 3-8
reported, none from the GP-50), so no code changes.
- **Q14 (b) closed:** no test patches for CTRL 3/4. The 2026-12-10 and
  2026-12-12 notes that the GP-50 takes up to 4 CTRLs were the assumption
  now corrected. Q14 (a), a second look at GP-200 3-B's CTRL 3, is still
  open and concerns the GP-200 only.
- **Q19 is now EXP only:** CTRL switches to external footswitches have
  nothing more to carry. Still needed: one GP-50 patch made in Valeton Suite
  with an EXP target and min/max changed.

**Checked against the factory patches** (developer: "verify none of the
GP-50 factory patches have anything but CTRL 1 or 2"; factory reset done
first; `GP-200-testing\2026-12-13_gp50-factory-ctrl`, runner `backup` 0-99,
read only, PASSED, 0 retries).
- A patch's CTRL record is a fixed 10 bytes: two module masks and a state
  byte each. No room in it for a CTRL 3 or 4.
- 0-54: only CTRL 1 and 2 (at most 2 modules each; CTRL 2 empty in 20); no
  mask bit beyond the 10 modules; all 110 state bytes follow the Q22 rule.
- Across 0-54 the only byte that differs outside the known values (name,
  volume, tempo, on/off, order, codes, settings, CTRL record) is byte 20 of
  the header (50 values in 55 patches; probably a checksum, not checked).
  So nowhere in these files could hold a further switch setting. The EXP
  fields are the same in all of them, so Q19 still needs its patch.
- 55-99 also differ only there, but still hold copies we wrote (55 is
  "It'sGP-200"), so the reset didn't replace them; 9 state-rule breaks
  there, expected from copies written before the converter computed the
  state bytes. Not factory evidence.

**Q19, first EXP patch** (developer: "I saved patch 56 leaving exp set to
vol with range between 20 and 50"; read with the runner, compared with the
read a few minutes before). Only three bytes changed: the header byte 20
(checksum-like), **2007: 0 -> 20** and **2008: 100 -> 50**. So 2007 and 2008
are the EXP volume min and max, confirmed on the pedal, as VLTN's layout
says. 2003-2006, 2009 and 200A unchanged (2004 = 0, 2005 = 100, the rest
0): the target module and knob are still unconfirmed; they need a patch with
EXP on a module's knob.

**Q19, second EXP patch** (developer: "Saved patch 57", EXP moved from
volume to an effect's knob, range 30-70 asked for; compared as before).
Changed: **2004: 0 -> 30** and **2005: 100 -> 70** (the knob's min and max,
confirmed), **2009: 0 -> 3** (the target module; 3 is AMP in module order,
not yet confirmed), the header byte 20, and DST Fuzz's first setting (5 ->
100). 200A stays 0 (perhaps the knob's number), 2003 stays 0, volume min/max
stay 0/100. Waiting on which effect and knob the developer picked.
**Developer:** patch 57's target was DST (Face Fuzz, its Fuzz knob). So
2009 = 3 is DST: apparently the module's number in module order counted
from 1 (NR 1, PRE 2, DST 3), 0 when the target is volume; 200A = 0 the
first knob. Both readings rest on this one patch; a target in a later
module and not on its first knob would settle them. Fuzz 5 -> 100: the
developer's guess is that the pedal assumes a position with no expression
pedal plugged in (not checked; 100 is outside the 30-70 range).
**Q19, third EXP patch** (patch 58, developer: "Delay, Feedback, range 40 to
50"). **2004 = 40, 2005 = 50** (range), **2009 = 9, 200A = 2** (Feedback is
the Delay's setting number 2 in the effect map, so 200A is the setting's
number). The stored Feedback went 15 -> 100, as Fuzz did on 57. But 2009 is
not the module's number plus 1 (that gives 8 for delay): with 3 for DST it
fits either the 1-based **place in the chain** (order 0,1,2,9,3,...: DST
3rd, DLY 9th) or a fixed list with one more entry between DST and DLY (NAM
in its usual place). A patch with the chain reordered would tell them apart.
**Q19, fourth EXP patch: the target's numbering** (patch 59; the developer
found DST, NAM, AMP, CAB and EQ fixed in place, per the manual: only NR,
PRE, MOD, DLY, RVB move). NR moved to the end of the chain (order
1,2,9,3,4,5,6,7,8,0), EXP on delay Feedback: **2009 = 9, 200A = 2**, as on
58, though the delay is now 8th. So **2009 is a fixed list, not the chain
place**: the manual's order NR 1, PRE 2, DST 3, N->S (NAM) 4, AMP 5, CAB 6,
EQ 7, MOD 8, DLY 9, RVB 10, with 0 = volume. DST (3) and DLY (9) seen on
the pedal; the other numbers follow from that order. 200A = the setting's
number as in the effect map. 2003 stayed 0 throughout (meaning still
unknown).
**Decided: option A** (developer, 2026-12-13). A GP-50 patch's pedal has one
target: from a GP-200 patch, **the wah if the patch has it switched on,
otherwise the volume**. The wah stays switched off on the GP-50 (today's
rule, restated with the question: without a pedal plugged in the target may
sit at 100). Not built yet.

**Status (start here next session), 2026-12-13:** topic for next: build Q19,
carry the expression pedal between the pedals (developer: "In a fresh
session"). **Why:** wanted 2026-12-12, so settings for an external
expression pedal on the GP-50's jack survive a copy. **Nothing unpublished
in code;** 1.1.4 is live; today's commits are journal only, on
`gp50-experiments`, not on `main`.
**Known** (entries above, patches 56-59 read from the pedal): GP-50 EXP
fields 2004/2005 = target knob min/max, 2007/2008 = volume min/max, 2009 =
target (0 volume; 1-10 = NR, PRE, DST, NAM, AMP, CAB, EQ, MOD, DLY, RVB),
200A = the knob's number as in the effect map; 2003 and 2006 stayed 0 (2006
is "volume position" by VLTN, unconfirmed). GP-200: EXP records at 0x3B8
(two floats; in the two patches looked at, 100 then 0, so max first;
check). CTRL: the GP-50 has 1 and 2 only.
**Decided:** option A: the wah if the GP-200 patch has it switched on,
otherwise the volume; the wah stays switched off on the GP-50. In the
2026-09-30 backup 7 of 194 named patches have the wah on.
**Next:** (1) design and build the carry in both directions, report lines
and tests both ways (GP-50 to GP-200: decide what 0 / a knob target maps
to; ask if not obvious); update DESIGN.md "Converter rules" ("Expression
pedal: off on the GP-50" changes) and `gp50/CONVERSION_RULES.md`; publish
with the developer's OK (a new feature). (2) Open: PR #15 on the original
web app (CLAUDE.md paths), not merged; Q14 (a) 3-B's CTRL 3; Q20; monthly
survey about 2027-01-09. (3) Keep
`GP-200-testing\2026-12-13_gp50-factory-ctrl` (factory GP-50 patches and
56-59 with EXP) until Q19 is built, then ask to purge. On the GP-50 now:
56-59 hold the EXP test edits; 55-99 otherwise old copies of ours.
Suggested model: Sonnet, high effort.

## 2026-12-13: Q19 built, the expression pedal carried both ways

Built in `src/core/gp50/convert.js`; rules in DESIGN.md "Converter rules" and
`gp50/CONVERSION_RULES.md` 5. Not published.

**GP-200 EXP values are max, then min** (2026-09-30 backup): 100, 0 in every
default record; 22-B's Super OD Gain 50, 32. Three Hammy patches hold 0, 40 (a
reversed pedal). Not checked on the pedal.

**Found while building:** in all 7 wah-on patches of the backup an off PRE
effect (COMP, AC Boost, 14 Boost, Hold) took the GP-50's one PRE module, so
"the wah if on" would have carried nothing. A switched-on wah that the pedal
will work now beats an off effect. 2-B, 4-A, 6-D, 29-C keep their wah; 15-A
doesn't (Timmy OD is on); 34-C and 49-C don't (Hammy's pedal knob has no
counterpart after its rule), and get the volume.

**Claude's calls, for the developer's review:** that priority; GP-50 knob to
GP-200 EXP 1 (a wah to EXP 2); the first knob when the GP-200 pedal works no
volume; 0-100 knobs only; the wah's CTRL still dropped; the Help line.

**Tests:** 401 pass (6 new, both directions, refusals). Two older tests
changed for the new priority. **Round trips, old code vs new, same backups:**
GP-200 256 patches: 0 unexplained both; second trip settles 256 -> **252**
(2-B, 4-A, 6-D, 29-C: the copy's wah is off, so on the second trip the off
PRE effect takes the module back). GP-50 100 factory patches: the same before
and after. Nothing tried on a pedal yet.

**Status (start here next session), 2026-12-13:** Q19 built on
`gp50-experiments`, waiting for the developer's review of the calls above,
then a check on the pedals (a converted wah patch on the GP-50) and publishing
as 1.2.0 with their OK. Then ask to purge
`GP-200-testing\2026-12-13_gp50-factory-ctrl`.

## 2026-12-13: GP-200 pedal Modes A and B (developer); copy rules under discussion

**Developer:** the GP-200's pedal has a switch under it; pressing hard changes
between Mode A and Mode B, two separate settings. A patch sets what each does
(up to 3 parameters) and which mode it starts in; usual: A volume, B wah,
start A. **So the "EXP 2" in the entry above, the rules and a report line is
Mode B** (ids 10-12); ids 20-22, unused in all 256 patches, are not known
(perhaps an external pedal).

**Developer's proposed rules (not yet agreed or built):** GP-50 to GP-200:
volume to Mode A, B left as the default wah; anything else to Mode B, A left
as volume. GP-200 to GP-50: Mode B's first parameter if B is assigned, else
A's; volume keeps its state, anything else starts off.

**Measured (2026-09-30 backup, 256 patches):** Mode B is assigned in all 256;
250 hold the default (wah Position), 6 something else (7-D, 8-C, 14-C, 14-D,
22-B, 29-C). **Byte 0x3A is 1 in exactly 6 patches, all with the wah stored
on** (2-B, 4-A, 6-D, 15-A, 34-C, 49-C): probably the starting mode (1 = B);
not confirmed on the pedal.

## 2026-12-13: Q19 rebuilt with the Mode A/B rules (developer: "Yes, both")

**Agreed changes to the proposal above:** an untouched default Mode B doesn't
count as assigned; only a wah or pitch effect is forced off. **Confirmed on the
pedal (developer):** 4-A starts in Mode B, so byte 0x3A = starting mode (1 = B).
This replaces the rules of the first build entry above.

**Claude's calls:** fall back to Mode A when Mode B has nothing copyable; the
first *copyable* setting; pitch = Pitch, P-Bend, Harmonizer (not OCTA or
Detune); 0-100 knobs only.

**Tests:** 403 pass. Three deliberate breakages of the converter (untouched
Mode B counted; no module claim; pitch not forced off) each failed tests.
**Backup 2026-09-30, pedal gets:** volume 248; wah 3 (2-B, 4-A, 6-D); reverb
Decay 2 (7-D, 14-C); V-Roto Depth 1 (14-D); 8-C wah Range; 29-C 14 Boost Gain.
Round trips: GP-200 0 unexplained, 253 of 256 settle (2-B, 4-A, 6-D: the copy
starts in Mode A, so the off wah loses the PRE on a second trip); GP-50 100 of
100.

**Not known:** what the GP-50 plays on an assigned setting with no pedal
plugged in (saved patches showed 100).

**Status (start here next session), 2026-12-13:** Q19 rebuilt on
`gp50-experiments`, not published. Next: the developer listens to a GP-50 patch
with the pedal on delay Feedback and nothing plugged in (Claude writes it);
then publish as 1.2.0 with their OK; then ask to purge
`GP-200-testing\2026-12-13_gp50-factory-ctrl`.

## 2026-12-13: The GP-50 drops pedal settings when a patch is written (hardware)

**Found** writing a test patch to the GP-50 (firmware 1.1.0) with the runner
(`GP-200-testing\2026-12-13_expression-pedal`): every write was acknowledged and
the name and the rest were stored, but **all eight pedal records 2003-200A came
back at their defaults** (0, 0, 100, 0, 0, 100, 0, 0), whatever was sent. Three
writes: slot 60 (target 9 knob 2; then all eight non-default) and slot 58 (which
held target 9 knob 2, range 40-50, saved on the pedal: **reset to defaults**, not
kept). The runner sends the whole file, so the pedal drops them. Reading is
fine: settings saved on the pedal read back (56-59 earlier).

**What it breaks**
- **Published 1.1.4:** a GP-50 restore of a patch with any pedal setting loses
  it, and the read-back compare (`src/core/gp50/restore.js`) stops the run at
  that patch. Factory patches all hold the defaults, so never seen.
- **Unpublished Q19 build:** GP-200 to GP-50 puts pedal settings in the file
  that never reach the pedal, and a restore stops on them. **Do not publish as
  is.** GP-50 to GP-200 is unaffected (built from a read or a file).

**Not tried:** whether Valeton Suite's import of a .prst keeps them.

**Write cost:** 5-hour limit 27% -> 29% over the three writes and the turns
reading them; weekly unchanged at 28%. Slot 60 now holds a probe patch; slot
58's pedal test edit is reset (its file is in the factory-ctrl folder).

**Status (start here next session), 2026-12-13:** Q19 built with the agreed
Mode A/B rules on `gp50-experiments`, not published. Next: (1) developer imports
`PedalTest.prst` into a GP-50 patch with Valeton Suite, Claude reads it back;
(2) then decide: if Suite can't either, GP-200 to GP-50 leaves the pedal at
default and the report says what to set by hand; (3) fix the GP-50 restore
(don't stop on the pedal records; say they aren't restored) as a 1.1.5 fix, with
the developer's OK. The "no pedal plugged in" listening test is moot while we
can't write pedal settings. Purge of the factory-ctrl folder still waits.

**Next test (developer's idea, 2026-12-13; replaces the PedalTest.prst import
above):** export GP-50 patch 57 (pedal on Face Fuzz's Fuzz, 30-70) with Valeton
Suite, import the file into patch 62, and read 62 back. Lost there too: a bug
to report to Valeton (developer). Kept: our write method is incomplete, not a
pedal bug. All 100 patches in the 2026-12-13 factory-reset backup hold the
pedal defaults (volume 0-100).

## 2026-12-13: Valeton Suite loses the pedal setting too (hardware)

**Tested (developer exports and imports, Claude reads):** GP-50 firmware 1.1.0,
Valeton Suite 2.1.0. The exported file of patch 57 holds the pedal setting
(DST knob 0, 30-70) and is byte for byte patch 57 as read from the pedal. After
Suite imported it into patch 62, 62 has the same name and effects but the
default pedal setting (bytes 0x6b, 0x73, 0x8a, and the checksum). **So it isn't
our write method alone: Valeton's own export and import loses it.** Whether
Suite never sends it or the pedal drops it can't be told from here. Report for
Valeton drafted
(`2026-12-13_expression-pedal\Valeton-report-GP-50-pedal-import.md`) for the
developer to send.

**Status (start here next session), 2026-12-13:** Q19 built (Mode A/B rules) on
`gp50-experiments`, not published. **Proposed, awaiting the developer's yes:**
keep the pedal settings in GP-50 files; the GP-50 write doesn't stop on the
pedal records but says which patches need the pedal set by hand, and to what.
That fixes the published restore stopping (1.1.4) and works unchanged if
Valeton fixes it. GP-50 to GP-200 is unaffected. Purge of the factory-ctrl
folder still waits.

## 2026-12-13: GP-50 writes finish over dropped pedal settings (developer: "Yes, build it")

`withoutPedalSettings` (protocol.js); `restore.js` verify accepts exactly that
difference; results carry `pedalByHand` to the result line and notes; the fake
GP-50 now drops the settings like the real one. 405 tests pass; disabling the
acceptance fails one.

**Hardware check not finished:** with **Valeton Suite running**, the read-back
right after a write failed twice ("a frame says 29 in all, earlier ones 106":
Suite apparently asks for the name list when the pedal reports a change, and
the replies reach us). The writes themselves were acknowledged. This can also
stop a restore in the web app while Suite is open (not tried there).

**Status (start here next session), 2026-12-13:** all on `gp50-experiments`,
not published (would be 1.2.0, pedal carry plus this fix). Next: (1) developer
closes Valeton Suite; write `PedalTest.prst` to GP-50 patch 60 with the runner
(session folder `2026-12-13_expression-pedal`), expect PASSED with the pedal
warning; (2) publish with the developer's OK; (3) consider a Help line or fix
for Suite being open during a GP-50 restore; (4) developer sends the Valeton
report; (5) purge factory-ctrl folder (ask first).

## 2026-12-13: hardware check of the write passed, with Valeton Suite closed

Suite closed (developer): `PedalTest.prst` to GP-50 patch 60 with the runner
**PASSED**: 1 of 1 written, the pedal warning, selected patch unchanged. The
same write failed twice with Suite open, so Suite was the cause (its requests
evidently put other replies among ours). Run cost, the two failed ones included:
5-hour 2% to 4%, weekly 29% unchanged.

**Status (start here next session), 2026-12-13:** all on `gp50-experiments`,
not published. The entry above's step (1) is done. Before publishing, proposed:
a check on the GP-200 of a converted patch's expression settings, since the
range order (max first) is inferred from data and was never seen on the pedal.
Then publish with the developer's OK. Later: whether to handle or mention Suite
being open during a restore (not tried in the web app); developer sends the
Valeton report; purge the factory-ctrl folder (ask first).

## 2026-12-13: GP-200 pedal range check, patch written (developer: "Yes, write it")

`56-50s Plexi` (GP-50 volume pedal 20-50) converted with `gp50ToGp200`, written
with the runner to GP-200 64-A as "Vol20-50": verified; read back with Mode A =
VOL 50/20 (max first), Mode B = WAH 100/0, starts in A. 64-A's earlier patch is
in `2026-12-13_gp200-pedal-range\before`. Cost: under 1 point of the 5-hour
limit (5%, weekly 29%).

**Status (start here next session), 2026-12-13:** waiting for the developer to
look at 64-A's Mode A on the pedal: Min 20, Max 50 confirms the order; reversed
means swap it in `gp50ToGp200` and `gp200ToGp50`. Then publish with the
developer's OK (`gp50-experiments`). Later items as in the entry above, plus
purge of `2026-12-13_gp200-pedal-range` once recorded.

## 2026-12-13: GP-200 pedal range order confirmed (developer, on the pedal)

64-A's Mode A shows **Min 20, Max 50** for the written 50/20, so the GP-200
record is max first, then min, as the converter assumes. No change.

**Status (start here next session), 2026-12-13:** Q19 and the GP-50
pedal-setting fix are on `gp50-experiments`, checked on both pedals, **not
published: waiting for the developer's OK**. Later: Valeton Suite open during a
GP-50 restore (app not tried); developer sends the Valeton report; purge
`2026-12-13_gp200-pedal-range` and `2026-12-13_gp50-factory-ctrl` (ask first).

**Help corrected before publishing (2026-12-13):** Quick start said Valeton's
editor or another tool can stay open. For Valeton Suite with a GP-50 that isn't
so (two runner writes stopped with it open, one passed with it closed), so Help
now says to close it before writing to a GP-50. Not tried in the web app itself;
the wording says "can". The GP-200 sentence is unchanged.

## 2026-12-13: published 1.2.0

**Published 1.2.0** (developer: "Yes, publish 1.2.0"): PR #14 merged
(`a8a6b7f`); CI's test and deploy passed on the first try. Live: the page loads
`v/a8a6b7f/`, `version.js` RELEASE "1.2.0", BUILD "a8a6b7f, 2026-12-13", Help
has the Valeton Suite line. GitHub Release `v1.2.0`. Holds Q19 (the expression
pedal) and the GP-50 write no longer stopping over pedal settings.

**Status (start here next session), 2026-12-13, after publishing:** nothing
unpublished but this entry. **Open:** (1) developer sends the Valeton report
(`2026-12-13_expression-pedal`: the .md and `57-Clean FUZZ.prst`); keep that
folder until sent; (2) the web app's new pedal messages were never seen on a
real pedal; (3) purge `2026-12-13_gp200-pedal-range` and
`2026-12-13_gp50-factory-ctrl` (results recorded; ask first); (4) older items:
PR #15 on the original web app (not merged), Q14(a), Q20, monthly survey about
2027-01-09.

## 2026-12-13: why Valeton Suite stopped the GP-50 writes (from the logs)

Developer asked why Suite gets in the way when the GP-200's editor never has.
From `2026-12-13_expression-pedal\now2` (Suite open) and `now4` (closed):

- With Suite open, 8 ms after the write's last acknowledgement a **106-frame
  name-list reply** (`12 40`) arrives that we never asked for; with Suite closed,
  nothing. So Suite asks for the names when the pedal reports a change. Replies
  go to every program with the port open: a MIDI reply isn't addressed.
- We asked for slot 60 while that list was still streaming. **Our reader is at
  fault for the stop:** it checks the kind of a reply only on frame 0, so the
  tail of Suite's list (continuation frames) went into our reply, and our own
  frame 0 then failed on the total (29 against 106). The pedal had answered us
  correctly (29 frames from 1.584 s).
- **Fix, not done:** `gp50/device.js` should ignore continuation frames until its
  own frame 0, and frames with another total. **Still to test with Suite open:**
  a several-patch restore, since a request of Suite's landing during the next
  write may make the pedal drop it (the writer retries). Then revisit the Help
  line.
- **GP-200:** restores with its editor open have never failed; evidently it asks
  for nothing on its own when we write (not established why). Our GP-200 reader
  also doesn't check which patch a dump is for (`device.js` `_onMessage`), so it
  relies on that.

**Purged (developer: "Yes - recycle both"):** `2026-12-13_gp200-pedal-range` and
`2026-12-13_gp50-factory-ctrl`, to the Recycle Bin.

## 2026-12-13: GP-50 reader ignores other programs' replies (developer: "Yes - fix it")

`device.js`: a later frame counts only after our reply's frame 0 and with its
total. `writer.js`: only a one-frame message is an acknowledgement (a later
frame of a longer reply can start with 0x14). Two tests, each shown to fail with
its fix removed; suite 407 pass. On the branch, not published.

**The phone app isn't the source** (developer: the GP-50's Bluetooth link to
the phone app was connected all along): the write that passed, with Suite
closed, saw no unasked name list.

**Status (start here next session), 2026-12-13:** waiting for the developer to
open Valeton Suite; then restore GP-50 patches 61-80 onto themselves with the
runner (they hold no pedal settings; 56-59 are left alone, the developer's
test settings are on 56, 57 and 59). If it passes: ask to publish 1.2.1 without
the "close Valeton Suite" Help line.

## 2026-12-13: restore with Valeton Suite open passes (hardware)

Suite open, phone app's Bluetooth link also connected: GP-50 patches 61-80
rewritten with their own content, **20 of 20 written and read back identical**,
then all 100 identical to the backup taken just before. Suite asked for the name
list after every write (20 times); 1,118 of its frames arrived during our reads
and were ignored. One patch (62) needed a second attempt: frame 6 of 29 not
acknowledged, with nothing else arriving then; the late acknowledgement came
later, the pedal's known held acknowledgement, so not shown to be Suite's doing.
Run cost: under 1 point of either limit (5-hour 10%, weekly 30%). The "close
Valeton Suite" Help line is removed.

**Status (start here next session), 2026-12-13:** the reader fix is on
`gp50-experiments`, not published: **waiting for the developer's OK to publish
1.2.1**. Not tried in the web app with Suite open (same reading and writing
code). Older open items as in the "after publishing" status above.

## 2026-12-13: published 1.2.1

**Published 1.2.1** (developer: "Yes, publish 1.2.1"): PR #15 merged
(`54ed03e`). Live: the page loads `v/54ed03e/`, `version.js` RELEASE "1.2.1",
BUILD "54ed03e, 2026-12-13"; the reader fix is served and the "close Valeton
Suite" line is gone. GitHub Release `v1.2.1`.

**Status (start here next session), 2026-12-13, after publishing 1.2.1:**
nothing unpublished but this entry. **Open:** (1) developer sends the Valeton
report (`2026-12-13_expression-pedal`: the .md and `57-Clean FUZZ.prst`); keep
that folder until sent, then ask to purge; (2) the web app's new pedal messages
and a restore with Suite open were never seen in the web app on a real pedal;
(3) older items: PR #15 on the original web app (not merged), Q14(a), Q20,
monthly survey about 2027-01-09.

## 2026-12-13: restore from the web app with Suite open works (developer)

**Developer:** "I tried the restore with Valeton Suite open - it worked." This
was the one path not yet tried after 1.2.1.

**Status (start here next session), 2026-12-13, end of day:** nothing
unpublished but journal entries. **Open:** the developer sends the Valeton
report about the pedal setting lost on import (then ask to purge
`2026-12-13_expression-pedal`). Small ones, none needed: PR #15 on the original
web app (folder paths in its CLAUDE.md); Q14 (a), GP-200 3-B's CTRL 3; Q20,
loudness of the two volume scales; the two November listening folders still
on disk.

**PR #15 on the original web app merged** (developer: "Yes, merge it",
2026-12-13): docs only, the moved folder paths. It drops off the open list above.

## 2026-12-13: Valeton report sent; session closed

**Developer:** the report about pedal settings lost on import is sent, without
the patch file ("the description of the problem and how to reproduce was
clear").

**Status (start here next session), 2026-12-13, closed:** 1.2.1 is live;
`main` lags `gp50-experiments` by journal entries only. Nothing is in progress.
Small ones, none needed: Q14 (a), GP-200 3-B's CTRL 3; Q20, loudness of the two
volume scales; the two November listening folders on disk;
`2026-12-13_expression-pedal` may be purged (ask first).

**Purged** (developer: "Yes, recycle it", 2026-12-13): `GP-200-testing\2026-12-13_expression-pedal`, to the Recycle Bin (it held the report to Valeton and patch 57's file). It drops off the open list above.

## 2026-12-14: installable app with an offline copy (developer: "Yes, add it")

Developer asked whether the app can be saved as an app on the computer instead
of opened in a browser. It could already be put in its own window (Edge "Install
this site as an app", Chrome "Create shortcut, Open as window"), but the site had
no manifest or service worker, so no icon of its own and no offline start.

**Built** (DESIGN.md "Platform", "Installable, and opens offline"):
`manifest.webmanifest`, `icons/icon-192.png` and `-512.png` (drawn by the new
`tools/make-icons.js`: a pedal face in the GP-200 drawing's blue; plain PNG with
Node's zlib, no image library), and `sw.js`. All three stay at the site root at
fixed addresses (`stamp-site.js` now allows a page to point at the manifest and
`icons/*.png`); CI copies them. `stamp-site.js` fills in `sw.js`'s cache name
(`gp-pm-<commit>`) and list (page, manifest, icons, all of `v/<commit>/`: 41
files). Install fetches with `cache: "reload"`: GitHub Pages lets a browser reuse
`index.html` for 10 minutes, and a stale page would point at the previous
publish's folder. The page is network-first, the rest cache-first; no
`skipWaiting`, so an open window keeps its files. `src/ui/offline.js` registers
the worker only on a stamped build (`src/core/offline.js`), logs how the page was
opened, the copy it has and new copies as they arrive, and adds "Opened as: ..."
to the saved log's header. Help has a short "Install it as an app" section.

**Tests:** `tests/pwa.test.js`, 12 new: icons redrawn and compared pixel by pixel
(fails naming `node tools/make-icons.js`), manifest, CI copies the files, the
stamped list is exactly the publish, stamp failures named, and `sw.js` run in a
`vm` sandbox against fake caches and network (unstamped does nothing and removes
our old copies; install past the HTTP cache; online page from the network;
offline page and effect map from the copy; other sites and POST untouched; info
reply). Each `sw.js` check shown to fail with its line broken (no `reload`, no
origin check, page cache-first). The site tests now read CI's `cp` line
(`tests/helpers/site.js`), so tests and publish copy the same files. Suite 419
pass.

**In the browser** (the app's browser pane, `GP-200-testing\2026-12-14_pwa\site`
built as CI does, stamped `test001`, served on localhost:8003): worker
registered, 41 of 41 stored; server stopped and page reloaded with `?dev#help`:
page, styles, Help and the effect map all loaded from the copy, no errors. Then a
second publish `test002`: the reload showed "1.2.1 (test002, ...)" at once, and
the log said the newer copy was stored and takes over when every window closes.
Worker and caches removed from the pane afterwards. **Not tried:** the install
button in real Chrome or Edge, and the installed window itself (the pane has no
install UI); first chance is the published site.

**Status (start here next session), 2026-12-14:** the installable app is on
`gp50-experiments`, not published. Next: the developer's OK on the Help wording,
then publish as 1.3.0 (a new feature) and install it from the live site in Chrome
or Edge, including one start with the network off. `2026-12-14_pwa` may be
purged (ask first).

## 2026-12-14: published 1.3.0

**Published 1.3.0** (developer: "Yes, publish 1.3.0"): PR #16 merged
(`8d95ff3`); CI's test and deploy passed on the first try. Live: the page loads
`v/8d95ff3/`, `version.js` RELEASE "1.3.0", BUILD "8d95ff3, 2026-12-15" (CI's
date is UTC); `manifest.webmanifest` served as `application/manifest+json`, both
icons as `image/png`; the live `sw.js` reads `gp-pm-8d95ff3` with 41 files.
Help has "Install it as an app". GitHub Release `v1.3.0`.

**The app's browser pane can't register a service worker on an internet site:**
on the live site, "An unknown error occurred when fetching the script", while
the page's own `fetch("sw.js")` got 200 `application/javascript`. squoosh.app,
a well-known installable app, fails the same way in the pane. On localhost the
pane registered ours (entry above). So it's the pane, not the site; the log
shows the failure as a WARN and the app works as before.

**Status (start here next session), 2026-12-14, after publishing 1.3.0:**
nothing unpublished but this entry. **Open:** the developer installs the app from
the live site in Chrome or Edge and opens it once with the network off (never
tried in a real browser on the live site); the log's "Offline copy" lines say
whether the copy was stored. `GP-200-testing\2026-12-14_pwa` may be purged
(ask first). Older small ones as in the 2026-12-13 "closed" status.

## 2026-12-14: the offline copy works in real Edge; install menu not found yet (developer)

**Developer's saved log** (`Downloads\gp200_web_2026-12-15T00-30-25.log`, Edge
160 on Windows, live 1.3.0 with `?dev`): "worker registered ...; this page is
served by it", then "gp-pm-8d95ff3, 41 of 41 file(s) stored". So the offline copy
works in a real browser on the live site, and the pane's "unknown error" (entry
above) is the pane's alone.

**Developer:** no install icon in the address bar, and couldn't find Apps; F12
does nothing (Developer Tools opens from the menu), and Developer Tools shows no
Application tab. Pointed to **...** menu > **Apps** > "Install GP-200 & GP-50
Patch Manager"; waiting to hear whether it's there.

**Fixed** (on the branch, not published): the log header read "offline copy:
Offline copy: ...". `offlineCopyText` (`src/core/offline.js`) gives the text
without the prefix; test added. Suite 419 pass.

## 2026-12-14: Edge offered "Open in Let's Play" instead of installing (developer)

**Developer:** found Install one level further down Edge's menu, but it offered
to open the page in **Let's Play**, the Web-Games app (installed on this
computer), not to install the Patch Manager.

**Cause:** the manifest's `"id": "./"`. A manifest `id` is resolved against
the origin of `start_url`, not the manifest's folder, so ours meant
`https://donpark2000.github.io/`. Let's Play (`donpark2000.github.io/Web-Games/`,
manifest since `f53decf`, 2026-10-10) has `"id": "./"` too: the same id, so to
Edge the Patch Manager was the already installed Let's Play. Scopes were never
the problem (Let's Play's is `/Web-Games/`).

**Fixed** (on the branch, not published): `id` removed, so it defaults to
`start_url`, `.../GP-200-GP-50-Patch-Manager/`, unique on the host. The
manifest test now requires no `id`, with the reason. Suite 419 pass. Proposed
for the standards skill. **Let's Play has the same latent problem** (any other
app on the host with `"./"` collides with it); changing its id would make
installed copies a different app, so that's the Web-Games project's decision.

**Status (start here next session), 2026-12-14:** 1.3.0 is live with the id
bug; the fix and the log-header fix are on `gp50-experiments`. Next: the
developer's OK to publish 1.3.1, then install from Edge (... menu, Apps
submenu) and one start with the network off.

## 2026-12-14: published 1.3.1; one rule for every app on the host (developer)

**Developer:** every app on donpark2000.github.io gets fixed, "and the rule
for future sites/projects stand"; also ready to replace Let's Play's Topple
with Topple Lab's version and retire the Topple Lab site; understands the
installed apps must be uninstalled and installed again.

**Checked across the host first:** cache prefixes are distinct (`lets-play-`,
`topple-lab-`, `gp-pm-`) and each worker deletes only its own; Web-Games'
saved-data keys start with `web-games-`, this app saves none. Only the manifest
`id` clashed (Topple Lab's manifest has none).

**Published 1.3.1** (PR #17 merged, `f60329d`; CI test and deploy passed):
live `version.js` "1.3.1 (f60329d, 2026-12-15)", manifest without `id`, worker
`gp-pm-f60329d`. GitHub Release `v1.3.1`.

**The rule** (CLAUDE.md, RULES.md section 8): no manifest `id`; the app's own
cache and storage-key prefix; delete only its own caches; a test fails on a
manifest `id`. Added to the standards skill (section 2) and the CLAUDE.md
template in `ai-dev-practices` (`fb5ff7d`, pushed; zip rebuilt, not tracked).
**The developer's installed skill is behind the repo:** it also lacks the
earlier "model and effort" change (`84240f1`); one upload covers both.

**Web-Games:** a session in that folder ("Let's Play: own app id, Topple Lab's
Topple, retire Lab") does the Let's Play `id` fix, the Topple swap and Topple
Lab's retirement as one publish, so Let's Play is reinstalled once. The app's
saved "Web-Games" environment still points at the old folder
(`Documents\Web-Games`, before the 2026-12-13 move); the session was started at
`Documents\SW-Projects\Web-Games`.

**Status (start here next session), 2026-12-14:** 1.3.1 is live; nothing
unpublished but this entry. **Open:** the developer installs from Edge
(... menu, Apps submenu) and opens it once with the network off; uploads the
rebuilt skill zip (`ai-dev-practices\software-project-standards.zip`);
`GP-200-testing\2026-12-14_pwa` may be purged (ask first); the Web-Games
session's result.

## 2026-12-15: 1.3.1 still offered "Open in Let's Play": the old offline copy (developer)

**Developer:** 1.3.1 shows in Edge, but installing still offers to open it in
Let's Play; wants the right fix confirmed before anything else.

**Live site is right:** its `manifest.webmanifest` has no `id` (fetched).

**Cause, reproduced on localhost (browser pane):** a build with `"id": "./"`
(`test001`) registered its worker; a build without it (`test002`) was then
published to the same folder and the page reloaded. The page ran
`v/test002` (navigation goes to the network), but `fetch("manifest.webmanifest")`
returned `"id": "./"`: the `test001` worker served the manifest from its stored
copy (cache-first for every non-page file), and the `test002` worker sat
waiting, as designed, until every window of the app closes. In Edge, the 1.3.0
worker (`gp-pm-8d95ff3`) is that old copy. (Whether the browser's own manifest
fetch goes through the worker couldn't be seen in the pane: a probe in a test
copy of `sw.js` saw no manifest request, as the pane doesn't look for one; the
page's fetch and Edge's symptom agree.)

**Fix:** `sw.js` serves from the stored copy first only the files under
`v/` (a publish's folder never changes); everything else (page, manifest,
icons) goes to the network first and to the stored copy only offline. The log
now also says when a newer copy stored on an earlier visit is waiting.
**Test:** a stored manifest and icon must not win online, and do serve
offline; it fails on the old worker ("manifest.webmanifest online"). Suite 420
pass. **Same check in the pane with the fixed worker** (`test003` with the id,
then `test004` without): with the old copy still in charge and the new one
waiting, the page got the manifest with no `id`; with the server stopped, the
manifest and icon came from the stored copy.

**What it doesn't change for the developer's Edge now:** the 1.3.0 worker is
still in charge there until every window of the app closes; then the 1.3.1
worker takes over and its stored manifest has no `id`. Let's Play's worker
takes over at once (`skipWaiting`), so it can't get stuck this way.

## 2026-12-15: published 1.3.2 (developer: "Yes, publish 1.3.2")

PR #18 merged (`a25a146`); CI test and deploy passed. Live: page loads
`v/a25a146`, `version.js` "1.3.2 (a25a146, 2026-12-15)", worker
`gp-pm-a25a146` with the `v/`-only stored-first rule, 41 files listed,
manifest without `id`. GitHub Release `v1.3.2` (it needs the full commit as
`--target`: the short one was refused, "tag_name is not a valid tag").

**Status (start here next session), 2026-12-15:** 1.3.2 is live; nothing
unpublished but this entry. **Open:** the developer closes every window and
tab of the app in Edge, reopens it, and installs (it should offer to install
the Patch Manager, not open Let's Play); then the items in the 2026-12-14
status.

## 2026-12-15: still "Open in Let's Play" on 1.3.2: Edge rewrote its Let's Play app (developer)

**Developer:** after closing every window and reopening, Install still offers
"Open in Let's Play". Log `gp200_web_2026-12-15T02-29-37.log` (Edge 160):
1.3.2 (`a25a146`), "this page isn't yet served by it", copy
`gp-pm-a25a146`, 41 of 41. So the page's manifest came from the network,
without an `id`: **the stale offline copy (1.3.2's fix) was not what kept
this going.** That fix stands on its own (reproduced), but the earlier entry
overstated it as the cause of what the developer saw.

**Cause, read from Edge's own records** (`Default\Sync Data\LevelDB`, the
`web_apps` store, read only): the installed app `ljhcdmlihahplnhgmlaemllmojebacbm`
is named "Let's Play!" with Let's Play's icons, but its start URL and scope
are now `https://donpark2000.github.io/GP-200-GP-50-Patch-Manager/` and its
description is the Patch Manager's. An older record (`004532.ldb`, 2026-12-01)
has the same app at `.../Web-Games/`. Reading: while 1.3.0 served `"id": "./"`
(the same id as Let's Play), Edge took the Patch Manager's manifest as an
update of the installed Let's Play, and changed its addresses (name and icons
need the user's approval, so they stayed). Edge now offers "Open in Let's
Play" for any page in that app's scope, whatever the page's manifest says, and
the installed Let's Play opens the Patch Manager. Nothing the site serves now
can undo it: Edge only updates that record from a manifest with its id.

**Remedy (developer, in Edge):** uninstall the "Let's Play!" app, without
clearing site data (that would clear the whole host's saved data, Let's Play's
saved games included). Then install the Patch Manager. Let's Play is installed
again after the Web-Games session publishes its own fix. The record is in
Edge's sync store, so other computers signed in to Edge may have the same
changed app.

**Lesson (adds to the promoted "identity of its own" item):** a shared `id` is
worse than a wrong install offer: the browser can rewrite the other app's
installed record to point at the wrong app, and only uninstalling it clears it.

**Result (developer, 2026-12-15):** uninstalled "Let's Play!" in
`edge://apps` (no tabs closed first), then the Patch Manager installed from
Edge's menu as its own app; Let's Play installed again and looks fine.

**Status (start here next session), 2026-12-15:** 1.3.2 is live and installs
as its own app in Edge. **Open:** open the installed app once with the network
off (the offline check); when the Web-Games session publishes Let's Play
without its `id`, Let's Play becomes a different app to Edge, so it is
uninstalled and installed once more then; upload the rebuilt skill zip
(`ai-dev-practices\software-project-standards.zip`); the Web-Games session's
result.

## 2026-12-18: Valeton answered the pedal-settings report; test re-run and reply sent (developer)

**Valeton's reply (2026-12-18)** to the 2026-12-14 report: they hadn't had
this feedback before; asked for a factory reset, a firmware reinstall and a
retest, then a short video of the export and import (pedal settings before
and after) for their R&D team. No timeline for a fix; the report is recorded.

**Developer's retest (GP-50 firmware 1.1.0, Suite 2.1.0, Windows 11)**, files in
`OneDrive\Documents\Valeton Test\prst.zip`: factory reset from the pedal's
global settings; Suite on the PC saved patch 07 Blues Man; imported to slot 55;
EXP Vol changed on the phone from 0-100 to Min 26, Max 69, kept after
switching patches; exported as `Slot-55.prst`; imported that into slot 56; the
phone showed 0-100 again; exported as `Slot-56.prst`. No reflash (the pedal
was new and updated to 1.1.0 at once).

**Byte comparison (Claude, all three files 552 bytes):** `Slot-55` differs from
the original in 3 bytes: 0x14 (checksum, 0x73 -> 0xFF), 0x80 (Min 0 -> 26) and
0x85 (Max 100 -> 69). So the export carries the setting. `Slot-56` is
**byte-for-byte identical to the original factory file**, checksum included:
the import gave back the original patch, not the imported file. Note that the
retest shows the loss with a factory-reset pedal, so a reset doesn't clear it.

**Reply sent (developer, 2026-12-18):** the steps, the three files, the byte
offsets; no video offered (developer: a pain to make and unnecessary), instead
"tell me the exact steps you want me to do". Left out on purpose (developer:
not needed for them to diagnose): our own tool's result (2026-12-13), where a
write through the pedal's USB protocol, with no Suite, also came back with the
pedal records at defaults, which points at the firmware's write path.

**Also sent (developer):** two product ideas, a local database of every IR and
NAM/SnapTone upload with its slot, re-uploadable from the app, and then a fuller
mirror of everything the app edits (patches, global settings, user styles) with
a pedal-vs-database difference check. Relates to Q21 (no read-back of IR and
SnapTone contents; the pedal does report their names, so drift could be
detected).

**Status (start here next session), 2026-12-18:** 1.3.2 is live; nothing
unpublished but this entry. **Waiting on Valeton** (reply to the retest; the
ideas). **Open (unchanged from 2026-12-15):** open the installed app once with
the network off; Let's Play reinstall once the Web-Games session publishes
without its `id`; upload the rebuilt skill zip; the Web-Games session's
result. The Q19 build and the GP-50 restore fix (don't stop on the pedal
records; say they aren't restored) are as in the 2026-12-13 status entries.

## 2026-12-18: the installed app starts and works offline; 5 s blank screen left as is (developer)

**Developer's offline check** (Edge 160, installed app, Wi-Fi off; logs
`gp200_web_2026-12-18T22-53-14`, `...22-56-03`, `...22-56-42` in `Downloads`):
the app opens from its icon with no network, served by the stored copy
(`gp-pm-a25a146`, 41 of 41 files), and reads both pedals (GP-50 firmware 1.1.0,
100 names; GP-200, 256 slots in 0.4 s). Every usage count failed quietly ("count
not sent"): the "counted" line is logged when the send starts and "not sent"
follows 3-18 s later, so the first log's early "counted" lines were failed
attempts, not proof the network was up.

**The platform flag was wrong at startup:** every log says "the browser reports
it online" at 0.001 s with the network off (the standards skill's rule on not
trusting a status flag at startup caught this; nothing in the app relies on it).

**Developer saw a blank white screen for about 5 s** when opening offline, then
normal. Cause (`sw.js:64`): since 1.3.2 the page, manifest and icons go to the
network first and the stored copy only when it fails, so offline the browser
waits for the request to give up first. Online use isn't affected.

**Decision (developer):** leave it. Offline is nice to have for the pedal
manager (always used with a connection), unlike the kids' games. A fix would
be a short network timeout (about 2 s) before the stored copy, as 1.3.3, with
a test; not built. Offline check closed.

**Status (start here next session), 2026-12-18:** 1.3.2 is live; nothing
unpublished but this entry. **Waiting on Valeton** (the retest reply, the
ideas). **Open:** upload the rebuilt skill zip
(`ai-dev-practices\software-project-standards.zip`); the 2026-12-13 session
folders `gp200-pedal-range` and `gp50-factory-ctrl` are no longer on disk (no
purge note yet); older items: PR #15 on the original web app (not merged),
Q14(a), Q20, the web app's pedal messages never seen on a real pedal.

## 2026-12-19: the page's 1.5 s wait built (developer: "Build the 1.5 s timeout with the log line")

**Why:** the developer will release the app widely, and a blank window of
about 5 s when it opens offline (entry of 2026-12-18) would make users doubt
it. Developer's concern: being responsive and not glitchy if an update lands
while something is underway; an update button would add nothing, since an
online open always gets the newest page.

**What was explained first (developer asked to learn the PWA update rules):**
the browser re-fetches `sw.js` on each open of the app (and at least daily for
a window left open), and a changed worker installs, then waits until every
window closes (no `skipWaiting`, on purpose: it can't swap code or delete the
files under a restore). The page itself is network first, so it is always
current when online. Options weighed (A leave, B timeout, C stored page first,
D the browser's online flag; the flag is unreliable, it said "online" with
Wi-Fi off); developer chose B.

**Why 1.5 s:** first-byte time of the live page, 20 requests from this PC:
min 0.09 s, median 0.11 s, max 0.63 s (one machine, one good connection: a
floor, not a limit). 1.5 s is well above that and under the 3 s where a wait
starts to look like a fault. Too short costs little (a slow connection gets a
stored page one release behind for that visit; no data lost; a safety fix
reaches it a visit late; rare). Too long is the 5 s blank. The log line is
there to check the value against real use.

**Known limit (developer's question, answered):** a user doesn't go back a
release, except when a newer worker is installed but waiting (a window still
open) and a later open times out: that open shows the older stored page.
Rare; the next fast open fixes it. A fix (store each page the user sees)
isn't built: more worker code, and a risk of a half-stored set offline.

**Built:** `sw.js`: the page, when a copy is stored, waits `PAGE_WAIT_MS`
(1500) for the network, then answers from the copy; no copy (first visit): the
network, however long. Manifest and icons unchanged (they're not on the
page's way, and a stale manifest was the 1.3.0 trouble). The worker keeps how
the last page was answered (`network`, `slow`, `failed`, ms, limit); the
page's existing `{type: "info"}` request returns it once, and
`src/ui/offline.js` logs it (`pageAnswerText`, `src/core/offline.js`), e.g.
"Page: no answer from the network in 1500 ms (limit 1500 ms); the stored copy
was used". `DESIGN.md` Platform paragraph updated.

**Tests** (`tests/pwa.test.js`, a fake clock and a hanging network, no real
time): still waiting at 1499 ms, stored page at 1500, late answer ignored, no
timer left; an answer at 300 ms wins and clears the timer; a failure at 40 ms
uses the copy at once; no copy: no cut-off at 60 s, and an offline failure is
the network's failure as before; manifest not cut off at 10 s; the log text.
**Each shown to fail:** limit 15000 (2 fail), timer not cleared (1), cut-off
also with no copy (2), no timer (1). Suite 425 pass (420 before).

**Not done:** a real-browser check. The worker only registers on a stamped
(published) build, so it can't be seen on localhost without a stamped copy;
after publishing, open the installed app offline: expect about 1.5 s, and the
log line "Page: no answer from the network in ~1500 ms ...". Not committed,
not published (would be 1.3.3).

**Status (start here next session), 2026-12-19:** the 1.5 s wait and log line
are built and tested on `gp50-experiments`, uncommitted. **Next:** developer's
OK to commit, then to publish 1.3.3 and repeat the offline check. Waiting on
Valeton. Other open items as in the 2026-12-18 status.

## 2026-12-19: published 1.3.3 (developer: "commit, push, publish")

PR #19 merged (`18026f6`); CI test and deploy passed. Live: page loads
`v/18026f6/`, `version.js` "1.3.3 (18026f6, 2026-12-19)", worker
`gp-pm-18026f6` with `PAGE_WAIT_MS` 1500, manifest without `id`. GitHub
Release `v1.3.3`. Not yet seen in a real browser: the developer tests online
and offline (the log header must say `gp-pm-18026f6`; offline expect about
1.5 s and "Page: no answer from the network in ~1500 ms ...").

**Status (start here next session), 2026-12-19:** 1.3.3 is live; nothing
unpublished but this entry. **Open:** the developer's online and offline test
of 1.3.3 (the 1.3.2 worker stays in charge until every window of the app
closes, so close all windows, reopen online once, close again, then go
offline); waiting on Valeton; other items as in the 2026-12-18 status.

## 2026-12-19: 1.3.3 checked by the developer, online and offline

**Developer:** "It worked great. Online and offline. No distracting delay."
No logs sent, so the real page-answer times (the check on the 1.5 s value) are
not recorded; the 1.5 s stands on the 20-request timing of the entry above.

**Status (start here next session), 2026-12-19:** 1.3.3 is live and checked on
the developer's Edge; nothing unpublished but this entry. **Open:** waiting on
Valeton; the skill zip upload; older items (PR #15 on the original web app, Q14(a),
Q20, the web app's pedal messages never seen on a real pedal).

## 2026-12-19: Android tablet: "MIDI access was blocked" with no way to allow it (developer)

**Developer** (Galaxy Tab A 8.0 2019, SM-T290, Android 11; micro-USB; no pedal
connected yet): the app loads and installs, in Chrome and as the installed app.
Connect says "MIDI access was blocked. Allow it from the icon in the address
bar..." The installed app has no address bar, and Chrome's bar shows no such
icon (bookmark, translate, tab counter, menu); the menu showed nothing
obvious. Not rejected outright, unlike the iPhone (no Web MIDI).

**Found:** the message was wrong for the installed app and for Android. The
code (`src/ui/app.js`) also treats `SecurityError` and `NotAllowedError`
alike and logged only the message, so the cause (a stored block, a setting, the
browser lacking the permission) can't be told from a saved log.

**Also learned (developer):** the pedal's USB cable needs an OTG adapter for
the tablet's micro-USB (micro-USB male OTG plug, female socket to match the
pedal cable's far end); a male-to-male USB-C/micro-USB cable isn't one.
Chrome's current floor is Android 10; the tablet's Android 11 is above it.
URLs: the path is case-sensitive on GitHub Pages (`/gp-200-...` gives 404).

**Built, 1.3.4:** `src/core/midi-error.js` (`isMidiBlocked`, `midiErrorText`,
`midiErrorLogText`): the message names the browser's site settings, not an
icon; Help's entry likewise; the log now says `MIDI request failed: <name>:
<message>; permission now: <state>` (the page asks `navigator.permissions` for
sysex MIDI; unknown if that fails). `tests/midi-error.test.js`, 4 tests; suite
429 pass. The cause on the tablet is still unknown until its log is read.

**Status (start here next session), 2026-12-19:** 1.3.4 published (entry
below once live). **Next:** the developer presses Connect on the tablet with
1.3.4 and saves the log from Help; read the `MIDI request failed:` line and
decide the fix. No OTG adapter bought yet (wait for the MIDI permission to
work). Waiting on Valeton; other items as in the 2026-12-18 status.

## 2026-12-19: published 1.3.4 (developer: "Publish 1.3.4")

PR #20 merged (`ec0c7f4`); CI test and deploy passed. Live: page loads
`v/ec0c7f4/`, `version.js` "1.3.4 (ec0c7f4, 2026-12-19)", worker
`gp-pm-ec0c7f4`, manifest without `id`. GitHub Release `v1.3.4`. On the
tablet: close every window of the app, open it online once, close again, open
again (the log header must say 1.3.4), press Connect, save the log from Help.

## 2026-12-20: Android permission result, OTG adapter, announcement, skill upload (developer)

**Android tablet (1.3.4):** the saved log line read `MIDI request failed:
NotAllowedError: Permission to use web MIDI API was not granted: permission
denied` (the developer typed it without the `permission now:` tail, so the
state is unknown). That is a stored denial. Resetting the site's permissions
(Chrome ⋮ > Settings > Site settings > All sites > donpark2000.github.io >
Clear & reset) made the prompt appear; the app then said no GP-200 found,
which is expected with nothing plugged in. So Web MIDI works on the tablet;
the open question is only whether the pedal connects. A fully closed app
(swipe it out of Recents) is needed to get a new version on Android.

**OTG adapter:** the developer ordered an AAOTOKK-type micro-USB OTG adapter
with a USB-A female socket (Amazon.ca, easy return). Chain: tablet, adapter,
the pedal's own USB-A to USB-C cable, pedal on its own power supply. A
USB-C female to micro-USB male adapter may not be OTG, so it was not chosen.
**Not tested yet.** When it arrives: Connect, save the log from Help, record
the result here.

**Announcement:** the Facebook group post was drafted and edited with the
developer. Reservations raised and included: one GP-200 (1.8.0) and one
GP-50 (1.1.0), mostly Windows; writes can leave partial results; conversion
is "good enough"; LT, JR and Android untested; iPhone and iPad have no Web
MIDI; usage counts line; old GP-200-only app still online, no further work.
Posting is the developer's step; not recorded as posted.

**Skill upload:** the installed `software-project-standards` is a plugin on
claude.ai and Settings has no upload. The installed copy (2026-12-15) was
older than the repo's (2026-12-16). Uploaded the repo's three files with the
SavePlugin tool; the developer agreed to run it after each change to the
`ai-dev-practices` repo. The proposed-additions list is unaffected.

**Status (start here next session), 2026-12-20:** developer is pausing the
project until someone reports a bug or asks for a feature. Everything is
published: 1.3.4 live, `main` and `gp50-experiments` in step at the last
release. **Waiting on (don't remind):** Valeton's reply to the retest and the
two database ideas; the OTG adapter and tablet test; Facebook responses.
**Left open:** PR #15 on the old web app (not merged); Q14(a); Q20; the web
app's pedal messages never seen on a real pedal; the four old folders in
`GP-200-testing` (2026-11-25_round-trip, 2026-11-26_module-tests,
2026-12-14_pwa, 2026-12-15_pwa-id), whose purge needs a check that their
results are in this journal and the developer's OK. A better message for a
stored MIDI "denied" on Android could be built if the tablet needs it.

**Purged** (developer, 2026-12-20: "Purge the old test folders"): `GP-200-testing\2026-12-14_pwa` and `2026-12-15_pwa-id` (each held only a `site` copy) sent to the Recycle Bin; their results are in the 2026-12-14 and 2026-12-15 entries. **Kept for now:** `2026-11-25_round-trip` (the four A/B pairs held as the end check) and `2026-11-26_module-tests` (the listening CSVs and sound-test zips); the journal marks both as held for open listening items. Asked the developer whether to purge them too.

**Purged** (developer, 2026-12-20: "Purge both"): `GP-200-testing\2026-11-25_round-trip` (the four A/B pairs, the end check never run; older runs; round-trip reports) and `2026-11-26_module-tests` (the 12 sound-test zips, the listening CSVs, the log) sent to the Recycle Bin. The journal entries of 2026-11-25 to 2026-12-06 are now the only record of those results. `GP-200-testing` is empty.

## 2026-12-26: GP-5 support? First look at jadebeer's GP-5/GP-200 converter (developer)

**Why:** the developer found a post by the author of a GP-5 to GP-200 patch converter and got in touch. The author owns a GP-5 and is interested in working together: either adding GP-5 support to our app on a branch the developer controls the merging of, or letting us study the work and add it ourselves. **Developer's condition:** no published support for a pedal that can't be tested; with the author's help testing, it could be. Until now the GP-5 was out of scope for exactly that reason (developer, 2026-12-09). Nothing is decided or built; this entry is the look the developer asked for.

**Looked at:** [jadebeer/gp5-gp200-patch-converter](https://github.com/jadebeer/gp5-gp200-patch-converter) at `4b31305` (version 0.1, first commit 2026-12-26, GPL-3.0-only like ours, built with Claude Code), read in full and **not run**. Also, for the GP-5's messages, facts only: `drewmerc302/valeton-gp50` `47b2b58` (MIT), `OpenGP5/Launchpad` `0dd813e` (MIT), `grzmol/VLTN-Tone-Studio` `c18bf5c` (GPL-3.0). Clones and scripts were in Claude's scratchpad, nothing kept in the repo.

**What the converter is:** a web page that takes one `.prst`, converts it either way between the GP-5 and GP-200, shows what changed and lets the user swap an effect or knob before downloading. No pedal connection, no zips or ranges, no GP-50. About 630 lines of code besides data, 20 tests, small and clearly written. Its README says one converted patch each way was loaded on real pedals, and only the Hyper EQ match was compared by ear. It credits this project (publishing each version at its own address) and points GP-50 owners here.

**The GP-5 is nearly a subset of the GP-50** (evidence from Valeton Suite's own files on this PC, `module_data.json` against `module50_data.json`, read with our `parseGp50Json`):
- 209 effects against 212, same codes, modules and names. 108 are identical; 21 (delays and modulation) differ only in having no Sync switch; the other 80 are the SnapTone places. No other difference.
- The GP-50 has three the GP-5 lacks: C-Wah, AC Sim and the AC cab.
- So our effect map covers every GP-5 effect already. GP-5 to GP-50 loses nothing; the other way loses those three, Sync and the expression pedal settings.

**The file** (50 of 50 GP-5 factory patches in `Documents\GP-200\Samples\GP-5`, our own scratch reader): 507 bytes, one layout, every CRC right with our `crc8`. The developer is right that the formats differ, but only a little: the same records in the same order as the GP-50's 552 bytes; volume is 4 bytes instead of 1, the eight expression records and the two CTRL state bytes aren't there, and the header and device tag differ.

**Through our own converter:** each GP-5 patch rewritten as a GP-50 patch, then `gp50ToGp200`: 50 of 50 converted, 37 with nothing to report. Two traps, both simple rules:
- **Leftover values:** 14 values in 50 patches where the GP-50 has a Sync switch (50 or 0.5, not 0 or 1), which went through to the GP-200 patch as its Sync, 4 of them in effects that are on. Setting them to 0 first gave none. Trail has the same leftover (50 on a 0-1 switch) in 5 patches, 3 of them on: needs limiting.
- **Second CTRL mask is 7 in all 50:** the GP-5 has one footswitch, so the second looks unused; carried over, it gave all 50 copies a CTRL 2 nobody set. (Their converter carries only the first.)

**GP-200 to GP-5** (the 2026-09-30 backup, 194 patches that aren't empty, through `gp200ToGp50`): 142 use nothing the GP-5 lacks among effects that are on. 49 use Sync, 2 the AC Sim, 2 the AC cab, 4 have the C-Wah (all off). 173 have something on CTRL 2, which has nowhere to go. So a rule for synced times is worth having here: Q15's idea (work the time out from the note and the tempo), which their converter already does.

**Closest-match picks compared** (their table read as text against our map; 171 GP-200 effects the GP-5 lacks): 80 have the same first pick, 11 have ours further down their list, 5 have no match in either, 75 differ. Of the 75, 17 are ours that the GP-5 doesn't have (5 wahs, AC Refiner, AC Sim, 10 acoustic cabs) and need a new pick; the other 58 are judgments, where ours have the sound tests behind many of them. Not checked by ear.

**The pedal's messages:** the GP-5 uses the GP-50's framing, CRC, reads (`12 40`, `12 4F`) and patch write (`11 4F`), in 26 frames instead of 29 (our `frameToWire` already takes the count from the length). Others' evidence on real GP-5s: VLTN holds a capture of Valeton Suite importing a patch and rates its GP-5 support hardware-verified; Launchpad's comments describe about 50 preset writes in a row, one unanswered and right on the next try. Not tested by us.
- **To watch, on the GP-50 too:** both projects say the number beside each name in the names reply can differ from its place in the list (Launchpad: 100 and up for a factory preset; VLTN: after patches are reordered on the pedal). Our `decodeNames` refuses such a reply ("Name N says it is slot M"), so Connect would show no list. Never seen on the developer's GP-50. Test: move a patch on the GP-50, then connect.

**Two leads for our own app, unconfirmed:**
- Their GP-200 reader names the three records at 0x448 (unknown to us since 2026-11-24) as the **quick-access knobs**: module and control. In our backup all 262 records that name a module point to a control its effect really has (0 don't), e.g. 1-C: B-Boost Gain, Sora Fuzz Fuzz. It would make the pedal-managed bytes 0x44e and 0x456 the control numbers of knobs 1 and 2. To confirm: set a quick knob on the GP-200 and read the patch.
- They fit Hyper EQ's ten bands to Guitar EQ's five by the whole curve (Q16/Q23, closed 2026-12-12 unless a user raises it); one listening test liked it. Slider strength and band width are assumed.

**Claude's recommendation (for the developer to decide):** add the GP-5 to this app rather than keep two converters or merge theirs in: the converter, map, message and write code here already cover most of it. The author's part is what we can't do: the pedal, the ears, and a say in the picks. They'd contribute by pull request from a fork, so no access to this repo is needed, and be credited; both projects are GPL-3.0-only, so code can move either way with its copyright notice kept.
1. **Files only:** GP-5 patches read and written, converted to and from the GP-200 and GP-50. Passes when converted files load in Valeton Suite and play on the author's GP-5.
2. **Backup from a GP-5** (reads only), run by the author from the branch on localhost. Passes when it matches Valeton Suite's exports byte for byte.
3. **Restore and Template,** after the author has a full backup and agrees to writes on that pedal. Passes on the GP-50's test: every patch moved by one, then put back, matching byte for byte.
4. **Publish** only after 1-3 pass, with the developer's OK; the app says who tested it and on what firmware.

**App work beyond the pedal's own module:** the core takes a pedal per module, but `pedal-files.js` and `screens.js` assume "the other pedal", so three pedals need a source and a target instead; also a third drawing and Connect button, and Help.

**To ask the author:** GP-5 firmware (Valeton's, or OpenGP5's); computer and browser; whether they're willing to have patches overwritten in tests; whether they also own the GP-200 the README mentions; how they'd like to be credited.

**Status (start here next session), 2026-12-26:** topic: GP-5 support with jadebeer. Waiting on the developer's decision on the recommendation above; if yes, the scope rule in CLAUDE.md, RULES.md and DESIGN.md changes (the developer's wording), then stage 1. Nothing built. 1.3.4 is live; only journal entries are unpublished. Other items as in the 2026-12-20 status.

## 2026-12-27: GP-5: two decisions, approach still to agree (developer)

Nothing is built, and the scope rule (GP-5 out of scope) stands until the approach is agreed.

**Decided (developer):**
- **Home gets one button, "Scan for Connected Pedals"**, instead of a fixed Connect button per pedal the app knows. Why: a third fixed button would do for the GP-5, but not if owners of other GP pedals join in later. Claude's proposal around it, not yet confirmed: the scan lists the supported pedals plugged in, each with its own Connect / Disconnect (so 2026-12-07's decisions stay: plugging in connects nothing, several can be connected, one is worked on); a GP pedal the app doesn't support is named as such; the manual port picker stays, asking which pedal it is. A button is needed in any case, as the browser shows no ports until MIDI access is allowed.
- **Wahs on the GP-5: jadebeer's mapping.** V-, S-, B-, C- and P-Wah go to Toucher (0x0100000F, the GP-200's T-Wah), the touch wah, as the GP-5 has no pedal wah. Range and Q have the same names on both; Volume and Position have no place on it.

**The 17 picks that need replacing are three groups** (checked against `effect-map.json`): 5 wahs (ours C-Wah; settled above), AC Sim and AC Refiner (ours AC Sim), and 10 acoustic cabs (ours the AC cab). jadebeer has no match for the last two groups. The other 288 of the 305 GP-200 entries can stand.

**Open:** a wah the expression pedal worked is switched off in a GP-50 copy (rule 5.2, so it doesn't sit parked). Toucher follows the picking and can't park, so should it be on or off in a GP-5 copy? Also the picks for the acoustic simulator and acoustic cabs.

**Status (start here next session), 2026-12-27:** topic: GP-5 support with jadebeer. Agree the approach with the developer (stages in the entry above) before building anything; then the scope rule's wording and a message to jadebeer, both for the developer to review. 1.3.4 is live; only journal entries are unpublished. Other items as in the 2026-12-20 status.

## 2026-12-27: GP-5 plan agreed and written up (developer)

The developer agreed the order ("Yes, write it up"); the plan is in `DESIGN.md`, "GP-5 support (plan)", with each stage's pass criteria. It replaces the stages proposed on 2026-12-26. What the developer changed, and why:
- **The scan finds the GP-5 from the start.** Claude had left it out to allow an early release without it; not needed.
- **GP-5 backup and Restore come before the listening,** not after: loading many converted patches one at a time with Valeton Suite would be tedious (whether Suite imports in bulk isn't known; it exports in bulk, 2026-11-22). It also tests import and export themselves, so a separate Restore stage was redundant.
- **Testing made easy for jadebeer:** the easier it is, the likelier it happens, and the developer won't release untested software. So: a guided test page with pass or fail and one file to send back.
- **New: converting with no pedal connected** (developer's idea), as a Convert screen.

**Earlier decisions this touches:** "Only the two pedals" (2026-12-08, 2026-12-09), changed for the GP-5 only; the "Scan for other pedals" button not built then (2026-12-08) is a different thing, an offer to connect untested pedals; no "Save converted file" in Restore (2026-12-08) stands.

**Status (start here next session), 2026-12-27, replaces the one above:** topic: GP-5 support with jadebeer. The scope rule is changed (developer: "Add the rule"; CLAUDE.md, RULES.md): the GP-5 is in scope, tested by jadebeer. The message to jadebeer is drafted, for the developer to send; the answers bear on stages 2 and 3, not stage 1. Next: stage 1 (DESIGN.md, "GP-5 support (plan)"), on the developer's go-ahead. Nothing built. 1.3.4 is live; only docs are unpublished. Other items as in the 2026-12-20 status.

## 2026-12-27: GP-5 stage 1 built on the branch `gp5` (Claude)

**Why:** stage 1 of the GP-5 plan (DESIGN.md): the changes the app needs before
a third pedal fits. Started on the developer's go-ahead ("Start stage 1"), on a
new branch `gp5` from `gp50-experiments`, so a fix to 1.3.4 can still be
published without this work. What was built and how it behaves: DESIGN.md,
"As built in stage 1". The choices for the developer to review:
`GP-200-testing\2026-12-27_gp5-stage1\REVIEW.md`.

**Evidence:**
- Suite 449 pass (429 before). 19 deliberate breaks, each in its own temporary
  copy, all caught; the unbroken copy passed.
- The developer's 2026-09-30 GP-200 backup through Convert's own code in Node
  (read only): 256 of 256 converted in 0.26 s; the saved zip, read back as
  Restore reads it, gave the same 256 patches in the same order. The first 100
  back to the GP-200: the same check, 100 of 100.
- In the browser with the fake pedals: scan with both, one, none and an
  unsupported "GP-5"; an oddly named pedal connected through the port picker,
  after a wrong pick was refused (no answer); unplug and replug, idle and in
  the middle of a write; Restore and Template converting both ways; Convert
  with a zip, a mix, a file of no pedal, and one file; 640 px wide.
- **Not proved:** anything on the real pedals (the developer's test), and
  Firefox or Safari for Convert.

**Found while checking, fixed:** after a replug Home still said "Plug it back
in" with the pedal shown as found; in a narrow window the pedals found, with
their Connect buttons, came after the note, off the screen.

**Changed wording:** files for two pedals in one choice are now refused as
"for different pedals" (was "for both pedals"), as there will be three.

**For stage 2:** the header has a button per known pedal, always (developer,
2026-12-07). With three it still fits; the reason for the scan button (more
pedals without crowding) may apply there too.

**Status (start here next session), 2026-12-27, stage 1 built:** topic: GP-5
support with jadebeer. On the branch `gp5`: stage 1, pushed, not published.
**Next:** the developer's review and test (REVIEW.md above; pass criteria in
it); fix what that finds; then stage 2 (GP-5 files, conversions, backup,
Restore, Template, the guided test page). The message to jadebeer is the
developer's to send; its answers bear on stages 2 and 3. 1.3.4 is live. Other
items as in the 2026-12-20 status.

## 2026-12-28: jadebeer's reply; Vivaldi and the Mac (developer)

**jadebeer will help,** with these limits and facts:
- Not much spare time, and "not necessarily the best ear".
- A MacBook and the Vivaldi browser. The developer has never been able to test
  a Mac or a GP-5.
- Owns the GP-200 too; "latest firmware" on both pedals (no version numbers).
- Hasn't seen a bulk import in Valeton's software. This supports the plan's
  order: our Restore before the listening (stage 3 before stage 4).
- Credit: a mention and a link to the converter's repo, which stays up.
- **Not answered:** the exact firmware versions, and whether the GP-5's
  patches may be overwritten in tests. No writes to it until that is a clear
  yes (stage 3).

**Vivaldi and Web MIDI:** probably yes, not confirmed. Vivaldi is built on
Chromium, which has Web MIDI, but two web searches found nothing from Vivaldi
about it, and its help page on site permissions doesn't list MIDI. A cheap
check is possible now: jadebeer opens the published app in Vivaldi, connects
the GP-200 and makes a backup (reads only). That tests Vivaldi and the Mac
before there is any GP-5 work to send. If it fails, Chrome on the same Mac.

**Found:** Help and the README say the app works in Chrome and Edge on a Mac.
This journal has no test on a Mac. jadebeer's check would settle it; until
then the wording claims more than we know. Not changed: for the developer.

**Proposed by Claude, not decided:** keep jadebeer's part small. The GP-5 and
GP-50 share 209 effects, so the developer can judge most matches on the GP-50;
jadebeer would listen only to what the GP-50 can't show (wahs as Toucher, the
acoustic sims and cabs).

**Left for the developer to decide:**
1. Stage 1: the 7 test steps and the 8 choices in
   `GP-200-testing\2026-12-27_gp5-stage1\REVIEW.md`.
2. Whether to keep jadebeer's listening small, as proposed above.
3. During stage 2: a wah worked by the expression pedal, on or off as Toucher
   on the GP-5 (Claude suggests off, said in the report).
4. During stages 2 to 4: what the acoustic sims and acoustic cabs become on
   the GP-5 (by ear).
5. By stage 5: whether the app's name changes.

**Status (start here next session), 2026-12-28:** topic: GP-5 support with
jadebeer. Stage 1 is built on the branch `gp5`, pushed, not published; the
developer's test and review of it are still to do. **Next:** items 1 and 2
above, fix what the test finds, then stage 2 on the developer's go-ahead. The
reply to jadebeer is drafted in chat, for the developer to send. 1.3.4 is
live. Other items as in the 2026-12-20 status.

## 2026-12-28: GP-5 stage 1 test, part way; the GP-200 not seen by Windows (developer)

**The developer's test** (steps in `GP-200-testing\2026-12-27_gp5-stage1\REVIEW.md`,
with a Progress section saying where to resume):
- Step 1 (Convert with no pedal): done.
- Scanning: the GP-50 showed after a scan and went when unplugged. Plugged back
  in, it showed **without a scan, which the developer didn't expect**. That is
  as built (Claude's choice 2 in the review: after the first scan, Home follows
  the cables). To decide: whether only a scan may show a pedal. Not changed.
- The GP-200 then didn't connect with any software, Valeton's included. The
  developer is rebooting the PC. Steps 3 (GP-200 half) to 7 are still to do.

**GP-200, looked at from Windows before the reboot (read only):** Windows
didn't list it as present, nor any unknown or failed USB device. Its last
recorded arrival was 2026-12-25 13:25 and its last removal 16:42 the same day;
the GP-50's were today, 15:30 and 15:33. So Windows had no sign of the GP-200
today, which puts the fault before any software: the cable, the USB port or
hub, the pedal, or Windows' USB side (the PC had been up since 2026-12-17).
Not the 2026-11-24 fault (wrong driver): there the pedal was listed and
readable. Cause not known.

**Status (start here next session), 2026-12-28, during the stage 1 test:** topic:
GP-5 support with jadebeer. **Next:** the GP-200 connecting again, then the test
from step 3, and the decision on pedals showing without a scan. The rest as in
the status above.

## 2026-12-28: only a scan shows a pedal (developer: "Only a scan shows it")

**Why:** testing stage 1, the developer didn't expect a pedal plugged back in to
show on Home without a scan. Decided: unplugging removes a pedal at once, as
before, but only "Scan for Connected Pedals" shows one. The cost is one more
click after a cable comes loose. Replaces choice 2 of the stage 1 review.

**Built:** after a scan, the app goes by the ports that scan saw, less any that
have gone (`portsSeen`, `src/core/pedals.js`). A pedal plugged back in keeps its
port ids, so a gone port is forgotten at once, not only hidden. The texts
follow: after an unplug Home says to press the scan button (was "Connect
GP-50"), and Help's "unplugged during a restore" says to scan. A scan that
catches a pedal with only one of its ports up now says "scan again", as nothing
corrects it by itself any more. The log says when a port waits for a scan.

**Evidence:** suite 450 pass. Six deliberate breaks, each in its own temporary
copy, all caught; the unbroken copy passed. In the browser with the fake pedals:
unplug and replug, idle, connected and beside a connected pedal, and an
unsupported pedal plugged in: nothing showed until a scan. **Not yet on the
real pedals:** step 5 of the developer's test.

**Status (start here next session), 2026-12-28, during the stage 1 test, replaces
the one above:** topic: GP-5 support with jadebeer. **Next:** the GP-200
connecting again (Windows didn't see it; entry above), then the developer's test
from step 3 (`GP-200-testing\2026-12-27_gp5-stage1\REVIEW.md`, "Progress"), and
the other choices in it. Then stage 2 on the go-ahead. Still with the developer:
jadebeer's share of the listening, the reply to jadebeer, and the untested "works
on a Mac" wording. 1.3.4 is live; `gp5` isn't published.

## 2026-12-28: both pedals back after the reboot; the scan rule works on them (developer)

**GP-200:** after rebooting the PC (15:44) Windows lists both pedals, and the
developer connected both in Valeton's apps. The reboot cleared the fault of the
entry "GP-5 stage 1 test, part way"; its cause is still not known.

**Test, step 3 passed:** the app's scan finds both pedals.

**Only a scan shows a pedal: works on the real pedals** (developer: "working OK
after ctrl-f5"). Before that, a pedal plugged back in showed without a scan. That
was an old copy of the page, not a bug: the local server's log had no request
from a browser since it started (15:51) until the reload (15:54:53), which
fetched every file; the pedal then waited for a scan. Nothing in the app was
changed.

**Lesson:** an old local page looks the same as the new one, and an unstamped
build has no version to tell them by. `npm run serve` is Python's plain server,
which gives browsers no instruction about keeping copies. Suggested to the
developer for stage 2, not decided: a local server that tells browsers to keep
none, as jadebeer will test from localhost too.

**Noted, not a problem so far:** Windows also lists the GP-50's Bluetooth MIDI
ports ("GP-50 BLE ...", since 2026-12-26, not connected). If a browser showed them
beside the USB ones, the scan would call the GP-50 unclear (tried in Node with
those names). The developer's scans find the GP-50 with them in the list.

**Status (start here next session), 2026-12-28, during the stage 1 test, replaces
the one above:** topic: GP-5 support with jadebeer. **Next:** the rest of the
developer's test (`GP-200-testing\2026-12-27_gp5-stage1\REVIEW.md`, "Progress":
step 4, connecting after a replug, steps 6 and 7) and the other choices in it.
Then stage 2 on the go-ahead. Still with the developer: jadebeer's share of the
listening, the reply to jadebeer, the untested "works on a Mac" wording, and the
local server above. 1.3.4 is live; `gp5` isn't published.

## 2026-12-28: GP-5 stage 1 passed on the real pedals (developer)

**Pass criteria** (DESIGN.md, the stages table): the suite passes, and the
developer has tried it with the GP-200 and GP-50, and with no pedal. **Met.**

**The developer's test, in Edge on Windows, all 7 steps as described** (the steps:
`GP-200-testing\2026-12-27_gp5-stage1\REVIEW.md`):
1. Convert with no pedal: the full GP-200 backup converted for the GP-50, saved.
2. A scan with nothing plugged in.
3. The scan finds both pedals and connects nothing.
4. Connecting both and switching between them.
5. Unplugging; plugged back in, a pedal waits for a scan, then connects.
6. The zip Convert saved, restored to GP-50 slots 95 to 99 as GP-50 patches:
   confirmed in the app and on the pedal.
7. The original GP-200 backup converted inside Restore, to 95 to 99 again.

Suite: 450 pass. **Not proved:** Convert in Firefox, Safari or on a phone; a Mac;
anything on a GP-5.

**Claude's choices in the review file (Part 2):** no changes asked for beyond
choice 2, so they stand, as the file says.

**Status (start here next session), 2026-12-28, stage 1 done, replaces the ones
above:** topic: GP-5 support with jadebeer. **Next:** stage 2 on the developer's
go-ahead (DESIGN.md, "GP-5 support (plan)": GP-5 files, conversions, backup,
Restore, Template, the guided test page), and the milestone look at the rules
(RULES.md). **With the developer:** the reply to jadebeer (exact firmware
versions; may the GP-5's patches be overwritten); jadebeer's share of the
listening; the untested "works on a Mac" wording; a local server that tells
browsers to keep no copies (suggested for stage 2). 1.3.4 is live; `gp5` isn't
published.

**Purged** (developer, 2026-12-28: "Yes, purge it"): `GP-200-testing\2026-12-27_gp5-stage1`
(only `REVIEW.md`) sent to the Recycle Bin; its results are in this entry.

## 2026-12-28: GP-5 stage 2 built on the branch `gp5` (Claude)

**Goal and pass criteria** (DESIGN.md, the stages table): the suite passes on a
simulated GP-5; the 50 factory patches convert with no leftover Sync or Trail values
and no CTRL 2 nobody set. **Met.** What was built: DESIGN.md, "As built in stage 2".
The choices, for the developer: `GP-200-testing\2026-12-28_gp5-stage2\REVIEW.md`.

**Evidence, on real patches** (a script outside the repo reads every converted patch
back and checks each value against the target's controls):

| Conversion | Patches | Values checked | Problems |
|---|---|---|---|
| GP-5 factory -> GP-200 | 50 | 8,250 | 0 |
| GP-5 factory -> GP-50 | 50 | 4,000 | 0 |
| GP-200 backup -> GP-5 | 256 | 20,480 | 0 |
| those, as GP-50 patches -> GP-5 | 256 | 20,480 | 0 |

- 45 of the 50 factory patches reach the GP-50 with an empty report; the other 5
  say that a Trail of 50 was taken as On (01, 03, 19, 22, 38).
- GP-5 -> GP-50 -> GP-5 gives the same bytes for 1 of 50. The others differ only by
  130 leftover values where there is no control, now 0, and those 5 Trails.
- **The GP-200's and GP-50's own conversions haven't changed:** 512 conversions of
  the backup, patches and reports, have the same checksum before and after.

**The suite:** 489 tests pass (450 before). **27 deliberate breaks**, each in a
throwaway copy: 24 caught at first. The three missed (the app's write guard taken
out, in two places; the test page's last read of all 100 not looked at) now have
tests that catch them. A first try at 60 ms time limits in the new tests failed when
the computer was busy; they are 400 ms now. Older tests
that measure real time (`tuning`, `gp50`, `gp50-cli`) also failed now and then, on the
old code too, but only in Claude's own runner, which started about 40 processes at
once. `npm test` passed all three times it was run on this code (489, about 19.5 s)
and twice on the code before it (450, about 19 s).

**In a browser** (Chromium, simulated pedals): the scan finds three pedals; two
GP-200 patches restored to GP-5 slots 60 and 61, converted and read back; two GP-5
patches converted for the GP-50; with `&guard` Restore and Template are greyed out
with the reason, and Back up works. The test page: all eight steps pass, 100 patches
moved and put back, and the results file has every verdict and the log (5.4 MB). With
three cards Home scrolled sideways in windows narrower than about 745 px; they now
go to a second row, and the two-pedal layout is as before.

**Learned while building:**
- The GP-5's device tag is at byte 57, not 61, found by writing a factory patch back
  and comparing bytes.
- On the test page a second Connect closed the old connection after opening the new
  one; both use one port, so the new one went deaf and step 8 could not have run
  after a stopped write. Found by a test; it now closes first.
- **A wah on the GP-200's expression pedal, "off" on the GP-5, mostly means no
  Toucher at all.** In 5 of the 256 backup patches a wah is on (2B, 4A, 6D, 15A,
  29C), always worked by the pedal. Counted as off, it loses the GP-5's one PRE place:
  in four to a PRE effect that is itself off, in 15A to Timmy OD, which is on. Rule
  5.2's reason (a wah left at one setting) doesn't hold for a touch wah, so Claude now
  leans to on; built as off, as the plan suggested, for the developer to decide.
- `npm run serve` starts `python`; a Mac usually has only `python3`. It matters if
  jadebeer runs the branch on a Mac. Not changed: goes with the open question of a
  local server that tells browsers to keep no copies.

**Not proved:** anything on a real GP-5: port names, an empty patch's name, the
firmware reply, and writing (others' evidence only); how any match sounds; the
page in Edge, Chrome or on a Mac.

**Status (start here next session), 2026-12-28, stage 2 built, replaces the ones
above:** topic: GP-5 support with jadebeer. **Next:** the developer reads
`GP-200-testing\2026-12-28_gp5-stage2\REVIEW.md` and answers its questions (pedal
wahs on or off; the acoustic matches; the local server); then stage 3, jadebeer's
test on the real GP-5 with `gp5/index.html`, once the developer says so. Also due:
the milestone look at the rules (RULES.md). **With the developer:** the reply to
jadebeer (exact firmware versions; may the GP-5's patches be overwritten);
jadebeer's share of the listening; the untested "works on a Mac" wording. 1.3.4 is
live; `gp5` isn't published.

## 2026-12-28: GP-5 test page: results as GitHub issues, no patch files (developer)

**Two additions, approved by the developer** (passed on by the session "Dec 28 · GP-5
stage 1: test"): results come in as GitHub issues, one per test, passed or failed,
with Messenger for chat; and no patch files to send, as the page compares Valeton
Suite's export on the tester's computer. **Why:** testers have little spare time, so
one simple routine to learn, and their patches needn't be public. Built the same day:
DESIGN.md, "As built in stage 2".

**Found while building it: the results file held every patch.** Its log had each MIDI
message whole, so all 100 patches could have been read out of a public issue without
any patch file sent. The file now keeps a message's head and length; requests, names,
settings and acknowledgements stay whole, and so do up to 24 differing bytes per patch,
which are the point of the comparison. **The cost:** after a failed read or write the
bytes themselves aren't in the report; they'd have to be asked for.

**Evidence:** a test runs reads, writes and a failed write with patches of varied
bytes, then looks for any 10-byte piece of them (5 or more not zero) in the results:
none, against over 10,000 in the full log. 492 tests pass; 8 deliberate breaks of the
new code were all caught. In a browser with the simulated pedal the form's title, text
and file name are right; the link was only recorded, so GitHub's form itself wasn't
opened from this page.

**The message to jadebeer is sent** (developer, 2026-12-28, Messenger). It asks for
Test 1 on the live 1.3.4 app (Mac and Vivaldi, GP-200, backup only, then Chrome if
Vivaldi fails); the exact firmware versions of both pedals; and whether the GP-5's
patches may be overwritten later. Questions on Messenger before starting; results as
one GitHub issue per test through Help > Report a problem; stop and ask if anything
unexpected happens. The developer notes that jadebeer may never reply, and that the
same setup would work for another owner willing to help, so the page is written for "a
GP-5 owner".

**Status (start here next session), 2026-12-28, stage 2 built, replaces the ones
above:** topic: GP-5 support. **Next:** the developer reads
`GP-200-testing\2026-12-28_gp5-stage2\REVIEW.md` and answers its questions (pedal
wahs on or off; the acoustic matches; the local server); then stage 3, a GP-5 owner's
test with `gp5/index.html`, once the developer says so. Also due: the milestone look
at the rules (RULES.md). **Waiting for:** jadebeer's answer. **With the developer:**
jadebeer's share of the listening; the untested "works on a Mac" wording. 1.3.4 is
live; `gp5` isn't published.
