// The touch pad: fingers in, key presses out.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Fingers, SHORTEST } from '../src/shell/fingers.ts';

function hand() {
  const log: string[] = [], waiting: { at: number; what: () => void }[] = [];
  let now = 0;
  const fingers = new Fingers({ down: (c) => log.push(`+${c}`), up: (c) => log.push(`-${c}`), now: () => now, later: (what, ms) => { waiting.push({ at: now + ms, what }); } });
  const wait = (ms: number) => { now += ms; for (const w of waiting.splice(0)) if (w.at <= now) w.what(); else waiting.push(w); };
  return { fingers, wait, heard: () => log.splice(0).join(' ') };
}

test('a held button is one press and one release', () => {
  const { fingers, wait, heard } = hand();
  fingers.put(1, 'Left'); fingers.put(1, 'Left'); wait(400); fingers.lift(1); fingers.lift(1); wait(400);
  assert.equal(heard(), '+Left -Left');
});

test('a very quick tap lasts long enough for the game to see', () => {
  const { fingers, wait, heard } = hand();
  fingers.put(1, 'Space'); wait(5); fingers.lift(1);
  assert.equal(heard(), '+Space');
  wait(SHORTEST);
  assert.equal(heard(), '-Space');
});

test('the old key always goes before the new one arrives, because the game only hears the last change', () => {
  const { fingers, wait, heard } = hand();
  fingers.put(1, 'Left'); wait(200); fingers.put(1, 'Right');
  assert.equal(heard(), '+Left -Left +Right', 'sliding');
  fingers.lift(1); wait(200); heard();
  fingers.put(1, 'Left'); wait(5); fingers.lift(1); fingers.put(2, 'Right'); wait(200);
  assert.equal(heard(), '+Left -Left +Right', 'two quick taps');
});

test('turning with one thumb leaves the other alone, and two fingers can share a key', () => {
  const { fingers, wait, heard } = hand();
  fingers.put(1, 'Left'); wait(100); fingers.put(2, 'Space'); wait(100); fingers.lift(2); wait(100);
  assert.equal(heard(), '+Left +Space -Space');
  fingers.put(3, 'Left'); wait(100); fingers.lift(1);
  assert.equal(heard(), '');
  fingers.lift(3);
  assert.equal(heard(), '-Left');
  fingers.put(1, 'Left'); fingers.put(2, 'Space'); fingers.clear(); wait(200);
  assert.equal(heard(), '+Left +Space -Left -Space');
});
