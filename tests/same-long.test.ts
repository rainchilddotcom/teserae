import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KEY, Pair, up } from './compare.ts';

test('effects: the whole scroll text and all eight wallpapers, while paused', () => {
  const p = new Pair();
  p.run(2);
  p.start();
  p.frame(KEY.pause);
  const patterns = new Set<number>();
  // 6,703 characters at 4 frames each, and a little past the restart.
  for (let i = 0; i < 27000; i++) { p.frame(up(KEY.pause)); patterns.add(p.g.wallpaper.pattern); }
  assert.equal(patterns.size, 8);
});
