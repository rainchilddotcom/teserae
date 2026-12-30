// The original's own lettering, for the page and the desktop. The outlined
// letters always mean the game; the scroll text's letters are for messages.
import type { Assets } from '../core/assets.ts';
import { rgba } from '../video/picture.ts';

/** A picture where 0 is see-through. */
export interface Art { w: number; h: number; pixels: Uint32Array<ArrayBuffer> }

/** Where the marble letters are on the title screen. */
const MARBLE = { x: 1, y: 1, w: 319, h: 65 };

/**
 * The marble logo from the title screen, at full size. Some of its black pixels
 * are really in colours 10 to 15. The original makes a glint of light by turning
 * those white, one colour after another; `lit` is the one that is white now.
 */
export function marble({ title, titlePalette }: Assets, lit = 0): Art {
  const { x, y, w, h } = MARBLE, pixels = new Uint32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const from = (y + j) * 80 + ((x + i) >> 4) * 4, bit = 15 - ((x + i) & 15);
    let c = 0;
    for (let p = 0; p < 4; p++) c |= ((title[from + p] >> bit) & 1) << p;
    if (c) pixels[j * w + i] = rgba(c === lit ? 0xfff : titlePalette[c]);
  }
  return { w, h, pixels };
}

/** A glint every 15 seconds, timed as on the title screen: six colours, 3 frames each. */
export const GLINT = 18, GLINT_EVERY = 750;
/** The colours that light up, after 0 for none. */
export const LIGHTS = [0, 10, 11, 12, 13, 14, 15];
/** Which colour is lit with this many frames to go. */
export const litAt = (left: number) => (left > 0 && left <= GLINT ? 16 - Math.ceil(left / 3) : 0);

/** Half the size, each pixel the average of the four it replaces, in an ST's shades. */
export function halved(art: Art): Art {
  const w = (art.w + 1) >> 1, h = (art.h + 1) >> 1, pixels = new Uint32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const four = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => (x * 2 + i < art.w && y * 2 + j < art.h ? art.pixels[(y * 2 + j) * art.w + x * 2 + i] : 0)).filter((p) => p);
    if (four.length < 2) continue;
    const shade = (n: number) => Math.round((four.reduce((sum, p) => sum + ((p >>> n) & 255), 0) / four.length) * (7 / 255));
    pixels[y * w + x] = rgba((shade(0) << 8) | (shade(8) << 4) | shade(16));
  }
  return { w, h, pixels };
}

/** Capital letters from the scroll text, closed up to one pixel apart. */
export function fiery({ font, borderPalette }: Assets, word: string): Art {
  const glyphs = [...word].map((ch) => {
    const from = (ch.charCodeAt(0) - 65) * 512, dots: [number, number, number][] = [];
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      let c = 0;
      for (let p = 0; p < 4; p++) c |= ((font[from + (x >> 3) * 128 + y * 4 + p] >> (7 - (x & 7))) & 1) << p;
      if (c) dots.push([x, y, rgba(borderPalette[c])]);
    }
    const left = Math.min(...dots.map(([x]) => x));
    return { dots, left, w: Math.max(...dots.map(([x]) => x)) - left + 1 };
  });
  const w = glyphs.reduce((sum, g) => sum + g.w + 1, -1), h = 32, pixels = new Uint32Array(w * h);
  let at = 0;
  for (const g of glyphs) {
    for (const [x, y, c] of g.dots) pixels[y * w + at + x - g.left] = c;
    at += g.w + 1;
  }
  return { w, h, pixels };
}

/** The logo's T, slim and solid, as boxes in a 16 by 16 square. An outline is a jumble in a tab that small. */
export const SLIM_T = [[2, 2, 12, 3], [2, 2, 2, 5], [12, 2, 2, 5], [7, 5, 2, 7], [5, 12, 6, 2]];

/** The logo's T as overlapping boxes, x, y, w, h. Fill them, then fill them again one pixel smaller to leave an outline. */
export const SMALL_T = [[0, 0, 18, 5], [0, 0, 5, 8], [13, 0, 5, 8], [6, 0, 6, 17], [4, 13, 10, 4]];
