// Draws the app icon: Brannoc's head and shoulders, cut from his walker in the Other World's sprite
// sheet (the same crop as the portrait on Home's Other World card), on the World's night sky, and
// writes every size the app needs into assets/images/.
// Usage: node scripts/app-icon.mjs

import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

/** One walker frame (src/world/walkers.ts WALKER_FRAME); Brannoc is row 0, facing front in column 0. */
const FRAME = { width: 16, height: 24 };
const ROW = 0;
/** Head and shoulders: this many rows down from the top of his hair. */
const ROWS = 15;
/** The icon's grid: the portrait sits centred, a row of sky over his head, shoulders at the bottom edge. */
const N = 18;
/** Night Road's background, the Other World's sky. */
const BG = [0x0b, 0x09, 0x14];

const sheet = PNG.sync.read(readFileSync('assets/world/walkers.png'));
const pixel = (x, y) => {
  const i = ((ROW * FRAME.height + y) * sheet.width + x) * 4;
  return sheet.data[i + 3] < 128 ? null : [sheet.data[i], sheet.data[i + 1], sheet.data[i + 2]];
};
// His pixels' bounds in the frame, so the blank rows above his head and the sides don't count.
let top = FRAME.height;
let left = FRAME.width;
let right = -1;
for (let y = 0; y < FRAME.height; y++)
  for (let x = 0; x < FRAME.width; x++) {
    if (!pixel(x, y)) continue;
    top = Math.min(top, y);
    if (y < top + ROWS) {
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
  }
const OFF = { x: Math.floor((N - (right - left + 1)) / 2) - left, y: N - ROWS - top };
const grid = Array.from({ length: N }, () => Array(N).fill(null));
for (let y = top; y < top + ROWS; y++)
  for (let x = left; x <= right; x++) {
    const c = pixel(x, y);
    if (c) grid[OFF.y + y][OFF.x + x] = c;
  }

/**
 * Renders the grid at `k` pixels per cell, centred on a `size` canvas.
 * `mode`: 'full' paints the background, 'art' leaves it transparent,
 * 'mask' paints the art white on transparent (Android's monochrome icon).
 */
function render(size, k, mode) {
  const png = new PNG({ width: size, height: size });
  const off = Math.floor((size - N * k) / 2);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const gx = Math.floor((x - off) / k);
      const gy = Math.floor((y - off) / k);
      const c = grid[gy]?.[gx] ?? null;
      const i = (y * size + x) * 4;
      if (c === null && mode !== 'full') continue;
      const rgb = mode === 'mask' ? [255, 255, 255] : (c ?? BG);
      png.data[i] = rgb[0];
      png.data[i + 1] = rgb[1];
      png.data[i + 2] = rgb[2];
      png.data[i + 3] = 255;
    }
  return PNG.sync.write(png);
}

function solid(size, c) {
  const png = new PNG({ width: size, height: size });
  for (let i = 0; i < png.data.length; i += 4) {
    png.data[i] = c[0];
    png.data[i + 1] = c[1];
    png.data[i + 2] = c[2];
    png.data[i + 3] = 255;
  }
  return PNG.sync.write(png);
}

const dir = 'assets/images';
// 56 px a cell fills 1008 of the 1024 square; the night sky runs to the edges.
writeFileSync(`${dir}/icon.png`, render(1024, 56, 'full'));
writeFileSync(`${dir}/splash-icon.png`, render(1024, 56, 'art'));
// Android crops adaptive icons to a circle or squircle: keep the art in the middle two thirds.
writeFileSync(`${dir}/android-icon-foreground.png`, render(1024, 36, 'art'));
writeFileSync(`${dir}/android-icon-background.png`, solid(1024, BG));
writeFileSync(`${dir}/android-icon-monochrome.png`, render(1024, 36, 'mask'));
writeFileSync(`${dir}/favicon.png`, render(48, 2, 'full'));
console.log('Wrote the app icon and its variants.');
