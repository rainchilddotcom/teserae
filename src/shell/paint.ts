// Simple drawing for the desktop, with our own lettering.
import { HEIGHT, WIDTH, rgba } from '../video/picture.ts';

export const WHITE = rgba(0x777), BLACK = rgba(0), GREEN = rgba(0x070), GREY = rgba(0x555);

// A 5x7 font drawn for this project. Each character is seven rows, each row one
// base-32 digit whose five bits are the pixels. Starts at the space character.
const FONT = (
  '0000000 4444404 aa00000 aavavaa 4fke5u4 op248j3 cik8lid 4480000 2488842 8422248 04lel40 044v440 0000448 000v000 00000cc 01248g0 ' +
  'ehjlphe 4c4444e eh1248v v2421he 26aiv22 vgu11he 68guhhe v124888 ehhehhe ehhf12c 0cc0cc0 0cc0448 248g842 00v0v00 8421248 eh12404 ' +
  'eh1dlle ehhvhhh uhhuhhu ehggghe sihhhis vgguggv vgguggg ehgnhhf hhhvhhh e44444e 72222ic hikokih ggggggv hrllhhh hhpljhh ehhhhhe ' +
  'uhhuggg ehhhlid uhhukih fgge11u v444444 hhhhhhe hhhhha4 hhhllla hha4ahh hhha444 v1248gv e88888e 0g84210 e22222e 4ah0000 000000v ' +
  '8420000 00e1fhf ggmphhu 00egghe 11djhhf 00ehvge 698s888 0fhhf1e ggmphhh 40c444e 20622ic ggikoki c44444e 00qllhh 00mphhh 00ehhhe ' +
  '00uhugg 00djf11 00mpggg 00fge1u 88s8896 00hhhjd 00hhha4 00hhlla 00ha4ah 00hhf1e 00v248v 2448442 4444444 8442448 08l2000 698s88v'
).split(' ');
const POUND = 95;
/** Every character is this wide, with its gap. */
const LETTER = 8;
export const textWidth = (s: string) => s.length * LETTER;
/** Where something this wide starts, to be in the middle of a box. */
export const centre = (width: number, box: { x: number; w: number }) => box.x + ((box.w - width) >> 1);

export class Paint {
  readonly out: Uint32Array;
  constructor(out: Uint32Array) { this.out = out; }

  rect(x: number, y: number, w: number, h: number, colour: number) {
    const x0 = Math.max(0, x), x1 = Math.min(WIDTH, x + w);
    for (let j = Math.max(0, y); j < Math.min(HEIGHT, y + h); j++) if (x1 > x0) this.out.fill(colour, j * WIDTH + x0, j * WIDTH + x1);
  }
  /** A picture, leaving its see-through pixels alone. */
  art({ w, pixels }: { w: number; pixels: Uint32Array }, x: number, y: number) {
    pixels.forEach((colour, i) => { if (colour) this.rect(x + (i % w), y + Math.floor(i / w), 1, 1, colour); });
  }
  /** A white box with a black outline. */
  box(x: number, y: number, w: number, h: number, inside = WHITE) {
    this.rect(x, y, w, h, BLACK);
    this.rect(x + 1, y + 1, w - 2, h - 2, inside);
  }
  text(s: string, x: number, y: number, colour = BLACK) {
    for (const ch of s) {
      const glyph = FONT[ch === '£' ? POUND : ch.charCodeAt(0) - 32] ?? FONT[31];
      const drop = 'gpqy'.includes(ch) ? 1 : 0; // tails hang below the line
      for (let r = 0; r < 7; r++) {
        const row = parseInt(glyph[r], 32);
        const bold = (row << 1) | row; // two pixels thick, as on the ST
        for (let b = 0; b < 6; b++) if ((bold >> (5 - b)) & 1) this.rect(x + 1 + b, y + r + drop, 1, 1, colour);
      }
      x += LETTER;
    }
  }
  /** Text in the middle of a box, `down` pixels from its top. */
  centred(s: string, box: { x: number; y: number; w: number }, down: number, colour = BLACK) {
    this.text(s, centre(textWidth(s), box), box.y + down, colour);
  }
  /** An ST window: a close box, and a title on a striped bar. */
  window(b: { x: number; y: number; w: number; h: number }, title: string) {
    this.box(b.x, b.y, b.w, b.h);
    for (let y = b.y + 2; y < b.y + 12; y += 2) this.rect(b.x + 14, y, b.w - 16, 1, BLACK);
    this.rect(b.x, b.y + 12, b.w, 1, BLACK);
    this.rect(b.x + 12, b.y, 1, 12, BLACK);
    this.sprite(['#...#', '.#.#.', '..#..', '.#.#.', '#...#'], b.x + 4, b.y + 4, { '#': BLACK });
    const w = textWidth(title) + 8, x = centre(w, b);
    this.rect(x, b.y + 1, w, 11, WHITE);
    this.text(title, x + 4, b.y + 3);
  }
  /** A filled oval with a black outline. */
  oval(cx: number, cy: number, rx: number, ry: number, inside = WHITE) {
    const half = (y: number) => Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2));
    for (let y = -ry; y <= ry; y++) {
      const w = half(y);
      this.rect(cx - w, cy + y, w * 2, 1, BLACK);
      if (Math.abs(y) < ry) {
        const i = Math.min(w - 1, half(Math.abs(y) + 1));
        this.rect(cx - i, cy + y, i * 2, 1, inside);
      }
    }
  }
  /** A sprite with a white edge all round, so it shows up on any background. */
  edged(rows: string[], x: number, y: number, key: Record<string, number>) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch in key) this.rect(x + i - 1, y + j - 1, 3, 3, WHITE); }));
    this.sprite(rows, x, y, key);
  }
  /** Rows of characters; each character's colour is looked up in `key`. */
  sprite(rows: string[], x: number, y: number, key: Record<string, number>) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch in key) this.rect(x + i, y + j, 1, 1, key[ch]); }));
  }
}
