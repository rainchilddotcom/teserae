// The player's choices and high score, kept in the browser between visits.

export interface Settings {
  resetSpeed: boolean;
  doubleL: boolean;
  trueRandom: boolean;
  rotateWhileMoving: boolean;
  upRotates: boolean;
  offWalls: boolean;
  clockwise: boolean;
  slowScroll: boolean;
  music: boolean;
  creditMusic: boolean;
  saveHighScore: boolean;
  exitOnTitle: boolean;
  crt: boolean;
  stickyNotes: boolean;
}

/** In the order the Control Panel lists them: play, then sound and picture. */
export const CHOICES: { id: keyof Settings; label: string; normally: boolean; in1992: boolean }[] = [
  { id: 'resetSpeed', label: 'New game resets the speed', normally: true, in1992: false },
  { id: 'doubleL', label: 'One L is twice as likely', normally: false, in1992: true },
  { id: 'trueRandom', label: 'Truly random pieces', normally: true, in1992: false },
  { id: 'rotateWhileMoving', label: 'Rotate while moving', normally: true, in1992: false },
  { id: 'upRotates', label: 'Up arrow rotates', normally: true, in1992: false },
  { id: 'offWalls', label: 'Rotate off walls', normally: true, in1992: false },
  { id: 'clockwise', label: 'Rotate clockwise', normally: false, in1992: false },
  { id: 'saveHighScore', label: 'Save the high score', normally: true, in1992: false },
  { id: 'exitOnTitle', label: 'Backspace leaves the title', normally: true, in1992: false },
  { id: 'music', label: 'Music', normally: true, in1992: true },
  { id: 'creditMusic', label: 'Credit the music on the title', normally: true, in1992: false },
  { id: 'slowScroll', label: 'Slower scroll text', normally: true, in1992: false },
  { id: 'crt', label: 'CRT monitor', normally: true, in1992: true },
  { id: 'stickyNotes', label: 'Sticky notes', normally: true, in1992: false },
];
const pick = (from: 'normally' | 'in1992') => Object.fromEntries(CHOICES.map((c) => [c.id, c[from]])) as unknown as Settings;
export const defaults = (): Settings => pick('normally');
export const as1992 = (): Settings => pick('in1992');

export type Store = Pick<Storage, 'getItem' | 'setItem'>;
const SETTINGS_KEY = 'teserae.settings', SCORE_KEY = 'teserae.highscore', HIDDEN_KEY = 'teserae.hiddenfiles';

/** Works without a store, or with one that refuses; nothing is remembered then. */
export class Memory {
  readonly settings = defaults();
  private readonly store: Store | undefined;
  private hidden = false;

  constructor(store?: Store) {
    this.store = store;
    this.hidden = this.read(HIDDEN_KEY) === 'true';
    Object.assign(this.settings, this.saved());
  }
  private saved(): Partial<Settings> {
    let saved: unknown;
    try { saved = JSON.parse(this.read(SETTINGS_KEY) ?? '{}'); } catch { /* damaged: use the defaults */ }
    if (typeof saved !== 'object' || !saved) return {};
    return Object.fromEntries(CHOICES.map(({ id }) => [id, (saved as Record<string, unknown>)[id]]).filter(([, value]) => typeof value === 'boolean'));
  }
  /** Saves only this change, so that two open tabs do not undo each other's. */
  toggle(id: keyof Settings) {
    this.settings[id] = !this.settings[id];
    this.write(SETTINGS_KEY, JSON.stringify({ ...this.settings, ...this.saved(), [id]: this.settings[id] }));
  }

  reset(to: Settings) {
    Object.assign(this.settings, to);
    this.write(SETTINGS_KEY, JSON.stringify(this.settings));
  }
  /** Whether the desktop shows its hidden file. Not a setting, so a reset leaves it alone. */
  get hiddenFiles() { return this.hidden; }
  set hiddenFiles(on: boolean) { this.hidden = on; this.write(HIDDEN_KEY, String(on)); }

  get highScore(): number {
    const n = Number(this.read(SCORE_KEY) ?? 0);
    return this.settings.saveHighScore && Number.isInteger(n) && n > 0 && n <= 99999 ? n : 0;
  }
  /** Keeps the higher score, even if another tab saved one meanwhile. */
  offerScore(score: number) {
    if (this.settings.saveHighScore && score > this.highScore) this.write(SCORE_KEY, String(Math.min(score, 99999)));
  }

  private read(key: string): string | null {
    try { return this.store?.getItem(key) ?? null; } catch { return null; }
  }
  private write(key: string, value: string) {
    try { this.store?.setItem(key, value); } catch { /* full or forbidden: play on */ }
  }
}
