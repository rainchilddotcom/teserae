import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KEY, Pair, up } from './compare.ts';

const KEYS = [KEY.left, KEY.right, KEY.space, KEY.down, up(KEY.space), KEY.left, KEY.right, KEY.pause];
function dice(seed: number) { let r = seed; return (n: number) => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 16) % n; }; }

test('play: every key at random, through several games', () => {
  for (let seed = 1; seed <= 4; seed++) {
    const p = new Pair(seed), roll = dice(seed);
    p.run(seed * 3);
    p.start();
    p.setRows(Array(9).fill('#.##.###.#')); // a head start, so that games end
    let key = 0, games = 0;
    for (let i = 0; i < 3500; i++) {
      if (roll(6) === 0) key = KEYS[roll(p.g.paused ? 8 : 7) || (p.g.paused ? 7 : 0)];
      if (roll(400) === 0) key = KEY.pause;
      p.frame(key);
      if (p.g.dead) { games++; p.run(20); p.frame(KEY.space); p.run(9, up(KEY.space)); p.start(); }
    }
    assert.ok(games > 0);
  }
});
