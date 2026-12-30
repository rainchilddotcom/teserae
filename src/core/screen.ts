// A screen in the ST's own layout, because several visible quirks depend on it:
// each group of 4 words holds 16 pixels, one word for each bitplane.

export const LINE = 80; // words per line
export const GROUP = 4; // words per 16 pixels
/** The original's buffers are 45,000 bytes: 240 visible lines and some spare. */
const WORDS = 22500;

export type Screen = Uint16Array;
export const newScreen = (): Screen => new Uint16Array(WORDS);

/** Word index of plane 0 for the 16-pixel group containing x. */
export const at = (x: number, y: number) => y * LINE + (x >> 4) * GROUP;

/** Set 8 pixels of one plane. `half` 0 is the left byte of the word. */
export function setByte(s: Screen, word: number, half: number, value: number) {
  s[word] = half ? (s[word] & 0xff00) | value : (s[word] & 0x00ff) | (value << 8);
}
export const getByte = (s: Screen, word: number, half: number) => (half ? s[word] & 0xff : s[word] >> 8);

/** The colour number of one pixel, put together from the four planes. */
export function pixelAt(s: ArrayLike<number>, x: number, y: number): number {
  const w = at(x, y), bit = 15 - (x & 15);
  let colour = 0;
  for (let plane = 0; plane < 4; plane++) colour |= ((s[w + plane] >> bit) & 1) << plane;
  return colour;
}

/** Draw filled 8x8 cells of a 4x4 shape on plane 0. x must be a multiple of 8. */
export function drawShape(s: Screen, shape: ArrayLike<number>, from: number, x: number, y: number) {
  for (let i = 0; i < 16; i++) {
    if (!shape[from + i]) continue;
    const cx = x + (i & 3) * 8;
    let w = at(cx, y + (i >> 2) * 8);
    for (let n = 0; n < 8; n++, w += LINE) setByte(s, w, (cx >> 3) & 1, 0xff);
  }
}

/** Overwrite plane 0 with a 16x16 character. */
export function drawChar(s: Screen, font: Uint16Array, code: number, w: number) {
  for (let n = 0; n < 16; n++, w += LINE) s[w] = font[code * 16 + n];
}

/** Draw a 16x16 character in colour 1, leaving its clear pixels alone. */
export function stampChar(s: Screen, font: Uint16Array, code: number, w: number) {
  for (let n = 0; n < 16; n++, w += LINE) {
    const bits = font[code * 16 + n], keep = ~bits;
    s[w] = (s[w] & keep) | bits;
    s[w + 1] &= keep;
    s[w + 2] &= keep;
    s[w + 3] &= keep;
  }
}
