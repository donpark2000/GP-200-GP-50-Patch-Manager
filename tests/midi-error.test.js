// What the page says and logs when a Web MIDI request fails (src/core/midi-error.js).

import assert from "node:assert/strict";
import { test } from "node:test";
import { isMidiBlocked, midiErrorLogText, midiErrorText } from "../src/core/midi-error.js";

const named = (name, message = "x") => Object.assign(new Error(message), { name });

test("a refused request is 'blocked' (NotAllowedError, SecurityError); anything else isn't", () => {
  assert.equal(isMidiBlocked(named("NotAllowedError")), true);
  assert.equal(isMidiBlocked(named("SecurityError")), true);
  assert.equal(isMidiBlocked(named("InvalidStateError")), false);
  assert.equal(isMidiBlocked(undefined), false);
  assert.equal(isMidiBlocked("a string"), false);
});

test("blocked: the text names the browser's site settings, not an address bar icon that an installed app lacks", () => {
  const text = midiErrorText(named("NotAllowedError"), "GP-50");
  assert.equal(text, "MIDI access was blocked. Allow MIDI devices for this site in the browser's site settings, then press “Connect GP-50” again.");
  assert.ok(!/address bar|icon/i.test(text));
  assert.equal(midiErrorText(named("SecurityError"), ""), "MIDI access was blocked. Allow MIDI devices for this site in the browser's site settings, then try again.");
});

test("another failure keeps its own message, with the plug-in hint for a pedal and none on the test page", () => {
  assert.equal(midiErrorText(named("InvalidStateError", "port closed"), "GP-200"),
    "Couldn't connect to the GP-200: port closed. Check that it's plugged in by USB and turned on, then press “Connect GP-200” again.");
  assert.equal(midiErrorText(named("InvalidStateError", "port closed"), ""), "Couldn't connect: port closed");
  assert.equal(midiErrorText("odd", "GP-50"), "Couldn't connect to the GP-50: odd. Check that it's plugged in by USB and turned on, then press “Connect GP-50” again.");
});

test("ports picked by hand: the text asks about the ports and names the picker's own button", () => {
  assert.equal(midiErrorText(named("InvalidStateError", "no answer"), "GP-50", true),
    "Couldn't connect to the GP-50: no answer. Check that these are its ports and it's turned on, then press Connect again.");
});

test("the log line says which error the browser gave and what it says the permission is now", () => {
  assert.equal(midiErrorLogText(named("NotAllowedError", "Permission denied"), "denied"),
    "MIDI request failed: NotAllowedError: Permission denied; permission now: denied");
  assert.equal(midiErrorLogText(named("SecurityError", "no"), "unknown (TypeError)"),
    "MIDI request failed: SecurityError: no; permission now: unknown (TypeError)");
  assert.equal(midiErrorLogText(undefined, "prompt"), "MIDI request failed: error: undefined; permission now: prompt");
});
