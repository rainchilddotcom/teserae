import { KEY } from '../core/game.ts';

/** Browser keys, by position on the keyboard, to ST key codes. */
const CODES: Record<string, number> = {
  ArrowLeft: KEY.left, ArrowRight: KEY.right, ArrowDown: KEY.down,
  Space: KEY.space, KeyP: KEY.pause, Help: KEY.help, Backspace: KEY.help,
};
export const stKey = (code: string): number | undefined => CODES[code];

/**
 * The ST's keyboard register. The game only ever sees the last byte sent, so
 * pressing or releasing one key hides another that is still held.
 */
export class Keyboard {
  last = 0;
  down(code: string) { const k = stKey(code); if (k !== undefined) this.last = k; }
  up(code: string) { const k = stKey(code); if (k !== undefined) this.last = k | 0x80; }
  clear() { this.last = 0; }
}
