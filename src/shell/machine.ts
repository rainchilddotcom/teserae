// Everything between the browser and the game: the desktop, booting, and the
// pauses for "loading". It knows nothing about the DOM, so it can be tested.
import type { Assets } from '../core/assets.ts';
import { Game } from '../core/game.ts';
import { HEIGHT, Picture, WIDTH } from '../video/picture.ts';
import { Desktop } from './desktop.ts';
import type { Action } from './desktop.ts';
import { Keyboard, stKey } from './keys.ts';
import { BLACK } from './paint.ts';

/** Frames with the bee over the desktop, then black, when booting. */
const BEE_FRAMES = 30, BOOT_BLACK = 25;
/** Black frames at a change of scene, in place of the original's unpacking. */
const SCENE_BLACK = 25;

export class Machine {
  readonly pixels = new Uint32Array(WIDTH * HEIGHT);
  readonly desktop: Desktop;
  readonly keyboard = new Keyboard();
  game: Game | undefined;
  /** The boss key: while true, the page shows the article and nothing here moves. */
  boss = false;
  private booting = 0;
  private black = 0;
  private readonly picture = new Picture();
  private readonly assets: Assets;
  private readonly newSeed: () => number;

  constructor(assets: Assets, readme: string, newSeed: () => number) {
    this.assets = assets;
    this.newSeed = newSeed;
    this.desktop = new Desktop(readme);
    this.desktop.draw(this.pixels);
  }

  get where(): 'desktop' | 'booting' | 'title' | 'game' {
    if (this.booting) return 'booting';
    return this.game ? (this.game.mode === 'title' ? 'title' : 'game') : 'desktop';
  }

  /** The tune starts with the title and plays on, even when paused, until exit. */
  get musicOn() { return this.game !== undefined; }

  // ---- input -----------------------------------------------------------

  toggleBoss() {
    this.boss = !this.boss;
    this.keyboard.clear();
    this.desktop.release();
  }
  /** The article's "Older posts" link: back to the title, ending any game. */
  leaveArticle() {
    if (!this.boss) return;
    this.toggleBoss();
    if (this.where !== 'game') return;
    this.game!.giveUp();
    this.black = SCENE_BLACK;
  }

  act(action: Action) {
    if (action !== 'boot' || this.where !== 'desktop') return;
    this.booting = BEE_FRAMES + BOOT_BLACK;
    this.desktop.busy = true;
  }
  press(x: number, y: number) { if (this.where === 'desktop') this.desktop.press(x, y); }
  click(x: number, y: number) { if (this.where === 'desktop') this.act(this.desktop.click(x, y)); }
  /** Returns true if the key means something here, so the browser should ignore it. */
  keyDown(code: string, repeat: boolean): boolean {
    if (code === 'Escape') {
      if (!repeat) this.toggleBoss();
      return true;
    }
    if (this.boss) return false;
    if (this.where === 'desktop') {
      const { used, action } = this.desktop.key(code);
      if (!repeat) this.act(action);
      return used;
    }
    if (!repeat) this.keyboard.down(code);
    return stKey(code) !== undefined;
  }
  keyUp(code: string) { if (!this.boss && this.where !== 'desktop') this.keyboard.up(code); }

  // ---- time ------------------------------------------------------------

  /** One fiftieth of a second. */
  frame() {
    if (this.boss) return;
    if (this.booting) { this.boot(); return; }
    const g = this.game;
    if (!g) { this.desktop.tick(); this.desktop.draw(this.pixels); return; }
    if (this.black) { this.black--; this.pixels.fill(BLACK); return; }

    const mode = g.mode;
    this.picture.latch(g);
    g.frame(this.keyboard.last);
    if (g.mode === 'exited') {
      this.game = undefined;
      this.desktop.reset();
      this.desktop.draw(this.pixels);
    } else if (g.mode !== mode) {
      this.black = SCENE_BLACK - 1;
      this.pixels.fill(BLACK);
    } else this.picture.draw(g, this.pixels);
  }
  private boot() {
    this.booting--;
    if (this.booting >= BOOT_BLACK) this.desktop.draw(this.pixels);
    else this.pixels.fill(BLACK);
    if (this.booting) return;
    this.desktop.busy = false;
    this.keyboard.clear();
    this.game = new Game(this.assets, this.newSeed());
  }
}
