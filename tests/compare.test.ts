// The comparison is only worth something if it notices mistakes.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Pair } from './compare.ts';

test('the comparison notices a single wrong pixel, cell, colour or number', () => {
  const spoil: Record<string, (p: Pair) => void> = {
    pixel: (p) => { p.g.invis[17 * 80 + 9] ^= 1; },
    cell: (p) => { p.g.board.rows[60] ^= 1; },
    colour: (p) => { p.g.borderPalette[9] ^= 1; },
    score: (p) => { p.g.score++; },
    seed: (p) => { p.g.random.seed ^= 0x800; },
  };
  for (const [name, f] of Object.entries(spoil)) {
    const p = new Pair();
    p.run(2);
    p.start();
    f(p);
    assert.throws(() => p.frame(), /original/, name);
  }
});
