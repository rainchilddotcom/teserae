// The sticky notes, and the pauses they are about.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHOICES, Memory } from '../src/shell/settings.ts';
import { Store, newMachine, playing, press, run } from './helpers.ts';

test('sticky notes: how to start, once a visit, and how to carry on from a pause; none in 1992', () => {
  const store = new Store(), visit = () => newMachine(new Memory(store));
  const m = visit();
  assert.equal(m.note, 'start');
  m.keyDown('F1', false);
  assert.equal(m.note, undefined, 'not over the Control Panel');
  m.keyDown('F1', false);
  m.desktop.open('readme');
  assert.equal(m.note, undefined, 'nor over a window that hides the icon');
  m.desktop.reset();
  assert.equal(m.note, 'start');
  m.act(m.desktop.open('game'));
  assert.equal(m.note, undefined);
  run(m, 100);
  press(m, 'Space');
  run(m, 60);
  assert.equal(m.note, undefined);
  press(m, 'KeyP');
  assert.equal(m.note, 'paused');
  m.memory.toggle('stickyNotes');
  assert.ok(m.stage === 'paused' && !m.note, 'switched off, it is still paused');
  m.memory.toggle('stickyNotes');
  press(m, 'Backspace');
  assert.equal(m.where, 'desktop');
  assert.equal(m.note, undefined, 'not again after a game');
  assert.equal(visit().note, 'start', 'but on every visit');

  m.act('1992');
  m.desktop.reset();
  assert.ok(!m.note && !visit().note);
  const off = visit();
  off.act('boot');
  run(off, 100);
  press(off, 'Space');
  run(off, 60);
  off.lookAway();
  assert.ok(off.stage === 'paused' && !off.note, 'looking away still pauses');

  const back = visit();
  back.keyDown('F1', false);
  back.panel.selected = CHOICES.findIndex((c) => c.id === 'stickyNotes');
  back.keyDown('Space', false);
  back.keyDown('F1', false);
  assert.equal(back.note, 'start', 'switching them on brings it back');
});

test('a sticky note for a new high score, only when a game beats the last one', () => {
  const store = new Store(), m = playing({}, store);
  /** Pile up pieces until the game ends, having somehow scored this much. */
  const lose = (score: number) => {
    m.game!.score = score;
    m.keyDown('ArrowDown', false);
    for (let i = 0; i < 5000 && !m.game!.dead; i++) m.frame();
    m.keyUp('ArrowDown');
    assert.equal(m.stage, 'over');
    return m.game!.score;
  };
  const next = () => { press(m, 'Space'); run(m, 60); press(m, 'Space'); run(m, 60); assert.equal(m.stage, 'play'); };
  const first = lose(500);
  assert.ok(m.note === 'record' && m.record === first);
  run(m, 100);
  assert.equal(m.note, 'record', 'it stays');
  m.memory.toggle('stickyNotes');
  assert.equal(m.note, undefined, 'but not in 1992');
  m.memory.toggle('stickyNotes');
  next();
  assert.ok(m.note === undefined && m.record === undefined);
  lose(0);
  assert.equal(m.note, undefined, 'lower');
  next();
  const better = lose(first + 1);
  assert.ok(m.note === 'record' && m.record === better && better > first);
  m.record = undefined;
  run(m, 10);
  assert.equal(m.note, undefined, 'put away');
});

test('looking away pauses a game in play, and any pause ends the moment the player asks', () => {
  const m = newMachine(new Memory());
  m.lookAway();
  assert.equal(m.stage, 'desktop');
  m.act(m.desktop.open('game'));
  run(m, 100);
  m.lookAway();
  assert.equal(m.stage, 'title', 'nothing to pause');
  press(m, 'Space');
  run(m, 60);
  const { game } = m, place = () => [game!.x, game!.y, game!.counter];
  m.lookAway();
  assert.equal(m.stage, 'paused');
  const before = place();
  run(m, 100);
  assert.deepEqual(place(), before);
  m.comeBack();
  assert.equal(m.stage, 'play');
  run(m, 100);
  assert.notDeepEqual(place(), before);

  press(m, 'KeyP');
  assert.equal(m.stage, 'paused');
  m.keyDown('KeyP', true);
  assert.equal(m.stage, 'paused', 'still holding the key down');
  m.keyDown('KeyP', false);
  m.keyUp('KeyP');
  assert.equal(m.stage, 'play', 'however soon, and however quick the tap');
  run(m, 5);
  assert.equal(m.stage, 'play');
});
