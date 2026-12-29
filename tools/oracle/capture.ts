// Plays the original for a while and saves real screenshots.
//   node tools/oracle/capture.ts [output folder]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { KEY, LINES, Oracle, released } from './teserae.ts';

const out = process.argv[2] ?? 'captures';
mkdirSync(out, { recursive: true });

function png(rgb: Uint8Array, w: number, h: number): Buffer {
  const chunk = (type: string, data: Uint8Array) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const len = Buffer.alloc(4), crc = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (1 + w * 3) + 1);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
}

const o = new Oracle({ seed: 12345 });
const shot = (name: string) => {
  writeFileSync(join(out, `${name}.png`), png(o.picture(), 320, LINES));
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
