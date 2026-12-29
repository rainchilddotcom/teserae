import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bot } from './bot.ts';
import { KEY, Pair, up } from './compare.ts';

test('a whole game played properly to level 6, then a second one', () => {
  const p = new Pair(3), bot = new Bot(), cleared = new Set<number>();
  p.run(40);
  p.start();
  while (!p.g.dead) {
    p.frame(bot.key(p.g));
    cleared.add(p.g.linesNow);
  }
  assert.equal(p.g.level, 6);
  assert.deepEqual([...cleared].sort(), [0, 1, 2, 3, 4], 'every size of line clear came up');
  const score = p.g.score;
  p.run(50);
  p.frame(KEY.space);
  p.run(700, up(KEY.space)); // long enough for the title to show the high score
  assert.equal(p.g.highScore, score);
  p.start();
  assert.equal(p.g.mask, 1, 'level 1 at level 6 speed: the original bug');
  const second = new Bot();
  for (let i = 0; i < 1500 && !p.g.dead; i++) p.frame(second.key(p.g));
});
