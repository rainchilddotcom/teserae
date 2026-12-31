// The Control Panel.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { textWidth } from '../src/shell/paint.ts';
import { CHOICES } from '../src/shell/settings.ts';
import { clickWords, drawnPanel, newMachine, playing, run } from './helpers.ts';

test('the Control Panel: opens anywhere with F1, freezes the game, and every row works by key and mouse', () => {
  const m = playing(), before = m.pixels.slice(), y = m.game!.y;
  assert.equal(m.keyDown('F1', false), true, 'the browser must not open its own help');
  m.keyDown('F1', true);
  assert.ok(m.panelOpen);
  run(m, 200);
  assert.notDeepEqual(m.pixels, before);
  assert.equal(m.game!.y, y);
  CHOICES.forEach(({ id, label }) => {
    const was = m.memory.settings[id];
    m.keyDown('Space', false);
    m.keyDown('Space', true);
    assert.equal(m.memory.settings[id], !was, id);
    clickWords(m, label);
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
  const { box } = drawnPanel(d);
  d.click(box.x + 5, box.y + 5);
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

test('the Control Panel: nothing in the left column reaches the line down the middle', () => {
  const { texts, lines } = drawnPanel(newMachine()), divider = lines.find((l) => l.w === 1 && l.h > 100)!.x;
  for (const { t, x } of texts) assert.ok(x > divider || x + textWidth(t) <= divider, `"${t}" crosses it`);
  assert.deepEqual([texts.some(({ x }) => x < divider), texts.some(({ x }) => x > divider)], [true, true]);
});

test('the Control Panel is in the middle of the desktop, clear of the menu bar, with no empty line at the bottom', () => {
  const { box, texts } = drawnPanel(newMachine());
  const above = box.y - 11, below = 200 - box.y - box.h; // the menu bar takes 11 lines
  assert.equal(box.x * 2 + box.w, 320);
  assert.ok(above > 0 && Math.abs(above - below) <= 1, `${above} above, ${below} below`);
  const spare = box.y + box.h - Math.max(...texts.map(({ y }) => y + 8));
  assert.ok(spare >= 4 && spare < 8, `${spare} to spare`);
});

test('the Control Panel: clicks on the headings and the keys change nothing', () => {
  const m = newMachine(), before = { ...m.memory.settings };
  m.keyDown('F1', false);
  for (const words of ['Play', 'Extras', 'Backspace', 'Exit', 'Escape', 'Move', 'Rotate']) clickWords(m, words);
  assert.deepEqual(m.memory.settings, before);
  assert.ok(m.panelOpen);
});

test('the Control Panel: Up is listed beside Rotate, but only while it rotates, and never beside Play', () => {
  const m = newMachine(), on = drawnPanel(m);
  m.memory.toggle('upRotates');
  const off = drawnPanel(m);
  const line = (what: string) => on.texts.findLast(({ t }) => t === what)!; // the last, as Play is a heading too
  // Below the settings, the drawings are all arrows.
  const arrows = (d: typeof on) => d.sprites.filter(({ y }) => y >= line('Move').y - 2);
  assert.equal(arrows(on).length, arrows(off).length + 1);
  const up = arrows(on).find((a) => !arrows(off).some((b) => b.rows === a.rows))!;
  assert.ok(Math.abs(up.y - line('Rotate').y) < 3 && up.x < line('Rotate').x && up.x > line('Move').x);
  assert.notEqual(line('Play').y, line('Rotate').y);
  assert.ok(line('Play').y > line('Sticky notes').y, 'Play is one of the keys');
});
