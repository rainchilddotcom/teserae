import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Tune } from '../src/sound/tune.ts';
import { STEP_RATE, Ym2149 } from '../src/sound/ym2149.ts';
import { MusicPlayer, TUNE_LOOP, TUNE_START, dumpTune } from '../tools/oracle/music.ts';
import { KEY, Oracle } from '../tools/oracle/teserae.ts';

const tune = dumpTune(), length = tune.length / 14;
/** What the chip's registers hold at a tick of the dump. 255: 13 not written. */
const dumped = (tick: number) => Array.from({ length: 14 }, (_, r) => tune[r * length + tick]);
const follow = (now: number[], writes: { reg: number; value: number }[]) => {
  now[13] = 255;
  for (const { reg, value } of writes) now[reg] = value;
};

test('the register dump is what the game itself sends to the sound chip, from the first frame', () => {
  const o = new Oracle(), now = Array(14).fill(0);
  for (let t = 0; t < 1500; t++) {
    o.frame(t === 700 ? KEY.space : t > 800 && t < 900 ? KEY.pause : 0); // a new game and pausing change nothing
    follow(now, o.music);
    assert.deepEqual(now, dumped(t), `tick ${t}`);
  }
});

test('the loop is seamless: the original matches it for two times round', () => {
  const p = new MusicPlayer(), now = Array(14).fill(0);
  let at = 0;
  for (let t = 0; t < TUNE_START + TUNE_LOOP * 2 + 100; t++) {
    follow(now, p.tick());
    for (let r = 0; r < 14; r++) if (now[r] !== tune[r * length + at]) assert.fail(`tick ${t}, register ${r}`);
    if (++at === length) at = TUNE_START;
  }
  assert.notDeepEqual(dumped(TUNE_START - 1), dumped(length - 1), 'and it cannot start any earlier');
});

function chip(regs: Record<number, number>) {
  const c = new Ym2149();
  for (const [r, v] of Object.entries(regs)) c.write(+r, v);
  return c;
}
const steps = (c: Ym2149, n: number) => Array.from({ length: n }, () => c.step());

test('tones: 2 MHz / (16 x period), half on and half off, with the right loudness', () => {
  // Period 284 is the A above middle C: 440.1 Hz.
  const out = steps(chip({ 0: 284 & 255, 1: 284 >> 8, 7: 0b111110, 8: 15 }), STEP_RATE);
  assert.equal(out.filter((v, i) => i && v > out[i - 1]).length, 440);
  assert.ok(Math.abs(out.reduce((a, b) => a + b) / out.length - 0.5) < 0.01);
  const loud = Array.from({ length: 16 }, (_, v) => Math.max(...steps(chip({ 0: 1, 7: 0b111110, 8: v }), 10)));
  assert.equal(loud[0], 0);
  assert.equal(loud[15], 1);
  for (let v = 2; v < 16; v++) assert.ok(Math.abs(20 * Math.log10(loud[v] / loud[v - 1]) - 3) < 0.02, '3 dB apart');
});

test('noise: random, repeating only after 131,071 values, and mixed with a tone when both are on', () => {
  const out = steps(chip({ 6: 1, 7: 0b110111, 8: 15 }), 131_071 * 4).filter((_, i) => i % 2);
  const ones = out.slice(0, 131_071).reduce((a, b) => a + b);
  assert.ok(ones === 65_536 || ones === 65_535, `${ones}`);
  assert.deepEqual(out.slice(0, 131_071), out.slice(131_071));
  const both = steps(chip({ 0: 50, 6: 3, 7: 0b110110, 8: 15 }), 50_000);
  assert.ok(Math.abs(both.reduce((a, b) => a + b) / both.length - 0.25) < 0.02);
});

test('envelopes: all 16 shapes, as drawn in the data sheet', () => {
  const shapes = ['\\___', '\\___', '\\___', '\\___', '/___', '/___', '/___', '/___', '\\\\\\\\', '\\___', '\\/\\/', '\\~~~', '////', '/~~~', '/\\/\\', '/___'];
  shapes.forEach((drawn, shape) => {
    // With tone and noise off, the output is the envelope itself.
    const out = steps(chip({ 7: 0b111111, 8: 16, 11: 4, 13: shape }), 32 * 4 * 4);
    const seen = [0, 1, 2, 3].map((n) => {
      const a = out[n * 128 + 8], b = out[n * 128 + 120];
      return a < b ? '/' : a > b ? '\\' : a ? '~' : '_';
    }).join('');
    assert.equal(seen, drawn, `shape ${shape}`);
  });
});

/** One voice playing a steady note, as a register dump. */
function note(period: number): Uint8Array {
  const regs = [period & 255, period >> 8, 0, 0, 0, 0, 0, 0b111110, 15, 0, 0, 0, 0, 255];
  return Uint8Array.from(regs);
}
/** Strength of one frequency, where 1 is a full-scale sine wave. */
function strength(x: Float32Array, hz: number, rate: number) {
  let re = 0, im = 0;
  for (let i = 0; i < x.length; i++) {
    const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / x.length), a = (2 * Math.PI * hz * i) / rate;
    re += x[i] * w * Math.cos(a);
    im += x[i] * w * Math.sin(a);
  }
  return (4 * Math.hypot(re, im)) / x.length;
}

test('output: right pitch at every sample rate, with no false notes from resampling', () => {
  for (const rate of [44_100, 48_000, 96_000]) {
    const play = (period: number) => { const out = new Float32Array(rate / 2); new Tune(note(period), 0, rate).render(out); return out.subarray(rate / 10); };
    const a = play(284), hz = 125_000 / 284;
    assert.ok(Math.abs(strength(a, hz, rate) - 2 / Math.PI / 3) < 0.005, `${strength(a, hz, rate)}`);
    assert.ok(strength(a, hz * 1.06, rate) < 0.001);
    // 13.9 kHz: its third harmonic would fold back into hearing if not filtered.
    const high = play(9), third = (3 * 125_000) / 9;
    if (rate < 90_000) assert.ok(strength(high, Math.abs(rate - third), rate) < 0.0005);
    const beyond = play(3).reduce((m, v) => Math.max(m, Math.abs(v)), 0); // 41.7 kHz
    if (rate < 90_000) assert.ok(beyond < 0.002, `${beyond}`);
  }
});

test('the tune plays the same in blocks as in one piece, stays in range, and wraps round', () => {
  const rate = 48_000, whole = new Float32Array(rate * 20), blocks = new Float32Array(rate * 20);
  new Tune(tune, TUNE_START, rate).render(whole);
  const b = new Tune(tune, TUNE_START, rate);
  for (let i = 0; i < blocks.length; i += 4800) b.render(blocks.subarray(i, i + 4800));
  assert.deepEqual(blocks, whole);
  assert.equal(b.tick, 1000);
  const peak = whole.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  assert.ok(peak > 0.2 && peak < 1, `peak ${peak}`);
  b.tick = length - 1;
  b.render(new Float32Array(rate / 50 + 10));
  assert.ok(b.tick >= TUNE_START && b.tick <= TUNE_START + 1);
});
