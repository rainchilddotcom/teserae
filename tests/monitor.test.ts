// The CRT look: the borders, the pattern of lines, and the glow.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WHITE } from '../src/shell/paint.ts';
import { GLOW_HEIGHT, GLOW_WIDTH, SIDE, TOP, TUBE_HEIGHT, TUBE_WIDTH, brighten, glowOf, surround, tubePattern } from '../src/video/monitor.ts';
import { rgba } from '../src/video/picture.ts';
import { newMachine, playing, run } from './helpers.ts';

test('CRT monitor: the picture is untouched, and the sides carry on colour 0', () => {
  const on = playing({ crt: true }), off = playing({ crt: false });
  run(on, 50); run(off, 50);
  assert.deepEqual(on.pixels, off.pixels);
  const out = new Uint32Array(TUBE_WIDTH * TUBE_HEIGHT);
  surround(on.pixels, on.borders, out);
  for (let y = 0; y < 240; y++) {
    const row = out.subarray((TOP + y) * TUBE_WIDTH, (TOP + y + 1) * TUBE_WIDTH);
    assert.deepEqual(row.slice(SIDE, SIDE + 320), on.pixels.slice(y * 320, (y + 1) * 320));
    // The blue bar behind the scroll text reaches both edges; all else is black.
    const blue = y >= 204 && y < 230 ? [1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1][(y - 204) >> 1] : 0;
    for (const x of [0, SIDE - 1, SIDE + 320, TUBE_WIDTH - 1]) assert.equal(row[x], rgba(blue), `line ${y}`);
  }
  assert.ok(out.subarray(0, TOP * TUBE_WIDTH).every((p) => p === rgba(0)));
  assert.ok(SIDE === TOP && TOP === 240 - 200, 'the same border on every side of a normal screen');
  const desk = newMachine();
  assert.ok(desk.borders.every((p) => p === WHITE));
  const light = (p: Uint8ClampedArray) => p.reduce((sum, v, i) => (i % 4 < 3 ? sum + v : sum), 0) / ((p.length * 3) / 4) / 255;
  for (const scale of [1, 1.9, 2, 2.7, 3, 4, 4.8, 5, 7]) {
    const p = tubePattern(scale, Math.round(scale * 280));
    assert.ok(Math.abs(light(p) - 0.803) < 0.005, `the same brightness at every size: ${light(p)} at ${scale}`);
    assert.ok(Math.min(...p) > 130, 'and it never hides the picture');
    const rows = new Set(p.filter((_, i) => i % 12 === 0));
    if (scale >= 2) assert.ok(Math.max(...rows) - Math.min(...rows) > 25, `the lines show at ${scale}`);
    if (Number.isInteger(scale)) assert.deepEqual(p.slice(0, 12 * scale), p.slice(12 * scale, 24 * scale), 'the pattern repeats on every ST line');
  }
});

test('CRT glow: flat areas keep their colour, a dot spreads without losing light, and doubling is exact', () => {
  const tube = new Uint32Array(TUBE_WIDTH * TUBE_HEIGHT).fill(0xff20c0e0), glow = new Uint32Array(GLOW_WIDTH * GLOW_HEIGHT);
  glowOf(tube, glow);
  assert.ok(glow.every((p) => p === 0xff20c0e0), 'right up to the edges');
  tube.fill(0xff000000);
  tube.set([0xff0000f0, 0xff0000f0], 100 * TUBE_WIDTH + 200);
  tube.set([0xff0000f0, 0xff0000f0], 101 * TUBE_WIDTH + 200);
  glowOf(tube, glow);
  const lit = [...glow].filter((p) => p !== 0xff000000);
  assert.equal(lit.length, 9);
  assert.equal(lit.reduce((sum, p) => sum + (p & 0xffffff), 0), 0xf0, 'all of it red, and as much as before');

  const once = new Uint32Array(tube.length), twice = new Uint32Array(tube.length * 4);
  const m = playing({ crt: true });
  run(m, 50);
  surround(m.pixels, m.borders, tube);
  brighten(tube, 1, once);
  brighten(tube, 2, twice);
  assert.ok(twice.every((p, i) => p === once[((i / TUBE_WIDTH / 2) >> 1) * TUBE_WIDTH + ((i % (TUBE_WIDTH * 2)) >> 1)]));
  assert.ok(once.every((p, i) => p >= tube[i]) && once.some((p, i) => p > tube[i]));
});
