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

/**
 * The tube's pattern, 3 screen pixels wide and `rows` tall, to be multiplied
 * over the picture. Each ST line is brightest in the middle, and stripes favour
 * red, green and blue in turn, when there is room to see them.
 */
export function tubePattern(scale: number, rows: number): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(3 * rows * 4);
  for (let y = 0, o = 0; y < rows; y++) {
    const at = ((y + 0.5) / scale) % 1, off = at * 2 - 1; // how far down the ST line
    const beam = scale < 2 ? 1 : scale < 3 ? 0.85 + 0.15 * Math.cos(2 * Math.PI * (at - 0.25)) : 1 - 0.45 * off * off;
    for (let x = 0; x < 3; x++) {
      for (let c = 0; c < 3; c++) out[o++] = 255 * beam * (scale < 3 || c === x ? 1 : 0.86);
      out[o++] = 255;
    }
  }
  return out;
}
