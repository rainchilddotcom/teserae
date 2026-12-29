// Does the interpreter run the real program correctly?
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TEXT } from '../tools/oracle/atari-st.ts';
import { KEY, Oracle, PACKED, released } from '../tools/oracle/teserae.ts';

test('the packed original unpacks itself and then runs identically', () => {
  // Goes through the game's own Atomik and Pack-Ice code, not our JavaScript versions.
  const a = new Oracle({ program: PACKED }), b = new Oracle();
  a.run(100); b.run(100);
  a.startGame(); b.startGame();
  const keys = [KEY.left, KEY.space, KEY.down, released(KEY.down)];
  for (let i = 0; i < 300; i++) { a.frame(keys[(i >> 3) & 3]); b.frame(keys[(i >> 3) & 3]); }
  const end = 0xf0000;
  assert.equal(Buffer.compare(a.st.ram.subarray(TEXT, end), b.st.ram.subarray(TEXT, end)), 0);
});

test("the game's own unpacker agrees with tools/depack_ice.js", () => {
  const o = new Oracle();
  const file = (n: string) => readFileSync(new URL(`../assets/${n}.bin`, import.meta.url));
  assert.deepEqual(Buffer.from(o.bytes(0xb4d2, 32000)), file('font'));
  // The title picture sits in the screen buffer; the intro only draws below it.
  assert.deepEqual(Buffer.from(o.buffer(o.visscrn).subarray(0, 32000)), file('piccy3').subarray(34, 32034));
});

test('a frame is shown one refresh after it is drawn', () => {
  const o = new Oracle();
  o.run(2);
  o.startGame();
  for (let i = 0; i < 10; i++) { const drawn = o.invis; o.frame(); assert.equal(o.shownBase, drawn); }
});

test('the music player writes the sound chip every frame', () => {
  const o = new Oracle();
  for (let i = 0; i < 50; i++) {
    o.frame();
    assert.ok(o.music.length === 11 || o.music.length === 14);
  }
});

test('Help leaves the game', () => {
  const o = new Oracle();
  o.run(2);
  o.startGame();
  o.frame(KEY.help);
  assert.ok(o.st.exited);
});
