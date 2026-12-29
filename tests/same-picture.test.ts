// The final pixels, against the original's screen and its real palette changes.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HEIGHT, Picture, WIDTH } from '../src/video/picture.ts';
import { KEY, Pair, up } from './compare.ts';

class Filmed {
  readonly pair: Pair;
  compared = 0;
  private readonly picture = new Picture();
  private readonly out = new Uint32Array(WIDTH * HEIGHT);
  constructor(seed: number) { this.pair = new Pair(seed); }
  frame(key = 0) {
    const { o, g } = this.pair, mode = g.mode;
    this.picture.latch(g);
    this.pair.frame(key);
    if (g.mode !== mode) return; // the shell shows black while a scene loads
    this.picture.draw(g, this.out);
    const rgb = o.picture();
    this.compared++;
    for (let i = 0; i < this.out.length; i++) {
      const theirs = (0xff000000 | (rgb[i * 3 + 2] << 16) | (rgb[i * 3 + 1] << 8) | rgb[i * 3]) >>> 0;
      if (this.out[i] !== theirs) {
        assert.fail(`frame ${this.pair.frames} (${mode}), x ${i % WIDTH}, line ${Math.floor(i / WIDTH)}: original ${theirs.toString(16)}, ours ${this.out[i].toString(16)}`);
      }
    }
  }
  run(n: number, key = 0) { for (let i = 0; i < n; i++) this.frame(key); }
}

test('picture: the title, with its text colours and the glint', () => {
  const f = new Filmed(1);
  f.run(800);
  assert.equal(f.compared, 800);
});

test('picture: play, four lines with the flash, a new wallpaper colour, game over and back', () => {
  const f = new Filmed(3), p = f.pair;
  f.run(3);
  f.frame(KEY.space);
  f.run(3, up(KEY.space));
  p.setRows(Array(4).fill('##########'));
  p.o.poke('ypos', 16); p.g.y = 16;
  f.run(120);
  assert.ok(p.g.score >= 140, 'four lines were cleared');
  p.o.poke('picwait', 1990); p.g.wallpaper.patternFrames = 1990;
  f.run(60, KEY.left);
  assert.equal(p.g.wallpaper.pattern, 1);
  p.setRows(Array(18).fill('.###.####.'));
  while (!p.g.dead) f.frame(KEY.down);
  f.run(30);
  f.frame(KEY.space);
  f.run(60, up(KEY.space));
  assert.equal(p.g.mode, 'title');
});
