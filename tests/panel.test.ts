// The Control Panel.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { textWidth } from '../src/shell/paint.ts';
import { Panel } from '../src/shell/panel.ts';
import { CHOICES, defaults } from '../src/shell/settings.ts';
import type { Settings } from '../src/shell/settings.ts';
import { newMachine, playing, run } from './helpers.ts';

test('the Control Panel: opens anywhere with F1, freezes the game, and every row works by key and mouse', () => {
  const m = playing(), before = m.pixels.slice(), y = m.game!.y;
  assert.equal(m.keyDown('F1', false), true, 'the browser must not open its own help');
  m.keyDown('F1', true);
  assert.ok(m.panelOpen);
  run(m, 200);
  assert.notDeepEqual(m.pixels, before);
  assert.equal(m.game!.y, y);
  CHOICES.forEach(({ id }, i) => {
    const was = m.memory.settings[id];
    m.keyDown('Space', false);
    m.keyDown('Space', true);
    assert.equal(m.memory.settings[id], !was, id);
    m.click(i < 7 ? 100 : 250, 37 + (i % 7) * 13); // two columns of seven
    assert.equal(m.memory.settings[id], was, id);
    m.keyDown('ArrowDown', false);
  });
  assert.equal(m.panel.selected, 0, 'it wraps round');
  assert.equal(m.keyDown('ArrowLeft', false), false);

  m.keyDown('Escape', false);
  assert.ok(m.boss, 'Escape is still the boss key');
  m.keyDown('F1', false);
  m.keyDown('Escape', false);
  assert.ok(m.panelOpen);
  m.keyDown('F1', false);
  assert.ok(!m.panelOpen);
  assert.equal(m.keyboard.last, 0);
  run(m, 60);
  assert.ok(m.game!.y > y, 'and the game carries on');

  const d = newMachine();
  d.click(170, 5);
  d.click(170, 14);
  assert.ok(d.panelOpen, 'from the Options menu');
  d.click(17, 7);
  assert.ok(!d.panelOpen, 'the close box');
  d.act('boot');
  d.keyDown('F1', false);
  assert.ok(!d.panelOpen, 'not while booting');
});

test('the Control Panel fits the desktop, keys and all', () => {
  const m = newMachine();
  m.keyDown('F1', false);
  m.frame();
  const drawn: number[] = [], p = { window() {}, rect(_x: number, y: number, _w: number, h: number) { drawn.push(y + h); }, box(_x: number, y: number, _w: number, h: number) { drawn.push(y + h); }, sprite() {}, text(_t: string, _x: number, y: number) { drawn.push(y + 8); } };
  m.panel.draw(p as never, m.memory.settings);
  assert.ok(Math.max(...drawn) < 197, `the lowest line is at ${Math.max(...drawn)}, and the frame at 197`);
});

test('the Control Panel: no line of text reaches its right edge', () => {
  const m = newMachine(), ends: [number, string][] = [];
  let edge = 0;
  const p = { window(b: { x: number; w: number }) { edge = b.x + b.w; }, rect() {}, box() {}, sprite() {}, text(t: string, x: number) { ends.push([x + textWidth(t), t]); } };
  m.panel.draw(p as never, m.memory.settings);
  assert.ok(ends.length > CHOICES.length);
  for (const [end, t] of ends) assert.ok(end <= edge - 8, `"${t}" ends at ${end}, and the panel at ${edge}`);
});

/** Everything the panel draws, with these settings. */
function drawn(s: Settings) {
  const texts: { t: string; x: number; y: number }[] = [], sprites: { rows: string; x: number; y: number }[] = [], lines: { x: number; w: number; h: number }[] = [];
  const p = { window() {}, box() {}, rect(x: number, _y: number, w: number, h: number) { lines.push({ x, w, h }); }, sprite(rows: string[], x: number, y: number) { sprites.push({ rows: rows.join(), x, y }); }, text(t: string, x: number, y: number) { texts.push({ t, x, y }); } };
  new Panel().draw(p as never, s);
  return { texts, sprites, divider: lines.find((l) => l.w === 1 && l.h > 100)!.x };
}

test('the Control Panel: nothing in the left column reaches the line down the middle', () => {
  const { texts, divider } = drawn(defaults());
  for (const { t, x } of texts) assert.ok(x > divider || x + textWidth(t) <= divider, `"${t}" crosses it`);
  assert.deepEqual([texts.some(({ x }) => x < divider), texts.some(({ x }) => x > divider)], [true, true]);
});

test('the Control Panel: clicks on the headings, the gaps and the keys change nothing', () => {
  const m = newMachine(), before = { ...m.memory.settings };
  m.keyDown('F1', false);
  for (const x of [40, 100, 200, 290]) for (const y of [16, 24, 128, 140, 180, 195]) m.click(x, y);
  assert.deepEqual(m.memory.settings, before);
  assert.ok(m.panelOpen);
});

test('the Control Panel: Up is listed beside Rotate, but only while it rotates, and never beside Start', () => {
  const on = drawn({ ...defaults(), upRotates: true }), off = drawn({ ...defaults(), upRotates: false });
  const line = (what: string) => on.texts.find(({ t }) => t === what)!.y;
  // Below the settings, the drawings are all arrows.
  const arrows = (d: typeof on) => d.sprites.filter(({ y }) => y >= line('Move') - 2);
  assert.equal(arrows(on).length, arrows(off).length + 1);
  const up = arrows(on).find((a) => !arrows(off).some((b) => b.rows === a.rows))!;
  assert.ok(Math.abs(up.y - line('Rotate')) < 3 && up.x > on.divider);
  assert.notEqual(line('Start'), line('Rotate'));
});
