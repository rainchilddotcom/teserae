import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TEXT } from '../tools/oracle/atari-st.ts';
import { KEY, Pair, up } from './compare.ts';

test('title: the whole text, looping, with glints', () => {
  const p = new Pair();
  let loops = 0, last = 0, glints = 0;
  while (loops < 2 || glints < 2) {
    p.frame();
    const at = p.o.st.read32(TEXT + 0x8a30); // the original's text position
    if (at < last) loops++;
    last = at;
    if (p.g.titlePalette[15] === 0xfff && p.o.get('glint') === 3) glints++;
    assert.ok(p.frames < 20000);
  }
});

test('title: leaving part way through the text and coming back, with a high score', () => {
  for (const wait of [4, 37, 111, 230, 333, 480]) {
    const p = new Pair(wait);
    p.run(wait);
    p.start();
    p.setScore(wait === 480 ? 123456 : wait * 7);
    p.setRows(Array(17).fill('.#########'));
    while (!p.g.dead) p.frame();
    p.run(5);
    p.frame(KEY.space);
    p.run(1200, up(KEY.space));
    p.start();
    p.run(100);
  }
});

test('title: the cursor bug, where it puts back the wrong data (never seen with the real text)', () => {
  const p = new Pair();
  p.run(30);
  p.scribble(201, 238, (i) => (i * 40503) & 0xffff);
  p.run(700);
});
