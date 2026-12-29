import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KEY, Pair, up } from './compare.ts';

test('play: up through every level, dying, and the speed left for the next game', () => {
  const p = new Pair(11);
  p.run(2);
  p.start();
  const levels = new Set<number>();
  while (!p.g.dead) {
    p.setLevelPoints(1000);
    p.frame(p.frames % 90 < 45 ? KEY.left : KEY.down);
    levels.add(p.g.level);
  }
  assert.ok(levels.size >= 4);
  p.frame(KEY.space);
  p.run(5, up(KEY.space));
  p.start();
  assert.equal(p.g.level, 1);
  assert.ok(p.g.mask < 0x1f);
  p.run(400);
});

test('play: level 6 is the last', () => {
  const p = new Pair(5);
  p.run(2);
  p.start();
  for (let i = 0; i < 2500 && !p.g.dead; i++) {
    if (p.g.level < 6 || i % 200 === 0) p.setLevelPoints(1000);
    p.setRows(Array(3).fill('..........'));
    p.frame(i % 40 < 20 ? KEY.right : KEY.left);
  }
  assert.equal(p.g.level, 6);
});

test('play: pausing at every moment around a move, and holding P', () => {
  for (let wait = 0; wait < 6; wait++) {
    const p = new Pair(9);
    p.run(2);
    p.start();
    p.run(27);
    p.frame(KEY.right);
    p.run(wait, up(KEY.right));
    p.run(120, KEY.pause);
    p.run(60, up(KEY.pause));
    p.run(3, KEY.pause);
    p.run(100, up(KEY.pause));
  }
});

test('play: every shape and rotation against both walls', () => {
  for (let seed = 1; seed <= 16; seed++) for (const side of [KEY.left, KEY.right]) {
    const p = new Pair(seed * 77);
    p.run(2);
    p.start();
    for (let i = 0; i < 240; i++) p.frame(i % 45 === 40 ? KEY.space : i % 45 < 38 && i % 3 ? side : up(side));
  }
});

test('Help exits', () => {
  const p = new Pair();
  p.run(2);
  p.start();
  p.frame(KEY.help);
  assert.equal(p.g.mode, 'exited');
});

test('play: the scroller moves 33 lines, one more than its letters (the last is normally empty)', () => {
  const p = new Pair();
  p.run(2);
  p.start();
  p.scribble(200, 240, (i) => (i * 40503) & 0xffff);
  p.run(60);
});
