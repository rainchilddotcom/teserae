// Plays properly, by looking at the board and pressing keys like a person.
import type { Game } from '../src/core/game.ts';
import { KEY } from '../src/core/game.ts';

const W = 10, H = 20;
const turn = (p: Uint8Array) => { const t = new Uint8Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) t[(3 - c) * 4 + r] = p[r * 4 + c]; return t; };

/** Lower is better: tall, bumpy wells with buried holes are bad. */
function judge(rows: Uint8Array, piece: Uint8Array, x: number, y: number): number {
  const b = rows.slice();
  for (let i = 0; i < 16; i++) if (piece[i]) b[(y + (i >> 2)) * 12 + x + (i & 3)] = 1;
  let lines = 0;
  for (let r = 0; r < H; r++) {
    if (b.subarray(r * 12 + 1, r * 12 + 11).every(Boolean)) { b.copyWithin(12, 0, r * 12); b.fill(0, 1, 11); lines++; }
  }
  let holes = 0, total = 0, bumps = 0, last = -1, tallest = 0;
  for (let c = 1; c <= W; c++) {
    let top = 0;
    while (top < H && !b[top * 12 + c]) top++;
    for (let r = top; r < H; r++) if (!b[r * 12 + c]) holes++;
    const h = H - top;
    total += h;
    tallest = Math.max(tallest, h);
    if (last >= 0) bumps += Math.abs(h - last);
    last = h;
  }
  return 0.51 * total + 5 * holes + 0.4 * bumps - 0.76 * lines + (tallest > 14 ? 20 : 0);
}

export class Bot {
  private turns = 0;
  private x = 0;
  private lastY = 99;
  private held = 0;

  /** The key byte for the next frame. */
  key(g: Game): number {
    if (g.y < this.lastY) this.plan(g);
    this.lastY = g.y;
    // Let go between presses, so that each one counts.
    if (this.held && this.held !== KEY.down) return this.press(0);
    if (this.turns > 0) { this.turns--; return this.press(KEY.space); }
    if (g.x !== this.x) return this.press(g.x < this.x ? KEY.right : KEY.left);
    return this.press(KEY.down);
  }
  private press(key: number): number {
    const released = this.held | 0x80;
    this.held = key;
    return key || released;
  }
  private plan(g: Game) {
    let best = Infinity, piece: Uint8Array = g.piece.slice();
    for (let t = 0; t < 4; t++) {
      for (let x = -2; x <= 11; x++) {
        if (g.board.collides(piece, x, g.y)) continue;
        let y = g.y;
        while (!g.board.collides(piece, x, y + 1)) y++;
        const s = judge(g.board.rows, piece, x, y) + t * 0.01;
        if (s < best) { best = s; this.turns = t; this.x = x; }
      }
      piece = turn(piece);
    }
  }
}
