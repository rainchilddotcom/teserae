// Everything between the browser and the game: the desktop, booting, and the
// pauses for "loading". It knows nothing about the DOM, so it can be tested.
import type { Assets } from '../core/assets.ts';
import { Game, KEY } from '../core/game.ts';
import { ORIGINAL } from '../core/options.ts';
import type { Options } from '../core/options.ts';
import { HEIGHT, Picture, WIDTH } from '../video/picture.ts';
import { DESK_HEIGHT, Desktop } from './desktop.ts';
import { GLINT, GLINT_EVERY, LIGHTS, fiery, halved, litAt, marble } from './logos.ts';
import type { Art } from './logos.ts';
import { LINKS } from './menus.ts';
import type { Action } from './menus.ts';
import { Keyboard, isEnter, stKey } from './keys.ts';
import { BLACK, Paint, WHITE } from './paint.ts';
import { Panel } from './panel.ts';
import type { PanelAction } from './panel.ts';
import { Memory, as1992, defaults } from './settings.ts';

/** Frames with the bee over the desktop, then black, when booting. */
const BEE_FRAMES = 30, BOOT_BLACK = 25;
/** Black frames at a change of scene, in place of the original's unpacking. */
const SCENE_BLACK = 25;

/** A glint that was asked for starts within half a second. */
const GLINT_SOON = GLINT + 25;

export class Machine {
  readonly pixels = new Uint32Array(WIDTH * HEIGHT);
  /** Colour 0 on each line, which the ST also shows in its side borders. */
  readonly borders = new Uint32Array(HEIGHT);
  readonly desktop: Desktop;
  readonly panel = new Panel();
  /** While true, the panel is up and any game waits behind it. */
  panelOpen = false;
  readonly memory: Memory;
  readonly keyboard = new Keyboard();
  game: Game | undefined;
  /** The boss key: while true, the page shows the article and nothing here moves. */
  boss = false;
  /** A web address to open, for the page to take. */
  link: string | undefined;
  /** The colour lit by the glint on the marble logos outside the game: 0 for none. */
  litColour = 0;
  /** For people who have asked for less movement: glint only when they point at the heading or open the box. */
  still = false;
  /** Set once the game has been started, or the note that says how is put away. Each visit begins afresh. */
  started = false;
  /** The score of a game that has just ended, if it beat them all. */
  record: number | undefined;
  /** Frames until the next glint is over. */
  private glintTimer = 50; // the first is a second after the page appears
  /** The About box's logo, for each step of its glint. */
  private readonly glintingTitles: Map<number, Art>;
  private aboutWasOpen = false;
  private booting = 0;
  private black = 0;
  private readonly picture = new Picture();
  private readonly assets: Assets;
  private readonly newSeed: () => number;
  /** The last score sent to be saved, so that it is not sent on every frame. */
  private lastOffered = 0;
  private readonly options: Options = { ...ORIGINAL };
  /** What was on the screen when the Control Panel opened. */
  private readonly behind = new Uint32Array(WIDTH * HEIGHT);

  constructor(assets: Assets, readme: string, newSeed: () => number, memory = new Memory()) {
    this.memory = memory;
    this.assets = assets;
    this.newSeed = newSeed;
    this.glintingTitles = new Map(LIGHTS.map((lit) => [lit, halved(marble(assets, lit))]));
    this.desktop = new Desktop(readme, assets.scrollText, { about: this.glintingTitles.get(0)!, rainchild: fiery(assets, 'RAINCHILD') });
    this.desktop.setHiddenFiles(memory.hiddenFiles);
    this.applySettings();
    this.drawDesktop();
  }

  private applySettings() {
    const s = this.memory.settings;
    this.lastOffered = 0; // saving may have just been turned on
    this.options.resetSpeed = s.resetSpeed;
    this.options.doubleL = s.doubleL;
    this.options.dice = s.trueRandom ? Math.random : undefined;
    this.options.upRotates = s.upRotates;
    this.options.offWalls = s.offWalls;
    this.options.clockwise = s.clockwise;
    this.options.slowScroll = s.slowScroll;
    this.options.creditMusic = s.creditMusic;
    this.desktop.crt = s.crt;
  }

  get where(): 'desktop' | 'booting' | 'title' | 'game' {
    if (this.booting) return 'booting';
    return this.game ? (this.game.mode === 'title' ? 'title' : 'game') : 'desktop';
  }

  /** How much of the picture is in use. Only the original program opens the lower border. */
  get pictureHeight() { return this.game ? HEIGHT : DESK_HEIGHT; }

  /** The tune starts with the title and plays on, even when paused, until exit. */
  get musicOn() { return this.game !== undefined; }

  // ---- input -----------------------------------------------------------

  /** For Escape, and the article's own way back. Either returns to the same moment, with a game in play paused. */
  toggleBoss() {
    this.lookAway();
    this.boss = !this.boss;
    this.keyboard.clear();
    this.desktop.release();
  }

  /** Opens or closes the Control Panel, over the desktop or a frozen game. */
  togglePanel() {
    if (this.booting) return;
    this.panelOpen = !this.panelOpen;
    this.keyboard.clear();
    this.desktop.release();
    this.behind.set(this.pixels);
  }
  private actOnPanel(action: PanelAction) {
    if (action === 'close') this.togglePanel();
    else if (action) this.change(action);
  }
  private change(id: keyof Memory['settings']) {
    this.memory.toggle(id);
    if (id === 'stickyNotes') this.started = false; // so that switching it on shows something
    this.applySettings();
  }

  private reset(to: Memory['settings']) {
    this.memory.reset(to);
    this.applySettings();
  }

  act(action: Action) {
    if (this.where !== 'desktop') return;
    if (action === 'panel' && !this.panelOpen) this.togglePanel();
    if (action === 'blog') this.toggleBoss();
    if (action === 'site' || action === 'source' || action === 'atarimania') this.link = LINKS[action];
    if (action === 'crt') this.change('crt');
    if (action === 'hidden') this.desktop.setHiddenFiles(this.memory.hiddenFiles = !this.memory.hiddenFiles);
    if (action === 'modern') {
      this.reset(defaults());
      this.desktop.notice('All settings are back to the', 'modern defaults.', '', 'Your high score is safe.');
    }
    if (action === '1992') {
      this.reset(as1992());
      this.desktop.notice('Now it plays as it did in 1992,', 'speed bug included.', '', 'New scores will not be saved.');
    }
    if (action !== 'boot' || this.panelOpen || this.where !== 'desktop') return;
    this.booting = BEE_FRAMES + BOOT_BLACK;
    this.started = true;
    this.desktop.busy = true;
  }
  press(x: number, y: number) { if (this.where === 'desktop' && !this.panelOpen) this.desktop.press(x, y); }
  click(x: number, y: number) {
    if (this.panelOpen) this.actOnPanel(this.panel.click(x, y));
    else if (this.where === 'desktop') this.act(this.desktop.click(x, y));
    this.glintWhenAboutOpens();
  }
  /** Returns true if the key means something here, so the browser should ignore it. */
  keyDown(code: string, repeat: boolean): boolean {
    if (code === 'Escape') {
      if (!repeat) this.toggleBoss();
      return true;
    }
    if (this.boss) return false;
    if (code === 'F1') { // and not the browser's own help
      if (!repeat) this.togglePanel();
      return true;
    }
    if (code === 'KeyM' && (this.game || this.panelOpen)) {
      if (!repeat) { this.change('music'); this.keyboard.down(code, this.carryOn, this.anyKey); }
      return true;
    }
    if (this.panelOpen) {
      const { used, action } = this.panel.key(code, repeat);
      this.actOnPanel(action);
      return used;
    }
    if (this.where === 'desktop') {
      if (repeat && isEnter(code)) return true; // it both opens and closes windows
      const { used, action } = this.desktop.key(code);
      if (!repeat) this.act(action);
      this.glintWhenAboutOpens();
      return used;
    }
    // The original ignores P for a second after a pause, which would break the sticky note's promise.
    if (code === 'KeyP' && !repeat && this.note === 'paused') { this.comeBack(); return true; }
    const unused = code === 'ArrowUp' && !this.options.upRotates;
    if (!repeat && (!unused || this.anyKey)) this.keyboard.down(code, this.carryOn, this.anyKey);
    return !unused && stKey(code) !== undefined;
  }
  /** Which sticky note to show, if any. */
  get note(): 'start' | 'paused' | 'record' | undefined {
    if (!this.memory.settings.stickyNotes) return undefined;
    if (this.stage === 'paused') return 'paused';
    if (this.stage === 'over') return this.record === undefined ? undefined : 'record';
    return this.stage === 'desktop' && this.desktop.view === 'files' && !this.started ? 'start' : undefined;
  }
  /** Pause a game in play, because the player has gone to another window or to the boss page. It is the game's own pause. */
  lookAway() {
    if (this.boss || this.stage !== 'play' || this.where !== 'game') return;
    this.game!.paused = true;
    this.keyboard.clear();
  }
  comeBack() { if (this.stage === 'paused') this.game!.paused = false; }
  /** What the touch pad's buttons should offer. */
  get stage(): 'desktop' | 'panel' | 'title' | 'play' | 'paused' | 'over' {
    if (this.panelOpen) return 'panel';
    const { where, game } = this;
    if (where === 'desktop' || where === 'title') return where;
    return game?.dead ? 'over' : game?.paused ? 'paused' : 'play';
  }
  /** Leaving ends the game at once, so do not offer it where a thumb might slip. */
  get mayLeave() { return this.stage === 'paused' || this.stage === 'over' || (this.stage === 'title' && this.memory.settings.exitOnTitle); }
  /** `rotateWhileMoving` applies only in play, so that Space still works at game over. */
  private get carryOn() {
    const g = this.game;
    return this.memory.settings.rotateWhileMoving && g?.mode === 'game' && !g.dead && !g.paused;
  }
  /** Without `rotateWhileMoving`, any key at all cancels a held direction, as in the original. */
  private get anyKey() { return !this.memory.settings.rotateWhileMoving; }
  keyUp(code: string) {
    if (this.boss || this.panelOpen || this.where === 'desktop') return;
    if (code !== 'ArrowUp' || this.options.upRotates || this.anyKey) this.keyboard.up(code, this.carryOn, this.anyKey);
  }

  // ---- time ------------------------------------------------------------

  /** Glint half a second after About Teserae opens. */
  private glintWhenAboutOpens() {
    const open = this.desktop.view === 'about';
    if (open && !this.aboutWasOpen) this.glintTimer = GLINT_SOON;
    this.aboutWasOpen = open;
  }
  /** Start a glint, unless something is being played or one is under way. */
  startGlint() { if (this.where === 'desktop' && this.glintTimer > GLINT) this.glintTimer = GLINT + 1; }
  /** The logos glint on the desktop, and along with the title screen, but never during play. */
  private stepGlint() {
    this.litColour = 0;
    if (this.where === 'desktop') {
      const waiting = this.still && this.glintTimer > GLINT_SOON;
      if (!waiting) this.glintTimer = this.glintTimer > 1 ? this.glintTimer - 1 : GLINT_EVERY;
      this.litColour = litAt(this.glintTimer);
    } else if (this.where === 'title' && !this.panelOpen && !this.still) {
      // The title screen's own glint, from the colours it is about to show.
      this.litColour = Math.max(0, this.game!.titlePalette.findIndex((c, i) => i >= 10 && c > 0));
    }
    this.desktop.titles.about = this.glintingTitles.get(this.litColour)!;
  }
  /** One fiftieth of a second. */
  frame() {
    if (this.boss) return;
    this.stepGlint();
    if (this.booting) { this.boot(); return; }
    const g = this.game;
    if (this.panelOpen) { this.drawPanel(); return; }
    if (!g) { this.desktop.tick(); this.drawDesktop(); return; }
    if (this.black) { this.black--; this.goBlack(); return; }

    const mode = g.mode;
    this.picture.latch(g);
    // Without `exitOnTitle`, Help does nothing here, as in the original.
    if (mode === 'title' && this.keyboard.last === KEY.help && this.memory.settings.exitOnTitle) { this.exit(); return; }
    const turn = this.keyboard.turns > 0;
    if (turn) this.keyboard.turns--;
    const best = g.highScore;
    g.frame(this.keyboard.last, turn);
    if (!g.dead) this.record = undefined;
    else if (g.highScore > best && g.score > this.memory.highScore) this.record = g.score; // saving may have been turned on part way
    if (g.highScore !== this.lastOffered) this.memory.offerScore(this.lastOffered = g.highScore);
    if (g.mode === 'exited') {
      this.memory.offerScore(g.score); // leaving would otherwise lose it
      this.exit();
    } else if (g.mode !== mode) {
      this.black = SCENE_BLACK - 1;
      this.goBlack();
    } else this.picture.draw(g, this.pixels, this.borders);
  }
  private exit() {
    this.game = undefined;
    this.desktop.reset();
    this.drawDesktop();
  }
  private goBlack() { this.pixels.fill(BLACK); this.borders.fill(BLACK); }
  private drawDesktop() {
    if (this.desktop.view === 'about') this.desktop.highScore = this.memory.settings.saveHighScore ? this.memory.highScore : undefined;
    this.desktop.draw(this.pixels);
    this.borders.fill(WHITE); // colour 0 on an ST's desktop
  }
  private drawPanel() {
    if (this.game) this.pixels.set(this.behind);
    else this.drawDesktop();
    const p = new Paint(this.pixels);
    this.panel.draw(p, this.memory.settings);
    this.desktop.drawPointer(p);
    if (!this.game) this.desktop.drawBorder(p);
  }
  private boot() {
    this.booting--;
    if (this.booting >= BOOT_BLACK) this.drawDesktop();
    else this.goBlack();
    if (this.booting) return;
    this.desktop.busy = false;
    this.keyboard.clear();
    this.game = new Game(this.assets, this.newSeed(), this.options, this.memory.highScore);
  }
}
