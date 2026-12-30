import { KEY } from '../core/game.ts';

/** Browser keys, by position on the keyboard, to ST key codes. */
const CODES: Record<string, number> = {
  ArrowLeft: KEY.left, ArrowRight: KEY.right, ArrowDown: KEY.down,
  ArrowUp: KEY.up, Space: KEY.space, KeyP: KEY.pause, Help: KEY.help, Backspace: KEY.help,
};
const MOVES = new Set<number>([KEY.left, KEY.right, KEY.down]), ROTATES = new Set<number>([KEY.space, KEY.up]);
export const stKey = (code: string): number | undefined => CODES[code];
/** There are two Enter keys, and they always do the same. */
export const isEnter = (code: string) => code === 'Enter' || code === 'NumpadEnter';
/** Stands for every key the game has no use for. This one is Q. */
const OTHER = 0x10;

/**
 * Which key was pressed. Most go by position, but letters go by what is printed on
 * them, because the page names them: M is somewhere else on a French keyboard.
 * Alphabets without an M or a P still go by position.
 */
export function keyName(code: string, key: string): string {
  if (/^[a-z]$/i.test(key)) return `Key${key.toUpperCase()}`;
  return code.startsWith('Key') && /^[!-~]$/.test(key) ? 'Punctuation' : code;
}

/**
 * The ST's keyboard register. The game only ever sees the last byte sent, so
 * pressing or releasing one key hides another that is still held.
 */
export class Keyboard {
  last = 0;
  /** Rotations asked for while a direction is held: see `carryOn` below. */
  turns = 0;
  /**
   * With `carryOn` (the setting `rotateWhileMoving`), rotating does not hide a held direction. With
   * `anyKey`, even a key the game has no use for hides it, as on the ST.
   */
  down(code: string, carryOn = false, anyKey = false) {
    const k = stKey(code) ?? (anyKey ? OTHER : undefined);
    if (k === undefined) return;
    if (carryOn && ROTATES.has(k) && MOVES.has(this.last)) this.turns++;
    else this.last = k;
  }
  up(code: string, carryOn = false, anyKey = false) {
    const k = stKey(code) ?? (anyKey ? OTHER : undefined);
    if (k === undefined || (carryOn && ROTATES.has(k) && MOVES.has(this.last))) return;
    this.last = k | 0x80;
  }
  clear() { this.last = this.turns = 0; }
}
