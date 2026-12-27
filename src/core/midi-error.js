// What to say when the browser refuses or fails a Web MIDI request, for the
// screen and for the log. No DOM here; the page asks the browser for the
// permission state (src/ui/app.js, src/ui/testpage.js).

/** The browser refused: not allowed, or the page isn't secure. */
export const isMidiBlocked = (e) => e?.name === "SecurityError" || e?.name === "NotAllowedError";

/**
 * The line shown under a Connect button. The installed app has no address
 * bar, so this names the browser's site settings, not an icon.
 * @param {unknown} e the error
 * @param {string} what "GP-50", "GP-200", or "" for the scan and the test page
 * @param {boolean} [byHand] its ports were picked by hand, with the picker's own Connect
 */
export function midiErrorText(e, what, byHand = false) {
  const again = byHand ? "press Connect again" : what ? `press “Connect ${what}” again` : "try again";
  return isMidiBlocked(e)
    ? `MIDI access was blocked. Allow MIDI devices for this site in the browser's site settings, then ${again}.`
    : `Couldn't connect${what ? ` to the ${what}` : ""}: ${e?.message ?? e}${what ? `. Check that ${byHand ? "these are its ports and it's" : "it's plugged in by USB and"} turned on, then ${again}.` : ""}`;
}

/**
 * The log line that says what the browser actually answered, so a "blocked"
 * can be told apart (denied by the user, by a setting, by the page's context).
 * @param {unknown} e the error
 * @param {string} permission the browser's state for sysex MIDI: granted, denied, prompt, or why unknown
 */
export const midiErrorLogText = (e, permission) =>
  `MIDI request failed: ${e?.name ?? "error"}: ${e?.message ?? e}; permission now: ${permission}`;
