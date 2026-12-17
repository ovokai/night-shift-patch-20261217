// Night Shift Operator — retro-futuristic mission patch.
// A single original illustration card, drawn entirely in code:
// no images, no fonts, no packages — just pixels and arithmetic.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync, chmodSync } from "node:fs";
import { join } from "node:path";

// Step 1: Set up the canvas and the limited screen-print palette.
// Deep navy field, warm cream, signal orange, and a teal accent:
// four inks, like a mid-century agency patch printed in flat colour.
const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 4);

type RGB = [number, number, number];
const CREAM: RGB = [243, 230, 201];
const PAPER: RGB = [238, 226, 196];
const NAVY: RGB = [16, 32, 64];
const NAVY2: RGB = [24, 48, 92];
const ORANGE: RGB = [232, 106, 32];
const ORANGE2: RGB = [246, 150, 52];
const TEAL: RGB = [42, 158, 152];
const INK: RGB = [10, 18, 38];

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 4;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
}

// Step 2: Build the small raster toolkit — filled shapes with hard,
// deliberate edges (no anti-aliasing; screen print wants crisp ink).
function fillAll(c: RGB): void {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) setPx(x, y, c);
}
function rect(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  for (let y = Math.round(y0); y < Math.round(y1); y++)
    for (let x = Math.round(x0); x < Math.round(x1); x++) setPx(x, y, c);
}
function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = Math.floor(cy - r); y <= cy + r; y++)
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy <= r * r) setPx(x, y, c);
    }
}
function ring(cx: number, cy: number, rOuter: number, rInner: number, c: RGB): void {
  for (let y = Math.floor(cy - rOuter); y <= cy + rOuter; y++)
    for (let x = Math.floor(cx - rOuter); x <= cx + rOuter; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= rOuter && d >= rInner) setPx(x, y, c);
    }
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) setPx(x, y, c);
    }
}
function roundedRect(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB): void {
  rect(x0 + r, y0, x1 - r, y1, c);
  rect(x0, y0 + r, x1, y1 - r, c);
  circle(x0 + r, y0 + r, r, c);
  circle(x1 - r, y0 + r, r, c);
  circle(x0 + r, y1 - r, r, c);
  circle(x1 - r, y1 - r, r, c);
}
function polygon(pts: [number, number][], c: RGB): void {
  let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity;
  for (const [x, y] of pts) {
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
  }
  for (let y = Math.floor(minY); y <= maxY; y++)
    for (let x = Math.floor(minX); x <= maxX; x++) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
          inside = !inside;
      }
      if (inside) setPx(x, y, c);
    }
}
function thickLine(x0: number, y0: number, x1: number, y1: number, w: number, c: RGB): void {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    circle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w / 2, c);
  }
}
// A tilted orbit ellipse, stamped point by point so it can pass
// behind the operator on one side and in front on the other.
function orbitArc(cx: number, cy: number, rx: number, ry: number, tilt: number,
                  a0: number, a1: number, w: number, c: RGB): void {
  const steps = 900;
  const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
  for (let s = 0; s <= steps; s++) {
    const a = a0 + (a1 - a0) * (s / steps);
    const ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
    circle(cx + ex * cosT - ey * sinT, cy + ex * sinT + ey * cosT, w / 2, c);
  }
}

// Step 3: Define a hand-coded 5x7 block font. Only the glyphs the
// patch lettering needs, each row a 5-bit pattern, so the words
// stay crisp and correctly spelled at sleeve-patch size.
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "•": ["00000", "00000", "01110", "01110", "01110", "00000", "00000"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawText(s: string, cx: number, yTop: number, scale: number, c: RGB): void {
  let x = Math.round(cx - textWidth(s, scale) / 2);
  for (const ch of s) {
    const glyph = FONT[ch] ?? FONT[" "];
    for (let row = 0; row < 7; row++)
      for (let col = 0; col < 5; col++)
        if (glyph[row][col] === "1")
          rect(x + col * scale, yTop + row * scale,
               x + (col + 1) * scale, yTop + (row + 1) * scale, c);
    x += 6 * scale;
  }
}

// Step 4: Compose the patch — cream card, orange rim, stitched edge,
// deep navy night field with stars, a crescent moon, a small ringed
// planet, and the back half of a tilted orbit ring.
fillAll(PAPER);
circle(512, 512, 470, ORANGE);
circle(512, 512, 440, NAVY);
// Stitching: short cream dashes just inside the orange rim.
for (let i = 0; i < 72; i++) {
  if (i % 2 === 0) continue;
  const a = (i / 72) * Math.PI * 2;
  circle(512 + Math.cos(a) * 455, 512 + Math.sin(a) * 455, 6, CREAM);
}
// Deterministic starfield (fixed seed, so every run is identical).
let seed = 20261217;
function rand(): number {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
}
for (let i = 0; i < 260; i++) {
  const x = 90 + rand() * 844;
  const y = 90 + rand() * 700;
  if (Math.hypot(x - 512, y - 512) > 408) continue;
  if (x > 300 && x < 724 && y > 210 && y < 660) continue; // keep operator clear
  const r = 2 + rand() * 4;
  const c = rand() < 0.18 ? ORANGE2 : rand() < 0.3 ? TEAL : CREAM;
  circle(x, y, r, c);
  if (rand() < 0.22) { // a few four-point sparkles
    rect(x - r * 3, y - 2, x + r * 3, y + 2, c);
    rect(x - 2, y - r * 3, x + 2, y + r * 3, c);
  }
}
// Crescent moon, upper right: cream disc bitten by a navy disc.
circle(722, 258, 64, CREAM);
circle(756, 232, 56, NAVY);
// Small teal planet with a ring, upper left.
circle(262, 292, 30, TEAL);
circle(250, 282, 9, CREAM);
orbitArc(262, 292, 58, 16, -0.35, 0.15, Math.PI - 0.15, 8, ORANGE2);
// Back half of the orbit ring, passing behind the operator.
orbitArc(512, 502, 382, 132, -0.3, Math.PI, Math.PI * 2, 10, ORANGE2);

// Step 5: Draw the operator — a bold cream robot silhouette with an
// ink outline, orange headset and shoulders, a dark visor with two
// wide-awake eyes, a speaker grille, and a chest status light.
// Antenna first, so the headset band can overlap its base.
thickLine(512, 322, 512, 246, 14, ORANGE);
circle(512, 232, 21, ORANGE);
circle(512, 232, 9, CREAM);
// Shoulders / torso (ink silhouette slightly larger, as outline).
polygon([[340, 832], [384, 654], [640, 654], [684, 832]], INK);
polygon([[354, 824], [396, 666], [628, 666], [670, 824]], ORANGE);
rect(470, 612, 554, 672, NAVY2); // neck
// Chest panel with status light and gauge bars.
roundedRect(440, 688, 584, 796, 26, NAVY);
circle(512, 726, 25, TEAL);
circle(512, 726, 11, CREAM);
rect(466, 762, 558, 772, CREAM);
rect(486, 780, 538, 788, ORANGE2);
// Head: ink outline, then the cream shell.
roundedRect(330, 304, 694, 632, 84, INK);
roundedRect(344, 318, 680, 618, 72, CREAM);
// Headset band arcing over the shell.
for (let s = 0; s <= 240; s++) {
  const a = Math.PI + (s / 240) * Math.PI;
  circle(512 + Math.cos(a) * 196, 478 + Math.sin(a) * 196, 15, ORANGE);
}
// Ear cups on both sides.
roundedRect(284, 424, 360, 576, 34, INK);
roundedRect(296, 436, 352, 564, 28, ORANGE);
roundedRect(664, 424, 740, 576, 34, INK);
roundedRect(672, 436, 728, 564, 28, ORANGE);
circle(324, 500, 15, NAVY);
circle(700, 500, 15, NAVY);
// Visor: one dark rounded slab, two glowing awake eyes.
roundedRect(380, 396, 644, 514, 50, NAVY);
ellipse(454, 455, 36, 20, ORANGE2);
ellipse(570, 455, 36, 20, ORANGE2);
circle(442, 448, 7, CREAM);
circle(558, 448, 7, CREAM);
// Speaker-grille mouth and teal cheek bolts.
rect(464, 542, 560, 553, NAVY);
rect(476, 564, 548, 575, NAVY);
circle(398, 558, 12, TEAL);
circle(626, 558, 12, TEAL);
// Microphone boom from the right ear cup to the grille.
thickLine(698, 548, 622, 602, 13, INK);
circle(614, 606, 18, ORANGE);
circle(614, 606, 7, CREAM);
// Front half of the orbit ring, sweeping across the torso, with a
// small satellite bead riding it on the left.
orbitArc(512, 502, 382, 132, -0.3, 0.12, Math.PI - 0.12, 10, ORANGE2);
circle(226, 660, 17, CREAM);
circle(226, 660, 8, ORANGE);

// Step 6: Letter the banner. An orange ribbon breaks the circle's
// lower edge (classic patch move); the unit line sits beneath it
// in cream, sized to stay inside the navy field.
polygon([[138, 786], [228, 762], [228, 850], [138, 826], [172, 806]], TEAL);
polygon([[886, 786], [796, 762], [796, 850], [886, 826], [852, 806]], TEAL);
roundedRect(196, 742, 828, 866, 20, INK);
roundedRect(208, 754, 816, 854, 16, ORANGE);
drawText("NIGHT SHIFT", 512, 776, 8, CREAM);
drawText("OPERATOR • 03", 512, 882, 4, CREAM);

// Step 7: Encode the pixels as a PNG by hand — CRC32, IHDR, one
// zlib-deflated IDAT of filter-0 scanlines, IEND. Zero dependencies.
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++)
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}
const raw = new Uint8Array(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0; // filter: none
  raw.set(px.subarray(y * W * 4, (y + 1) * W * 4), y * (1 + W * 4) + 1);
}
const ihdr = new Uint8Array(13);
const ihdrView = new DataView(ihdr.buffer);
ihdrView.setUint32(0, W);
ihdrView.setUint32(4, H);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // colour type: RGBA
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", new Uint8Array(0)),
]);

// Step 8: Write entry.png into the grader-provided output directory
// (or ./output locally), creating it if needed and never touching
// the directory itself beyond that.
const outDir = process.env.MAKEFUN_OUTPUT_DIR || join(process.cwd(), "output");
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.png");
writeFileSync(outPath, png);
chmodSync(outPath, 0o644);
console.log(`wrote ${outPath} (${png.length} bytes, ${W}x${H})`);
