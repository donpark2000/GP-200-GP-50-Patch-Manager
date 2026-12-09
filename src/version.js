// The app's version: a number for people (developer, 2026-12-08: semantic
// versioning from 1.0.0, raised by hand with each publish), and the build:
// the commit and date, stamped by the GitHub Pages deploy workflow
// (.github/workflows/ci.yml), so a saved log says exactly which build ran.
export const RELEASE = "1.0.3";
export const BUILD = "dev, local, unstamped";
export const VERSION = `${RELEASE} (${BUILD})`;
