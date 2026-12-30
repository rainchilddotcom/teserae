// The demo effects that run on every game frame, even when paused.
import type { Assets } from './assets.ts';
import { GROUP, LINE, at, getByte, setByte } from './screen.ts';
import type { Screen } from './screen.ts';

// Where each movement table restarts. For the wallpaper these are the points
// where a 32-pixel pattern lines up with itself, so the jump is invisible.
const X_FRAMES = 189, Y_FRAMES = 230, WAVE_FRAMES = 1732;
const PATTERN_FRAMES = 2000;

/** Animated, drifting wallpaper on plane 2, lines 0-191. [stars] */
export class Wallpaper {
  pattern = 0;
  patternFrames = 0;
  step = 0;
  direction = 1;
  private wait = 0;
  private xAt = 0;
  private yAt = 0;
  private source = 0;
  private readonly assets: Assets;
  constructor(assets: Assets) { this.assets = assets; }

  restartMovement() { this.xAt = 0; this.yAt = 0; }

  draw(s: Screen, palette: Uint16Array) {
    const a = this.assets;
    if (this.xAt === X_FRAMES) this.xAt = 0;
    if (this.yAt === Y_FRAMES) this.yAt = 0;
    const dx = a.scrollX[this.xAt++] & 31, dy = a.scrollY[this.yAt++ * 2] & 31;
    if (++this.patternFrames === PATTERN_FRAMES) {
      this.patternFrames = 0;
      this.pattern = (this.pattern + 1) & 7;
    }
    // As in the original, a new pattern's colour arrives a frame before the pattern itself.
    palette[4] = a.wallpaperColours[this.pattern];
    if (this.wait === 0) this.animate();
    this.wait = (this.wait + 1) & 7;

    for (let r = 0; r < 32; r++) {
      const from = this.source + r * LINE;
      const row = (a.tiles[from] << 16) | a.tiles[from + GROUP];
      const turned = dx ? (row >>> dx) | (row << (32 - dx)) : row;
      const left = turned >>> 16, right = turned & 0xffff;
      for (let y = (r + dy) & 31; y < 192; y += 32) {
        for (let w = y * LINE + 2, end = w + LINE; w < end; w += 2 * GROUP) {
          s[w] = left;
          s[w + GROUP] = right;
        }
      }
    }
  }
  /** [animat, newframe] */
  private animate() {
    let n = this.step + this.direction;
    if (n === 7) {
      this.direction = -1;
      if (this.pattern === 7) n = 0; // the windmill goes round instead of back
    }
    if (n === 0) this.direction = 1;
    this.step = n;
    this.source = (this.pattern & 4) * 8 * LINE + (this.pattern & 3) + n * 2 * GROUP;
  }
}

const GLYPHS: Record<string, number> = {
  '.': 26, ',': 27, '"': 28, '-': 29, '!': 30, '?': 31, '(': 32, ')': 33, "'": 34, ':': 35, ';': 36, '+': 37, ' ': 39,
};
function glyphOf(code: number): number {
  const special = GLYPHS[String.fromCharCode(code)];
  if (special !== undefined) return special;
  return code >= 0x30 && code <= 0x39 ? code - 0x30 + 40 : code - 0x41;
}

const SCROLL_TOP = 205, LAST_GROUP = 304;

/**
 * Scrolling text on planes 1-3. Nothing is ever shifted by single pixels: each
 * screen moves 16 at a time, and the two screens are 8 apart. [scroller, lett.1]
 */
export class Scroller {
  private textAt = 0;
  private column = 0;
  private glyph = 0;
  /** Where in the font the last 41 columns came from, oldest first. -1 is blank. */
  private readonly shown = new Int32Array(41).fill(-1);
  /** Once the speed has been changed, the text is redrawn whole every frame. */
  private redraws = false;
  private halfway = false;
  private readonly assets: Assets;
  constructor(assets: Assets) { this.assets = assets; }

  restartText() { this.textAt = 0; this.shown.fill(-1); }

  draw(s: Screen, other: Screen, slow: boolean) {
    if (slow) this.redraws = true;
    if (this.redraws) { this.redraw(s, slow); return; }
    const column = this.nextColumn();
    // The original moves one line more than it writes. The extra one is always empty.
    for (let y = SCROLL_TOP; y < SCROLL_TOP + 33; y++) {
      for (let w = at(0, y), end = w + 19 * GROUP; w < end; w += GROUP) {
        s[w + 1] = s[w + 1 + GROUP];
        s[w + 2] = s[w + 2 + GROUP];
        s[w + 3] = s[w + 3 + GROUP];
      }
    }
    for (let r = 0; r < 32; r++) {
      const w = at(LAST_GROUP, SCROLL_TOP + r), from = column + r * 4;
      for (let p = 1; p < 4; p++) {
        setByte(s, w + p, 0, getByte(other, w + p, 1));
        setByte(s, w + p, 1, this.assets.font[from + p]);
      }
    }
  }
  /** Not in the original: 4 pixels a frame when slow, or its own 8 when not. */
  private redraw(s: Screen, slow: boolean) {
    this.halfway = slow && !this.halfway;
    if (!slow || this.halfway) this.nextColumn();
    const { font } = this.assets, shift = this.halfway ? 4 : 0;
    for (let r = 0; r < 32; r++) {
      for (let p = 1; p < 4; p++) {
        const byte = (i: number) => (this.shown[i] < 0 ? 0 : font[this.shown[i] + r * 4 + p]);
        for (let i = 0; i < 40; i++) {
          const pixels = shift ? ((byte(i) << 4) | (byte(i + 1) >> 4)) & 0xff : byte(i + 1);
          setByte(s, at(i * 8, SCROLL_TOP + r) + p, i & 1, pixels);
        }
      }
    }
  }
  /** The next 8 pixels of text, as a place in the font. */
  private nextColumn(): number {
    if (this.column === 0) this.glyph = this.nextGlyph();
    const place = this.glyph * 512 + this.column * 128;
    this.column = (this.column + 1) & 3;
    this.shown.copyWithin(0, 1);
    this.shown[40] = place;
    return place;
  }
  private nextGlyph(): number {
    for (;;) {
      const code = this.assets.scrollText[this.textAt++];
      if (code === 0xff) { this.textAt = 0; continue; }
      const g = glyphOf(code);
      if (g >= 0) return g;
    }
  }
}

/** The wobbling logo on plane 0, lines 201-232. [bytebend] */
export class Logo {
  private waveAt = 0;
  private readonly assets: Assets;
  constructor(assets: Assets) { this.assets = assets; }

  restart() { this.waveAt = 0; }

  draw(s: Screen) {
    const { tiles, wave } = this.assets;
    if (this.waveAt === WAVE_FRAMES) this.waveAt = 0;
    for (let y = 0; y < 32; y++) {
      const shift = 15 - (wave[this.waveAt + y] & 15);
      let from = at(0, 100 + y), to = at(64, 201 + y);
      for (let g = 0; g < 12; g++, from += GROUP, to += GROUP) {
        s[to] = (tiles[from] << shift) | (tiles[from + GROUP] >> (16 - shift));
      }
    }
    this.waveAt++;
  }
}
