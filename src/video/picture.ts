// Turns a finished screen into pixels, changing the palette from line to line
// exactly where the original's interrupts did.
import type { Game } from '../core/game.ts';
import { GROUP, LINE } from '../core/screen.ts';

export const WIDTH = 320, HEIGHT = 240;
/** The normal screen ends here; the rest is the opened lower border. */
const BORDER = 200;

const list = (s: string) => s.split(' ').map((c) => parseInt(c, 16));

// Settled blocks: one colour for each group of 6 lines from line 48.
const BLOCKS = list('710 720 730 740 750 760 770 670 570 470 370 270 170 070 071 072 073 074 075 076 077 077');
// The border's blue bar and the title's text: a colour for every 2 lines from 204.
export const BAR = list('001 002 003 004 005 006 007 006 005 004 003 002 001');
const TEXT = list('216 316 416 517 617 716 715 714 713 712 722 731 741 731 721 722 723 724');

function blockColour(y: number): number {
  if (y === 0) return 0xaaa; // before the first interrupt, so still the palette's own colour
  if (y === 1 || y >= 180) return 0; // the original's table of colours begins and ends with black
  return y < 48 ? 0x700 : BLOCKS[Math.floor((y - 48) / 6)];
}
const everyTwo = (colours: number[], y: number, before: number, after: number) =>
  y < 204 ? before : colours[(y - 204) >> 1] ?? after;

/** An ST colour (3 bits each of red, green and blue) as a canvas pixel. */
export function rgba(c: number): number {
  const level = (n: number) => Math.round(((n & 7) * 255) / 7);
  return (0xff000000 | (level(c) << 16) | (level(c >> 4) << 8) | level(c >> 8)) >>> 0;
}

export class Picture {
  private readonly game = new Uint16Array(16);
  private readonly title = new Uint16Array(16);

  /**
   * Call just before each game frame. The ST loads these two palettes at the
   * start of the refresh, so changes made during a frame appear in the next.
   */
  latch(g: Game) {
    this.game.set(g.gamePalette);
    this.title.set(g.titlePalette);
  }

  /** Call after the game frame, to draw the screen that was on show during it. */
  draw(g: Game, out: Uint32Array, borders?: Uint32Array) {
    const onTitle = g.mode === 'title';
    const screen = g.visscrn, colours = new Uint32Array(16);
    let o = 0;
    for (let y = 0; y < HEIGHT; y++) {
      const base = onTitle ? this.title : y < BORDER ? this.game : g.borderPalette;
      for (let i = 0; i < 16; i++) colours[i] = rgba(base[i]);
      if (onTitle) colours[1] = rgba(everyTwo(TEXT, y, base[1], 0));
      else if (y < BORDER) colours[2] = colours[6] = rgba(blockColour(y));
      else colours[0] = rgba(everyTwo(BAR, y, 0, 0));

      if (borders) borders[y] = colours[0]; // an ST fills the sides with colour 0

      for (let w = y * LINE, end = w + LINE; w < end; w += GROUP) {
        const p0 = screen[w], p1 = screen[w + 1], p2 = screen[w + 2], p3 = screen[w + 3];
        for (let bit = 15; bit >= 0; bit--) {
          out[o++] = colours[((p0 >> bit) & 1) | (((p1 >> bit) & 1) << 1) | (((p2 >> bit) & 1) << 2) | (((p3 >> bit) & 1) << 3)];
        }
      }
    }
  }
}
