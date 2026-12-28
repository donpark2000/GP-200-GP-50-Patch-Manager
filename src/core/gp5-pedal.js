// The GP-5 behind the app's pedal interface (DESIGN.md, "GP-5 support"; the
// interface is described in pedals.js). The messages are the GP-50's and the
// file its shorter sibling, so nearly all of it is gp50-pedal.js; here is what
// is the GP-5's own. No GP-5 has been seen by us: what is assumed says so.
// No DOM code.

import { Gp50Pedal, smallKind } from "./gp50-pedal.js";

/**
 * 100 patches, 00-99, as the GP-50 (its manual). The empty patch's name isn't
 * known: "GP-5" is assumed, as the GP-50's is "GP-50". If it's another,
 * Template's "empty slots only" finds none and writes nothing.
 */
export const GP5_KIND = smallKind({ kind: "GP-5", filePrefix: "gp5", emptyName: "GP-5" });

/** A connected GP-5. */
export class Gp5Pedal extends Gp50Pedal {
  constructor(opts) { super(opts, GP5_KIND); }

  /**
   * The settings reply gives only the firmware, for the log, and a GP-5's
   * hasn't been seen: one that can't be read doesn't stop Connect. The
   * selected patch, asked next, shows whether the pedal answers.
   */
  async _readFirmware() {
    try {
      return await super._readFirmware();
    } catch (err) {
      if (this.device.closed) throw err;
      this.log.warn(`GP-5: its settings couldn't be read (${err.message}); going on without the firmware version`);
      return null;
    }
  }
}

// ---- Until a real GP-5 has passed the test page --------------------------------

/** Where the test page (gp5/) keeps the go-ahead for writing, in the browser. */
export const GP5_WRITES_KEY = "gp-pm-gp5-writes";

/**
 * Why nothing may be written to a GP-5 yet, or null (developer, 2026-12-27:
 * not until its backup has matched Valeton Suite's export and its owner has
 * agreed). Goes away when the GP-5 is published (stage 5).
 * @param {string|null} stored what the test page saved under GP5_WRITES_KEY
 */
export function gp5WriteBlock(stored) {
  let ok = false;
  try {
    const v = JSON.parse(stored ?? "null");
    ok = v?.matched === 100 && v.agreed === true;
  } catch { /* not ours: no go-ahead */ }
  return ok ? null : "Writing to a GP-5 is off until the GP-5 test page has checked a backup";
}
