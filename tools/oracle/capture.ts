// Plays the original for a while and saves real screenshots.
//   node tools/oracle/capture.ts [output folder]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { png } from '../png.mts';
import { KEY, LINES, Oracle, released } from './teserae.ts';

const out = process.argv[2] ?? 'captures';
mkdirSync(out, { recursive: true });

/** What the original is showing, as a PNG. */
function picture(): Uint8Array {
  const rgb = o.picture(), rows = new Uint8Array(LINES * (1 + 320 * 3));
  for (let y = 0; y < LINES; y++) rows.set(rgb.subarray(y * 320 * 3, (y + 1) * 320 * 3), y * (1 + 320 * 3) + 1);
  return png(320, LINES, 2, rows);
}

const o = new Oracle({ seed: 12345 });
const shot = (name: string) => {
  writeFileSync(join(out, `${name}.png`), picture());
  console.log(`${name}.png  frame ${o.frames}  level ${o.get('level')}  score ${o.get('score')}`);
};

o.run(330);
shot('title');
o.startGame();

// Play with arbitrary but repeatable key presses until the game is over.
const keys = [KEY.left, KEY.right, KEY.space, KEY.down, KEY.down];
let r = 7;
let mid = false;
while (!o.get('urdead')) {
  r = (Math.imul(r, 1103515245) + 12345) >>> 0;
  const key = keys[(r >>> 16) % keys.length];
  o.run(6 + ((r >>> 24) & 31), key);
  o.run(2, released(key));
  if (!mid && o.frames > 1500) { shot('game'); mid = true; }
}
o.run(60);
shot('game-over');
