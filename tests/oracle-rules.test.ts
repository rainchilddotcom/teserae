// The rules and quirks in REIMPLEMENTATION_SPEC.md, checked on the original.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOARD, KEY, Oracle, pixel, released } from '../tools/oracle/teserae.ts';

function game(seed = 1) { const o = new Oracle({ seed }); o.run(2); o.startGame(); return o; }
function framesPerRow(o: Oracle) {
  const next = () => { const y = o.get('ypos'); let n = 0; do { o.frame(); n++; } while (o.get('ypos') === y); return n; };
  next();
  return next();
}
function levelUp(o: Oracle) { const l = o.get('level'); while (o.get('level') === l) { o.poke('levelok', 1000); o.frame(); } }

test('levels 1 and 2 share a speed, and the speed survives into the next game (F1)', () => {
  const o = game();
  assert.equal(framesPerRow(o), 32);
  levelUp(o); assert.equal(framesPerRow(o), 32);
  levelUp(o); assert.equal(framesPerRow(o), 16);
  levelUp(o); assert.equal(framesPerRow(o), 8);
  while (!o.get('urdead')) o.frame();
  o.frame(KEY.space);
  o.st.keyByte = released(KEY.space);
  assert.ok(o.onTitle);
  o.run(2);
  o.startGame();
  assert.equal(o.get('level'), 1);
  assert.equal(framesPerRow(o), 8, 'level 1 at level 4 speed');
  levelUp(o);
  assert.equal(framesPerRow(o), 32, 'level 2 slows down again');
});

test('holding Down drops a row every 5 frames, or every frame on levels 5 and 6', () => {
  for (const [mask, gap] of [[31, 5], [15, 5], [7, 5], [3, 1], [1, 1]]) {
    const o = game();
    o.poke('mask', mask);
    o.run(40);
    o.st.keyByte = KEY.down;
    framesPerRow(o);
    assert.equal(framesPerRow(o), gap, `mask ${mask}`);
  }
});

test('scoring: 1 to 4 lines on level 1, with the bonus for four', () => {
  for (const [lines, points] of [[1, 15], [2, 30], [3, 45], [4, 140]]) {
    const o = game();
    const board = o.board;
    for (let row = 20 - lines; row < 20; row++) board.fill(1, row * 12 + 1, row * 12 + 11);
    o.setBytes(BOARD, board);
    o.poke('ypos', 16);
    o.run(33);
    assert.equal(o.get('score'), points);
    assert.equal(o.get('gotatet'), lines);
  }
});

test('palette by line matches the spec', () => {
  const runs = (o: Oracle, c: number) => {
    const out: string[] = [];
    o.linePalettes.forEach((p, y) => {
      const v = p[c].toString(16).padStart(3, '0');
      if (!out.length || !out.at(-1)!.endsWith(v)) out.push(`${y}:${v}`);
    });
    return out.join(' ');
  };
  const steps = (from: number, by: number, colours: string) => colours.split(' ').map((c, i) => `${from + i * by}:${c}`).join(' ');
  const o = new Oracle();
  o.run(3);
  assert.equal(runs(o, 1), '0:fff ' + steps(204, 2, '216 316 416 517 617 716 715 714 713 712 722 731 741 731 721 722 723 724'));
  o.startGame();
  o.run(2);
  assert.equal(runs(o, 2), '0:aaa 1:000 2:700 ' + steps(48, 6, '710 720 730 740 750 760 770 670 570 470 370 270 170 070 071 072 073 074 075 076 077') + ' 180:000 200:300');
  assert.equal(runs(o, 0), '0:000 ' + steps(204, 2, '001 002 003 004 005 006 007 006 005 004 003 002 001 000'));
});

const cells = (o: Oracle, base: number) => {
  const buf = o.buffer(base);
  let s = '';
  for (let y = 20; y < 176; y += 8) for (let x = 108; x < 184; x += 8) s += pixel(buf, x, y) & 1;
  return s;
};

test('pausing flickers only one frame after the piece moved', () => {
  for (const [gap, flickers] of [[0, false], [1, true], [2, false]] as const) {
    const o = game(5);
    o.run(20);
    o.frame(KEY.right);
    o.run(gap, released(KEY.right));
    o.frame(KEY.pause);
    o.run(4);
    assert.equal(cells(o, o.invis) !== cells(o, o.visscrn), flickers, `gap ${gap}`);
  }
});

test('a last-frame sideways move leaves nothing behind', () => {
  let tried = 0;
  for (let seed = 1; seed <= 6; seed++) for (const dir of [KEY.left, KEY.right]) {
    const a = game(seed);
    while (a.get('ypos') < 15) a.frame();
    while (a.get('ypos') > 2) a.frame();
    const b = game(seed);
    while (b.frames < a.frames - 1) b.frame();
    const x = b.get('xpos');
    b.frame(dir);
    if (b.get('xpos') === x) continue;
    b.frame(released(dir));
    if (b.get('ypos') > 2) continue;
    tried++;
    b.run(2);
    for (const base of [b.invis, b.visscrn]) assert.ok(!cells(b, base).slice(60).includes('1'));
  }
  assert.ok(tried > 0);
});

test('a piece against the right wall removes four pixels of frame art', () => {
  const o = game(2);
  o.run(2);
  const before = o.buffer(o.invis);
  for (let i = 0; i < 12; i++) { o.frame(KEY.right); o.run(3, released(KEY.right)); }
  o.run(700);
  const after = o.buffer(o.invis);
  const lost: string[] = [];
  for (let y = 0; y < 200; y++) for (let x = 192; x < 224; x++) if ((pixel(before, x, y) & ~pixel(after, x, y)) & 1) lost.push(`${x},${y}`);
  assert.deepEqual(lost, ['207,104', '207,105', '207,133', '207,134']);
});

test('the line colours are the same on every frame', () => {
  const o = new Oracle();
  const colours = () => o.linePalettes.map((p) => `${p[0]},${p[1]},${p[2]}`).join(' ');
  for (const start of [() => o.run(3), () => { o.startGame(); o.run(3); }]) {
    start();
    const first = colours();
    for (let i = 0; i < 6; i++) { o.frame(); assert.equal(colours(), first); }
  }
});
