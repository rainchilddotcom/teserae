// The Control Panel.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { textWidth } from '../src/shell/paint.ts';
import { CHOICES } from '../src/shell/settings.ts';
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
    m.click(150, 21 + i * 10);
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
