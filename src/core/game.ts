// Teserae, one frame at a time. Deterministic: the same seed and the same key
// byte on every frame always give the same screens. The names of the original
// routines are given in brackets.
import type { Assets } from './assets.ts';
import { Board } from './board.ts';
import { Logo, Scroller, Wallpaper } from './effects.ts';
import { ORIGINAL } from './options.ts';
import type { Options } from './options.ts';
import { Random } from './random.ts';
import { GROUP, LINE, at, drawChar, drawShape, getByte, newScreen, setByte } from './screen.ts';
import type { Screen } from './screen.ts';
import { Title } from './title.ts';

/** The ST's key codes. A released key is its code + 0x80. Help is the key that leaves the game. */
export const KEY = { left: 0x4b, right: 0x4d, down: 0x50, up: 0x48, space: 0x39, pause: 0x19, help: 0x62 } as const;

type Mode = 'title' | 'game' | 'exited';

const REPEAT_FRAMES = 10, PAUSE_WAIT = 50, FLASH_FRAMES = 25;
const LEVEL_POINTS = 1000, TOP_LEVEL = 6, FOUR_LINE_BONUS = 80;
/** Gravity mask for each level. Level 1 has none: see setSpeed(). */
const SPEEDS: Record<number, number> = { 2: 0x1f, 3: 0x0f, 4: 0x07, 5: 0x03, 6: 0x01 };
const FLASH: Record<number, number> = { 8: 0x666, 7: 0x555, 6: 0x444, 5: 0x343, 4: 0x242, 3: 0x141, 2: 0x040 };

const WELL_WIDTH = 10;
/** The first and last columns of its 4 by 4 box that a piece uses. */
function extent(piece: Uint8Array) {
  let left = 3, right = 0;
  piece.forEach((cell, i) => { if (cell) { left = Math.min(left, i & 3); right = Math.max(right, i & 3); } });
  return { left, right };
}

/** The last of the eight shapes is a copy of shape 1. */
const SECOND_L = 7;

const NEXT_AT = at(240, 48), SCORE_AT = at(224, 111), LEVEL_AT = at(32, 73);
/** Where each piece appears, from the top left of its 4 by 4 box. */
const START_COLUMN = 5;
/** The piece box is 12 cells right of and 2 rows below its board position. */
const BOX_X = 12, BOX_Y = 2;

interface Place { screen: Screen; at: number }

export class Game {
  mode: Mode = 'title';
  /** The screen being drawn, shown from the next frame; and the one on show. */
  invis: Screen;
  visscrn: Screen;
  readonly gamePalette: Uint16Array;
  readonly borderPalette: Uint16Array;
  readonly titlePalette: Uint16Array;

  level = 1;
  score = 0;
  levelPoints = 0;
  highScore = 0;
  mask = 0x1f;
  counter = 0;
  x = START_COLUMN;
  y = 0;
  readonly piece = new Uint8Array(16);
  next = 0;
  dead = false;
  paused = false;
  linesNow = 0;
  flash = 0;
  readonly board = new Board();
  readonly random: Random;
  readonly wallpaper: Wallpaper;

  private pauseWait = 0;
  private lastKey = 0;
  private dropped = false;
  /** With `offWalls`: the edge that the next turn should line up with. */
  private anchor: { side: 'left' | 'right'; column: number } | undefined;
  private repeat = REPEAT_FRAMES;
  /** Where the piece was last drawn, and the time before that. */
  private drawn: Place;
  private toErase: Place;
  private readonly scroller: Scroller;
  private readonly logo: Logo;
  private readonly title: Title;
  private readonly assets: Assets;
  private readonly options: Options;

  constructor(assets: Assets, seed: number, options: Options = ORIGINAL, highScore = 0) {
    this.assets = assets;
    this.options = options;
    this.highScore = highScore;
    this.random = new Random(seed);
    this.gamePalette = assets.gamePalette.slice();
    this.borderPalette = assets.borderPalette.slice();
    this.titlePalette = assets.titlePalette.slice();
    this.wallpaper = new Wallpaper(assets);
    this.scroller = new Scroller(assets);
    this.logo = new Logo(assets);
    this.title = new Title(assets, options);
    this.invis = newScreen();
    this.visscrn = newScreen();
    this.drawn = this.toErase = { screen: this.invis, at: 3 * GROUP };
    this.enterTitle();
  }

  /**
   * One screen refresh. `key` is the last byte the keyboard sent. `turn` also
   * rotates the piece without disturbing `key`, which the original could not do.
   */
  frame(key: number, turn = false) {
    if (this.mode === 'exited') return;
    [this.invis, this.visscrn] = [this.visscrn, this.invis];
    if (this.mode === 'title') {
      this.title.draw(this.invis, this.visscrn, this.titlePalette);
      if (key === KEY.space) this.newGame();
      return;
    }
    if (this.dead && key === KEY.space) { this.enterTitle(); return; }
    if (!this.dead) this.play(key, turn);
    this.wallpaper.draw(this.invis, this.gamePalette);
    this.scroller.draw(this.invis, this.visscrn, this.options.slowScroll);
    this.logo.draw(this.invis);
    if (key === KEY.help) this.mode = 'exited';
  }

  // ---- screens ---------------------------------------------------------

  private showPicture(picture: Uint16Array) {
    for (const s of [this.invis, this.visscrn]) { s.fill(0); s.set(picture.subarray(0, 200 * LINE)); }
  }

  /** [codego] */
  private enterTitle() {
    this.mode = 'title';
    this.showPicture(this.assets.title);
    this.title.enter(this.highScore);
  }
  /** [main] */
  private newGame() {
    this.mode = 'game';
    this.wallpaper.restartMovement();
    this.scroller.restartText();
    this.logo.restart();
    this.showPicture(this.assets.frame);
    this.random.next(); // drawn, then ignored, by the original
    this.drawNext();
    this.setPiece(this.pickShape());
    this.level = 1;
    if (this.options.resetSpeed) this.mask = SPEEDS[2];
    this.setSpeed();
    this.score = 0;
    this.levelPoints = 0;
    this.drawScore();
    this.dead = false;
    this.x = START_COLUMN;
    this.y = 0;
    this.board.clear();
  }

  // ---- play ------------------------------------------------------------

  private pickShape(): number {
    for (;;) {
      const shape = this.options.dice ? Math.floor(this.options.dice() * 8) : this.random.shape();
      if (shape !== SECOND_L || this.options.doubleL) return shape; // or draw again
    }
  }

  private play(key: number, turn: boolean) {
    if (this.flash > 0) {
      this.flash--;
      if (this.flash in FLASH) this.borderPalette[1] = FLASH[this.flash];
    }
    if (this.pauseWait > 0) this.pauseWait--;
    else if (key === KEY.pause) {
      this.paused = !this.paused;
      this.pauseWait = PAUSE_WAIT;
      return;
    }
    if (this.paused) return;

    this.counter = (this.counter + 1) & this.mask;
    if (this.counter === 0) {
      this.dropped = false;
      if (!this.board.collides(this.piece, this.x, this.y + 1)) this.y++;
      else if (!this.land()) return;
    }
    this.drawPiece();
    if (turn) this.rotate();
    this.control(key);
  }

  private control(key: number) {
    if (key === KEY.down && !this.dropped) {
      // At the top speeds this goes below zero and wraps, as in the original. It does no
      // harm: the next count comes to 0 all the same, so the piece falls a row every frame.
      this.counter = (this.mask - 4) & 0xffff;
      this.dropped = true;
    }
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.repeat = REPEAT_FRAMES;
      if (key === KEY.space || (key === KEY.up && this.options.upRotates)) this.rotate();
    } else if (--this.repeat === 0) this.repeat = REPEAT_FRAMES;
    else return;
    if (key === KEY.right) this.move(1);
    else if (key === KEY.left) this.move(-1);
  }
  /** [goright, goleft] */
  private move(dx: number) {
    if (this.board.collides(this.piece, this.x + dx, this.y)) return;
    this.x += dx;
    this.anchor = undefined;
  }
  /** [gorotate] Counter-clockwise, in place or not at all. The settings `clockwise` and `offWalls` change that. */
  private rotate() {
    const turned = new Uint8Array(16);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      turned[this.options.clockwise ? c * 4 + 3 - r : (3 - c) * 4 + r] = this.piece[r * 4 + c];
    }
    if (this.options.offWalls) this.rotateOffWalls(turned);
    else if (!this.board.collides(turned, this.x, this.y)) this.piece.set(turned);
  }
  /**
   * Not in the original. A blocked piece is nudged sideways, never up. Unlike in
   * most games the nudge is undone: unless the piece has been moved, the next
   * turn puts it back against whatever it was touching before.
   */
  private rotateOffWalls(turned: Uint8Array) {
    const fits = (x: number) => !this.board.collides(turned, x, this.y);
    const before = extent(this.piece), after = extent(turned), left = this.x + before.left, right = this.x + before.right;
    const a = this.anchor;
    const tries = [this.x, this.x + 1, this.x - 1];
    if (after.right - after.left === 3) tries.push(this.x + 2, this.x - 2); // the long bar, on its way to lying flat
    if (a) tries.unshift(a.column - after[a.side]);
    const x = tries.find(fits);
    if (x === undefined) return;
    // Remember which side it was against, if any, for the next turn.
    const nudge = x - this.x;
    if (left === 1 || (nudge > 0 && right !== WELL_WIDTH)) this.anchor = { side: 'left', column: left };
    else if (right === WELL_WIDTH || nudge < 0) this.anchor = { side: 'right', column: right };
    else this.anchor = undefined;
    this.x = x;
    this.piece.set(turned);
  }

  /** [fixobject] Returns false if this ends the game. */
  private land(): boolean {
    if (this.y === 0) { // as in the original, the last piece never joins the board
      this.dead = true;
      if (this.score > this.highScore) this.highScore = this.score;
      return false;
    }
    this.drawPiece();
    this.board.place(this.piece, this.x, this.y);
    // Move the piece from plane 0 to the settled blocks on plane 1.
    for (let line = 0, row = this.drawn.at; line < 32; line++, row += LINE) {
      for (let w = row; w < row + 3 * GROUP; w += GROUP) {
        const bits = this.invis[w];
        this.invis[w] = 0;
        this.invis[w + 1] |= bits;
        this.visscrn[w + 1] |= bits;
      }
    }
    this.linesNow = 0;
    for (let i = 0; i < 4; i++) this.clearLine(); // each call clears one row at most
    if (this.linesNow === 4) {
      this.borderPalette[1] = 0x777;
      this.flash = FLASH_FRAMES;
      this.addPoints(FOUR_LINE_BONUS);
    }
    this.drawScore();
    this.checkLevel();
    const upcoming = this.next;
    this.next = this.pickShape();
    for (const s of [this.invis, this.visscrn]) {
      for (let line = 0, w = NEXT_AT; line < 32; line++, w += LINE) s[w] = s[w + GROUP] = 0;
    }
    this.drawNext();
    this.y = 0;
    this.x = START_COLUMN;
    this.setPiece(upcoming);
    return true;
  }

  /** [linedone, isline] Clear the first full row the piece touches, if any. */
  private clearLine() {
    for (let row = this.y; row < this.y + 4 && row < 20; row++) {
      if (!this.board.isFull(row)) continue;
      this.addPoints(10 + 5 * this.level);
      this.linesNow++;
      this.board.remove(row);
      // Only down to line 23, so the top of the well can be left untidy.
      for (let y = 16 + 8 * row - 1; y >= 23; y--) {
        for (const s of [this.invis, this.visscrn]) {
          const from = at(96, y) + 1, to = from + 8 * LINE;
          setByte(s, to, 1, getByte(s, from, 1));
          for (let g = 1; g < 5; g++) s[to + g * GROUP] = s[from + g * GROUP];
          setByte(s, to + 5 * GROUP, 0, getByte(s, from + 5 * GROUP, 0));
        }
      }
      return;
    }
  }

  private addPoints(points: number) { this.score += points; this.levelPoints += points; }

  /** [gamelevel] Points over the target are lost, as in the original. */
  private checkLevel() {
    if (this.levelPoints < LEVEL_POINTS) return;
    this.levelPoints = 0;
    if (this.level < TOP_LEVEL) this.level++;
    this.setSpeed();
  }

  /** [setlev] Level 1 is missing, so a new game keeps the last game's speed. */
  private setSpeed() {
    this.mask = SPEEDS[this.level] ?? this.mask;
    for (const s of [this.invis, this.visscrn]) drawChar(s, this.assets.smallFont, 0x30 + this.level, LEVEL_AT);
  }

  // ---- drawing ---------------------------------------------------------

  private setPiece(shape: number) { this.anchor = undefined; this.piece.set(this.assets.shapes.subarray(shape * 16, shape * 16 + 16)); }

  private drawNext() {
    for (const s of [this.invis, this.visscrn]) drawShape(s, this.assets.shapes, this.next * 16, 240, 48);
  }

  /** [disobj] */
  private drawPiece() {
    const { screen, at: old } = this.toErase;
    for (let line = 0, w = old; line < 32; line++, w += LINE) screen[w] = screen[w + GROUP] = screen[w + 2 * GROUP] = 0;
    this.toErase = this.drawn;
    const x = (this.x + BOX_X) * 8, y = (this.y + BOX_Y) * 8;
    this.drawn = { screen: this.invis, at: at(x, y) };
    drawShape(this.invis, this.piece, 0, x, y);
  }

  /** [disscore] */
  private drawScore() {
    const text = String(this.score).padStart(5).slice(-5);
    for (const s of [this.invis, this.visscrn]) {
      for (let i = 0; i < 5; i++) drawChar(s, this.assets.smallFont, text.charCodeAt(i), SCORE_AT + i * GROUP);
    }
  }
}
