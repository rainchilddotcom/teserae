// The Control Panel: every setting, and the keys. Opened with F1 or from the
// Options menu, over the desktop or a frozen game.
import { BLACK, WHITE } from './paint.ts';
import type { Paint } from './paint.ts';
import { isEnter } from './keys.ts';
import { CHOICES } from './settings.ts';
import type { Settings } from './settings.ts';

/** Fits the desktop's 200 lines. */
const BOX = { x: 12, y: 2, w: 296, h: 196 };
const ROWS_AT = BOX.y + 15, ROW = 10;
const KEYS_AT = ROWS_AT + CHOICES.length * ROW + 4;
const KEYS: [string, string][] = [
  ['Arrows', 'Move, or drop faster'], ['Space', 'Rotate, or start a game'], ['P or M', 'Pause, or switch music'],
  ['Backspace', 'Leave   Escape Boss key'], // two keys on one line, or the list would not fit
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
    if (row < 0 || row >= CHOICES.length) return undefined;
    this.selected = row;
    return CHOICES[row].id;
  }

  draw(p: Paint, s: Settings) {
    p.window(BOX, 'Control Panel (F1)');
    CHOICES.forEach((c, i) => {
      const y = ROWS_AT + i * ROW, on = i === this.selected;
      if (on) p.rect(BOX.x + 4, y, BOX.w - 8, ROW, BLACK);
      p.box(BOX.x + 9, y, 9, 9);
      if (s[c.id]) p.sprite(['#...#', '##.##', '.###.', '##.##', '#...#'], BOX.x + 11, y + 2, { '#': BLACK });
      p.text(c.label, BOX.x + 24, y + 1, on ? WHITE : BLACK);
    });
    p.rect(BOX.x, KEYS_AT - 3, BOX.w, 1, BLACK);
    KEYS.forEach(([key, does], i) => {
      p.text(key, BOX.x + 8, KEYS_AT + i * 9);
      p.text(does, BOX.x + 96, KEYS_AT + i * 9);
    });
  }
}
