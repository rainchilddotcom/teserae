import { KEY } from '../core/game.ts';

/** Browser keys, by position on the keyboard, to ST key codes. */
const CODES: Record<string, number> = {
  ArrowLeft: KEY.left, ArrowRight: KEY.right, ArrowDown: KEY.down,
  ArrowUp: KEY.up, Space: KEY.space, KeyP: KEY.pause, Help: KEY.help, Backspace: KEY.help,
};
const MOVES = new Set<number>([KEY.left, KEY.right, KEY.down]), ROTATES = new Set<number>([KEY.space, KEY.up]);
export const stKey = (code: string): number | undefined => CODES[code];

/**
 * The ST's keyboard register. The game only ever sees the last byte sent, so
 * pressing or releasing one key hides another that is still held.
 */
export class Keyboard {
  last = 0;
  /** Rotations asked for while a direction is held: see `carryOn` below. */
  turns = 0;
  /** With `carryOn` (toggle F4), rotating does not hide a held direction. */
  down(code: string, carryOn = false) {
    const k = stKey(code);
    if (k === undefined) return;
    if (carryOn && ROTATES.has(k) && MOVES.has(this.last)) this.turns++;
    else this.last = k;
  }
  up(code: string, carryOn = false) {
    const k = stKey(code);
    if (k === undefined || (carryOn && ROTATES.has(k) && MOVES.has(this.last))) return;
    this.last = k | 0x80;
  }
  clear() { this.last = this.turns = 0; }
}
