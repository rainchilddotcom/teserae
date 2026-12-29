// A homage to the Atari ST's green desktop, with the floppy already open.
import { HEIGHT, WIDTH } from '../video/picture.ts';
import { BLACK, GREEN, GREY, Paint, RED, WHITE } from './paint.ts';

export type Action = 'boot' | undefined;
type Item = 'game' | 'readme';
type View = 'files' | 'readme' | 'menu' | 'about';

const COLUMNS = 35, ROWS = 23;
const WINDOW = { x: 76, y: 22, w: 236, h: 132 };
const FILES: Record<Item, { x: number; y: number; name: string }> = {
  game: { x: 92, y: 60, name: 'TESERAE.PRG' },
  readme: { x: 200, y: 60, name: 'READ_ME.TXT' },
};
const READER = { x: 8, y: 16, w: 304, h: 216 };
const MENU = { x: 8, y: 11, w: 136, h: 14 };
const ABOUT = { x: 24, y: 44, w: 272, h: 150 };
const ABOUT_TEXT = [
  'TESERAE', '', 'The Albanian Sausage Corporation,', '1992', '', 'Code      Ste B', 'Graphics  The Outrunner (Nick)',
  'Font      Spaz', 'Music     Mad Max (Jochen Hippel)', '', 'An unofficial, faithful remake.', '', 'Click to close',
];

const ARROW = ['#', '##', '###', '####', '#####', '######', '#######', '########', '#####', '##.##', '#..##', '....##', '....##'];
const BEE = [
  '..#.......#...', '...#.....#....', '....#####.....', '.##.#o#o#.##..', '#oo#######oo#.', '#ooo#ooo#ooo#.', '#oo#######oo#.',
  '.##.#ooo#.##..', '#..#######..#.', '.##.#ooo#.##..', '....#####.....', '.....#o#......', '......#.......',
];

interface Box { x: number; y: number; w: number; h: number }
const inside = (b: Box, x: number, y: number) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
const iconBox = (i: Item): Box => ({ x: FILES[i].x - 4, y: FILES[i].y - 2, w: 96, h: 44 });
/** The reader's scroll bar: an arrow at each end, and a track between them. */
const BAR = { x: READER.x + READER.w - 11, w: 11, up: READER.y + 13, track: READER.y + 24, h: READER.h - 36, down: READER.y + READER.h - 12 };
/** A held arrow waits a moment, then repeats. Both are in frames. */
const HOLD_DELAY = 15, HOLD_EVERY = 3;
const closeBox = (b: Box): Box => ({ x: b.x, y: b.y, w: 12, h: 12 });

/** Fit the readme, laid out for 65 columns, into a narrower window. */
export function wrap(text: string, columns: number): string[] {
  const out: string[] = [];
  for (const block of text.replace(/\r/g, '').split(/\n\s*\n/)) {
    const lines = block.split('\n').filter((l) => l.trim());
    if (!lines.length) continue;
    if (out.length) out.push('');
    const indent = Math.min(...lines.map((l) => l.length - l.trimStart().length));
    if (indent >= 15 || lines.every((l) => l.trim().length <= columns)) { // a banner or an address
      out.push(...lines.map((l) => l.slice(indent).trimEnd().slice(0, columns)));
      continue;
    }
    let line = '';
    for (const word of block.split(/\s+/).filter(Boolean)) {
      if (line && line.length + 1 + word.length > columns) { out.push(line); line = ''; }
      line += (line ? ' ' : '') + word;
    }
    out.push(line);
  }
  return out;
}

export class Desktop {
  view: View = 'files';
  selected: Item = 'game';
  busy = false;
  scroll = 0;
  /** What the mouse button is holding on the scroll bar. */
  private held: { drag: number } | { lines: number; frames: number } | undefined;
  private ignoreClick = false;
  pointer = { x: 160, y: 120, seen: false };
  readonly lines: string[];
  constructor(readme: string) { this.lines = wrap(readme, COLUMNS); }

  /** Back to the starting view, with the game selected. */
  reset() { this.view = 'files'; this.selected = 'game'; this.busy = false; this.scroll = 0; this.release(); }

  move(x: number, y: number) {
    this.pointer = { x, y, seen: true };
    if (this.held && 'drag' in this.held) this.scrollTo(((y - this.held.drag - BAR.track) / (BAR.h - this.thumb.h)) * this.most);
  }
  /** Mouse button down. Only the scroll bar cares; everything else waits for the click. */
  press(x: number, y: number) {
    this.ignoreClick = false;
    if (this.view !== 'readme' || !inside({ x: BAR.x, y: BAR.up, w: BAR.w, h: READER.h - 13 }, x, y)) return;
    this.ignoreClick = true;
    const thumb = this.thumb;
    if (y < BAR.track || y >= BAR.down) {
      const lines = y < BAR.track ? -1 : 1;
      this.held = { lines, frames: 0 };
      this.scrollBy(lines);
    } else if (y < thumb.y) this.scrollBy(1 - ROWS);
    else if (y >= thumb.y + thumb.h) this.scrollBy(ROWS - 1);
    else this.held = { drag: y - thumb.y };
  }
  release() { this.held = undefined; }
  /** One fiftieth of a second. */
  tick() {
    const h = this.held;
    if (!h || !('lines' in h) || ++h.frames < HOLD_DELAY) return;
    if ((h.frames - HOLD_DELAY) % HOLD_EVERY === 0) this.scrollBy(h.lines);
  }

  private get most() { return Math.max(0, this.lines.length - ROWS); }
  get thumb() {
    const h = Math.ceil((BAR.h * ROWS) / Math.max(this.lines.length, ROWS));
    return { y: BAR.track + Math.round(((BAR.h - h) * this.scroll) / (this.most || 1)), h };
  }
  private scrollTo(line: number) { this.scroll = Math.max(0, Math.min(this.most, Math.round(line))); }

  click(x: number, y: number): Action {
    if (this.busy) return;
    if (this.ignoreClick) { this.ignoreClick = false; return; } // it began on the scroll bar
    if (this.view === 'readme') { if (inside(closeBox(READER), x, y) || !inside(READER, x, y)) this.view = 'files'; return; }
    if (this.view === 'about') { this.view = 'files'; return; }
    if (this.view === 'menu') { this.view = inside(MENU, x, y) ? 'about' : 'files'; return; }
    if (y < 11) { if (x < 48) this.view = 'menu'; return; }
    for (const item of ['game', 'readme'] as const) {
      if (inside(iconBox(item), x, y)) { this.selected = item; return this.open(); }
    }
  }
  scrollBy(lines: number) {
    if (this.view === 'readme') this.scrollTo(this.scroll + lines);
  }
  /** Returns whether the key was used, and anything it started. */
  key(code: string): { used: boolean; action?: Action } {
    const used = { used: true };
    if (this.busy) return { used: false };
    if (this.view !== 'files') {
      if (code === 'ArrowDown') this.scrollBy(1);
      else if (code === 'ArrowUp') this.scrollBy(-1);
      else if (code === 'PageDown' || (code === 'Space' && this.view === 'readme')) this.scrollBy(ROWS - 1);
      else if (code === 'PageUp') this.scrollBy(1 - ROWS);
      else if (code === 'Enter' || code === 'NumpadEnter') { this.view = 'files'; this.release(); }
      else return { used: false };
      return used;
    }
    if (code === 'ArrowLeft') { this.selected = 'game'; return used; }
    if (code === 'ArrowRight') { this.selected = 'readme'; return used; }
    if (code === 'Enter' || code === 'NumpadEnter') return { used: true, action: this.open() };
    return { used: false };
  }
  open(item: Item = this.selected): Action {
    this.selected = item;
    if (item === 'game') return 'boot';
    this.view = 'readme';
    this.scroll = 0;
  }

  // ---- drawing ---------------------------------------------------------

  draw(out: Uint32Array) {
    const p = new Paint(out);
    p.rect(0, 0, WIDTH, HEIGHT, GREEN);
    p.rect(0, 0, WIDTH, 10, WHITE);
    p.rect(0, 10, WIDTH, 1, BLACK);
    const open = this.view === 'menu';
    if (open) p.rect(4, 0, 40, 10, BLACK);
    p.text('Desk', 8, 2, open ? WHITE : BLACK);
    p.text('File  View  Options', 56, 2);

    this.disk(p, 18, 26, 'A');
    this.disk(p, 18, 74, 'B');
    this.trash(p, 20, 186);

    this.window(p, WINDOW, 'A:\\');
    p.text('50232 bytes used in 2 items', WINDOW.x + 8, WINDOW.y + 16);
    p.rect(WINDOW.x, WINDOW.y + 26, WINDOW.w, 1, BLACK);
    this.file(p, 'game');
    this.file(p, 'readme');

    if (open) { p.box(MENU.x, MENU.y, MENU.w, MENU.h); p.text('About Teserae...', MENU.x + 4, MENU.y + 4); }
    if (this.view === 'readme') this.reader(p);
    if (this.view === 'about') this.about(p);
    this.drawPointer(p);
  }

  private window(p: Paint, b: Box, title: string) {
    p.box(b.x, b.y, b.w, b.h);
    for (let y = b.y + 2; y < b.y + 12; y += 2) p.rect(b.x + 14, y, b.w - 16, 1, BLACK);
    p.rect(b.x, b.y + 12, b.w, 1, BLACK);
    p.rect(b.x + 12, b.y, 1, 12, BLACK);
    p.sprite(['#...#', '.#.#.', '..#..', '.#.#.', '#...#'], b.x + 4, b.y + 4, { '#': BLACK });
    const w = title.length * 8 + 8, x = b.x + ((b.w - w) >> 1);
    p.rect(x, b.y + 1, w, 11, WHITE);
    p.text(title, x + 4, b.y + 3);
  }
  private file(p: Paint, item: Item) {
    const { x, y, name } = FILES[item], on = this.selected === item && this.view === 'files';
    const ink = on ? WHITE : BLACK, paper = on ? BLACK : WHITE;
    // The outline stays black when selected, so every icon keeps its size.
    const ix = x + 28;
    p.box(ix, y, 32, 26, paper);
    if (item === 'game') { // a program: a window with a textured bar, and a T made of an L and a J
      for (let j = 0; j < 4; j++) for (let i = j & 1; i < 30; i += 2) p.rect(ix + 1 + i, y + 1 + j, 1, 1, ink);
      p.rect(ix + 1, y + 5, 30, 1, ink);
      for (const [arm, stem] of [[5, 10], [17, 17]]) { // 5-pixel cells, with a gap between the two pieces
        p.rect(ix + arm, y + 8, 10, 5, ink);
        p.rect(ix + stem, y + 13, 5, 10, ink);
      }
    } else for (let i = 0; i < 6; i++) p.rect(ix + 5, y + 5 + i * 3, i === 5 ? 12 : 22, 1, ink); // a page of text
    p.rect(x, y + 30, 88, 10, on ? BLACK : WHITE);
    p.text(name, x, y + 32, on ? WHITE : BLACK);
  }
  private disk(p: Paint, x: number, y: number, letter: string) {
    // A stack of disks, seen from the front and a little to the right.
    for (let back = 5; back >= 0; back--) p.box(x - 1 + back * 2, y + 6 - back * 2, 22, 21);
    p.rect(x + 4, y + 7, 12, 6, BLACK);
    p.rect(x + 6, y + 7, 8, 5, GREY);
    p.rect(x + 11, y + 8, 2, 3, WHITE);
    p.box(x + 2, y + 15, 16, 12);
    p.text(letter, x + 6, y + 18);
    p.rect(x - 14, y + 28, 56, 10, WHITE);
    p.text(`DISK ${letter}`, x - 14, y + 30);
  }
  private trash(p: Paint, x: number, y: number) {
    // A round bin, lit from the left, with its lid on.
    const cx = x + 12;
    p.oval(cx, y + 25, 10, 3);
    p.rect(cx - 10, y + 7, 20, 18, BLACK);
    p.rect(cx - 9, y + 7, 18, 18, WHITE);
    p.rect(cx + 4, y + 7, 5, 19, GREY);
    for (const [rib, low] of [[-6, 1], [-2, 2], [2, 2], [6, 1]]) p.rect(cx + rib, y + 11, 1, 13 + low, BLACK);
    p.oval(cx, y + 7, 12, 3);
    p.rect(cx - 12, y + 5, 24, 3, BLACK);
    p.oval(cx, y + 5, 12, 3);
    p.box(cx - 4, y, 8, 4);
    p.rect(x - 10, y + 30, 44, 10, WHITE);
    p.text('TRASH', x - 9, y + 32);
  }
  private reader(p: Paint) {
    const b = READER;
    this.window(p, b, 'READ_ME.TXT');
    for (let i = 0; i < ROWS; i++) p.text(this.lines[this.scroll + i] ?? '', b.x + 6, b.y + 18 + i * 8);
    p.rect(BAR.x, BAR.up, 1, b.h - 14, BLACK);
    for (const [y, tip] of [[BAR.up, 0], [BAR.down, 3]]) {
      p.box(BAR.x, y - (tip ? 0 : 1), BAR.w, 12);
      for (let i = 0; i < 4; i++) { const r = Math.abs(tip - i); p.rect(BAR.x + 5 - r, y + 3 + i, r * 2 + 1, 1, BLACK); }
    }
    p.rect(BAR.x + 1, BAR.track, BAR.w - 2, BAR.h, GREY);
    const thumb = this.thumb;
    p.box(BAR.x, thumb.y, BAR.w, thumb.h);
  }
  private about(p: Paint) {
    const b = ABOUT;
    p.box(b.x, b.y, b.w, b.h);
    p.box(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
    ABOUT_TEXT.forEach((s, i) => p.text(s, b.x + 6 + (i === 0 || i === ABOUT_TEXT.length - 1 ? (260 - s.length * 8) >> 1 : 0), b.y + 12 + i * 10, i ? BLACK : RED));
  }
  private drawPointer(p: Paint) {
    const { x, y, seen } = this.pointer;
    if (this.busy) p.edged(BEE, x - 6, y - 6, { '#': BLACK, o: WHITE });
    else if (seen) p.edged(ARROW, x, y, { '#': BLACK });
  }
}
