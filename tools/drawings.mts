// The story page's diagrams, drawn as if by hand: every line wobbles a little,
// always in the same way. The lettering is the sticky notes' font. Each one is a finished
// picture that needs nothing else, but it uses the article's colours, light or dark.
// In the article, {{drawing name}} puts one in.
import { loadAssets } from './assets.mts';
import { Font } from './font.mts';
import type { Letter } from './font.mts';

const FONT = new Font(new URL('../src/notes/ShantellSans-Medium.ttf', import.meta.url));

// ---- facts, which tests/facts.test.ts counts again in the original ----

/** Every colour the original shows, as the ST writes them: a digit from 0 to 7 each for red, green and blue. */
export const ON_SCREEN = (
  '000 001 002 003 004 005 006 007 037 040 044 070 071 072 073 074 075 076 077 141 170 216 242 270 300 303 316 330 333 334 343 370 400 416 422 444 ' +
  '470 500 510 517 520 555 570 617 630 640 666 670 700 710 712 713 714 715 716 720 721 722 723 730 731 740 741 750 760 770 777'
).split(' ').map((c) => parseInt(c, 16));

/** The least each job can take in an ordinary frame, as a percentage of the time there is. */
export const JOBS = { 'The wallpaper': 35, 'The scrolling text': 22, 'The wobbling logo': 7, 'Colours and border': 4, 'The game itself': 2, 'The music': 2 };

/** The settled blocks' colours, from the top of the screen down. */
const BLOCKS = '710 720 730 740 750 760 770 670 570 470 370 270 170 070 071 072 073 074 075 076 077'.split(' ').map((c) => parseInt(c, 16));

// ---- the pen ----

type Point = [x: number, y: number];
interface Pen { colour?: string; width?: number; fill?: string; dash?: string }
const INK = 'var(--text)', RED = 'var(--red)', BLUE = 'var(--blue)', QUIET = 'var(--quiet)';

/** An ST colour, for a web page. */
const paint = (c: number) => `#${[8, 4, 0].map((s) => Math.round((((c >> s) & 7) * 255) / 7).toString(16).padStart(2, '0')).join('')}`;
const n = (v: number) => String(Math.round(v * 10) / 10);

/** Lettering is drawn in whole numbers of this many to a unit, which is finer than anyone can see and keeps it short. */
const FINE = 5;
/** A letter's outline, as a path. Its steps are relative, so the same letter comes out the same wherever it is. */
function outline({ shapes }: Letter, left: number, top: number, size: number): string {
  const fine = (p: Point): Point => [Math.round(p[0] * size * FINE), Math.round(p[1] * size * FINE)];
  const numbers = (all: number[]) => all.map((v, i) => (i && v >= 0 ? ' ' : '') + v).join('');
  let out = '';
  for (const { start, strokes } of shapes) {
    let [x, y] = fine(start), last = '';
    out += `M${numbers([x + Math.round(left * FINE), y + Math.round(top * FINE)])}`;
    for (const { by, to } of strokes) {
      const [toX, toY] = fine(to), dx = toX - x, dy = toY - y, step = [dx, dy];
      if (by) {
        const [byX, byY] = fine(by), bend = Math.abs((byX - x) * dy - (byY - y) * dx);
        // A curve that bends by less than one of those numbers may as well be straight.
        if (bend >= 0.8 * Math.hypot(dx, dy)) step.unshift(byX - x, byY - y);
      }
      [x, y] = [toX, toY];
      if (!step.some(Boolean)) continue; // too small to see
      const command = step.length > 2 ? 'q' : 'l';
      out += (command !== last ? command : step[0] < 0 ? '' : ' ') + numbers(step);
      last = command;
    }
    out += 'z';
  }
  return out;
}

class Sketch {
  private out = '';
  private seed = 7;
  private readonly width: number;
  private readonly height: number;
  constructor(width: number, height: number) { this.width = width; this.height = height; }

  /** A little either way. */
  private wobble(size: number) {
    this.seed = (Math.imul(this.seed, 1103515245) + 12345) >>> 0;
    return (((this.seed >>> 16) & 1023) / 511.5 - 1) * size;
  }
  /** A line through these points, as steady as a hand is. */
  line(points: Point[], { colour = INK, width = 2.5, fill = 'none', dash }: Pen = {}): this {
    const through: Point[] = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1], [bx, by] = points[i], steps = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 45));
      for (let s = 1; s <= steps; s++) through.push([ax + ((bx - ax) * s) / steps + this.wobble(1.3), ay + ((by - ay) * s) / steps + this.wobble(1.3)]);
    }
    let d = `M${through[0].map(n).join(' ')}`;
    for (let i = 1; i < through.length; i++) {
      const [ax, ay] = through[i - 1], [bx, by] = through[i];
      d += `Q${n((ax + bx) / 2 + this.wobble(1.2))} ${n((ay + by) / 2 + this.wobble(1.2))} ${n(bx)} ${n(by)}`;
    }
    this.out += `<path d="${d}" fill="${fill}" stroke="${colour}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
    return this;
  }
  /** Four strokes that do not quite meet, over a fill that does not quite fit. */
  box(x: number, y: number, w: number, h: number, pen: Pen = {}): this {
    const { fill, ...rest } = pen, o = Math.min(3, w / 10);
    if (fill) this.line([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], { fill, colour: 'none' });
    this.line([[x - o, y], [x + w + o, y]], rest).line([[x + w, y - o], [x + w, y + h + o]], rest);
    return this.line([[x + w + o, y + h], [x - o, y + h]], rest).line([[x, y + h + o], [x, y - o]], rest);
  }
  /** Shading, in slanted strokes. */
  hatch(x: number, y: number, w: number, h: number, colour: string, gap = 14): this {
    for (let at = gap; at < w + h; at += gap) this.line([[x + Math.min(at, w), y + Math.max(0, at - w)], [x + Math.max(0, at - h), y + Math.min(at, h)]], { colour, width: 1.3 });
    return this;
  }
  arrow(points: Point[], pen: Pen = {}): this {
    const [bx, by] = points.at(-1)!, [ax, ay] = points.at(-2)!, a = Math.atan2(by - ay, bx - ax);
    const barb = (turn: number): Point => [bx - 13 * Math.cos(a + turn), by - 13 * Math.sin(a + turn)];
    return this.line(points, pen).line([barb(0.5), [bx, by], barb(-0.5)], { ...pen, dash: undefined });
  }
  text(x: number, y: number, words: string, { size = 27, colour = INK, from = 'left' }: { size?: number; colour?: string; from?: 'left' | 'middle' | 'right' } = {}): this {
    const letters = [...words].map((c) => FONT.letter(c)), width = letters.reduce((sum, l) => sum + l.width, 0) * size;
    const left = x - (from === 'left' ? 0 : width / (from === 'middle' ? 2 : 1));
    if (left < 0 || left + width > this.width) throw new Error(`drawings: "${words}" does not fit`);
    let at = left, d = '';
    for (const l of letters) { d += outline(l, at, y, size); at += l.width * size; }
    this.out += `<path fill="${colour}" transform="scale(${1 / FINE})" d="${d}"/>`;
    return this;
  }
  svg(about: string): string {
    return `<svg viewBox="0 0 ${this.width} ${this.height}" role="img" aria-label="${about}" fill="none" stroke-linecap="round" stroke-linejoin="round">${this.out}</svg>`;
  }
}

// ---- the drawings ----

const wave = (x: number, y: number, w: number, size: number, step = 12): Point[] =>
  Array.from({ length: Math.floor(w / step) + 1 }, (_, i) => [x + i * step, y + Math.sin(i * 0.9) * size]);

function screen() {
  const s = new Sketch(720, 400);
  s.box(20, 20, 420, 350, { width: 3.5 }).box(44, 42, 372, 306);
  s.hatch(45, 297, 370, 50, BLUE);
  s.line([[30, 296], [430, 296]], { colour: RED, width: 3, dash: '12 9' });
  for (const y of [80, 115, 200, 235, 265]) s.line(wave(70, y, 320, 7), { colour: QUIET, width: 1.6 });
  s.text(230, 172, '200 lines', { size: 38, from: 'middle' });
  s.arrow([[530, 210], [480, 262], [442, 292]], { colour: RED });
  s.text(462, 160, 'The picture ends', { colour: RED }).text(462, 194, 'here. Always.', { colour: RED });
  s.arrow([[520, 340], [470, 334], [424, 326]], { colour: BLUE });
  s.text(530, 334, '40 more', { colour: BLUE }).text(530, 368, 'lines anyway', { colour: BLUE });
  return s.svg('A screen of 200 lines, with a dashed line where the picture should end, and 40 more lines drawn below it.');
}

/** The video chip, who is in charge of when to stop. */
function chip(says: string[], rate: string, eyes: 'open' | 'shut' | 'aside', extra: (s: Sketch) => void) {
  const s = new Sketch(300, 330);
  s.box(8, 8, 284, 314, { colour: QUIET, width: 1.6 });
  s.box(22, 24, 256, 34 + says.length * 30, { width: 2 });
  says.forEach((words, i) => s.text(150, 60 + i * 30, words, { size: 23, from: 'middle' }));
  const tail = 58 + says.length * 30;
  s.line([[120, tail], [128, tail + 24], [142, tail]], { width: 2 });
  for (const x of [68, 92, 116, 140, 164]) s.line([[x, 254], [x, 272]], { width: 3 });
  s.box(54, 164, 126, 90, { width: 3, fill: 'var(--code)' });
  if (eyes === 'shut') s.line([[84, 196], [98, 196]]).line([[132, 196], [146, 196]]);
  else for (const x of [91, 139]) s.line([[x - 9, 196], [x, 187], [x + 9, 196], [x, 205], [x - 9, 196]], { width: 2 }).line([[x + (eyes === 'aside' ? 4 : 0), 195], [x + (eyes === 'aside' ? 5 : 1), 197]], { width: 6 });
  s.line(eyes === 'aside' ? [[104, 230], [114, 226], [126, 231]] : [[102, 226], [115, 232], [128, 226]]);
  s.text(238, 218, rate, { size: 34, from: 'middle', colour: rate === '60' ? RED : INK }).text(238, 246, 'Hz', { size: 24, from: 'middle', colour: rate === '60' ? RED : INK });
  extra(s);
  return s;
}
const border = () => [
  chip(['Line 200, at 50 Hz?', 'Then I stop here.'], '50', 'open', (s) => s.text(150, 306, 'What should happen', { size: 24, from: 'middle', colour: QUIET }))
    .svg('First panel. The video chip says: line 200, at 50 hertz? Then I stop here.'),
  chip(['Oh, it is 60 Hz.', 'Not my stop, then.'], '60', 'aside', (s) => s.arrow([[268, 160], [262, 176], [248, 188]], { colour: RED }).text(150, 306, 'Switch it, just in time', { size: 24, from: 'middle', colour: RED }))
    .svg('Second panel. Just in time, the program switches to 60 hertz. The chip says: oh, it is 60 hertz. Not my stop, then.'),
  chip(['50 Hz again. Hm.', 'I\'ll just keep going.'], '50', 'shut', (s) => s.text(150, 306, 'And switch it back', { size: 24, from: 'middle', colour: BLUE }))
    .svg('Third panel. The program switches back to 50 hertz, and the chip says: I will just keep going.'),
].join('\n');

function slide() {
  const s = new Sketch(720, 310), top = 170, wide = 48;
  for (let i = 0; i < 11; i++) s.box(20 + i * wide, top, wide, 50, { width: 2 }).text(20 + i * wide + wide / 2, top + 33, 'nop', { size: 21, from: 'middle', colour: QUIET });
  s.box(556, top - 14, 144, 78, { colour: RED, width: 3.5 }).text(628, top + 18, 'Switch', { from: 'middle', colour: RED }).text(628, top + 48, 'to 60 Hz', { from: 'middle', colour: RED });
  const enter = (x: number, words: string, colour: string) => s.text(x, 60, words, { from: 'middle', colour }).arrow([[x, 76], [x + 3, 120], [x, top - 8]], { colour, width: 3 });
  enter(68, 'Early', BLUE);
  enter(260, 'A bit late', BLUE);
  enter(470, 'Very late', BLUE);
  s.arrow([[44, 256], [300, 262], [550, 256]], { width: 3 });
  s.text(300, 296, 'Everyone gets here at the same time', { from: 'middle' });
  return s.svg('A row of do-nothing instructions. Arriving early means starting at the far end, arriving late means starting further along, and everyone reaches the switch at the same time.');
}

function pots() {
  const s = new Sketch(720, 420), high = 13;
  s.box(20, 20, 330, 380, { width: 3.5 });
  // A heap of blocks, painted down to where the beam is.
  const heap = [[60, 6], [100, 3], [140, 8], [180, 1], [220, 4], [260, 9]], beam = 14;
  BLOCKS.slice(0, beam).forEach((c, i) => {
    for (const [x, from] of heap) if (i >= from) s.line([[x + 3, 60 + i * high + high / 2], [x + 37, 60 + i * high + high / 2]], { colour: paint(c), width: high + 1 });
  });
  for (const [x, from] of heap) s.box(x, 60 + from * high, 40, 380 - 60 - from * high, { width: 1.8 });
  const y = 60 + beam * high;
  s.line([[24, y], [346, y]], { colour: RED, width: 3.5 });
  s.text(376, y - 22, 'The beam is here.', { colour: RED }).arrow([[374, y - 6], [362, y - 3], [352, y]], { colour: RED });
  s.text(376, y + 14, 'Above it is painted.', { size: 25, colour: QUIET }).text(376, y + 44, 'Below it is still to do.', { size: 25, colour: QUIET });
  // One pot, refilled again and again.
  s.box(588, 70, 96, 84, { width: 3, fill: paint(BLOCKS[beam]) }).line([[588, 72], [608, 40], [664, 40], [684, 72]]);
  s.text(376, 72, 'One paint pot,', { colour: BLUE }).text(376, 104, 'refilled every', { colour: BLUE }).text(376, 136, '6 lines', { colour: BLUE });
  [BLOCKS[0], BLOCKS[6], BLOCKS[10], BLOCKS[13], BLOCKS[17], BLOCKS[20]].forEach((c, i) => s.box(384 + i * 50, 338, 30, 34, { width: 2, fill: paint(c) }));
  s.text(376, 326, 'It has held:', { size: 25, colour: QUIET });
  return s.svg('A screen being painted from the top down by a beam. A heap of blocks changes colour every few lines, because one paint pot is refilled while the beam is on its way down.');
}

function swatches() {
  const s = new Sketch(720, 296), across = 16, step = 42.5, left = 22;
  const parts = (c: number) => [8, 4, 0].map((b) => (c >> b) & 7);
  /** Greys first, then around the rainbow. */
  const place = (c: number) => {
    const [r, g, b] = parts(c), most = Math.max(r, g, b), spread = most - Math.min(r, g, b);
    if (!spread) return -10 + most / 10;
    return most === r ? ((g - b) / spread + 6) % 6 : most === g ? (b - r) / spread + 2 : (r - g) / spread + 4;
  };
  [...ON_SCREEN].sort((a, b) => place(a) - place(b) || a - b).forEach((c, i) => {
    const row = Math.floor(i / across);
    s.box(left + (i % across) * step + 4, 52 + row * 46 + (row ? 14 : 0), 33, 32, { width: 1.8, fill: paint(c) });
  });
  s.box(left - 8, 43, across * step + 12, 50, { colour: RED, width: 3 });
  s.text(left, 30, 'What the machine can do: 16', { colour: RED });
  s.text(left + 3 * step + 20, 278, 'What it was talked into: 67', { colour: BLUE });
  return s.svg('67 small squares, one for each colour the program shows. The first 16 are ringed, as the number the machine is supposed to manage.');
}

function layers() {
  const s = new Sketch(720, 470);
  /** A sheet lying flat, seen from the side. */
  const sheet = (top: number, colour: string, draw: (at: (x: number, y: number) => Point) => void) => {
    const at = (x: number, y: number): Point => [110 + x * 290 - y * 85, top + y * 92];
    s.line([at(0, 0), at(1, 0), at(1, 1), at(0, 1), at(0, 0)], { fill: 'var(--page)', colour, width: 2.8 });
    draw(at);
  };
  const cell = (at: (x: number, y: number) => Point, x: number, y: number, fill: string) =>
    s.line([at(x, y), at(x + 0.09, y), at(x + 0.09, y + 0.17), at(x, y + 0.17), at(x, y)], { fill, width: 1.8 });
  sheet(350, INK, (at) => {
    for (const x of [0.12, 0.3, 0.7, 0.88]) s.line([at(x, 0.25), at(x, 0.85)], { width: 5, colour: QUIET });
    s.line([at(0.06, 0.25), at(0.94, 0.25)], { colour: QUIET, width: 3 }).line([at(0.06, 0.25), at(0.5, 0.05), at(0.94, 0.25)], { colour: QUIET, width: 3 });
  });
  sheet(243, BLUE, (at) => {
    for (const y of [0.15, 0.32, 0.5, 0.68, 0.86]) s.line(Array.from({ length: 21 }, (_, i): Point => at(0.05 + i * 0.045, y + Math.sin(i * 0.9 + y * 5) * 0.06)), { colour: BLUE, width: 2 });
  });
  sheet(136, INK, (at) => { for (const [x, y] of [[0.3, 0.72], [0.39, 0.72], [0.48, 0.72], [0.39, 0.55], [0.57, 0.72], [0.57, 0.55]]) cell(at, x, y, paint(0x074)); });
  sheet(29, INK, (at) => { for (const [x, y] of [[0.42, 0.3], [0.51, 0.3], [0.6, 0.3], [0.51, 0.47]]) cell(at, x, y, paint(0x777)); });
  s.text(424, 66, 'The falling piece').text(424, 173, 'Blocks that landed');
  s.text(424, 268, 'The wallpaper', { colour: BLUE }).text(424, 300, 'Redrawn 50 times', { size: 25, colour: BLUE }).text(424, 328, 'a second, alone', { size: 25, colour: BLUE });
  s.text(424, 398, 'The temple').text(424, 428, 'Never touched', { size: 25, colour: QUIET });
  return s.svg('Four see-through sheets in a stack: the falling piece, the blocks that landed, the wallpaper and the temple. Only the wallpaper sheet is redrawn all the time.');
}

function leapfrog() {
  const s = new Sketch(720, 440), left = 160, dot = 6.7, place = (at: number) => left + at * dot;
  /** The word's way from right to left, in hops with the distance over each. Under it, where the word began and where it is now. */
  const hops = (y: number, from: number, to: number, step: number, colours: string[], high: number, word: string) => {
    s.text(place(from) - 6, y + 42, 'HELLO', { size: 34, colour: 'var(--line)' }).text(place(to) - 6, y + 42, 'HELLO', { size: 34, colour: word });
    for (let at = from, i = 0; at >= to; at -= step, i++) {
      const x = place(at), next = colours[(i + 1) % colours.length];
      s.line([[x - 4, y], [x + 4, y]], { colour: colours[i % colours.length], width: 9 });
      if (at === to) break;
      s.arrow(Array.from({ length: 9 }, (_, k): Point => [x - 8 - ((step * dot - 18) * k) / 8, y - 6 - Math.sin((Math.PI * k) / 8) * high]), { colour: next });
      s.text(x - (step * dot) / 2, y - high - 14, String(step), { from: 'middle', colour: next });
    }
  };
  for (let at = 0; at <= 64; at += 8) s.line([[place(at), at % 16 ? 236 : 90], [place(at), 372]], { colour: QUIET, width: 1.2, dash: '2 10' });
  s.text(14, 90, 'Screen A', { colour: RED }).text(14, 232, 'Screen B', { colour: BLUE }).text(14, 384, 'You see');
  hops(80, 64, 0, 16, [RED], 32, RED);
  hops(222, 56, 8, 16, [BLUE], 32, BLUE);
  hops(374, 64, 0, 8, [RED, BLUE], 20, INK);
  s.text(place(32) + 14, 414, 'A, B, A, B ...', { size: 25, from: 'middle', colour: QUIET });
  return s.svg('The word HELLO moving from right to left, in three rows. On screen A it moves in hops of 16. On screen B it also moves in hops of 16, but lands halfway between them. Shown in turn, what you see moves in hops of 8.');
}

function copies() {
  const s = new Sketch(720, 400), colours = [QUIET, BLUE, INK, RED];
  s.text(14, 30, '16 copies, made in advance').text(436, 30, 'One wobbly logo');
  [1, 6, 11, 16].forEach((copy, i) => {
    const y = 50 + i * 86, x = 88 + i * 30, colour = colours[i];
    s.text(56, y + 42, String(copy), { from: 'right', colour }).box(70, y, 190, 64, { width: 1.8 });
    s.line([[x, y + 16], [x + 62, y + 16]], { colour, width: 13 }).line([[x + 31, y + 18], [x + 31, y + 52]], { colour, width: 13 });
  });
  // The same letter again, a line at a time, each from the copy that has moved the right distance.
  const high = 27, slice = (row: number, from: number) => {
    const bar = row < 2, x = 440 + from * 16 + (bar ? 0 : 66), y = 52 + row * high;
    s.hatch(x, y, bar ? 200 : 68, high, colours[from], 9).box(x, y, bar ? 200 : 68, high, { colour: colours[from], width: 2.2 });
    return [x, y + high / 2] as Point;
  };
  const ends = [0, 1, 2, 3, 3, 2, 1, 0].map((from, row) => slice(row, from));
  for (let i = 0; i < 4; i++) s.arrow([[266, 82 + i * 86], [ends[i][0] - 8, ends[i][1]]], { colour: colours[i], width: 2 });
  s.text(372, 316, 'Each line comes from').text(372, 348, 'the copy that is already').text(372, 380, 'in the right place');
  return s.svg('On the left, copies of a letter T, each further to the right than the last. On the right, one wobbly T, with each of its lines taken from a different copy.');
}

function dice() {
  const s = new Sketch(720, 320), { shapes } = loadAssets(), wide = 87, cell = 18;
  const same = (a: number, b: number) => shapes.subarray(a * 16, a * 16 + 16).every((v, i) => v === shapes[b * 16 + i]);
  s.text(14, 32, 'The eight sides of the dice');
  const twice: number[] = [];
  for (let side = 0; side < 8; side++) {
    const left = 14 + side * wide, again = [...Array(8).keys()].some((other) => other !== side && same(side, other)), colour = again ? RED : INK;
    if (again) twice.push(left + 40);
    s.box(left, 54, 80, 84, { width: again ? 3.5 : 1.8, colour: again ? RED : QUIET });
    const cells = [...Array(16).keys()].filter((i) => shapes[side * 16 + i]), across = cells.map((i) => i & 3), down = cells.map((i) => i >> 2);
    const middle = (all: number[]) => (Math.min(...all) + Math.max(...all) + 1) / 2;
    for (const i of cells) s.box(left + 40 + ((i & 3) - middle(across)) * cell, 96 + ((i >> 2) - middle(down)) * cell, cell, cell, { width: 2, colour, fill: 'var(--code)' });
    s.text(left + 40, 168, String(side + 1), { from: 'middle', size: 25, colour: again ? RED : QUIET });
  }
  if (twice.length !== 2) throw new Error('drawings: one shape should be there twice');
  s.arrow([[286, 214], [200, 206], [twice[0], 178]], { colour: RED }).arrow([[524, 214], [600, 206], [twice[1], 178]], { colour: RED });
  s.text(405, 222, 'The same shape', { from: 'middle', colour: RED });
  s.text(360, 268, 'This one: 1 roll in 4', { from: 'middle', colour: RED }).text(360, 304, 'Each of the others: 1 in 8', { from: 'middle' });
  return s.svg('Eight squares, one for each side of a dice, each with a falling shape in it. Sides 2 and 8 have the same L shape, so it comes up 1 time in 4. Each of the others comes up 1 time in 8.');
}

function budget() {
  const s = new Sketch(720, 350), left = 290, scale = 9.6;
  Object.entries(JOBS).forEach(([job, share], i) => {
    const y = 16 + i * 55, mine = job === 'The game itself', colour = mine ? RED : BLUE;
    s.text(left - 16, y + 28, job, { from: 'right', colour: mine ? RED : INK });
    s.hatch(left, y, share * scale, 36, colour, 9).box(left, y, share * scale, 36, { colour, width: 2.5 });
    s.text(left + share * scale + 14, y + 28, `${share}%`, { colour: mine ? RED : INK });
  });
  s.arrow([[470, 262], [420, 258], [376, 256]], { colour: RED }).text(480, 272, 'You are here', { colour: RED });
  return s.svg(`Bars for the share of each frame a job takes. ${Object.entries(JOBS).map(([job, share]) => `${job}: ${share}%`).join('. ')}.`);
}

function buzz() {
  const s = new Sketch(720, 370);
  s.text(20, 34, 'What the fader is for: one note, dying away');
  s.line([[30, 150], [30, 60], [330, 146], [690, 150]], { colour: BLUE, width: 3 }).text(400, 112, 'dinnnnng', { size: 34, colour: BLUE });
  s.line([[20, 156], [700, 156]], { colour: QUIET, width: 1.5 });
  s.text(20, 214, 'What they did: the same thing, 65 times a second');
  s.line(Array.from({ length: 27 }, (_, i): Point => [30 + i * 25.4, i % 2 ? 330 : 240]), { colour: RED, width: 3 });
  s.line([[20, 336], [700, 336]], { colour: QUIET, width: 1.5 });
  s.text(690, 364, 'bzzzzzzzzzz', { size: 30, colour: RED, from: 'right' });
  return s.svg('Above, a volume fader letting one note die away. Below, the same fader going up and down 65 times a second, which makes a buzz of its own.');
}

const DRAWINGS: Record<string, () => string> = { screen, border, slide, pots, swatches, layers, leapfrog, copies, dice, budget, buzz };

export function drawing(name: string): string {
  if (!DRAWINGS[name]) throw new Error(`drawings: there is no "${name}"`);
  return DRAWINGS[name]();
}
