import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KEY, Pair, up } from './compare.ts';

function dice(seed: number) { let r = seed; return (n: number) => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 16) % n; }; }

test('play: line clears of every size and height, on untidy wells', () => {
  const seen = new Set<number>();
  let nearTop = 0;
  for (let seed = 1; seed <= 90; seed++) {
    const p = new Pair(seed), roll = dice(seed);
    p.run(2);
    p.start();
    const gap = roll(10), height = 4 + roll(14);
    p.setRows(Array.from({ length: height }, () => Array.from({ length: 10 }, (_, c) => (c === gap || roll(14) === 0 ? '.' : '#')).join('')));
    if (roll(2)) p.setLevelPoints(960);
    let key = 0;
    for (let i = 0; i < 330 && !p.g.dead; i++) {
      if (roll(3) === 0) {
        const cells = [...p.g.piece.keys()].filter((c) => p.g.piece[c]).map((c) => c & 3);
        const col = p.g.x + Math.min(...cells);
        key = roll(5) === 0 ? KEY.space : col < gap + 1 ? KEY.right : col > gap + 1 ? KEY.left : KEY.down;
      } else key = roll(2) ? up(key) : key;
      p.frame(key);
      if (p.g.linesNow) { seen.add(p.g.linesNow); if (height > 14) nearTop++; }
    }
  }
  assert.ok(seen.has(1) && seen.has(2));
  assert.ok(nearTop > 0);
});

test('play: three and four lines at once, with the logo flash', () => {
  for (const lines of [3, 4]) for (const height of [4, 10, 16]) {
    const p = new Pair(3);
    p.run(2);
    p.start();
    const rows = Array(height).fill('##.#######');
    for (let i = 0; i < lines; i++) rows[i] = '##########';
    p.setRows(rows);
    // The piece comes to rest across the full rows it is dropped onto.
    p.o.poke('ypos', 20 - height); p.g.y = 20 - height;
    while (p.g.linesNow === 0) p.frame();
    assert.equal(p.g.linesNow, lines);
    p.run(200);
  }
});

test('play: a line cleared while the very top row is occupied (cannot happen in a real game)', () => {
  const p = new Pair(3);
  p.run(2);
  p.start();
  const rows = Array(20).fill('#.........');
  rows[16] = '##########';
  p.setRows(rows);
  p.o.poke('ypos', 14); p.g.y = 14;
  while (p.g.linesNow === 0) p.frame();
  assert.ok(p.g.board.rows[1] && p.g.board.rows[13]);
  p.run(50);
});
