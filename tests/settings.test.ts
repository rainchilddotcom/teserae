// Each setting that changes the game: what the original does, and what the other
// choice does. Then how settings are saved, and that the 1992 ones are exact.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game, KEY } from '../src/core/game.ts';
import { ORIGINAL } from '../src/core/options.ts';
import type { Options } from '../src/core/options.ts';
import { newScreen, stampChar } from '../src/core/screen.ts';
import { CHOICES, Memory, as1992, defaults } from '../src/shell/settings.ts';
import { Speaker } from '../src/shell/speaker.ts';
import { Tune } from '../src/sound/tune.ts';
import { Oracle, released } from '../tools/oracle/teserae.ts';
import { Store, assets, core, newMachine, onTitle, playing, press, run } from './helpers.ts';

/** End the current game, and start another. */
function again(g: Game) {
  g.dead = true;
  g.frame(KEY.space);
  g.frame(KEY.space);
  assert.equal(g.mode, 'game');
}

test('reset speed: a new game starts at level 1 speed instead of the last one\'s', () => {
  for (const [resetSpeed, expected] of [[false, 7], [true, 31]] as const) {
    const g = core({ resetSpeed });
    g.mask = 7; // as left by level 4
    again(g);
    assert.equal(g.level, 1);
    assert.equal(g.mask, expected);
  }
});

/** Which shape the current piece is. The second L looks just like shape 1. */
function shapeOf(g: Game): number {
  for (let i = 0; i < 7; i++) if (g.piece.every((c, j) => c === assets.shapes[i * 16 + j])) return i;
  throw new Error('no such shape');
}

/** How often each shape starts a game, as a fraction. */
function shares(options: Partial<Options>, n = 4000): number[] {
  const g = core(options), seen = new Array(7).fill(0);
  for (let i = 0; i < n; i++) { again(g); seen[shapeOf(g)] += 1 / n; }
  return seen;
}

test('double L: off leaves seven equally likely shapes', () => {
  shares({ doubleL: true }).forEach((n, i) => assert.ok(Math.abs(n - (i === 1 ? 2 : 1) / 8) < 0.03, `${i}: ${n}`));
  shares({ doubleL: false }).forEach((n, i) => assert.ok(Math.abs(n - 1 / 7) < 0.03, `${i}: ${n}`));
});

test('true random: pieces come from the browser instead of the ST\'s sequence', () => {
  const rolls = [0, 0.99, 0.5, 0.13];
  let i = 0;
  const g = core({ dice: () => rolls[i++ % rolls.length] });
  assert.equal(shapeOf(g), 0);
  for (const shape of [1, 4, 1]) { again(g); assert.equal(shapeOf(g), shape); }
  i = 1;
  assert.equal(shapeOf(core({ dice: () => rolls[i++ % rolls.length], doubleL: false })), 4, 'the second L is drawn again');
});

test('true random: a new player gets the browser\'s numbers, and the 1992 settings never ask for them', () => {
  const real = Math.random;
  let asked = 0;
  Math.random = () => { asked++; return real(); };
  try {
    playing(as1992());
    assert.equal(asked, 0);
    playing(defaults());
    assert.ok(asked > 0);
  } finally { Math.random = real; }
});

test('modern pieces are evenly random, and 1992 pieces are the original\'s', () => {
  assert.deepEqual([defaults().trueRandom, defaults().doubleL], [true, false]);
  assert.deepEqual([as1992().trueRandom, as1992().doubleL], [false, true]);
  shares({ dice: Math.random, doubleL: false }, 8000).forEach((n, i) => assert.ok(Math.abs(n - 1 / 7) < 0.03, `${i}: ${n}`));
});

test('rotate while moving: a held direction carries on through a rotation', () => {
  for (const code of ['Space', 'ArrowUp']) for (const rotateWhileMoving of [false, true]) {
    const m = playing({ rotateWhileMoving }), g = m.game!;
    m.keyDown('ArrowLeft', false);
    run(m, 1);
    const x = g.x, piece = g.piece.slice();
    m.keyDown(code, false);
    run(m, 1);
    m.keyUp(code);
    assert.notDeepEqual(g.piece, piece, 'it rotated');
    const turned = g.piece.slice();
    run(m, 14);
    assert.equal(g.x < x, rotateWhileMoving, `${code}, ${rotateWhileMoving}`);
    assert.deepEqual(g.piece, turned, 'and only once');
  }
  // It must not get in the way when a game is over.
  const m = playing({ rotateWhileMoving: true });
  m.keyDown('ArrowDown', false);
  m.game!.dead = true;
  m.keyDown('Space', false);
  run(m, 1);
  assert.equal(m.where, 'title');
});

test('Up rotates: once a press, but it never starts a game', () => {
  for (const upRotates of [false, true]) {
    const m = playing({ upRotates }), piece = m.game!.piece.slice();
    m.keyDown('ArrowUp', false);
    run(m, 1);
    assert.equal(Buffer.from(m.game!.piece).equals(piece), !upRotates);
    const turned = m.game!.piece.slice();
    run(m, 3);
    assert.deepEqual(m.game!.piece, turned);

    const t = onTitle({ upRotates });
    press(t, 'ArrowUp');
    run(t, 30);
    assert.equal(t.where, 'title');
  }
  const over = playing({ upRotates: true });
  over.game!.dead = true;
  press(over, 'ArrowUp');
  assert.equal(over.where, 'game', 'nor leaves a finished one');
});

/** The three planes that hold the scroll text. */
const strip = (g: Game) => Array.from(g.invis.subarray(200 * 80, 240 * 80)).filter((_, i) => i & 3);

test('slower scroll text: half the speed, the same text, and it can change in mid-game', () => {
  const options = { ...ORIGINAL }, live = new Game(assets, 1, options), plain = core({});
  live.frame(KEY.space);
  live.frame(KEY.space | 0x80);
  const both = (plainFrames: number, liveFrames: number) => {
    for (let i = 0; i < plainFrames; i++) plain.frame(0);
    for (let i = 0; i < liveFrames; i++) live.frame(0);
    assert.deepEqual(strip(live), strip(plain));
  };
  both(200, 200);
  options.slowScroll = true;
  for (let i = 0; i < 100; i++) both(1, 2);
  // Each frame moves the text 4 pixels left.
  const row = () => Array.from({ length: 320 }, (_, x) => (live.invis[215 * 80 + (x >> 4) * 4 + 1] >> (15 - (x & 15))) & 1);
  const before = row();
  assert.ok(before.includes(1));
  live.frame(0);
  assert.deepEqual(row().slice(0, 316), before.slice(4));
  live.frame(0);
  both(1, 0);
  options.slowScroll = false;
  for (let i = 0; i < 100; i++) both(1, 1);
});

test('music credit: one extra message on the title, and the original ones are unchanged', () => {
  /** The bottom of the title screen with two lines typed on it. */
  const page = (...lines: string[]) => {
    const s = newScreen();
    lines.forEach((line, i) => [...line].forEach((c, x) => stampChar(s, assets.smallFont, c.charCodeAt(0), (205 + i * 17) * 80 + x * 4)));
    return String(bottom(s));
  };
  const bottom = (s: Uint16Array) => Array.from(s.subarray(205 * 80, 238 * 80)).filter((_, i) => !(i & 3));
  const credit = page(' MUSIC BY : MAD MAX', ' ATOMIX (CYBERMIND)');
  const theirs = [page(' CODE BY   : STE B', ' GRAFIX BY : NICK'), page('   CURRENT HIGH', '  SCORE :   4321'), page('    WRITTEN FOR', '     ST FORMAT')];
  const seen = (options: Options, change = () => {}) => {
    const g = new Game(assets, 1, options, 4321), pages: string[] = [];
    for (let i = 0; i < 12000; i++) {
      g.frame(0);
      const now = String(bottom(g.invis));
      if ([credit, ...theirs].includes(now) && pages.at(-1) !== now) pages.push(now);
      if (now === page(' MUSIC')) change();
    }
    return pages.slice(0, 8);
  };
  const [who, score, format] = theirs, round = [who, credit, score, format];
  assert.ok(seen({ ...ORIGINAL, creditMusic: true }).join('|').startsWith([...round, ...round.slice(0, 2)].join('|')), 'every time round');
  assert.ok(seen(ORIGINAL).join('|').startsWith([...theirs, ...theirs.slice(0, 1)].join('|')));
  const options = { ...ORIGINAL, creditMusic: true };
  assert.ok(seen(options, () => { options.creditMusic = false; }).join('|').startsWith([...round, ...theirs.slice(0, 2)].join('|')), 'switched off half way, it finishes once');
});

/** A piece in play, in the middle of an empty well unless told otherwise. */
function piece(offWalls: boolean, shape: number, turns = 0, walls: string[] = [], clockwise = false) {
  const g = core({ offWalls, clockwise }), turn = () => g.frame(0, true);
  g.board.clear();
  walls.forEach((row, r) => [...row].forEach((c, i) => { if (c === '#') g.board.rows[(20 - walls.length + r) * 12 + 1 + i] = 1; }));
  g.piece.set(assets.shapes.subarray(shape * 16, shape * 16 + 16));
  g.x = 5;
  g.y = 8;
  g.counter = 0;
  for (let i = 0; i < turns; i++) turn();
  const columns = () => [...g.piece].flatMap((c, i) => (c ? [g.x + (i & 3)] : [])).sort((a, b) => a - b);
  const push = (key: number) => { for (let i = 0; i < 10; i++) { g.frame(key); g.frame(key | 0x80); g.counter = 0; } };
  return { g, turn, columns, push };
}

test('rotate off walls: every shape turns at both walls, and turning back returns it to the wall', () => {
  let refused = 0;
  for (let shape = 0; shape < 7; shape++) for (let turns = 0; turns < 4; turns++) for (const key of [KEY.left, KEY.right]) {
    const p = piece(true, shape, turns), old = piece(false, shape, turns);
    p.push(key);
    old.push(key);
    const home = p.columns(), { y } = p.g;
    assert.ok(home.includes(key === KEY.left ? 1 : 10));
    const was = old.g.piece.slice();
    old.turn();
    if (shape !== 3 && Buffer.from(old.g.piece).equals(was)) refused++;
    for (let i = 0; i < 4; i++) {
      const before = p.g.piece.slice();
      p.turn();
      if (shape !== 3) assert.notDeepEqual(p.g.piece, before, 'it always turns'); // shape 3 is the square
      assert.ok(!p.g.board.collides(p.g.piece, p.g.x, p.g.y));
      assert.equal(p.g.y, y, 'and is never lifted');
      if (i % 2) assert.deepEqual([p.columns()[0], p.columns().at(-1)], [home[0], home.at(-1)], `shape ${shape} drifted`);
      p.g.counter = 0;
    }
  }
  assert.ok(refused > 10, 'the original often refuses');
});

test('rotate off walls: it uses settled blocks too, forgets its place once moved, and gives up when there is no room', () => {
  // The bar, upright, against blocks on its left.
  const p = piece(true, 4, 1, Array(14).fill('####......'));
  p.push(KEY.left);
  assert.deepEqual(p.columns(), [5, 5, 5, 5]);
  p.turn();
  assert.deepEqual(p.columns(), [5, 6, 7, 8]);
  p.turn();
  assert.deepEqual(p.columns(), [5, 5, 5, 5]);

  p.turn();
  p.g.frame(KEY.right);
  assert.deepEqual(p.columns(), [6, 7, 8, 9]);
  p.g.frame(0);
  p.turn();
  assert.notEqual(p.columns()[0], 5, 'moved, so it turns where it is');

  const stuck = piece(true, 4, 1);
  stuck.g.board.rows.set([1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1], 0);
  for (let r = 0; r < 20; r++) for (let c = 1; c <= 10; c++) stuck.g.board.rows[r * 12 + c] = stuck.columns().includes(c) ? 0 : 1;
  const before = stuck.g.piece.slice(), at = stuck.columns();
  stuck.turn();
  assert.deepEqual([stuck.g.piece, stuck.columns()], [before, at]);
});

/** Each shape after one turn, drawn by hand. The first is counter-clockwise, the second clockwise. */
const TURNED: Record<number, [string, string]> = {
  0: ['.... ..#. .##. ..#.', '.#.. .##. .#.. ....'],
  1: ['.... .##. ..#. ..#.', '.#.. .#.. .##. ....'],
  2: ['.... .#.. .### ....', '.... ###. ..#. ....'],
  3: ['.... .##. .##. ....', '.... .##. .##. ....'],
  4: ['.#.. .#.. .#.. .#..', '..#. ..#. ..#. ..#.'],
  5: ['.... .#.. .##. ..#.', '.#.. .##. ..#. ....'],
  6: ['.... ..#. .##. .#..', '..#. .##. .#.. ....'],
};

test('rotate clockwise: off turns every shape the original way, on turns it the other way', () => {
  const picture = (g: Game) => [0, 4, 8, 12].map((r) => [...g.piece.subarray(r, r + 4)].map((c) => (c ? '#' : '.')).join('')).join(' ');
  for (let shape = 0; shape < 7; shape++) for (const clockwise of [false, true]) {
    const p = piece(false, shape, 0, [], clockwise), start = picture(p.g);
    p.turn();
    assert.equal(picture(p.g), TURNED[shape][clockwise ? 1 : 0], `shape ${shape}, ${clockwise}`);
    for (let i = 0; i < 3; i++) p.turn();
    assert.equal(picture(p.g), start, 'four turns bring it back');
  }
});

/** A piece after some counter-clockwise turns, as the original makes them. */
function turnedBack(from: Uint8Array, turns: number): Uint8Array {
  const p = piece(false, 0);
  p.g.piece.set(from);
  for (let i = 0; i < turns; i++) p.turn();
  return p.g.piece.slice();
}

test('rotate clockwise: Space and Up both follow it, once a press, still or moving, and in mid-game', () => {
  // The touch pad's button presses Space.
  for (const code of ['Space', 'ArrowUp']) for (const rotateWhileMoving of [false, true]) for (const moving of [false, true]) {
    const m = playing({ clockwise: true, rotateWhileMoving }), g = m.game!, start = g.piece.slice();
    assert.notDeepEqual(turnedBack(start, 1), turnedBack(start, 3), 'a shape that shows which way it turned');
    if (moving) { m.keyDown('ArrowLeft', false); run(m, 1); }
    const { x } = g;
    m.keyDown(code, false);
    run(m, 1);
    m.keyUp(code);
    run(m, 14);
    assert.deepEqual(g.piece, turnedBack(start, 3), `${code}, once and clockwise`);
    assert.equal(g.x < x, moving && rotateWhileMoving, `${code}, ${moving}, ${rotateWhileMoving}`);
    m.keyUp('ArrowLeft');
    m.keyDown('F1', false);
    m.panel.selected = CHOICES.findIndex((c) => c.id === 'clockwise');
    m.keyDown('Space', false);
    m.keyDown('F1', false);
    press(m, code);
    assert.deepEqual(g.piece, start, 'switched off in mid-game, it turns back');
  }
});

test('rotate clockwise: rotating off walls works the same, and without it a blocked piece stays as it was', () => {
  let refused = 0;
  for (let shape = 0; shape < 7; shape++) for (let turns = 0; turns < 4; turns++) for (const key of [KEY.left, KEY.right]) {
    const p = piece(true, shape, turns, [], true), plain = piece(false, shape, turns, [], true);
    p.push(key);
    plain.push(key);
    const home = p.columns(), { y } = p.g, was = plain.g.piece.slice(), at = plain.g.x;
    const wanted = turnedBack(was, 3);
    const blocked = plain.g.board.collides(wanted, at, plain.g.y);
    plain.turn();
    assert.deepEqual([plain.g.piece, plain.g.x], [blocked ? was : wanted, at]);
    if (blocked) refused++;
    for (let i = 0; i < 4; i++) {
      const next = turnedBack(p.g.piece, 3);
      p.turn();
      assert.deepEqual(p.g.piece, next, 'it always turns, and clockwise');
      assert.ok(!p.g.board.collides(p.g.piece, p.g.x, p.g.y));
      assert.equal(p.g.y, y, 'and is never lifted');
      if (i % 2) assert.deepEqual([p.columns()[0], p.columns().at(-1)], [home[0], home.at(-1)], `shape ${shape} drifted`);
      p.g.counter = 0;
    }
  }
  assert.ok(refused > 10, 'without it, turns are often refused');
});

test('rotate clockwise: off for everyone until chosen, and then remembered', () => {
  assert.deepEqual([defaults().clockwise, as1992().clockwise, ORIGINAL.clockwise], [false, false, false]);
  const store = new Store();
  store.setItem('teserae.settings', '{"music":false}'); // saved before this setting existed
  const memory = new Memory(store);
  assert.equal(memory.settings.clockwise, false);
  memory.toggle('clockwise');
  assert.equal(new Memory(store).settings.clockwise, true);
});

test('music: M switches it in play, on the title and in pause, and the tune keeps its place', () => {
  for (const m of [playing(), onTitle()]) {
    press(m, 'KeyP');
    m.keyDown('KeyM', false);
    m.keyDown('KeyM', true);
    assert.equal(m.memory.settings.music, false);
    assert.ok(m.musicOn, 'silent, but not stopped');
    press(m, 'KeyM');
    assert.equal(m.memory.settings.music, true);
  }
  const desk = newMachine();
  assert.equal(desk.keyDown('KeyM', false), false);
});

test('music: muting changes the volume and nothing else', async () => {
  let renders = 0;
  const gain = { value: 1 }, real = Tune.prototype.render;
  const saved = { AudioContext: globalThis.AudioContext, GainNode: globalThis.GainNode, AudioBufferSourceNode: globalThis.AudioBufferSourceNode };
  const context = { sampleRate: 48000, state: 'running', currentTime: 0, destination: {}, resume: async () => {}, createBuffer: (_: number, n: number) => ({ getChannelData: () => new Float32Array(n) }) };
  try {
    Tune.prototype.render = () => { renders++; };
    Object.assign(globalThis, {
      AudioContext: function () { return context; },
      GainNode: function (_: unknown, o: { gain: number }) { gain.value = o.gain; return { gain, connect() {}, disconnect() {} }; },
      AudioBufferSourceNode: function () { return { connect() {}, start() {} }; },
    });
    const s = new Speaker(Promise.resolve(new Uint8Array(14 * 50)), 0);
    await Promise.resolve();
    s.unlock();
    s.mute(true);
    s.update(true);
    assert.equal(gain.value, 0, 'muted before it starts');
    const started = renders;
    context.currentTime = 1;
    s.update(true);
    assert.ok(renders > started, 'it plays on while muted');
    s.mute(false);
    assert.ok(gain.value > 0);
  } finally {
    Tune.prototype.render = real;
    Object.assign(globalThis, saved);
  }
});

test('save high score: on keeps it between visits, off forgets it', () => {
  for (const saveHighScore of [true, false]) {
    const store = new Store(), m = playing({ saveHighScore }, store);
    m.game!.score = 4321;
    m.game!.y = 0;
    m.game!.board.rows.fill(1); // nowhere to go, so the next step ends the game
    for (let i = 0; i < 40 && !m.game!.dead; i++) m.frame();
    assert.ok(m.game!.dead);
    const next = onTitle({}, store);
    assert.equal(next.game!.highScore, saveHighScore ? 4321 : 0);
  }
  // Leaving part way through counts, and a lower score never replaces a higher.
  const store = new Store();
  for (const [score, best] of [[500, 500], [90, 500], [700, 700]]) {
    const m = playing({}, store);
    m.game!.score = score;
    press(m, 'Backspace');
    assert.equal(m.where, 'desktop');
    assert.equal(onTitle({}, store).game!.highScore, best);
  }
});

test('Help on the title: on returns to the desktop, off ignores it like the original', () => {
  for (const exitOnTitle of [true, false]) for (const code of ['Backspace', 'Help']) {
    const m = onTitle({ exitOnTitle });
    press(m, code);
    assert.equal(m.where, exitOnTitle ? 'desktop' : 'title');
  }
});

test('with the 1992 settings, the finished game is the original: the machine matches a bare core', () => {
  const m = playing(as1992());
  const g = new Game(assets, 1);
  for (let i = 0; i < 5; i++) g.frame(0); // as long on the title as the machine: the two screens take turns
  g.frame(KEY.space);
  while (g.counter !== m.game!.counter || g.y !== m.game!.y) g.frame(KEY.space | 0x80);
  const script = ['ArrowLeft', 'Space', 'ArrowDown', 'ArrowRight', 'Space', 'ArrowDown'], bytes = [KEY.left, KEY.space, KEY.down, KEY.right, KEY.space, KEY.down];
  for (let i = 0; i < 60; i++) {
    m.keyDown(script[i % 6], false);
    for (let f = 0; f < 15; f++) { m.frame(); g.frame(bytes[i % 6]); assert.deepEqual([m.game!.x, m.game!.y, m.game!.counter, m.game!.score], [g.x, g.y, g.counter, g.score]); }
    assert.ok(Buffer.from(m.game!.visscrn.buffer).equals(Buffer.from(g.visscrn.buffer)));
  }
});

test('with the 1992 settings, any key at all cancels a held direction, exactly as in the original', () => {
  // What the ST's keyboard sends for each key. The game has no use for the last two.
  const sent = { ArrowLeft: KEY.left, ArrowRight: KEY.right, ArrowDown: KEY.down, Space: KEY.space, ArrowUp: 0x48, KeyQ: 0x10 };
  const codes = Object.keys(sent) as (keyof typeof sent)[];
  const oracle = new Oracle({ seed: 1 }), m = playing(as1992());
  oracle.run(2);
  oracle.startGame();
  const state = () => [m.game!.x, m.game!.y, m.game!.counter], original = () => [oracle.get('xpos'), oracle.get('ypos'), oracle.get('counter')];
  for (let i = 0; i < 200 && String(state()) !== String(original()); i++) oracle.frame(released(KEY.space));
  assert.deepEqual(state(), original(), 'in step to begin with');
  let n = 7, byte = released(KEY.space);
  for (let i = 0; i < 400 && !m.game!.dead; i++) {
    n = (n * 1103515245 + 12345) & 0x7fffffff;
    const code = codes[(n >> 8) % codes.length], up = (n >> 16) % 3 === 0;
    if (up) { m.keyUp(code); byte = released(sent[code]); } else { m.keyDown(code, false); byte = sent[code]; }
    for (let f = 0; f <= (n >> 20) % 6; f++) { m.frame(); oracle.frame(byte); assert.deepEqual(state(), original(), `${code}, step ${i}`); }
  }
  // A modern player's held direction carries on.
  const modern = playing();
  const { x } = modern.game!;
  modern.keyDown('ArrowLeft', false);
  press(modern, 'KeyQ');
  run(modern, 20);
  assert.ok(modern.game!.x < x - 2);
});

test('with the 1992 settings, P is ignored for a second after a pause, as in the original', () => {
  for (const settings of [as1992(), undefined]) {
    const m = playing(settings);
    press(m, 'KeyP');
    press(m, 'KeyP');
    assert.equal(m.stage, settings ? 'paused' : 'play');
    run(m, 60);
    if (settings) press(m, 'KeyP');
    assert.equal(m.stage, 'play');
  }
});

test('settings are remembered, and bad or missing storage does no harm', () => {
  const store = new Store(), a = new Memory(store);
  assert.deepEqual(a.settings, defaults());
  a.toggle('music');
  a.toggle('crt');
  assert.deepEqual(new Memory(store).settings, { ...defaults(), music: false, crt: false });
  for (const junk of ['{', 'null', '7', '[]', '{"crt":"no","extra":true}']) {
    store.setItem('teserae.settings', junk);
    assert.deepEqual(new Memory(store).settings, defaults());
  }
  for (const junk of ['x', '-5', '1e9', '2.5', '']) {
    store.setItem('teserae.highscore', junk);
    assert.equal(new Memory(store).highScore, 0);
  }
  const broken = new Memory({ getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } });
  broken.toggle('music');
  broken.offerScore(10);
  assert.equal(broken.settings.music, false);
});

test('two open tabs keep each other\'s settings, and a score must beat the saved one to be a record', () => {
  const store = new Store(), a = new Memory(store), b = new Memory(store);
  a.toggle('music');
  b.toggle('crt');
  const { music, crt } = new Memory(store).settings;
  assert.deepEqual([music, crt], [false, false]);

  const scores = new Store();
  scores.setItem('teserae.highscore', '5000');
  const m = playing({ saveHighScore: false }, scores);
  m.memory.toggle('saveHighScore');
  m.game!.score = 50;
  while (!m.game!.dead) m.frame();
  run(m, 2);
  assert.equal(m.note, undefined);
  assert.equal(m.memory.highScore, 5000);
});
