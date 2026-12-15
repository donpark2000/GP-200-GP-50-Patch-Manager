#!/usr/bin/env node
// The installed app's icons (icons/icon-<size>.png, named in
// manifest.webmanifest), drawn here so they come from a tool, not by hand:
// a pedal's face in the GP-200 drawing's blue, with a dark screen and four
// footswitches. No build step and no image library: the shapes are drawn
// with 4x4 samples per pixel and written as plain PNG with Node's zlib.
// tests/pwa.test.js redraws them and fails, naming this command, if a
// file's pixels differ.
//
//   node tools/make-icons.js            (writes icons/ in the repo)
//   node tools/make-icons.js <dir>      (writes into <dir>)

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

export const ICON_SIZES = [192, 512];

// Colours from src/ui/pedal.svg: body #2c4472, footswitch caps.
const BODY = [0x2c, 0x44, 0x72];
const SCREEN = [0x12, 0x13, 0x15];
const SCREEN_BAR = [0x4b, 0xe3, 0x7a];
const SWITCHES = [[0xff, 0x3b, 0x30], [0x3f, 0x9c, 0x6a], [0xee, 0xf5, 0x3c], [0xff, 0x3b, 0x30]];

/** The shapes, in units of the icon's width (0..1), drawn in order. */
function shapes() {
  const roundRect = (x0, y0, x1, y1, r) => (x, y) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    const cx = Math.min(Math.max(x, x0 + r), x1 - r);
    const cy = Math.min(Math.max(y, y0 + r), y1 - r);
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
  };
  const circle = (cx, cy, r) => (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
  return [
    { color: BODY, inside: roundRect(0.04, 0.04, 0.96, 0.96, 0.18) },
    { color: SCREEN, inside: roundRect(0.2, 0.18, 0.8, 0.46, 0.04) },
    { color: SCREEN_BAR, inside: roundRect(0.27, 0.29, 0.73, 0.35, 0.02) },
    ...SWITCHES.map((color, i) => ({ color, inside: circle(0.23 + i * 0.18, 0.7, 0.07) })),
  ];
}

/** RGBA pixels, row by row, for a square icon of `size` pixels. */
export function drawIcon(size) {
  const N = 4; // samples per pixel, each way
  const list = shapes();
  const px = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let pxl = 0; pxl < size; pxl++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < N; sy++) {
        for (let sx = 0; sx < N; sx++) {
          const x = (pxl + (sx + 0.5) / N) / size;
          const y = (py + (sy + 0.5) / N) / size;
          let hit = null;
          for (const s of list) if (s.inside(x, y)) hit = s.color;
          if (hit) { r += hit[0]; g += hit[1]; b += hit[2]; a++; }
        }
      }
      const o = (py * size + pxl) * 4;
      // Colour averaged over the covered samples (no dark fringe at the edge), coverage as alpha.
      if (a) { px[o] = Math.round(r / a); px[o + 1] = Math.round(g / a); px[o + 2] = Math.round(b / a); }
      px[o + 3] = Math.round((a / (N * N)) * 255);
    }
  }
  return px;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}

/** A PNG file (8-bit RGBA, no filtering) of square RGBA pixels. */
export function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) rgba.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(rows, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

export const iconFile = (size) => `icons/icon-${size}.png`;

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), "..");
  for (const size of ICON_SIZES) {
    const path = join(out, iconFile(size));
    mkdirSync(dirname(path), { recursive: true });
    const png = encodePng(size, drawIcon(size));
    writeFileSync(path, png);
    console.log(`make-icons: wrote ${path} (${png.length} bytes)`);
  }
}
