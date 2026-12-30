// A homage to the Atari ST's green desktop, with the floppy already open.
import { BAR as BLUES, HEIGHT, WIDTH, rgba } from '../video/picture.ts';
import { ENTRY_HEIGHT, MENUS, entryAt, menuBox, step, titleAt } from './menus.ts';
import type { AboutBox, Action } from './menus.ts';
import { SMALL_T } from './logos.ts';
import type { Art } from './logos.ts';
import { BLACK, GREEN, GREY, Paint, WHITE } from './paint.ts';

type Item = 'game' | 'readme' | 'scroller';
type View = 'files' | 'reader' | 'menu' | 'notice' | AboutBox;

/** Only the game opens the lower border, so the desktop has the ST's usual 200 lines. */
export const DESK_HEIGHT = 200;
const COLUMNS = 35, ROWS = 20;
const WINDOW = { x: 76, y: 22, w: 236, h: 132 };
const FILES: Record<Item, { x: number; y: number; name: string }> = {
  game: { x: 92, y: 60, name: 'TESERAE.PRG' },
  readme: { x: 200, y: 60, name: 'READ_ME.TXT' },
  scroller: { x: 88, y: 106, name: 'SCROLLER.TXT' }, // a hidden file
};
const READER = { x: 8, y: 13, w: 304, h: 184 };
const ABOUT = { x: 24, y: 11, w: 272, h: 186 };
const CREDITS = [['Code', 'Ste B'], ['Graphics', 'The Outrunner (Nick)'], ['Font', 'Spaz'], ['Music', 'Mad Max (Jochen Hippel)']];
/** No line in a box may be longer than this. */
export const DIALOG_COLUMNS = 31;
export const RAINCHILD = [
  'Unofficial remake by Rainchild', '', '"Even after three decades,', 'it\'s still my favourite', 'falling-block game."', '',
  'Built with the help of AI, and', 'checked frame by frame against', 'the 1992 program.',
];
/** Links in the About boxes, and how far down they are. */
const ABOUT_LINKS: Record<AboutBox, { text: string; at: number; does: Action }[]> = {
  about: [{ text: 'Teserae on Atarimania', at: 141, does: 'atarimania' }],
  rainchild: [{ text: 'www.rainchild.com', at: 134, does: 'site' }, { text: 'Source code on GitHub', at: 146, does: 'source' }],
};
const LINK_BLUE = rgba(0x007);
const NOTICE = { x: 24, y: 50, w: 272, h: 92 };

const ARROW = ['#', '##', '###', '####', '#####', '######', '#######', '########', '#####', '##.##', '#..##', '....##', '....##'];
const BEE = [
  '..#.......#...', '...#.....#....', '....#####.....', '.##.#o#o#.##..', '#oo#######oo#.', '#ooo#ooo#ooo#.', '#oo#######oo#.',
  '.##.#ooo#.##..', '#..#######..#.', '.##.#ooo#.##..', '....#####.....', '.....#o#......', '......#.......',
];

interface Box { x: number; y: number; w: number; h: number }
const inside = (b: Box, x: number, y: number) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
const iconBox = (i: Item): Box => ({ x: FILES[i].x - 4, y: FILES[i].y - 2, w: FILES[i].name.length * 8 + 8, h: 44 });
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

/**
 * The scroll text as a document. It uses runs of spaces for pauses, so the long
 * ones become new paragraphs.
 */
export function scrollerText(bytes: Uint8Array): string {
  const text = String.fromCharCode(...bytes.subarray(0, bytes.indexOf(0xff)));
  return text.trim().replace(/ {8,}/g, '\n\n').replace(/ {2,}/g, ' ');
}

export class Desktop {
  view: View = 'files';
  /** The open menu, and the entry picked out in it (-1 for none). */
  menu = 0;
  entry = -1;
  /** Set by the machine: what the menus show as ticked. */
  hiddenFiles = false;
  crt = false;
  private reading: 'readme' | 'scroller' = 'readme';
  private noticeText: string[] = [];
  selected: Item = 'game';
  busy = false;
  scroll = 0;
  /** What the mouse button is holding on the scroll bar. */
  private held: { drag: number } | { lines: number; frames: number } | undefined;
  private ignoreClick = false;
  /** For the About box. Undefined when scores are not being saved. */
  highScore: number | undefined;
  /** For the About Rainchild box. The page sets it. */
  version = '';
  pointer = { x: 160, y: 120, seen: false };
  private readonly documents: { readme: string[]; scroller: string[] };
  private readonly hiddenBytes: number;
  titles: Record<AboutBox, Art>;
  constructor(readme: string, scrollText: Uint8Array, titles: Record<AboutBox, Art>) {
    this.titles = titles;
    this.documents = { readme: wrap(readme, COLUMNS), scroller: wrap(scrollerText(scrollText), COLUMNS) };
    this.hiddenBytes = scrollText.length;
  }
  /** The text in the reader. */
  get lines() { return this.documents[this.reading]; }
  private get items(): Item[] { return this.hiddenFiles ? ['game', 'readme', 'scroller'] : ['game', 'readme']; }

  setHiddenFiles(on: boolean) {
    this.hiddenFiles = on;
    if (!on && this.selected === 'scroller') this.selected = 'game';
  }
  notice(...lines: string[]) { this.noticeText = lines; this.view = 'notice'; }
  /** What an open window or menu would tell someone who cannot see it. */
  describe(): string {
    if (this.view === 'notice') return this.noticeText.join(' ');
    if (this.view === 'reader') return `${FILES[this.reading].name}: ${this.lines.filter((s) => /[^TESRA= ]/.test(s)).join(' ')}`; // without the banner
    if (this.view === 'rainchild') return [...RAINCHILD, this.version && `Version ${this.version}`].join(' ');
    if (this.view === 'about') return `Teserae, 1992, The Albanian Sausage Corporation. ${CREDITS.map((c) => c.join(': ')).join('. ')}. High score: ${this.best}.`;
    if (this.view !== 'menu') return '';
    const e = MENUS[this.menu].entries[this.entry], on = e && this.ticked(e.does);
    return e ? e.label + (on === undefined ? '' : on ? ': on' : ': off') : `${MENUS[this.menu].title} menu`;
  }
  private get best() { return this.highScore === undefined ? 'Not being saved' : this.highScore ? String(this.highScore) : 'None yet'; }
  private ticked(does: Action | AboutBox): boolean | undefined {
    return does === 'hidden' ? this.hiddenFiles : does === 'crt' ? this.crt : undefined;
  }

  /** Back to the starting view, with the game selected. */
  reset() { this.view = 'files'; this.selected = 'game'; this.busy = false; this.scroll = 0; this.release(); }

  move(x: number, y: number) {
    // It stops at the edges of the screen, as the ST's did.
    this.pointer = { x: Math.max(0, Math.min(WIDTH - 1, x)), y: Math.max(0, Math.min(DESK_HEIGHT - 1, y)), seen: true };
    if (this.view === 'menu') { // slide along the bar to change menus
      const title = titleAt(x, y);
      if (title >= 0) this.menu = title;
      this.entry = entryAt(MENUS[this.menu], x, y);
    }
    if (this.held && 'drag' in this.held) this.scrollTo(((y - this.held.drag - BAR.track) / (BAR.h - this.thumb.h)) * this.most);
  }
  /** Mouse button down. Only the scroll bar cares; everything else waits for the click. */
  press(x: number, y: number) {
    this.ignoreClick = false;
    if (this.view !== 'reader' || !inside({ x: BAR.x, y: BAR.up, w: BAR.w, h: READER.h - 13 }, x, y)) return;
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
    if (this.view === 'reader') { if (inside(closeBox(READER), x, y) || !inside(READER, x, y)) this.view = 'files'; return; }
    if (this.view === 'about' || this.view === 'rainchild') { // a link leaves the box open
      const link = ABOUT_LINKS[this.view].find(({ text, at }) => inside({ x: ABOUT.x + ((ABOUT.w - text.length * 8) >> 1), y: ABOUT.y + at - 2, w: text.length * 8, h: 12 }, x, y));
      if (link) return link.does;
    }
    if (this.view === 'about' || this.view === 'rainchild' || this.view === 'notice') { this.view = 'files'; return; }
    const title = titleAt(x, y);
    if (title >= 0) { this.view = 'menu'; this.menu = title; this.entry = -1; return; }
    if (this.view === 'menu') return this.choose(entryAt(MENUS[this.menu], x, y));
    for (const item of this.items) {
      if (inside(iconBox(item), x, y)) { this.selected = item; return this.open(); }
    }
  }
  /** Close the menu, and do what one of its entries says. */
  private choose(entry: number): Action {
    const does = MENUS[this.menu].entries[entry]?.does;
    this.view = 'files';
    if (does === 'about' || does === 'rainchild') { this.view = does; return; }
    return does;
  }
  scrollBy(lines: number) {
    if (this.view === 'reader') this.scrollTo(this.scroll + lines);
  }
  /** Returns whether the key was used, and anything it started. */
  key(code: string): { used: boolean; action?: Action } {
    const used = { used: true };
    if (this.busy) return { used: false };
    if (this.view === 'menu') {
      const m = MENUS[this.menu];
      if (code === 'ArrowDown') this.entry = step(m, this.entry, 1);
      else if (code === 'ArrowUp') this.entry = step(m, this.entry, -1);
      else if (code === 'ArrowLeft' || code === 'ArrowRight') {
        this.menu = (this.menu + (code === 'ArrowRight' ? 1 : MENUS.length - 1)) % MENUS.length;
        this.entry = step(MENUS[this.menu], -1, 1);
      } else if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') return { used: true, action: this.choose(this.entry) };
      else return { used: false };
      return used;
    }
    if (this.view !== 'files') {
      if (code === 'ArrowDown') this.scrollBy(1);
      else if (code === 'ArrowUp') this.scrollBy(-1);
      else if (code === 'PageDown' || (code === 'Space' && this.view === 'reader')) this.scrollBy(ROWS - 1);
      else if (code === 'PageUp') this.scrollBy(1 - ROWS);
      else if (code === 'Enter' || code === 'NumpadEnter') { this.view = 'files'; this.release(); }
      else return { used: false };
      return used;
    }
    if (code === 'ArrowLeft') { this.selected = 'game'; return used; }
    if (code === 'ArrowRight') { this.selected = 'readme'; return used; }
    if (code === 'ArrowDown' && this.hiddenFiles) { this.selected = 'scroller'; return used; }
    if (code === 'ArrowUp') { // from the top row, up to the menus
      if (this.selected === 'scroller') this.selected = 'game';
      else { this.view = 'menu'; this.menu = 0; this.entry = 0; }
      return used;
    }
    if (code === 'Enter' || code === 'NumpadEnter') return { used: true, action: this.open() };
    return { used: false };
  }
  open(item: Item = this.selected): Action {
    this.selected = item;
    if (item === 'game') return 'boot';
    this.reading = item;
    this.view = 'reader';
    this.scroll = 0;
  }

  // ---- drawing ---------------------------------------------------------

  draw(out: Uint32Array) {
    const p = new Paint(out);
    p.rect(0, 0, WIDTH, DESK_HEIGHT, GREEN);
    p.rect(0, 0, WIDTH, 10, WHITE);
    p.rect(0, 10, WIDTH, 1, BLACK);
    MENUS.forEach((m, i) => {
      const open = this.view === 'menu' && i === this.menu;
      if (open) p.rect(m.x - 4, 0, m.title.length * 8 + 8, 10, BLACK);
      p.text(m.title, m.x, 2, open ? WHITE : BLACK);
    });

    this.disk(p, 18, 26, 'A');
    this.disk(p, 18, 74, 'B');
    this.trash(p, 20, 152);

    p.window(WINDOW, 'A:\\');
    p.text(`${50232 + (this.hiddenFiles ? this.hiddenBytes : 0)} bytes used in ${this.items.length} items`, WINDOW.x + 8, WINDOW.y + 16);
    p.rect(WINDOW.x, WINDOW.y + 26, WINDOW.w, 1, BLACK);
    for (const item of this.items) this.file(p, item);

    if (this.view === 'menu') this.drawMenu(p);
    if (this.view === 'reader') this.reader(p);
    if (this.view === 'about') this.about(p);
    if (this.view === 'rainchild') this.rainchild(p);
    if (this.view === 'notice') this.drawNotice(p);
    this.drawPointer(p);
    this.drawBorder(p);
  }
  /** Colour 0, white on the desktop, from the last line down. */
  drawBorder(p: Paint) { p.rect(0, DESK_HEIGHT, WIDTH, HEIGHT - DESK_HEIGHT, WHITE); }

  private file(p: Paint, item: Item) {
    const { x, y, name } = FILES[item], on = this.selected === item && this.view === 'files';
    const ink = on ? WHITE : BLACK, paper = on ? BLACK : WHITE;
    // The outline stays black when selected, so every icon keeps its size.
    const wide = name.length * 8, ix = x + ((wide - 32) >> 1);
    p.box(ix, y, 32, 26, paper);
    if (item === 'game') { // a program: a window with a textured bar, and the logo's T
      for (let j = 0; j < 4; j++) for (let i = j & 1; i < 30; i += 2) p.rect(ix + 1 + i, y + 1 + j, 1, 1, ink);
      p.rect(ix + 1, y + 5, 30, 1, ink);
      for (const [i, j, w, h] of SMALL_T) p.rect(ix + 7 + i, y + 7 + j, w, h, ink);
      for (const [i, j, w, h] of SMALL_T) p.rect(ix + 8 + i, y + 8 + j, w - 2, h - 2, paper);
    } else for (let i = 0; i < 6; i++) p.rect(ix + 5, y + 5 + i * 3, i === 5 ? 12 : 22, 1, ink); // a page of text
    p.rect(x, y + 30, wide, 10, on ? BLACK : WHITE);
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
    p.window(b, FILES[this.reading].name);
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
  private drawMenu(p: Paint) {
    const m = MENUS[this.menu], b = menuBox(m);
    p.box(b.x, b.y, b.w, b.h);
    m.entries.forEach((e, i) => {
      const y = b.y + 1 + i * ENTRY_HEIGHT, on = i === this.entry;
      if (!e.does) { for (let x = b.x + 1; x < b.x + b.w - 1; x += 2) p.rect(x, y + 5, 1, 1, BLACK); return; }
      if (on) p.rect(b.x + 1, y, b.w - 2, ENTRY_HEIGHT, BLACK);
      if (this.ticked(e.does)) p.sprite(['......#', '.....#.', '#...#..', '.#.#...', '..#....'], b.x + 5, y + 3, { '#': on ? WHITE : BLACK });
      p.text(e.label, b.x + 16, y + 2, on ? WHITE : BLACK);
    });
  }
  /** A box with a double edge, and an OK button at the bottom. */
  private dialog(p: Paint, { x, y, w, h }: Box) {
    p.box(x, y, w, h);
    p.box(x + 2, y + 2, w - 4, h - 4);
    for (let i = 0; i < 3; i++) p.box(x + (w >> 1) - 25 + i, y + h - 28 + i, 50 - 2 * i, 18 - 2 * i); // thick, as on an ST's default button
    p.text('OK', x + (w >> 1) - 8, y + h - 22);
  }
  /** The original's lettering on the blue bar from the game's lower border, and the box's links. */
  private banner(p: Paint, { x, y, w }: Box, box: AboutBox) {
    p.rect(x + 3, y + 3, w - 6, 36, BLACK);
    BLUES.forEach((c, i) => p.rect(x + 3, y + 7 + i * 2, w - 6, 2, rgba(c)));
    const art = this.titles[box];
    p.art(art, x + ((w - art.w) >> 1), y + 4);
    for (const { text, at } of ABOUT_LINKS[box]) {
      const left = x + ((w - text.length * 8) >> 1);
      p.text(text, left, y + at, LINK_BLUE);
      p.rect(left, y + at + 9, text.length * 8, 1, LINK_BLUE);
    }
  }
  private rainchild(p: Paint) {
    const { x, y, w } = ABOUT;
    this.dialog(p, ABOUT);
    this.banner(p, ABOUT, 'rainchild');
    RAINCHILD.forEach((s, i) => p.text(s, x + ((w - s.length * 8) >> 1), y + 42 + i * 10));
    if (this.version) p.text(`v${this.version}`, x + 8, y + ABOUT.h - 22);
  }
  private drawNotice(p: Paint) {
    this.dialog(p, NOTICE);
    this.noticeText.forEach((s, i) => p.text(s, NOTICE.x + ((NOTICE.w - s.length * 8) >> 1), NOTICE.y + 14 + i * 11));
  }
  private about(p: Paint) {
    const { x, y, w } = ABOUT;
    const centred = (s: string, at: number) => p.text(s, x + ((w - s.length * 8) >> 1), y + at);
    const rule = (at: number) => p.rect(x + 8, y + at, w - 16, 1, BLACK);
    this.dialog(p, ABOUT);
    this.banner(p, ABOUT, 'about');

    centred('The Albanian Sausage Corporation', 43);
    centred('1992', 54);
    rule(67);
    CREDITS.forEach(([job, name], i) => { p.text(job, x + 8, y + 73 + i * 10); p.text(name, x + 80, y + 73 + i * 10); });
    rule(115);
    p.text('High score', x + 8, y + 121);
    const { best } = this;
    p.text(best, x + w - 8 - best.length * 8, y + 121);
    rule(133);
  }
  drawPointer(p: Paint) {
    const { x, y, seen } = this.pointer;
    if (this.busy) p.edged(BEE, x - 6, y - 6, { '#': BLACK, o: WHITE });
    else if (seen) p.edged(ARROW, x, y, { '#': BLACK });
  }
}
