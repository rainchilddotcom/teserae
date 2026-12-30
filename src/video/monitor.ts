// The CRT look: the ST's borders, and the pattern of a colour tube. It only
// ever adds to a finished picture.
import { HEIGHT, WIDTH } from './picture.ts';

/**
 * Border around the picture, in ST pixels. The picture's last 40 lines are the
 * lower border, so a normal 200-line screen has 40 on every side.
 */
export const SIDE = 40, TOP = 40;
export const TUBE_WIDTH = WIDTH + 2 * SIDE, TUBE_HEIGHT = TOP + HEIGHT;

/** `borders` is colour 0 on each line, which is what an ST puts at the sides. */
export function surround(picture: Uint32Array, borders: Uint32Array, out: Uint32Array) {
  for (let y = 0, o = 0; y < TUBE_HEIGHT; y++, o += TUBE_WIDTH) {
    const line = y - TOP;
    out.fill(borders[Math.max(0, Math.min(HEIGHT - 1, line))], o, o + TUBE_WIDTH);
    if (line >= 0 && line < HEIGHT) out.set(picture.subarray(line * WIDTH, (line + 1) * WIDTH), o + SIDE);
  }
}

/** The glow is worked out at half size, which is all that a blur needs. */
export const GLOW_WIDTH = TUBE_WIDTH / 2, GLOW_HEIGHT = TUBE_HEIGHT / 2;
const spread = [new Uint16Array(GLOW_WIDTH * GLOW_HEIGHT * 3), new Uint16Array(GLOW_WIDTH * GLOW_HEIGHT * 3)];

/** A blurred copy of the finished tube, to be added over it. */
export function glowOf(tube: Uint32Array, out: Uint32Array) {
  const [a, b] = spread, w = GLOW_WIDTH, h = GLOW_HEIGHT;
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0, from = y * 2 * TUBE_WIDTH; x < w; x++, from += 2, i += 3) {
      const p = tube[from], q = tube[from + 1], r = tube[from + TUBE_WIDTH], s = tube[from + TUBE_WIDTH + 1];
      for (let c = 0; c < 3; c++) { const n = c * 8; a[i + c] = ((p >>> n) & 255) + ((q >>> n) & 255) + ((r >>> n) & 255) + ((s >>> n) & 255); }
    }
  }
  // Mix each pixel with its neighbours, 1:2:1, across and then down. The edges repeat.
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const left = x ? -3 : 0, right = x < w - 1 ? 3 : 0;
    for (let c = 0; c < 3; c++, i++) b[i] = (a[i + left] + 2 * a[i] + a[i + right]) >> 2;
  }
  for (let y = 0, i = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, i += 3, o++) {
    const up = y ? -w * 3 : 0, down = y < h - 1 ? w * 3 : 0;
    const mix = (n: number) => (b[n + up] + 2 * b[n] + b[n + down]) >> 4;
    out[o] = (0xff000000 | (mix(i + 2) << 16) | (mix(i + 1) << 8) | mix(i)) >>> 0;
  }
}

/** Brighter by an eighth, to win back some of what the pattern takes, and each pixel drawn `times` by `times`. */
const BRIGHTER = Uint8Array.from({ length: 256 }, (_, v) => Math.min(255, Math.round(v * 1.12)));
export function brighten(tube: Uint32Array, times: number, out: Uint32Array) {
  const wide = TUBE_WIDTH * times;
  for (let y = 0; y < TUBE_HEIGHT; y++) {
    const start = y * times * wide;
    let last = -1, bright = 0;
    for (let x = 0, o = start; x < TUBE_WIDTH; x++) {
      const p = tube[y * TUBE_WIDTH + x];
      if (p !== last) { last = p; bright = (0xff000000 | (BRIGHTER[(p >>> 16) & 255] << 16) | (BRIGHTER[(p >>> 8) & 255] << 8) | BRIGHTER[p & 255]) >>> 0; }
      for (let n = 0; n < times; n++) out[o++] = bright;
    }
    for (let n = 1; n < times; n++) out.copyWithin(start + n * wide, start, start + wide);
  }
}

/** How much darker the edge of an ST line is than its middle, and a stripe's other two colours. */
const FADE = 0.38, STRIPE = 0.88;
/**
 * The tube's pattern, 3 screen pixels wide and `rows` tall, to be multiplied
 * over the picture. Each ST line is brightest in the middle, and stripes favour
 * red, green and blue in turn, when there is room to see them. Whatever the
 * size, it lets the same amount of light through, so the colours do not change.
 */
export function tubePattern(scale: number, rows: number): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(3 * rows * 4), stripes = scale >= 3;
  // With 2 pixels a line, light one and darken the other. Otherwise both would be the same.
  const shift = stripes ? 0 : 0.25;
  // The light over a stretch of the picture, from the top down to `t` ST lines.
  const beam = (t: number) => { const u = t + shift, line = Math.floor(u), off = (u - line) * 2 - 1; return u - FADE * (line / 3 + (off ** 3 + 1) / 6); };
  for (let y = 0, o = 0; y < rows; y++) {
    const light = (beam((y + 1) / scale) - beam(y / scale)) * scale; // the average over this screen pixel
    for (let x = 0; x < 3; x++) {
      for (let c = 0; c < 3; c++) out[o++] = Math.round(255 * light * (!stripes ? (1 + 2 * STRIPE) / 3 : c === x ? 1 : STRIPE));
      out[o++] = 255;
    }
  }
  return out;
}
