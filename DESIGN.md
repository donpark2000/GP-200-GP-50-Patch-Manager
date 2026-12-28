# Design

The agreed direction for GP-200 Patch Manager Web. This file records
**decisions**; the reasoning, evidence, and anything still open live in
[`DEV_JOURNAL.md`](DEV_JOURNAL.md).

## Goal

A browser-based GUI for **bulk backup and restore of Valeton GP-200
patches**, with the same narrow scope as the command-line
[GP-200 Patch Manager](https://github.com/donpark2000/GP-200-Patch-Manager):
it moves whole `.prst` patches between the pedal and files on disk. It is
not a patch editor.

## Platform

- **A static web app hosted on GitHub Pages.** No install, and no
  per-platform executables to build or sign.
- **Talks to the pedal through the browser's Web MIDI API** (SysEx over
  USB-MIDI), the same wire protocol the CLI uses.
- **Supported browsers: Chrome and Edge** (any desktop OS). Safari has no
  Web MIDI, and Firefox's permission flow is awkward. Other community GP-200
  web tools have the same limitation, and users are used to it.
  iPhone/iPad: unsupported in any browser (confirmed 2026-10-02, Edge on
  iPhone). Android: untested.
- **Published from `main` only.** CI tests every pull request and
  publishes to GitHub Pages only on `main`, stamping the commit into the
  page. Work happens on branches; merging to `main` is the deliberate
  publish step, done with the developer's OK.
- **Version: a number and the build** (developer, 2026-12-08). Semantic
  versioning from 1.0.0 (`RELEASE` in `src/version.js`): the last number
  for fixes, the middle for new features, the first for big changes,
  raised by hand with each publish, with the developer's OK. The deploy
  step stamps the commit and date beside it (`BUILD`), so the page, saved
  logs and reports read "1.0.0 (1d481f7, 2026-12-08)". Each publish gets a
  GitHub Release named after the number (`v1.0.0`) with a few lines on
  what changed. The old GP-200 site is left as it is.
- **A folder per publish** (journal, Q7): the published copy keeps the
  code in `v/<commit>/src/` and the pages point there
  (`tools/stamp-site.js`, run by CI). Browsers may reuse a cached file for
  10 minutes, and this way an old cached page can never get newer files.
  The repo and localhost keep the plain `src/`.
- **Plain JavaScript (ES modules), no build step.** What's in the repo is
  what's served. Unit tests run under Node without a bundler.
- **Installable, and opens offline** (developer, 2026-12-14: "Yes, add
  it"). Chrome and Edge can install the site as an app in its own window
  (Help says how). Its files stay at the site root at fixed addresses, since
  the browser keeps an installed app's name and icons by address:
  `manifest.webmanifest`, `icons/` (drawn by `tools/make-icons.js`) and
  `sw.js`, the service worker. `tools/stamp-site.js` fills in the worker's
  list at publish: the page, the manifest, the icons and every file in
  `v/<commit>/`, under a cache named after the commit. Files in `v/<commit>/`
  come from the stored copy (that folder never changes). Every other file
  (the page, the manifest, the icons) comes from the network when there is
  one, so an online visit always gets the newest publish, and from the
  stored copy only when the network fails: their names stay the same, and an
  older copy still in charge once served 1.3.0's manifest to 1.3.1 (journal
  2026-12-15). The page, when a copy of it is stored, waits at most 1.5 s
  for the network and then uses the stored copy (offline the browser took
  about 5 s to give up, a blank window; developer, 2026-12-19: option B,
  1.5 s). So a slow connection can get a stored page one release behind for
  that visit, and a first visit (no copy) waits for the network as long as
  it takes; the manifest and icons keep the plain rule. The log says how
  each page was answered and how long it took. A newer copy takes over once
  every window of the app is closed. An unstamped build (the repo,
  localhost) never registers the worker. The manifest has no `id`, so the
  app's identity is its own folder: an `id` is resolved against the origin,
  and `"./"` made it the same app as Let's Play on the same host (journal
  2026-12-14). Nothing else is sent: the usage
  counts are left to the network as before.
- **A downloadable single-file build is a maybe.** It depends on whether
  Web MIDI SysEx works from a `file://` page; untested, parked (journal, Q3).

## Relationship to the CLI

- The CLI repo stays as it is: a stable, scriptable tool and the
  **reference implementation**.
- Its `PROTOCOL.md` and `PROTOCOL_NOTES.md` are the **spec** for the
  JavaScript port. This repo doesn't copy them; it links to them and records
  only what's new or different in the browser.
- File names match the CLI's so outputs can be compared one-to-one:
  - one slot: `<slot>_<name>.prst` (e.g. `34A_Clean.prst`)
  - all slots: `gp200_all_patches.zip`, whose entries use the same names
  - a range: `gp200_<start>_to_<end>.zip` (e.g. `gp200_34A_to_36D.zip`)

## Credit and licensing

Protocol knowledge that came from other projects is credited in the
README and in the source file that implements it. Not in the page's
footer (developer, 2026-10-02: the README is enough); the footer keeps the
copyright and GPL-3.0 notice. The CLI's rules carry over unchanged:

- **GP200 Studio** (GPL-3.0): the SysEx message formats and `.prst`
  layout were ported from it (via the CLI). Credit by name, with a link.
  This project is GPL-3.0 too.
- **RigSheet** (all rights reserved): read-only cross-check only.
  Independently confirmed *facts* may be used and credited; RigSheet's code
  and text are never copied. Credited for the upload addressing (in the
  write code and the README), but **not recommended** as
  a tool (developer, 2026-10-02: its UI is too hard to follow). GP200
  Studio is the only editor the README and page point users to.

## Architecture

Two layers, kept strictly apart:

1. **Protocol core** (`src/core/`): Web MIDI I/O, SysEx framing, slot
   reads, normalization, `.prst` building. No DOM or UI code, so it can be
   unit-tested in Node against a fake MIDI device.
2. **UI** (`src/ui/`): two pages on the same core. `index.html` is the
   designed interface. `test.html` is the bare test page that proved the
   core on hardware, kept as a reference: a fault that also shows there
   is in the core, one that doesn't is in the new UI. Labelled as a
   developer page and **not published** (developer, 2026-10-02): run it
   on localhost, or publish it temporarily by running the CI workflow by
   hand with "include test page" ticked; the next normal publish takes it
   down. The proven state is tagged `test-page-proven` (developer,
   2026-10-02: keep the proven interface rather than replace it; one
   repo, so the core is never copied).

**Both pedals in the core** (stage 4, Claude, 2026-12-07; journal "Stage 4
build, step 2"). Publishing copies only the pages and `src/`, so the GP-50
code the app uses lives in `src/core/gp50/` (moved from `gp50/`), the
converter and the effect map included (step 3); the GP-50 test pages and
the command-line runner stay in `gp50/` and import it from there. The
effect map (about 300 KB) loads as a JSON module the first time a file is
converted, so a restore on the same pedal never fetches it. The app reaches either pedal through one interface
(`src/core/pedals.js`): a *kind* (count, labels, file names, file checks,
restore plan; no pedal needed) and a *connection* (connect, read names,
read patches, write with read-back; a write refused unless the user
confirmed), one module per pedal (`gp200-pedal.js`, `gp50-pedal.js`) over
the code each pedal already had. A test follows every import from the
published pages, and from every module in `src/`, and fails on one the
site wouldn't have.

A **debug log** is built in from the start (standards §1): an on-screen log
panel plus "save log to file", including browser, OS, and MIDI port
details, so a user can send it back for support.

## Reliability rules

These are deliberately simpler than the CLI's. See the journal entry of
2026-09-30 for why.

- **Reads: one read per slot.** Then:
  1. Normalize the known-changing bytes to fixed values: the dead bytes
     `0x43` and `0x9F`, `0x2E`, and the tail block, exactly as the CLI's
     `normalize_export_dynamic_fields` does.
  2. Run cheap sanity checks: all 7 chunks arrived, every payload byte is a
     valid nibble (≤ 0x0F), payloads have even length, and the dump is long
     enough to cover the name and all 11 effect blocks.
  3. Re-read that slot only if a read times out or fails a check, up to 3
     attempts in all; then skip it with an error. No "read until two reads
     agree" loop.
- **Writes (phase 2): write, then one read-back compare**, ignoring the
  device-owned bytes and the dead bytes, exactly as the CLI's
  `verify_write_full` does. If the read-back still mismatches (after one
  re-read; the fast pacing reads until it matches), read it **3 more
  times** before calling it a failure: a later full match passes the
  write, and otherwise the log says whether the difference was the same
  in every read (stored in the pedal) or changed between reads (read
  noise). So read noise can't pose as a failed write.
  Report a clear pass/fail. No automatic rewrites (the CLI tries up to 10);
  the user decides whether to retry.
- **Write method: flash upload only**, ported byte-for-byte from the CLI
  (golden-tested), with the fast pacing below. After a restore, **the
  pedal is left on the last slot written**. The CLI's "live" method and
  experimental save-commit are not ported. The CLI's pacing (40 ms between
  the 7 chunks, a 1 s settle, a preset change, 300 ms, the read-back,
  300 ms between patches) stays available as a developer fallback (`?dev`).
- **Pedal-managed bytes: 0x44e and 0x456.** With fast pacing the pedal
  changed these (a 2 became 0) in 44 slots after their read-back had
  matched, and some patches read back differently there until selected.
  Patches that differ only there show identical settings in Valeton's
  editor, CTRL, footswitch and EXP included (journal, 2026-10-01). So the
  verify and `compare-zips` don't fail on them, but report every change.
  Any other byte that changes is still a failure.
- **Fast pacing: the restore's pacing.** Upload with no pauses, read back
  until it matches (up to 3 s), then the preset change; none between
  patches: about 0.11 s per patch instead of about 1.9 s (a full restore
  in about 30 s instead of 8 min). Passed the phase 2 gate and a
  confirming round trip on 2026-10-02 (1,022 writes verified, four
  compares MATCH).
- **What counts as damage** (developer, 2026-10-01): a restore must
  preserve everything that affects how a patch plays, including the CTRL
  button, footswitch and expression-pedal settings, not only the effect
  settings. A byte the pedal changes is acceptable only if it's shown not
  to change any of these; an unexplained change is treated as damage
  until then.
- These rules hold only if the browser's MIDI path behaves like the CLI's.
  The acceptance tests below exist to prove that.

## Designed UI

Agreed 2026-10-02 (journal, "Designed UI: first decisions"); layout still
to be designed.

- **No more words than Valeton's own software** (developer, 2026-12-08,
  a standing rule): "sometimes throwing a lot more words at someone does
  not help - it just turns people off." Users know the app reads and
  writes patches; screens and Help don't pile on reminders or warnings.
- **No ambiguous or contradictory state** (developer, 2026-12-08, a standing
  rule, from the conversion flow): never show a screen whose state information
  is ambiguous or contradicts itself. A screen focused on one action shows
  only changes relevant to that action. In practice: nothing is left looking
  ready to run again after a write (Restore clears its files after a fully
  verified write; Template greys its button until the range, mode or file
  changes), a result is shown once (the changes are in the confirmation and in
  Save notes, not repeated after the write), and a single slot is "slot 75",
  never "75 to 75".
- **"Slot" and "patch" both mean something** (developer, 2026-12-08;
  journal "Slot and patch"). Patches load into slots; a slot can hold any
  patch. A **slot** is a numbered place: it has only a number (choosing a
  range, the start of a restore, what gets overwritten, empty slots, more
  patches than slots left). A **patch** is what's in a slot: it has a name
  and its settings (backing up patches, patch names, converted patches).
  A `.prst` file holds the patch, not its slot; the backup's file name
  (`34A_Clean.prst`) records the slot it came from. On screens, in Help
  and in Claude's messages. Replaces the "patch" for "slot" proposal
  (branch `proposal-patch-wording`, dropped).

- **One page, several screens.** Header links switch screens without
  reloading, so the pedal connection, the selection, picked files and a
  running restore survive (a Help screen can be read mid-restore). Each
  screen has its own address, so Back and bookmarks work. Screens:
  **Back up**, **Restore**, **Template**, **Convert** (2026-12-27; needs no
  pedal, see "GP-5 support"), **Help**: one operation per screen, so the
  list's highlight always means one thing (two control sets above one
  list were ambiguous, developer 2026-10-02).
- **The patch list:** all 256 patches on one screen. Readability before
  fitting without scrolling (developer, 2026-10-02: the first build's
  12 px was too small; a bit of scrolling is fine). One list,
  each entry labelled the way Valeton writes it, "12-A Oldschool Fuzz",
  flowing down 8 columns of 8 banks; a faint line between banks; default
  names greyed. **Always shows what is on the pedal** (developer,
  2026-10-02): read on connect, re-read after every restore or Template
  run (also one that stopped early or had failures), and updated with
  the names the Template's pre-write re-check reads.
- **Slots are chosen as ranges**, not by clicking around the list
  (developer: patches live together in a bank or consecutive banks).
  Back up: From/To; Restore: a start slot. Clicking a patch fills in the
  boxes: first click both ends, second click the other end. **Dragging**
  across the list from one patch to another sets From/To too (developer,
  2026-10-05: it felt natural); on Restore a drag does nothing. The list
  can't be text-selected, so a drag never leaves a browser highlight that
  looks like a range. Each screen keeps its own range. Help's "Choosing
  slots" explains drag, click and typing. The app shows labels as "12-A" and accepts "12A"/"12-a"; file
  names keep the CLI's style (`12A_Name.prst`).
- **The list shows the range before anything runs:** blue for the chosen
  range, the same on Back up and Template (developer, 2026-10-05: Template
  had only a faint outline until a file was chosen); orange for "will be
  overwritten" (Restore; Template's slots to write once a file is chosen,
  its kept slots stay blue), with a switch to show the list as it is now
  or after the write (that is the preview). Range colours are brighter
  than the panels' tints (`--sel-fill`, `--over-fill`) so they stand out.
- **Template screen** (the CLI's `apply-template`, developer
  2026-10-02): one `.prst` into a From/To range, one confirmation for the
  range, then the restore's write, verify and progress. **By default it
  writes only empty slots** and keeps every other patch; "Every slot in
  the range" overwrites them too (the CLI's behaviour). The summary counts
  empty slots and the user's patches, and names the kept ones.
  - **Empty** means the patch name "It's GP-200", nothing else.
  - **Re-checked before writing.** The plan comes from the patch list
    read on connect; just before writing, the range is read again (a
    fraction of a second). If any slot changed (a patch saved on the
    pedal meanwhile, a slot that can't be read), nothing is written and
    the plan is shown again. The CLI instead reads each name right before
    its write; that would add a read to the proven fast write sequence,
    so the check happens once, before the first write.
  - No other name is treated as a template: a patch name doesn't say
    whether it was made as a patch or loaded as a template, and different
    ranges may hold different templates (developer).
  - **Plain wording** (developer): the "template" is any ordinary `.prst`.
    The screen keeps the name Template but says so in a fixed line at the
    top; the button is "Choose a .prst file...", the action "Write to
    range". Help says **why before how** (developer, 2026-10-03): a
    template is a personal starting point that carries the player's
    standards (wah, noise gate and its place in the chain, effects loop
    placement, what CTRL 1/2 do), so patches work alike on stage, and
    different banks can use different templates (clean, metal). Then the
    use cases: new sounds from the template, a block set up for a gig,
    and clearing a range with an exported empty ("It's GP-200") patch and
    "Every slot".
- **Tested with one pedal, said plainly** (developer, 2026-10-05, before
  sharing the site): the welcome page, Help ("Which pedals and firmware?")
  and the README say it was tested with a GP-200 on firmware 1.8.0, and
  other models and firmware are at the user's own risk, back up first.
  **Warn, don't block:** the app can't tell the model or firmware from
  the pedal (journal 2026-10-05), and the developer wants people to try
  it and say whether it worked; Help has a "tell us it worked" link (a
  prefilled GitHub issue) and the problem report asks for the model and
  firmware. The identity reply is logged whole. The write confirmations'
  reminder to back up first was dropped (developer, 2026-12-08: "sometimes
  throwing a lot more words at someone does not help - it just turns
  people off... We do not need to be more verbose than Valeton's own
  software"); the dialog's "This can't be undone except by restoring a
  backup" stays.
- **Other GP-200 tools may stay open** (developer, 2026-10-03, from
  testing with Valeton's editor open): Help says not to use them while
  this app reads or writes, and to reload their patches after a restore
  before editing there. "Close them" is only a "Pedal not found" step.
- **Controls never appear or disappear.** A button stays visible, greyed
  out with the reason next to it, until its inputs are valid. The
  progress line is always there ("Ready." when idle).
- **Opening screen** (developer, 2026-10-02): the home page (`#home`,
  also the page with nothing after the `#`) is a welcome panel: what the
  app does (three lines), what to do first (USB; Valeton's editor can
  stay open but not be used while this app reads or writes), and one large "Connect to pedal" button, with the port picker
  there if the GP-200 can't be told apart, beside a drawing of the pedal
  (a placeholder until the developer's own photos). Until the pedal is
  connected, Back up, Restore and Template show the same panel. Help
  stays reachable.
  - **After connecting: Back up**, with its range filled in as 1-A to
    64-D (in the boxes, not as grey hints). After a lost connection, the
    user returns to the screen they were on.
  - **Connected:** the home page shows "Connected to the pedal" with links
    to the three screens in place of the connect steps and button.
  - **Lost connection** (pedal unplugged, or it stops answering so the
    list can't be read again after a write): the panel comes back with
    the reason under "Connect to pedal". That is the only way to
    reconnect; the header's "Reconnect" was dropped (developer: never
    needed).
- **Header:** "GP-200 & GP-50 Patch Manager" (a link to the home page; the name since step 5, 2026-12-07), the screen
  links, and whether the pedal is connected.
- **Text sizes:** page text 16 px, controls 15 px, the list 14 px when 8
  columns of 16-character names fit, shrinking to 12 px; below a
  1,200 px window the list has 4 columns (14 px down to 12 px). No
  sideways scrolling from 600 px up (measured, journal 2026-10-02).
- **Footer:** "© Donald Parker", GPL-3.0, link to the GitHub project,
  "Stats" (see "Stats"), GP200 Studio (its site, gp200studio.com) as the
  place to build and edit patches, and the app version. No credits (see "Credit and licensing").
- **Not Valeton's** (developer, 2026-10-02: kept out of the footer for a
  clean interface): the welcome page's first sentence ends "An
  independent tool, not made by Valeton.", and Help has an "About"
  section saying it in full.
- **Links to other sites open in a new tab**, so the app (and a
  connection or a running restore) stays open (developer, 2026-10-02).
- **Devices:** designed for desktop/laptop; usable on a narrow window,
  not built for phones. Browsers that can't reach the pedal get a clear
  message.
- **Logs hidden.** Always recorded; "Save log" in Help so a user can send
  it for support. The on-screen log panel only with `?dev`, together with
  the restore-pacing fallback and "Download failed read-backs". The
  write-timing test stays on the test page (`test.html?dev`) only.
- **`?dev&fake`** connects to the test suite's fake pedal instead of Web
  MIDI, to check the screens without hardware. It loads `tests/`, which
  is never published, so it works only on localhost.
- **Fonts:** the computer's own (the list in Arial Narrow where
  installed); nothing is loaded from other sites (the stats counter sends
  a count but loads nothing). The mockup's IBM Plex
  from Google Fonts was dropped so the app has no outside dependency.
- **A write cut off by its pedal going** (developer, 2026-12-11; both pedals
  alike; journal "Real-pedal check fixes"): it stops at once; the result and
  notes count what was verified and name the patch that wasn't confirmed,
  which isn't called written; nothing is ever written to the other pedal (a
  confirmation left open is cancelled, and each pedal refuses the other's
  patches); the chosen file and start slot (or Template's range and mode) are
  kept for when that pedal is worked on again. An unplug while the
  confirmation is still open, with nothing written, clears them as any
  change of pedal does (developer on the retest, 2026-12-12: "I think
  this is OK"). After a fully verified write Restore clears them too.
- **A converted write says so before writing** (developer, 2026-12-12; both
  screens, both directions): the confirmation opens "This patch is from the
  GP-200 and will be converted for the GP-50. The copy is close, not exact.";
  Template's button reads "Write 1 converted patch to N slots"; the file line
  says "converted from the GP-200". No question before converting.
- **Template takes one .prst.** A zip says: "That's a zip. Template needs one
  .prst file; unzip it and choose one." (developer, 2026-12-12).
- **Progress** for anything that takes time: a restore shows a progress
  bar, the slot and patch being written, and the elapsed time; a backup
  (under a second) gets a short status line. **No Stop button**
  (developer, 2026-12-07: dropped; restores take seconds, and the write
  confirmation is where a wrong start or file is caught; it was Claude's
  choice, October). In its place on the progress line, **Save notes**
  (developer, 2026-12-07): greyed until a restore or Template write has
  ended, then saves a text file of it (`gp50_restore_notes_from_<source>.txt`,
  `..._template_notes_...`): the date, pedal, source and app version; the
  result; each patch written, where from and what it replaced, a converted
  one's changes; and what wasn't written (an invalid file, a file that
  didn't fit, a patch not reached because the write stopped). Template's
  notes give a converted template's changes once and list the kept
  patches. After a write the pedal was unplugged in, Home has the same
  button under the result. `writeNotesText` in `src/core/screens.js`.
- **Help screen:** quick start, choosing slots, what a restore overwrites, the
  User-IR/NAM limitation, browser compatibility, troubleshooting
  (permission prompt, pedal not found), Report a problem, About; links
  to the README.
- **Report a problem** (developer, 2026-10-02): support is through
  GitHub issues (free account; public). In Help, not a tab of its own.
  The button saves the log and opens GitHub's new-issue form in a new
  tab, filled in with headings for the user's description, the log
  file's name, and the app version, browser, page, connection, screen
  and last error (`src/core/report.js`). The user drags the log in and
  posts it; the app sends nothing (a link can't carry a file, and is
  kept under 6,000 characters). Help says what the log contains, that
  issues are public, and that the log is only in memory until saved.
  The repo has an issue form (`.github/ISSUE_TEMPLATE/problem.yml`) with
  the same headings for issues opened on GitHub directly; blank issues
  stay enabled for the app's link.
  Browser compatibility (developer, 2026-10-02) names examples that work
  (Chrome, Edge on a computer) and that don't (Firefox, Safari, any
  browser on iPhone/iPad), and says how to tell: the app checks on
  opening and says plainly if this browser can't reach the pedal.

## Stats

Which screens and actions are used, from where, over time (developer,
2026-10-10: "mostly interested in just seeing what is used rather than
debug info"). Same approach as the developer's Web-Games site.

- **GoatCounter** (goatcounter.com, free, donation-supported): no
  cookies, nothing personal kept; country from the visitor's address,
  which isn't stored. The site `donpark-gp200` (`GOATCOUNTER` in
  `src/core/stats.js`). The GP-200 & GP-50 app uses the same site; its
  pages are told apart by their path, `/GP-200-GP-50-Patch-Manager/`
  (Claude, 2026-12-08, for the developer's review).
- **Our own few lines send the counts** (`src/ui/stats.js`), one small
  request each, no script from another site:
  - a **landing** each time a screen is shown, as a page:
    `/GP-200-GP-50-Patch-Manager/` (home), `.../#backup`, `#restore`,
    `#template`, `#convert`, `#help`. A pedal screen shows the welcome panel until
    connected, so that counts as home. The first landing also carries
    the screen size and the referrer when another site sent the visitor.
  - an **action** per screen, as an event named with the prefix
    `gp200-gp50/`, so it isn't counted with the old app's plain names
    (developer, 2026-12-08): `connect` (connected),
    `backup` (a file saved), `restore` and `template` (at least one patch
    written; a cancelled confirmation counts nothing), `convert` (converted
    files saved; Claude, 2026-12-27, for the developer's review).
  - Nothing else: no patch or file names, slots, counts or errors.
- **Only the live site counts** (donpark2000.github.io), not localhost,
  an automated browser or `?dev` (the developer's own testing on the live
  site); the test page has no counter. Each count (sent or not) goes in
  the debug log ("Stats: ...").
- **The dashboard is public**, linked as "Stats" in the footer and from
  Help's "About", which says what is counted (a new tab).

## Both pedals (GP-200 and GP-50)

Agreed with the developer 2026-11-22 (journal, "Big picture for both
pedals"). The GP-50 is the developer's backup pedal.

**Goals:**
- Single patches, ranges, full backup and restore on both pedals.
- Copy patches between the pedals through a mapping of effects: the same, a
  clean rename, close, or no match. Close and no-match ones are reviewed
  with the developer; a patch that can't be copied gives an error saying
  why.
- The GP-200 app isn't put at risk: it isn't changed before stage 4.
- **NAM/SnapTone and user IRs are out of scope for copying** (developer:
  doesn't use them). Backup and restore still carry the patch bytes as they
  are.

**Which pedal a file is for:** decided by its content, never its name.
GP-200: starts `TSRP`, 1224 bytes. GP-50: starts `GP-50`, 552 bytes. Every
file in a zip is checked; a file for the other pedal is refused with an
explanation.

**Stages:**

| Stage | Work | Done when |
|---|---|---|
| 1. GP-50 reliable | The late acknowledgement (Q9); single, range, full backup and restore; interrupted writes | 3 round trips (all 100 moved by one, then put back) match byte for byte; one run by the developer in Edge |
| 2. Effect map | A table in both directions, each control's order and range included | The developer has reviewed the close and no-match lists |
| 3. Copying | A converter that refuses with a reason, or lists what it changed | Tests pass; patches read back right on both pedals; the developer has listened |
| 4. One app | Detects the pedal; GP-50 in the GP-200 screens | Suite passes; a full round trip on each pedal; one run in Edge |

**Stage 4 scope** (developer, 2026-12-06; journal "Stage 4: scope
decided"):
- **For the developer's two pedals.** The app serves the developer's use
  (the GP-50 as a backup for the GP-200) and says it's for the GP-200 and
  GP-50, tested with those; not a tool for the whole GP family. The code
  is open for anyone to adapt to another pedal.
- **Name: "GP-200 & GP-50 Patch Manager"** (developer, 2026-12-06:
  "the simplest and most accurate"). Where it's served from is still open
  (journal, "Stage 4: name").
- **No pedal-to-pedal copy** (closes Q11). Patches are exported from one
  pedal to a file and imported to the other, converted either way. Copies
  are rare and small (a gig needs about 8 patches), so the extra step costs
  little, and it lessens the chance of going "the wrong way".
- **Conversion in plain view, not transparent.** The user must see that a
  conversion is happening; how, is for the screen design.
- **No screen for changing the mapping rules.** Deferred: revisit only if
  feedback from users asks for it; fixing one patch on the pedal is
  simpler. This replaces the design note of 2026-11-25 (show the rules and
  let users change them, kept in the browser).
- **Only the two pedals** (developer, 2026-12-08; journal "Only the two
  pedals"; widened 2026-12-09 to take the GP-200LT and JR as GP-200s, see
  below). The app connects to a GP-200 or a GP-50 and nothing else; Help,
  Home and the README no longer offer other models "at your own risk".
  Help and the README say other GP pedals could very likely be made to
  work, and invite a fork; `ADDING_A_PEDAL.md` outlines how. A "scan for
  other pedals" button was considered (developer) and not built.
- **The GP-200's port-name rule is narrower than the CLI's** (same
  decision): "GP-200" (or "GP 200", "gp200") not followed by a letter or
  digit (`src/core/pedals.js`). The CLI's rule ("gp" and "200" anywhere)
  stays in `findGp200Ports`, used by the test page.
- **GP-200LT and GP-200JR accepted as GP-200s, reads and writes, untested**
  (developer, 2026-12-09; replaces the exclusion of 2026-12-08). Reasons:
  a user's forum report that GP-200 patches work on both, and Valeton's one
  desktop editor for all three. The port rule also takes "GP-200LT" and
  "GP-200JR" (with or without a space); the pedal is still the kind
  "GP-200". `gp200Variant(name)` (`src/core/device.js`) says "LT" or "JR".
  Home and Help say they have never been tested, use at your own risk, and
  that the app may not be able to tell them from a GP-200. If the port's name
  says LT or JR, a line says so again on connect (also in the debug log). The
  model can't otherwise be told (the identity reply shows no model; journal
  2026-10-05). **No special handling of the JR's 255 patches** (developer:
  a write to a slot it lacks is expected to show an error; no guessing without
  the pedals). Their real port names haven't been seen; the port picker covers
  a name the rule misses. Out of scope still:
  GP-5, GP-100, GP-150, GP-180 (different file layouts, no pedal to test).
  (The GP-5: planned since 2026-12-27, see "GP-5 support".)

**Files on Restore and Template** (stage 4; journal 2026-12-07, "Stage 4
draft, first comments" and "Stage 4 build, step 3"; `src/core/pedal-files.js`):
- Each file's pedal by its content. Files for the pedal worked on go
  through as before, unchanged.
- Files for the other pedal (developer, 2026-12-08, from using the live
  app; replaces the convert-or-cancel question and the report panel before
  the write): **converted at once, in memory, with no question**, in the
  order of the source pedal's own patch labels. The file line says "to be
  converted for the GP-50" and the button "Restore 1 converted patch".
  A patch the converter can't read keeps its place and that patch on the
  pedal is left unchanged, said in the plan, as an invalid file already is.
- **The write confirmation names the conversion** ("Restore 12 converted
  patches to the GP-50?", "The copies are close, not exact.") with a
  **Show changes** fold: one row per patch (where it came from, what it
  becomes and where it goes, its changes, a click opens a row's module table).
- **After the write nothing repeats the changes** (developer, 2026-12-08:
  redundant; replaces "the report is the result"): the result line says
  "Restored 1 patch, converted, all verified"; Save notes has the changes.
  No "Save report" and no "Save converted file" (a backup in the middle of a
  restore; developer: confusing and unnecessary). A fully verified Restore
  clears its chosen files; a failed or stopped one keeps them, to retry.
  Template keeps its file (reused on another range) and greys its button
  until the range, mode or file changes.
- **The confirmation's wording** (developer, 2026-12-08): the title carries
  the count, the slots and the pedal ("Restore 1 converted patch to slot 75
  on the GP-50?", "... to slots 75 to 86 ..."); the text says only what is
  replaced and that a copy is close, not exact.
- The report as the app shows it leaves out the converter's notes on where
  a choice came from ("(Developer's rule, ...)", "(Developer's
  listening, ...)"); they say why, not what changed.
- Files for both pedals in one choice are refused (developer, 2026-12-07),
  with each pedal's count and files; nothing converted or written.

**Both pedals connected, each by its own Connect / Disconnect button**
(developer, 2026-12-07; journal "Both pedals again, each with Connect /
Disconnect"; since 2026-12-27 only for the pedals a scan has found, see "GP-5
support"). Replaces the single "Connect to pedal" (step 4), and the
short-lived "one pedal at a time" (Claude's proposal, agreed, then dropped
by the developer: "I don't recall any reason to change that").
- Under each pedal's drawing on Home, its own button: "Connect GP-200" /
  "Disconnect GP-200", the same for the GP-50. Plugging a pedal in connects
  nothing; its button does. Traffic lights (developer, 2026-12-07):
  Connect green, Disconnect red (both greyed while a job runs). Replaces
  "lit when connected, dark when not", the same day.
- One pedal worked on at a time, picked by its drawing (a connected one)
  or its button in the header. Only a pick changes it (developer,
  2026-12-07): the first pedal connected is worked on, a second one
  connected doesn't change it; disconnecting or unplugging the one worked
  on works on the other if connected; an unplug of the one worked on goes
  Home with the reason.
- After Connect, Home (developer, 2026-12-07: stay on the connect screen).
  Back up, Restore and Template show the welcome panel until a pedal is
  connected; a Connect there changes the address to #home, so the screen
  doesn't seem to jump.
- **Header: a button per pedal, always** (developer, 2026-12-07), in place
  of "Not connected" / "Working on": the one worked on filled in its
  colour, a connected one outlined (click to work on it), one not
  connected faded and not clickable ("GP-50: not connected. Connect it on
  Home" on hover).
- **The pedal worked on is always a connected one:** the connections and
  the pedal worked on change in one function only (a test checks it), and
  the home page never shows a pedal as worked on that isn't connected (the
  first try showed the GP-200 as "working on it" with only the GP-50
  connected: journal "Two pedals on real hardware").
- **A pedal counts as connected only once it answers**: the GP-50 its
  settings read (as before), the GP-200 its identity reply or, failing
  that, a read of 1-A (it used to go ahead with neither).
- A change of the pedal worked on clears both screens' files and boxes (but
  see "A write cut off by its pedal going")
  (developer, 2026-12-07, "Yes, clear them"; the pedals label patches
  differently, and a file chosen for one pedal would be the other's after
  the switch).
- The manual port picker, since 2026-12-27: folded under the scan button
  ("Pedal not listed? Pick its ports") while ports are left over that could
  be a pedal not found, unfolded when the scan couldn't place one. It asks
  which pedal, its input and its output. It says to pick only that pedal's
  own ports: the app works with no other pedal (developer, 2026-12-08).
- The saved log tells the browser's view of the ports ("as the browser sees
  them": plugged-in ports stay open) from the pedals connected in the app.

Two more for the same time (developer, 2026-12-06; not for now):
- **Audit on connect.** After the read on connect, check every patch's
  effect codes against the effect map. Codes it doesn't know (newer
  firmware) -> a notice ("N patches use effects this app doesn't know
  yet"), warn, don't block, and the codes in the debug log. The app can't
  read the firmware version, so this is how new firmware shows up.
- **Unknown effect when copying** (Q24, closed 2026-12-06): a best guess,
  the module switched off, and a line in the patch's report naming the
  code and the guess; never a refused patch. For the developer's own
  pedals: review each firmware update and extend the map if needed.
  **The guess** (developer, 2026-12-07, option A; built): the target
  pedal's own default effect for that module, switched off at its
  defaults, in the module's place in the chain; no CTRL switches it on
  (`gp50/CONVERSION_RULES.md` 2.6).

Stage 1 done 2026-11-23 (journal, "GP-50 Edge run with a power cycle").
Stage 2 done 2026-11-23: the developer reviewed the map ("as good as it is
going to get without sound tests").

**GP-50 writes** (Claude, stage 1, from hardware tests; journal 2026-11-22,
"GP-50 stage 1"). Unlike the GP-200's rule of no automatic rewrites:
- An acknowledgement not in 1 s, or the pedal's `14 08 01` ("not stored"),
  starts that patch again, up to 3 attempts. Before starting again, one read
  (the selected patch number) brings out a held-up acknowledgement, then
  quiet for 1 s. The pedal drops a half-sent patch, whatever the cut, and
  takes the next write whole; a read during a write makes it answer the
  last frame `14 08 01` and store nothing.
- **Expression pedal settings aren't kept by the pedal from a write**
  (hardware 2026-12-13; Valeton Suite's import too). A read-back differing only
  in those records being at their defaults passes (developer, 2026-12-13), and
  the result line and Save notes say which patches to set by hand, and to what.
  The files keep the settings, so they work if Valeton fixes it.
- Every patch is still read back and compared, and any other problem (an
  unknown answer, one acknowledgement too many, a read-back difference)
  stops the run.
- Writing to the selected patch is allowed: the pedal stays on it, and its
  current patch reads as the new one at once (not yet listened to).
- Pace (journal 2026-11-23, "GP-50 speed"): each frame as soon as the last is
  acknowledged, 0.1 s before and after a patch, 50 ms after each read. The
  runner asks which patch is selected only before the first patch and after
  the last; the pages before every patch, for their guard. Speed was never
  bought with a check: every patch is still read back, and a patch is
  overwritten only if its contents are in the reference.
- **The runner's reference check asks** (developer, 2026-11-25): before the
  first write, every patch to be overwritten is read; if any isn't in the
  reference, or there's no reference, nothing is written and the runner
  exits with 2, listing them, for Claude to ask the developer.
  `--skip-reference-check` (the developer's explicit instruction only)
  writes without it. The same for `gp200-restore`.

All the mapping and conversion rules below, gathered in one place, with the
unmappables still open: `gp50/CONVERSION_RULES.md`.

**Effect map** (stage 2; journal 2026-11-23, "GP-50 stage 2"):
- **From Valeton's own files**, read where the GP-200 editor and Valeton
  Suite install them, by `tools/make-effect-map.js`, into
  `src/core/gp50/effect-map.json` and the review page `gp50/EFFECT_MAP.md`. Never
  edited by hand; a test fails when they're stale (skipped where Valeton's
  programs aren't installed). Only facts are kept, not Valeton's text.
- **Judgments are apart**, in `gp50/effect-map-choices.json`: near matches
  for an effect the other pedal lacks (each with its reason, reviewed by the
  developer) and codes the two files describe differently. The tool refuses
  a choice whose names no longer match Valeton's files.
- **Positions:** a setting's place is the GP-200 control's `ID` (not
  `idx`) and the GP-50's `algId`. The same effect may keep a setting in a
  different place on each pedal (cab Volume, three delays' Time and
  Feedback); the map moves it.
- **Classes,** each direction: *same* / *rename* (every setting carried
  over), *close* (a setting dropped or limited, or a near match by hand),
  *stand-in* (below), *conflict* (listen first), *none* (that module is left
  out, and the user told), *out of scope* (NAM/SnapTone, user IRs). A control
  the source lacks gets the target's default.
- **Near matches by kind** (developer, 2026-11-23): an effect the other
  pedal lacks goes to one of the same kind (a compressor to a compressor, a
  high-gain amp to a high-gain amp, a cab of the same maker and speaker
  layout), since changing one module is easier than building a patch. Only
  effects with nothing like them stay *none*. Between two different effects
  controls pair by name only, never by position.
- **Stand-ins** (developer, 2026-11-23): an effect with nothing like it (the
  GP-200's Step Filter, Ring Mod, Auto Swell, Hold, Freeze, Bit Smash: special
  effects, rarely used) goes to the GP-50 as a chorus, **switched off**, at its
  defaults, so the module is there to use. The GP-50's PRE module can't hold
  a chorus, so there it's COMP4 (Crier for Step Filter, a filter like it), and
  in NR its only gate: one stand-in per module the effect can sit in. No
  setting is carried. The GP-200's Volume module has no GP-50 module to go to,
  so it stays *none*.
- **The user is told** what was substituted, dropped or limited in each
  converted patch; how, is for the UI (stage 4).
- **A copy needn't be perfect** (developer, 2026-11-23): a close conversion,
  said plainly, is worth having.

**Converter rules** (stage 3; developer, 2026-11-23):
- **Expression pedal: carried both ways** (developer, 2026-12-13; replaces
  "off on the GP-50"), for an external pedal in the GP-50's jack. That pedal
  works **one thing** per patch. The GP-200's has two settings, Mode A and
  Mode B (the switch under the toe), and a patch says which it starts in.
  - **GP-50 to GP-200:** volume, with its range, to Mode A, Mode B left as the
    default wah; anything else to Mode B, Mode A left as the volume. The patch
    starts in Mode A.
  - **GP-200 to GP-50:** Mode B's setting if the patch starts in Mode B or Mode
    B was changed from the default (the wah's Position, 0-100), otherwise Mode
    A's. Of a mode's up to three settings, the first that can be copied; if
    Mode B has none, Mode A's.
  - Only 0-100 knobs are copied, the one kind whose stored range is confirmed
    (Claude, for review).
- **A wah or pitch effect the pedal worked is switched off** on the GP-50
  (developer), so with no pedal plugged in it doesn't sit at one setting; other
  effects keep the on/off they had. Pitch effects: Pitch, P-Bend, Harmonizer
  (Claude, for review; Hammy counts as a wah). What the GP-50 plays on an
  assigned setting with no pedal is **not known**: to be listened to.
- **What the pedal is to work takes a shared module from an effect that's off**
  (developer, 2026-12-13); an effect that's on keeps it.
- **A stand-in stays off:** a CTRL or footswitch assignment that would switch
  it on is dropped too.
- **Patch names, GP-200 to GP-50: Valeton style** (developer, 2026-11-23).
  The GP-50 takes 10 characters (its display and Valeton Suite allow 10,
  though the file has room for 16; developer), the GP-200 16. A name that
  fits is kept as it is; otherwise, stopping once it fits: keep a 1-2 digit
  number at the end (not one that's part of a word, as in "BE100"),
  Lead→LD and Clean→CL, drop "of", "the", "a", "and", "in", run the words
  together (brackets dropped: "Fat Bird (Wah)" → "FatBirdWah"), then cut. As Valeton names its own GP-50 patches ("LuxuryRiff", "Smooth
  LD"). Two names that still come out the same are kept and the report says
  so (duplicate names are allowed). GP-50 names fit the GP-200 unchanged.
- **Where each effect goes** (Claude, stage 3): to the module its target
  effect belongs in. When two want one module (the GP-200's PRE and WAH both
  go to the GP-50's PRE), one that will be on, on the target pedal, wins
  over one that won't, then the module's own effect, then the earlier in the
  chain; the other is left out and reported. "On, on the target" (developer,
  2026-11-25, decision 3: keep an effect the pedal can use, in its state):
  a stand-in, and a wah or pitch effect the expression pedal worked going to
  the GP-50, are off there whatever they were, so they rank as off; the report says one was
  on but would be off.
- **A cab's Low Cut and High Cut** (the GP-50 has neither) at their off ends
  (19 / 20001 Hz) cut nothing: dropped, or set there, without a note; one
  that is set is noted with its value (developer, 2026-11-25, decision 4). A
  cab that is a close match only for those, with no reason given, is then
  said no more about than a rename.
- **Chain order follows the source pedal**; a module with no source goes
  after the one before it in the target's default order. The GP-50 lets the
  gate (NR) be moved, and its place hardly matters with digital effects,
  as long as it's before delay and reverb, where it would cut the repeats
  short (developer, 2026-11-23). Tempo and patch
  volume are carried. The GP-200's volume module (a volume pedal) has
  nowhere to go and isn't reported; a GP-50 patch gets the GP-200
  skeleton's.
- **CTRL 1 and 2 are carried** (developer, 2026-11-24: both pedals have two
  CTRL switches by default; the developer's own patches use CTRL 1 for DST,
  CTRL 2 for MOD). Each module on a CTRL goes to the module its effect went
  to; it's left out, and reported, when that module's effect didn't go over,
  is a stand-in, or is a wah or pitch effect switched off for the expression
  pedal. A CTRL
  switches several modules on both pedals (developer, 2026-11-24): any of the
  11 on the GP-200, up to 3 on the GP-50. GP-200 to GP-50: of the modules that
  can go over, the 3 highest in the developer's ranking are kept and the rest
  reported: DST, EQ, DLY, MOD, RVB, PRE, CAB, AMP, NR, VOL, WAH (developer,
  2026-11-24; never needed in the developer's backup: at most 3). A module
  that can't go over doesn't take a place. The GP-200 has CTRL 1-8 (all 8
  footswitches can be CTRLs; in patch select mode, the developer's only mode,
  just CTRL 1 and 2): CTRL 3-8 have nowhere to go on the GP-50 and are
  reported; from the GP-50 they're none. Layouts confirmed on both pedals
  (journal 2026-11-24, "CTRL confirmed" and "GP-200 CTRL: eight masks").
- **A tempo-synced Time or Rate** is carried as the note length it holds
  when the target is synced too, otherwise set to the target's default.
- All of these are in the patch's report, in playing order. A same or
  renamed effect isn't (nothing was substituted). Layouts and what isn't
  confirmed: `src/core/gp50/convert.js`, journal 2026-11-23 "Stage 3: patch layouts".
- **Round trips with no pedal** (`tools/round-trip.js`, `gp50/roundtrip.js`;
  journal 2026-11-25): a backup sent to the other pedal's format and back,
  every difference explained by a report line, by a written rule, or
  listed as unexplained; a second trip must change nothing. For a GP-200
  backup, `--pairs` makes A/B pairs (A unchanged, B through the GP-50
  format) for listening on the GP-200 alone.
- **Module sound tests** (`tools/sound-tests.js`, `gp50/sound-tests.js`;
  journal 2026-11-26): for each GP-200 effect whose GP-50 copy is another
  effect, a bank on the GP-200 alone: A the effect at its defaults, B the
  map's pick, C and D other GP-50 effects the GP-200 also has, each at what
  a copy would carry from A, through one neutral amp and cab, everything
  else off. The alternatives and chains are judgments, apart in
  `gp50/sound-test-choices.json`; a test fails when an effect is in neither
  its tests nor its "not tested" list. A zip per module from a start patch
  (32-A) to 64-D, split where it doesn't fit, each checked as Restore reads
  it.
  **A tweak heard in a test becomes an offset** (developer, 2026-11-27):
  the difference between the copy and the setting the developer chose at
  A's defaults is added to the patch's own setting in any conversion, per
  pair of effects and per setting, kept within 5-95 (developer: settings
  can misbehave at the ends); the controls are taken as linear. No extra
  tests to find curves.
- **Copying from the command line** (`gp50/cli/run.js copy`): GP-200
  patches are read with reads only (the bridge and `copy.js` refuse anything
  else), converted, and written to the GP-50; `convert` makes files for the
  other pedal without one. Both save a listening sheet.

**Working rules:** Claude works through a stage without approval at each
step and reports at the end of each, or when hands, ears or a decision are
needed (power cycles and listening are saved up).
- **From 2026-11-25 (developer: no patch on either pedal is precious):** the
  runner may write patches anywhere on both pedals without asking first,
  with no backup before a run (developer: it has costs), after a usage check
  (no write run when a limit is nearly used up). The rules are in CLAUDE.md. They replace the GP-50's budget of about 2,000 writes and the
  GP-200's limits (planned patches only, the developer's 1-A to 50-A off
  limits).
- **GP-50:** patch writes only, any slot: no firmware, global settings or
  unknown commands. Writes are still counted in the journal.
- **GP-200:** patch writes only. From 2026-11-24 (developer) the runner
  writes GP-200 patches with
  `gp200-restore` (`gp50/cli/gp200.js`): the web app's own restore code
  (connect, plan, fast write with verify), behind a gate that lets through
  only reads, the identity query and editor mode, and whole uploads and
  preset changes to the planned slots; the bridge sends write messages only
  when opened for it. A slot is overwritten only if it still holds what the
  reference backup has (otherwise the runner asks, as above), and every
  written slot is read again at the end.
  `gp200-backup` reads only (`--raw`: bytes as read, without the export's
  zeroing; for the glitch test, journal 2026-12-09). Rules in CLAUDE.md.
- Commit and push to the branch; never merge or publish without the
  developer's OK.
- **Stop and report** if the pedal stops answering, or if any patch changes
  that shouldn't.

## GP-5 support (plan)

Agreed with the developer 2026-12-27 (journal, 2026-12-26 and 2026-12-27).
**Stages 1 and 2 are built (2026-12-28) on the branch `gp5`:** stage 1 tested by
the developer on both pedals, stage 2 on a simulated GP-5 only (journal, that
date); nothing is published, and the published app stays
GP-200 and GP-50 only until stage 5. It replaces, for the GP-5 only, "Only the two pedals"
and the GP-5's place in "Out of scope still" above.

**Why:** jadebeer, who owns a GP-5 and wrote a
[GP-5/GP-200 converter](https://github.com/jadebeer/gp5-gp200-patch-converter),
is interested in working together. The developer's condition: no published
support for a pedal that can't be tested. With a GP-5 owner testing, it can
be. We build it here; jadebeer tests, listens, has a say in the effect
matches, and can send pull requests, which only the developer merges.

**What changes in the app:**
- **One Home button, "Scan for Connected Pedals"** (developer), in place of
  a fixed Connect button per known pedal, so more pedals can join later
  without crowding Home. It finds the GP-5 from the start (developer). Around
  it (Claude, agreed as part of the plan): Home shows each supported pedal
  found, with its own Connect / Disconnect; a scan connects nothing; several
  can be connected, one is worked on, as now; a GP pedal the app doesn't
  support is named as not supported; the manual port picker stays for a
  name the app can't place, and asks which pedal it is.
- **A source and a target** wherever the code assumes "the other pedal"
  (`src/core/pedal-files.js`, `screens.js`).
- **A Convert screen, with no pedal connected** (developer's idea): choose
  files or a zip (their pedal known by content, as now), pick the target
  pedal, read the report, save the converted files as a zip. The converter
  needs no pedal already. Restore still converts by itself, and still has no
  "Save converted file" (developer, 2026-12-08: confusing in the middle of a
  restore); here saving is the whole job. To check: whether it can also work
  in browsers with no Web MIDI, where the app now stops at a message.
- **The GP-5 itself:** its file (507 bytes), backup, Restore and Template.
- **One effect map for the GP-50 and GP-5,** plus a short list of GP-5
  differences (no C-Wah, AC Sim, AC cab or Sync; one CTRL; no expression
  settings), so an improvement to one reaches both. Wahs go to Toucher, the
  GP-5's touch wah (developer: jadebeer's mapping).

**As built in stage 1** (Claude, 2026-12-27, for the developer's review):
- **The scan** (`findPedals` in `src/core/pedals.js`, `scanView` in
  `screens.js`). Home shows a pedal's drawing and Connect only once a scan has
  found it. **Only a scan shows a pedal** (developer, 2026-12-28, from testing;
  replaces Claude's choice, that after the first scan a pedal plugged in shows
  by itself): unplugging one removes it at once, and plugged back in it waits
  for the next scan (`portsSeen` in `src/core/pedals.js`). A GP pedal the app doesn't work with is named by the number in its
  port's name (the GP-5 too, until stage 2). Its ports are never
  offered in the port picker.
- **Source and target:** every conversion names both. `CONVERTERS` in
  `pedal-files.js` lists the pairs, and `targetsFor` what a pedal's files can
  become; a third pedal is an entry there.
- **Convert** (`src/core/convert-files.js`). The target is filled in when only
  one is possible. Several patches save as
  `gp50_converted_from_<chosen file>.zip`, one as a `.prst` under its own
  name. Files in the zip carry the target's first labels in order
  (`00_`, `01_`, or `1A_`, `1B_`), so Restore keeps the order; more patches
  than the target has slots get plain numbers (`000_`). A patch that can't
  be converted is named and its number left out. It works in a browser with
  no Web MIDI (tried in Chromium with Web MIDI taken away; Firefox and
  Safari themselves not tried).
- Unplugging the pedal worked on doesn't leave Convert, unless a write was
  cut off; then Home shows the result, as from any screen.

**As built in stage 2** (Claude, 2026-12-28, for the developer's review; journal,
that date). Tested on a simulated GP-5 only:
- **The GP-5's file and messages** share the GP-50's code: `GP5_FORMAT` beside
  `GP50_FORMAT` in `src/core/gp50/protocol.js`. 507 bytes, told by its content; a
  patch is written in 26 frames (GP-50: 29). `src/core/gp5-pedal.js` is the pedal:
  100 patches, 00 to 99, files `gp5_...`.
- **One effect map:** `gp50/effect-map-choices.json` has a `toGp5` part with only
  the GP-5's differences, and `gp5View` in `effect-map.js` works out the GP-5's
  four directions from it and the GP-50's map. GP-50 to GP-5 is direct, not by way
  of the GP-200. The rules: `gp50/CONVERSION_RULES.md`, section 10.
- **The scan** finds the GP-5 as a pedal like the others; its Home card says it is
  still being tested.
- **Writing to a GP-5 is off in the app** (Restore and Template greyed out, with
  the reason) until the test page, in the same browser, has matched all 100 patches
  with Valeton Suite's export and the owner has agreed. To be taken out at stage 5.
  The simulated pedal is exempt (`?dev&fake`), unless `&guard` is added.
- **The test page,** `gp5/index.html`, not published: connect; read the names; back
  up twice and compare; compare with Suite's export; the owner's OK; write one
  patch and put it back; move every patch by one; put them back. Each step says
  what it checks and waits for the one before. `?fake` runs it on a simulated
  pedal. It is written for any GP-5 owner and names nobody.
- **Its results come in as GitHub issues, one per test, passed or failed**
  (developer, 2026-12-28; Messenger stays for chat), the same routine as the app's
  Report a problem. The last button saves one results file, the log inside, and opens
  GitHub's new-issue form with the test and pass or fail in the title, and the steps,
  app version and browser filled in. The tester drags the file in and presses Create.
  The page says that issues are public and that the log lists patch names.
- **No patch files to send** (developer, 2026-12-28): the tester picks Suite's export
  on the page, which compares it on their computer. Only the result is reported: how
  many were compared and matched, and which patches and bytes differ. The MIDI
  messages in the log hold every patch whole, so the results file keeps only each
  one's head and length (Claude, to keep to this; `withoutPatches` in `gp5/steps.js`).
- **Assumed, for a real GP-5 to settle:** an empty patch is named "GP-5"; its port's
  name has "GP-5" in it; its firmware is read as the GP-50's is (if that reply can't
  be read, connecting goes on without it).

**Stages,** all on one branch, published as one release:

| Stage | Work | Done when |
|---|---|---|
| 1. App changes | The scan button, source and target, the Convert screen | Suite passes; the developer has tried it with the GP-200 and GP-50, and with no pedal |
| 2. GP-5 support | Files, conversions, backup, Restore, Template, and a guided test page for a GP-5 owner | Suite passes on a simulated GP-5; the 50 factory patches convert with no leftover Sync or Trail values and no CTRL 2 nobody set |
| 3. On a real GP-5 (jadebeer) | In this order: back up; compare with Valeton Suite's own export; write one patch; move every patch by one, then put them back | The backup matches Suite's export byte for byte; every patch reads back right after both moves. Each step passes before the next starts |
| 4. Listening (jadebeer) | Converted patches loaded in bulk with Restore; matches adjusted | jadebeer and the developer agree the matches are good enough |
| 5. Publish | One release: credit to jadebeer (a mention and a link to the converter's repo: jadebeer's choice, 2026-12-28), the firmware tested, README, Help and `ADDING_A_PEDAL.md` | The developer's OK |

If testing stops partway, stage 1 can be released with the GP-5 left out.

**Testing on someone else's pedal:**
- Run from the branch on their own computer (localhost: Node and Python,
  which jadebeer's project needs already), so nothing untested is public.
- The automated suite uses simulated pedals and proves nothing about a real
  GP-5; the test page does. It has numbered steps, each saying what it
  checks, a pass or fail for each, and one button that saves the results
  and the log and opens a GitHub issue for them.
- Reads come first. Nothing is written until the backup has matched and the
  owner has agreed to writes on their pedal.

**Built with Claude's choice, for the developer to confirm** (`gp50/CONVERSION_RULES.md`,
section 10): what the acoustic simulators and acoustic cabs
become (jadebeer's converter has no match either; try candidates by ear);
whether a wah the expression pedal worked is on or off as Toucher (Claude
suggests off, as rule 5.2 does for the GP-50, said in the report: built so). **By
stage 5:** whether the app's name, "GP-200 & GP-50 Patch Manager", changes.

## Phases

### Phase 1: read-only backup

- Connect to the pedal (auto-detect the port; let the user pick if
  ambiguous).
- **Patch list:** all 256 patches, each with its label and name (see
  "Designed UI"; replaces the earlier 64 × 4 grid).
- **Selection:** a From/To range (see "Designed UI"; replaces the
  earlier click/shift-click idea).
- **Export:** disabled until the range is valid. One slot downloads a
  `.prst`; several download a `.zip`.
- Progress while reading, since reading all 256 slots takes a while.
- *Status: core and bare test page built; gate passed. Export-all matched
  the CLI's byte-for-byte on the developer's first computer, and from the
  hosted site matched the backup on both computers (see the journal).*

### Phase 2: restore

- Choose a **starting slot**, then pick `.prst` files or one `.zip` with
  the file dialog.
- **Preview before writing:** show a "file → slot (replacing *current
  name*)" table and ask for confirmation. The browser doesn't guarantee the
  order of picked files, so the preview is where the user confirms what
  lands where.
- **Order and placement follow the CLI:** by leading slot label if every
  file name has one, otherwise alphabetical; consecutive slots from the
  start slot; an invalid file keeps its slot position (that slot is left
  unchanged); nothing past 64D. Plain `.prst` files get the same ordering
  rule as a zip, because the browser's file order isn't reliable.
- *Status: built in the bare test page (section 3, "Restore") and
  confirmed on real hardware on the developer's first computer: scratch-slot
  writes with changed content, then a full 256-slot round robin (see the
  journal). Phase 2 gate passed with the fast pacing on both computers,
  the second from the hosted site (2026-10-02).*
- Show the **User-IR / NAM (SnapTone) warning** in the preview (CLI README,
  "Known limitations"; `PROTOCOL_NOTES.md` Finding 11).
- Write method (flash vs. live) is chosen by the app, not the user, based
  on whichever is confirmed on hardware at the time.

### Later

- Load one template into many slots: now planned as the Template screen
  ("Designed UI").
- Anything else users ask for.

### Out of scope

The CLI's diagnostic commands (`diag-write`, `calibrate-settle`, `reread`,
`drift`, `raw-sweep`, `soak`). They were research tools for learning the
protocol; the CLI still has them.

## Acceptance tests

### Phase 1 gate: CLI comparison

1. Run CLI `export --all` and the web app's export-all against the same
   pedal.
2. Compare the **files inside** the two zips (not the zip files
   themselves, since timestamps and ordering differ) with the compare
   script.
3. **Expected: byte-identical**, since both normalize the same bytes. Any
   difference gets investigated.
4. Repeat several times, **on both of the developer's computers**.

This tests the Web MIDI transport *and* the JavaScript port's parity with
the Python logic at the same time.

### Phase 2 gate: real round trip

Writing a patch back to where it came from proves nothing, because a write
that silently did nothing would still pass. So:

1. Export all → **backup A** (with a CLI backup kept as a safety net).
2. Write something *different* (e.g. restore A shifted by one slot).
3. Export and confirm the change actually landed.
4. Restore A with the web app.
5. Export all → must match A exactly.

**Pass criteria for the fast pacing** (agreed 2026-10-01): steps 2-5 with
the fast pacing, compared with `compare-zips` (`--shift 1` for step 3).
MATCH means every byte matches except the ones the CLI already ignores and
the pedal-managed bytes, which are listed but don't fail. Both compares
MATCH and every write verified: the fast pacing ships. Anything else: only
that difference gets investigated.

Restoring A from 1B shifts every patch up one slot: 1A is left as it is,
and the 64D file doesn't fit and isn't written (the preview says so). A
shifted write only proves something where neighbouring patches differ;
runs of identical patches (blank templates, factory defaults) can't show
whether their writes landed. Step 3 therefore compares each slot with A's
patch from the slot below, and counts how many slots really changed.

## Parity with the CLI

`tools/make_golden.py` runs the CLI's own Python functions on a set of
test dumps and saves the results as fixtures. `tests/golden.test.js`
requires the JavaScript port to reproduce them byte-for-byte: `.prst`
contents, file names, displayed names, and User-IR/NAM detection. Re-run the
generator whenever the CLI's export logic changes.

**Valeton's "PARM" header at 0x28** (developer, 2026-12-10: "Yes for
sure"). Every GP-200 file has Valeton's 6 bytes at 0x28-0x2D (`MRAP 94 04`:
the patch data's tag and length, as in every file Valeton's editor
exports). The CLI's overlay, and so this app's, used to put the dump's
first 6 bytes there (`00 00 04 00 01 00`, the pedal's message header), and
Valeton's editor can't import such a file: it crashes or writes junk
(journal 2026-12-10, "Confirmed: the missing PARM header"). Fixed here in
1.1.2, and in the CLI and the original web app on 2026-12-12 (journal "The
older apps brought up to date"), so the formats match again. The upload
starts at 0x2E, so a restore is the same with or without them, and older
backups without the header still restore. The golden tests passed
throughout because the CLI's test dumps were cut from `.prst` files and
already hold the header; the fake pedal now sends a real dump's first
bytes.

## Process

This project follows the `software-project-standards` practices: debug
output per feature, a test per feature, one-command regression suite, and a
running journal (`DEV_JOURNAL.md`). See `CLAUDE.md`.
