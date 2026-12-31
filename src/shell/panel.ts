// The Control Panel: every setting, and the keys. Opened with F1 or from the
// Options menu, over the desktop or a frozen game.
import { BLACK, WHITE } from './paint.ts';
import type { Paint } from './paint.ts';
import { isEnter } from './keys.ts';
import { CHOICES } from './settings.ts';
import type { Settings } from './settings.ts';

/** In the middle of the desktop, below its menu bar. */
const BOX = { x: 12, y: 13, w: 296, h: 184 };
/** Two columns: the first half of the settings, then the rest. */
const HALF = BOX.w / 2, DEEP = CHOICES.length / 2, HEADINGS = ['Play', 'Extras'];
const ROWS_AT = BOX.y + 29, ROW = 13;
const KEYS_AT = ROWS_AT + DEEP * ROW + 9, KEY_ROW = 14;
const LEFT = ['...#....', '..##....', '.#######', '..##....', '...#....'];
const RIGHT = LEFT.map((row) => [...row].reverse().join(''));
const DOWN = ['...#...', '...#...', '...#...', '#######', '.#####.', '..###..', '...#...'];
const UP = [...DOWN].reverse();
/** Each half of the keys: the key, or drawings of arrows, and what it does. */
const KEYS: { key?: string; arrows?: string[][]; does: string }[][] = [
  [{ arrows: [LEFT, RIGHT], does: 'Move' }, { arrows: [DOWN], does: 'Drop' }, { key: 'P', does: 'Pause' }, { key: 'Backspace', does: 'Exit' }],
  [{ key: 'Space', does: 'Play' }, { key: 'Space', does: 'Rotate' }, { key: 'M', does: 'Music' }, { key: 'Escape', does: 'Boss key' }],
];

export type PanelAction = keyof Settings | 'close' | undefined;

export class Panel {
  selected = 0;

  /** What the panel would tell someone who cannot see it. */
  describe(s: Settings): string {
    const c = CHOICES[this.selected];
    return `${c.label}: ${s[c.id] ? 'on' : 'off'}`;
  }
  key(code: string, repeat: boolean): { used: boolean; action?: PanelAction } {
    const n = CHOICES.length;
    if (code === 'ArrowDown') this.selected = (this.selected + 1) % n;
    else if (code === 'ArrowUp') this.selected = (this.selected + n - 1) % n;
    else if (code === 'Space' || isEnter(code)) return { used: true, action: repeat ? undefined : CHOICES[this.selected].id };
    else return { used: false };
    return { used: true };
  }
  click(x: number, y: number): PanelAction {
    if (x < BOX.x || x >= BOX.x + BOX.w || y < BOX.y || y >= BOX.y + BOX.h) return 'close';
    if (y < BOX.y + 12) return x < BOX.x + 12 ? 'close' : undefined;
    const row = Math.floor((y - ROWS_AT) / ROW);
    if (row < 0 || row >= DEEP) return undefined;
    this.selected = row + (x < BOX.x + HALF ? 0 : DEEP);
    return CHOICES[this.selected].id;
  }

  draw(p: Paint, s: Settings) {
    p.window(BOX, 'Control Panel (F1)');
    HEADINGS.forEach((heading, side) => p.text(heading, BOX.x + side * HALF + 5, BOX.y + 17));
    CHOICES.forEach((c, i) => {
      const x = BOX.x + (i < DEEP ? 0 : HALF), y = ROWS_AT + (i % DEEP) * ROW, on = i === this.selected;
      if (on) p.rect(x + 2, y, HALF - 3, ROW, BLACK);
      p.box(x + 5, y + 2, 9, 9);
      if (s[c.id]) p.sprite(['#...#', '##.##', '.###.', '##.##', '#...#'], x + 7, y + 4, { '#': BLACK });
      p.text(c.label, x + 18, y + 3, on ? WHITE : BLACK);
    });
    p.rect(BOX.x + HALF, BOX.y + 12, 1, KEYS_AT - 6 - BOX.y - 12, BLACK);
    p.rect(BOX.x, KEYS_AT - 6, BOX.w, 1, BLACK);
    KEYS.forEach((half, side) => half.forEach(({ key, arrows, does }, i) => {
      const x = BOX.x + side * HALF + 5, y = KEYS_AT + i * KEY_ROW;
      if (key) p.text(key, x, y);
      arrows?.forEach((arrow, n) => p.sprite(arrow, x + 1 + n * 12, y + (arrow.length < 7 ? 1 : 0), { '#': BLACK }));
      if (does === 'Rotate' && s.upRotates) p.sprite(UP, x + 46, y, { '#': BLACK }); // Up never starts a game
      p.text(does, x + (side ? 64 : 80), y);
    }));
  }
}
