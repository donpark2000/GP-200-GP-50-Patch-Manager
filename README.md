# GP-200 & GP-50 Patch Manager

A browser-based tool for **bulk backup and restore of patches on the Valeton
GP-200 and GP-50** over USB-MIDI, and for **copying patches from one pedal to
the other**, converted, with a report of what changed. It grew out of
[GP-200 Patch Manager Web](https://github.com/donpark2000/GP-200-Patch-Manager-Web)
and the command-line
[GP-200 Patch Manager](https://github.com/donpark2000/GP-200-Patch-Manager).

**Use it here:** <https://donpark2000.github.io/GP-200-GP-50-Patch-Manager/>
(Chrome or Edge on a computer). The earlier GP-200-only app stays where it
is, with no further development planned:
<https://donpark2000.github.io/GP-200-Patch-Manager-Web/>.

**Tested with the developer's own pedals: a GP-200 on firmware 1.8.0 and a
GP-50 on firmware 1.1.0.** Other firmware versions haven't been tested: use
them at your own risk, and **back up before writing anything**.

**These two pedals only** (the GP-200LT and GP-200JR connect as a GP-200
but have never been tested: use them at your own risk). The app connects to a GP-200 or a GP-50 and to no other pedal. Other pedals in the Valeton GP family could very likely be made
to work, but each has its own patch layout, messages and effects. If you have
one, you're welcome to fork this project and add it:
[`ADDING_A_PEDAL.md`](ADDING_A_PEDAL.md) says how to approach it.

## What it does

- Runs in a browser that supports Web MIDI: **Chrome or Edge** on a
  Windows, macOS or Linux computer. Firefox, Safari and every browser on an
  iPhone or iPad can't reach the pedal; the page says so as soon as it opens.
- Nothing to install, and your patches stay on your computer. Connect one
  pedal or both by USB, open the page, press **Scan for Connected Pedals**,
  allow MIDI access when the browser asks, and connect the pedals it finds.
- The list shows every patch on the pedal you're working on (256 on the
  GP-200, 100 on the GP-50). Choose a range by dragging across the list,
  clicking the first and last, or typing them in.
- **Back up** saves one patch as a `.prst` or several as a `.zip`, each file
  named after its patch number and name.
- **Restore** writes `.prst` files or a `.zip` back, from a starting patch,
  to the same pedal or the other one.
- **Copying between the pedals:** back up from one, restore the file to the
  other. The app asks before converting and shows what changed in each patch
  before anything is written. An effect both pedals have is copied with all
  its settings; one without an exact match becomes the closest effect the
  other pedal has. Every patch gets a copy, so a set keeps its order. The
  rules: [`gp50/CONVERSION_RULES.md`](gp50/CONVERSION_RULES.md).
- **Convert** does the same with no pedal connected: patch files in,
  converted files out.
- **Template** writes one `.prst` into a range of patches, by default only
  into empty ones, as a starting point for new patches.
- Every write shows what will be replaced, asks you to confirm, and is
  checked by reading the patch back. **Save notes** keeps a text record of a
  restore. Your own IRs and NAM captures aren't in a backup, only the
  number of the place each patch uses (see Help).
- The page counts, anonymously, which screens are opened and each connect,
  backup, restore, template write and conversion saved (no cookies, nothing about you or your
  patches). The counts are public:
  [Stats](https://donpark-gp200.goatcounter.com/).
- Problems: in the app, Help > Report a problem.

This isn't a patch editor. To create or edit GP-200 patches, look at
[GP200 Studio](https://gp200studio.com/), a full editor
([source](https://github.com/kabir0st/gp200-studio)); this tool covers the
narrower job of backing up, restoring and copying whole banks.

## Credits

The GP-200's SysEx message formats (read requests, upload chunking,
preset-change messages, the nibble encoding) and the way a device dump maps
onto a `.prst` file were reverse-engineered by Kabir S. Tamari's
[GP200 Studio](https://github.com/kabir0st/gp200-studio) (GPL-3.0) from USB
captures of Valeton's own editor. They reached this project through the
command-line
[GP-200 Patch Manager](https://github.com/donpark2000/GP-200-Patch-Manager),
which ported them and then verified and extended them against real hardware.

The GP-200 upload addressing (where the target patch goes in a flash
upload) was found by cross-checking against
[RigSheet](https://github.com/ricardo-mv/rigsheet)'s independent
reverse-engineering. Only that fact is used; none of RigSheet's code or text
is copied here.

The GP-50's message framing, reads, patch write and `.prst` layout come
from facts recorded by Andrew Mercurio's
[valeton-gp50](https://github.com/drewmerc302/valeton-gp50) (MIT) and
[VLTN Tone Studio](https://github.com/grzmol/VLTN-Tone-Studio) (GPL-3.0),
then confirmed on a real GP-50. The effect lists, control positions, ranges
and defaults used for converting come from Valeton's own installed software.

## For contributors

- [`DESIGN.md`](DESIGN.md): what we're building and the decisions behind it.
- [`DEV_JOURNAL.md`](DEV_JOURNAL.md): running notes, findings, and open
  questions.
- [`ADDING_A_PEDAL.md`](ADDING_A_PEDAL.md): how to approach adding another
  pedal, for a person or an AI assistant.
- [`gp50/CONVERSION_RULES.md`](gp50/CONVERSION_RULES.md) and
  [`gp50/EFFECT_MAP.md`](gp50/EFFECT_MAP.md): how patches are converted
  between the two pedals, effect by effect.
- [`LESSONS.md`](LESSONS.md): what building the GP-200 app and the CLI
  taught us, in two pages.
- The GP-200 protocol is documented in the CLI repo's `PROTOCOL.md` and
  `PROTOCOL_NOTES.md`; the GP-50's in the comments of `src/core/gp50/`.

Layout: `src/core/` is the protocol and conversion (no UI code), with one
module per pedal behind a shared pedal interface (`pedals.js`,
`gp200-pedal.js`, `gp50-pedal.js`); `src/ui/` the pages' code (`index.html`
is the app; `test.html`, the developer test page that first proved the core
on hardware, is kept for local use and not published); `gp50/` the GP-50
test pages, command-line runner and effect-map data; `tests/` the Node test
suite with fake pedals; `tools/` helper scripts.

Run the tests (Node.js 20 or newer, no packages to install):

```
npm test
```

Run the page locally. Web MIDI needs `https://` or `localhost`, and ES
modules don't load from `file://`, so serve the folder:

```
python -m http.server 8000
```

then open <http://localhost:8000> in Chrome or Edge. Add `?dev` to the
address for the developer tools, and `?dev&fake` (localhost only) to use the
test suite's fake pedals instead of real ones.

Compare two GP-200 exports patch by patch, e.g. a backup with an export
made after a restore (add `--shift 1` after restoring from 1B):

```
node tools/compare-zips.js backup.zip gp200_all_patches.zip
```

Publishing: CI runs the tests on every pull request, and publishes the site
to GitHub Pages only from `main`. Work on a branch; merging to `main` is the
publish step.

## License

GPL-3.0, same as the CLI. See [`LICENSE`](LICENSE).
