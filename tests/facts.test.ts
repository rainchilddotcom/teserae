// The story page makes some large claims about the original. This counts them
// again, in the original, and checks that the page says the same.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildArticle } from '../tools/article.mts';
import { JOBS, ON_SCREEN } from '../tools/drawings.mts';
import { TEXT } from '../tools/oracle/atari-st.ts';
import { TUNE_LOOP, TUNE_START, dumpTune } from '../tools/oracle/music.ts';
import { LINES, Oracle } from '../tools/oracle/teserae.ts';
import { KEY, Pair, up } from './compare.ts';

const page = buildArticle().replace(/<[^>]+>/g, '');
const says = (text: string) => assert.ok(page.includes(text), `the page does not say "${text}"`);
/** What the processor can fetch, read or write in one frame: 313 lines of 512 cycles, 4 at a time. */
const FRAME_WORDS = (313 * 512) / 4;

/** Every colour in the picture the original is showing, as an ST has them (3 bits) and as an STE does (4). */
function colours(o: Oracle) {
  const screen = o.buffer(o.shownBase), st = new Set<number>(), ste = new Set<number>();
  let busiestLine = 0;
  for (let y = 0; y < LINES; y++) {
    const line = new Set<number>();
    for (let at = y * 160; at < (y + 1) * 160; at += 8) {
      const planes = [0, 2, 4, 6].map((p) => (screen[at + p] << 8) | screen[at + p + 1]);
      for (let c = 0; c < 16; c++) {
        if (planes.reduce((left, p, i) => left & ((c >> i) & 1 ? p : ~p), 0xffff)) line.add(o.linePalettes[y][c]);
      }
    }
    for (const c of line) { ste.add(c); st.add(c & 0x777); }
    busiestLine = Math.max(busiestLine, new Set([...line].map((c) => c & 0x777)).size);
  }
  return { st, ste, busiestLine };
}

test('facts: 42 colours at once, 67 in all, and never more than 8 on a line', () => {
  const p = new Pair(3), st = new Set<number>(), ste = new Set<number>();
  let most = 0, busiestLine = 0;
  const watch = (frames: number, key = 0) => {
    for (let i = 0; i < frames; i++) {
      p.frame(key);
      const seen = colours(p.o);
      for (const c of seen.st) st.add(c);
      for (const c of seen.ste) ste.add(c);
      most = Math.max(most, seen.st.size);
      busiestLine = Math.max(busiestLine, seen.busiestLine);
    }
  };
  watch(800); // the title, its text and the glint
  p.frame(KEY.space);
  p.run(3, up(KEY.space));
  p.setRows(Array(4).fill('##########'));
  p.o.poke('ypos', 16); p.g.y = 16;
  watch(80); // four lines, and the flash
  assert.ok(p.g.score >= 140);
  while (!p.g.dead) watch(1, KEY.down); // a heap up to the top
  for (let i = 0; i < 8; i++) { // every wallpaper
    p.o.poke('picwait', 1990); p.g.wallpaper.patternFrames = 1990;
    watch(150);
  }
  assert.deepEqual([most, st.size, ste.size, busiestLine], [42, 67, 71, 8]);
  assert.deepEqual([...st].sort((a, b) => a - b), [...ON_SCREEN].sort((a, b) => a - b), 'the drawing shows the same ones');
  for (const text of ['42 colours', '67', '71', 'never more than 8']) says(text);
});

/** Where each job's code begins, by the original's own names. Anything not listed belongs to the one before. */
const STARTS: [from: string, job: keyof typeof JOBS][] = [
  ['getscreenbase', 'The game itself'], ['loop1', 'The wallpaper'], ['gamelevel', 'The game itself'], ['stars', 'The wallpaper'],
  ['scroller', 'The scrolling text'], ['preshift', 'The wobbling logo'], ['swapscrn', 'The game itself'], ['vbl', 'Colours and border'],
  ['depack', 'The game itself'], ['musix', 'The music'],
];

test('facts: where the time goes in an ordinary frame, counting only trips to memory', () => {
  const symbols = JSON.parse(readFileSync(new URL('../disasm/symbols_full.json', import.meta.url), 'utf8')) as { name: string; val: number }[];
  const starts = STARTS.map(([from, job]) => ({ at: symbols.find((s) => s.name === from)!.val, job }));
  const o = new Oracle({ seed: 3 }), { st } = o, { cpu } = st;
  o.run(40);
  o.startGame();
  o.run(10);
  const trips: Record<string, number> = {};
  let running = false, inside = false, paints = 0;
  for (const name of ['read8', 'read16', 'write8', 'write16'] as const) {
    const real = st[name].bind(st) as (a: number, v: number) => number;
    // A read16 can call read8 itself, which is still one trip.
    (st as unknown as Record<string, typeof real>)[name] = (a, v) => {
      if (!running || inside) return real(a, v);
      const at = cpu.opPc - TEXT, job = starts.findLast((s) => s.at <= at)!.job;
      trips[job] = (trips[job] ?? 0) + 1;
      if (name.startsWith('write') && a >= 0xff8240 && a < 0xff8260) paints++;
      inside = true;
      try { return real(a, v); } finally { inside = false; }
    };
  }
  const step = cpu.step.bind(cpu);
  cpu.step = () => { running = true; step(); running = false; };
  const frames = 600;
  o.run(frames);
  const share = (n: number) => (100 * n) / frames / FRAME_WORDS;
  for (const [job, claimed] of Object.entries(JOBS)) assert.equal(Math.round(share(trips[job])), claimed, job);
  assert.equal(Math.floor(share(Object.values(trips).reduce((a, b) => a + b))), 71);
  says('more than 70%');
  assert.equal(paints / frames, 101);
  says('fills a pot 101 times');
});

test('facts: the fader used as a bass, the falling drum and the one-tick cymbal', () => {
  const dump = dumpTune(), ticks = TUNE_START + TUNE_LOOP;
  const reg = (r: number, t: number) => dump[r * ticks + t];
  const pitch = (voice: number, t: number) => 125_000 / (((reg(voice * 2 + 1, t) & 15) << 8) | reg(voice * 2, t));
  let buzzing = 0;
  for (let t = 0; t < ticks; t++) {
    const voices = [0, 1, 2].filter((v) => reg(8 + v, t) & 16);
    if (voices.length) buzzing++;
  }
  assert.equal(Math.round((100 * buzzing) / ticks), 26, 'about a quarter');
  // The long bass note: the fader goes down and up in 64 steps, in tune with the third voice.
  let tuned = 0;
  for (let t = 0; t < ticks; t++) {
    if (!(reg(10, t) & 16)) continue;
    const fader = 250_000 / (64 * ((reg(12, t) << 8) | reg(11, t)));
    if (Math.round(fader) === 65 && Math.abs(pitch(2, t) / fader - 1) < 0.02) tuned++;
  }
  assert.ok(tuned > 6000, `${tuned}`);
  // A drum on the second voice: its pitch falls, and the hiss is on for the first tick only.
  const drum = [1072, 1012, 1275, 1803, 2407, 2863], divider = (t: number) => ((reg(3, t) & 15) << 8) | reg(2, t);
  const hits = Array.from({ length: ticks - drum.length }, (_, t) => t).filter((t) => drum.every((d, i) => divider(t + i) === d));
  assert.ok(hits.length > 100, `${hits.length} drums`);
  assert.deepEqual(drum.map((_, i) => Math.round(pitch(1, hits[0] + i))), [117, 124, 98, 69, 52, 44]);
  const hiss = (t: number) => (reg(7, t) & 0x38) !== 0x38;
  assert.ok(hits.some((t) => hiss(t) && !hiss(t + 1)));
});
