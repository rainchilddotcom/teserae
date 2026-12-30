// Runs the original and the new core side by side and stops at any difference.
import { KEY, Game } from '../src/core/game.ts';
import { loadAssets } from '../tools/assets.mts';
import { TEXT } from '../tools/oracle/atari-st.ts';
import { BOARD, Oracle, PIECE } from '../tools/oracle/teserae.ts';

export { KEY };
export const up = (key: number) => key | 0x80;
/** Dice that roll the same numbers every time, so that a failure can be repeated. */
export function dice(seed: number) {
  let r = seed;
  return (sides: number) => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 16) % sides; };
}
const assets = loadAssets();
const LINES = 240;

export class Pair {
  readonly o: Oracle;
  readonly g: Game;
  frames = 0;
  constructor(seed = 1) {
    this.o = new Oracle({ seed });
    this.g = new Game(assets, seed);
    this.check(0);
  }
  frame(key = 0) {
    this.o.frame(key);
    this.g.frame(key);
    this.frames++;
    this.check(key);
  }
  run(n: number, key = 0) { for (let i = 0; i < n; i++) this.frame(key); }
  start() { this.frame(KEY.space); this.run(3, up(KEY.space)); }

  /** Set up the same situation in both. */
  setRows(rows: string[]) {
    const cells = this.o.board;
    const top = 20 - rows.length;
    rows.forEach((r, i) => { for (let c = 0; c < 10; c++) cells[(top + i) * 12 + c + 1] = r[c] === '#' ? 1 : 0; });
    this.o.setBytes(BOARD, cells);
    this.g.board.rows.set(cells);
  }
  /** Fill part of both screens, in both versions, with a pattern. */
  scribble(fromLine: number, toLine: number, word: (i: number) => number) {
    for (const [base, ours] of [[this.o.invis, this.g.invis], [this.o.visscrn, this.g.visscrn]] as const) {
      for (let i = fromLine * 80; i < toLine * 80; i++) { ours[i] = word(i); this.o.st.write16(base + i * 2, ours[i]); }
    }
  }
  setLevelPoints(n: number) { this.o.poke('levelok', n); this.g.levelPoints = n; }
  setScore(n: number) { this.o.poke('score', n); this.g.score = n; }

  private check(key: number) {
    const { o, g } = this;
    const fail = (what: string): never => { throw new Error(`frame ${this.frames} (key ${key.toString(16)}): ${what}`); };
    if (o.st.exited) { if (g.mode !== 'exited') fail('only the original has exited'); return; }
    if (o.onTitle !== (g.mode === 'title')) fail(`original on title: ${o.onTitle}, ours: ${g.mode}`);
    const same = (name: string, theirs: number, ours: number) => { if (theirs !== ours) fail(`${name}: original ${theirs}, ours ${ours}`); };
    same('level', o.get('level'), g.level);
    same('score', o.get('score'), g.score);
    same('high score', o.get('hiscore'), g.highScore);
    same('level points', o.get('levelok'), g.levelPoints);
    same('mask', o.get('mask'), g.mask);
    same('counter', o.get('counter'), g.counter);
    // While a line is cleared the original borrows xpos, but it is reset by the end of the frame.
    same('x', (o.get('xpos') << 16) >> 16, g.x);
    same('y', o.get('ypos'), g.y);
    same('next', o.get('nextshape'), g.next);
    same('dead', o.get('urdead'), +g.dead);
    same('paused', o.get('pauseon'), +g.paused);
    same('pattern', o.get('picnum'), g.wallpaper.pattern);
    same('random seed', o.st.randomSeed, g.random.seed);
    const ram = o.st.ram;
    const bytes = (name: string, offset: number, ours: Uint8Array) => {
      for (let i = 0; i < ours.length; i++) if (ram[TEXT + offset + i] !== ours[i]) fail(`${name}[${i}]: original ${ram[TEXT + offset + i]}, ours ${ours[i]}`);
    };
    const words = (name: string, base: number, ours: Uint16Array, n: number) => {
      // Fast path: compare whole screens at once, and only look closer on a mismatch.
      const ourBytes = Buffer.from(ours.slice(0, n).buffer).swap16();
      if (ourBytes.equals(ram.subarray(base, base + n * 2))) return;
      for (let i = 0; i < n; i++) {
        const w = (ram[base + i * 2] << 8) | ram[base + i * 2 + 1];
        if (w !== ours[i]) fail(`${name}: original ${w.toString(16)}, ours ${ours[i].toString(16)}, at ` + (n === 16 ? `colour ${i}` : `x ${((i % 80) >> 2) * 16}, line ${Math.floor(i / 80)}, plane ${i & 3}`));
      }
    };
    bytes('board', BOARD, g.board.rows);
    if (g.mode === 'game') bytes('piece', PIECE, g.piece);
    words('game palette', TEXT + 0x8946, g.gamePalette, 16);
    words('border palette', TEXT + 0x8966, g.borderPalette, 16);
    words('title palette', TEXT + 0x8986, g.titlePalette, 16);
    words('drawn screen', o.invis, g.invis, LINES * 80);
    words('shown screen', o.visscrn, g.visscrn, LINES * 80);
  }
}
