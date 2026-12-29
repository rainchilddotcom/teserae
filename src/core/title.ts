// The title screen: typewriter text in the lower border, and a glint of light.
import type { Assets } from './assets.ts';
import { GROUP, LINE, at, stampChar } from './screen.ts';
import type { Screen } from './screen.ts';

const HIGH_SCORE_AT = 302;
const FIRST_LINE = 205;

export class Title {
  private readonly text: Uint8Array;
  private textAt = 0;
  private x = 0;
  private y = FIRST_LINE;
  private wait = 10;
  private scrolling = 0;
  private flasher = 8;
  private glint = 0;
  private saved: { screen: Screen; at: number } | undefined;
  /** 16 words are saved but 32 are put back, so the rest must read as 0. */
  private readonly under = new Uint16Array(32);
  private readonly assets: Assets;

  constructor(assets: Assets) {
    this.assets = assets;
    this.text = assets.introText.slice();
  }

  enter(highScore: number) {
    this.textAt = 0;
    this.x = 0;
    this.y = FIRST_LINE;
    this.wait = 10;
    // Four spaces, a digit, and a stray space further on.
    this.text.fill(0x20, HIGH_SCORE_AT, HIGH_SCORE_AT + 4);
    this.text[HIGH_SCORE_AT + 9] = 0x20;
    const digits = String(highScore);
    for (let i = 0; i < digits.length; i++) this.text[HIGH_SCORE_AT + 5 - digits.length + i] = digits.charCodeAt(i);
  }

  draw(invis: Screen, visscrn: Screen, palette: Uint16Array) {
    this.restoreUnderCursor();
    if (this.scrolling > 0) this.scrollUp(invis, visscrn);
    if (--this.wait === 0) {
      this.wait = 10;
      this.type(invis, visscrn);
    }
    this.drawCursor(visscrn);
    this.updateGlint(palette);
  }

  private restoreUnderCursor() {
    if (!this.saved) return;
    let { screen, at: w } = this.saved;
    // An original bug: words were saved from plane 0, but pairs are restored to
    // planes 0 and 1. It only shows if the cursor was over something.
    for (let i = 0; i < 16; i++, w += LINE) {
      screen[w] = this.under[i * 2];
      screen[w + 1] = this.under[i * 2 + 1];
    }
  }
  private scrollUp(invis: Screen, visscrn: Screen) {
    this.scrolling--;
    for (let y = 204; y < 238; y++) {
      for (let w = at(0, y), end = w + 19 * GROUP; w < end; w += GROUP) invis[w] = visscrn[w] = invis[w + LINE];
    }
    if (this.scrolling === 0) { this.x = 0; this.y = FIRST_LINE; }
  }
  private type(invis: Screen, visscrn: Screen) {
    const code = this.text[this.textAt];
    if (code === 0) { this.textAt = 0; return; }
    this.textAt++;
    if (code === 0x0a) { this.y += 17; if (this.y >= 240) this.y = 0; return; }
    if (code === 0x0d) { this.x = 0; return; }
    if (code === 0x0b) { this.wait = 50; return; }
    if (code === 0x0c) { this.wait = 60; this.scrolling = 45; } // and print it: it is blank
    const w = at(this.x * 16, this.y);
    stampChar(visscrn, this.assets.smallFont, code, w);
    stampChar(invis, this.assets.smallFont, code, w);
    if (++this.x === 20) this.x = 0;
  }
  private drawCursor(visscrn: Screen) {
    const w = at(this.x * 16, this.y);
    this.saved = { screen: visscrn, at: w };
    for (let i = 0; i < 16; i++) this.under[i] = visscrn[w + i * LINE];
    if (--this.flasher === 0) this.flasher = 8;
    if (this.flasher >= 4) stampChar(visscrn, this.assets.cursor, 0, w);
  }
  private updateGlint(palette: Uint16Array) {
    if (this.glint === 0) { palette.fill(0, 10, 16); this.glint = 750; }
    this.glint--;
    if (this.glint > 0 && this.glint <= 18 && this.glint % 3 === 0) {
      palette.fill(0, 10, 16);
      palette[16 - this.glint / 3] = 0xfff;
    }
  }
}
