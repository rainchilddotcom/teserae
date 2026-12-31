import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DIALOG_COLUMNS, RAINCHILD, scrollerText, wrap } from '../src/shell/desktop.ts';
import type { Machine } from '../src/shell/machine.ts';
import { ENTRY_HEIGHT, LINKS, MENUS, menuBox } from '../src/shell/menus.ts';
import type { Settings } from '../src/shell/settings.ts';
import { CHOICES, Memory, as1992, defaults } from '../src/shell/settings.ts';
import { Store, assets, newMachine } from './helpers.ts';

/** A machine, and a way to come back later with the same storage. */
function desk() {
  const store = new Store(), visit = () => newMachine(new Memory(store));
  return { m: visit(), visit };
}
/** Open a menu and click one of its entries, as the page does: move, then click. */
function pick(m: Machine, title: string, label: string) {
  const menu = MENUS.find((x) => x.title === title)!, i = menu.entries.findIndex((e) => e.label === label);
  assert.ok(i >= 0, label);
  for (const [x, y] of [[menu.x + 4, 4], [menu.x + 20, menuBox(menu).y + 5 + i * ENTRY_HEIGHT]]) {
    m.desktop.move(x, y);
    m.click(x, y);
    m.frame();
  }
}

test('every menu entry does what it says', () => {
  const { m, visit } = desk();
  pick(m, 'Desk', 'About Teserae...');
  assert.equal(m.desktop.view, 'about');
  m.click(160, 156);
  assert.equal(m.link, LINKS.atarimania);
  m.link = undefined;
  assert.equal(m.desktop.view, 'about', 'a link leaves the box open');
  m.click(160, 172);
  assert.equal(m.link, undefined);
  pick(m, 'Desk', 'About Rainchild...');
  assert.equal(m.desktop.view, 'rainchild');
  for (const [y, link] of [[149, LINKS.site], [161, LINKS.source]] as const) {
    m.click(160, y);
    assert.equal(m.link, link);
    m.link = undefined;
    assert.equal(m.desktop.view, 'rainchild');
  }
  m.keyDown('Enter', false);
  assert.equal(m.desktop.view, 'files');

  pick(m, 'View', 'CRT monitor');
  assert.equal(m.memory.settings.crt, false);
  assert.equal(m.desktop.crt, false, 'the tick follows');
  pick(m, 'View', 'CRT monitor');
  assert.equal(m.memory.settings.crt, true);
  m.togglePanel();
  m.click(250, 37 + (CHOICES.findIndex((c) => c.id === 'crt') - 7) * 13); // in the right column
  assert.equal(m.desktop.crt, false, 'and follows the Control Panel too');
  m.togglePanel();

  pick(m, 'View', 'View Blog');
  assert.ok(m.boss);
  m.toggleBoss();
  assert.ok(!m.boss);
  assert.equal(m.where, 'desktop');

  pick(m, 'Options', 'Control Panel...');
  assert.ok(m.panelOpen);
  m.togglePanel();

  const only = (s: Settings) => assert.deepEqual([m.memory.settings, visit().memory.settings], [s, s]);
  m.memory.offerScore(4321);
  pick(m, 'Options', 'Reset to 1992');
  assert.equal(m.desktop.view, 'notice');
  only(as1992());
  m.click(160, 120);
  pick(m, 'Options', 'Reset to modern');
  only(defaults());
  m.click(160, 120);
  assert.equal(m.memory.highScore, 4321, 'neither touches the high score');
});

test('hidden files: SCROLLER.TXT appears, opens, is remembered, and goes away again', () => {
  const { m, visit } = desk();
  const before = m.pixels.slice();
  m.click(136, 118);
  assert.equal(m.desktop.view, 'files', 'nothing there yet');
  assert.equal(m.keyDown('ArrowDown', false), false);
  pick(m, 'File', 'Show hidden files');
  assert.notDeepEqual(m.pixels, before);
  const later = visit();
  later.click(136, 118);
  assert.equal(later.desktop.view, 'reader');
  assert.match(later.desktop.lines.join(' '), /THE ALBANIAN SAUSAGE CORPORATION ARE VERY PROUD/);
  later.keyDown('Enter', false);
  later.click(244, 72);
  assert.match(later.desktop.lines.join(' '), /object of the game/, 'the readme still opens');

  pick(m, 'Options', 'Reset to modern');
  m.click(160, 120);
  assert.ok(m.desktop.hiddenFiles, 'a reset leaves it alone');
  m.keyDown('ArrowDown', false);
  assert.equal(m.desktop.selected, 'scroller');
  pick(m, 'File', 'Show hidden files');
  assert.equal(m.desktop.selected, 'game');
  assert.ok(!visit().desktop.hiddenFiles);
});

test('SCROLLER.TXT has every word of the scroll text, and fits its window', () => {
  const raw = String.fromCharCode(...assets.scrollText).replace('\xff', '');
  const words = (s: string) => s.split(/\s+/).filter(Boolean).join(' ');
  const text = scrollerText(assets.scrollText), lines = wrap(text, 35);
  assert.equal(words(lines.join('\n')), words(raw));
  assert.ok(lines.every((l) => l.length <= 35));
  assert.ok(text.split('\n\n').length > 20, 'its pauses became paragraphs');
});

test('menus: slide between them, skip the dividing line, use the keyboard, and click away', () => {
  const { m } = desk(), d = m.desktop;
  m.click(12, 4);
  d.move(170, 4);
  assert.equal(MENUS[d.menu].title, 'Options');
  m.click(170, 4);
  assert.equal(d.view, 'menu');
  m.click(170, 14 + ENTRY_HEIGHT); // the line
  assert.equal(d.view, 'files');
  assert.ok(!m.panelOpen);
  m.click(12, 4);
  m.click(136, 72);
  assert.equal(d.view, 'files');
  assert.equal(m.where, 'desktop', 'clicking away does not also start the game');

  const key = (...codes: string[]) => codes.forEach((c) => assert.ok(m.keyDown(c, false), c));
  key('ArrowUp', 'ArrowRight', 'ArrowRight');
  assert.equal(d.describe(), 'CRT monitor: on');
  key('ArrowRight', 'ArrowDown');
  assert.equal(d.describe(), 'Reset to modern');
  key('ArrowUp', 'ArrowUp');
  assert.equal(d.describe(), 'Reset to 1992');
  key('ArrowRight', 'ArrowDown', 'Enter');
  assert.equal(d.view, 'rainchild');
});

test('the marble logos glint like the title screen, and never during play', () => {
  const { m } = desk();
  const lights = (frames: number) => { const seen: number[] = []; for (let i = 0; i < frames; i++) { m.frame(); seen.push(m.litColour); } return seen; };
  const glint = [10, 11, 12, 13, 14, 15].flatMap((c) => [c, c, c]);
  const settle = lights(800).filter((c) => c);
  assert.ok(settle.length >= 18);
  while (m.litColour) m.frame();
  assert.deepEqual(lights(750).filter((c) => c), glint, 'once every 15 seconds');
  pick(m, 'Desk', 'About Teserae...');
  const before = m.pixels.slice();
  let changed = 0;
  for (let i = 0; i < 60; i++) { m.frame(); if (m.litColour && m.pixels.some((p, j) => p !== before[j])) changed++; }
  assert.equal(changed, 15, 'and in the box, soon after it opens (colour 10 is not in the lettering)');
  m.startGlint();
  assert.deepEqual(lights(30).filter((c) => c), glint);
  m.still = true;
  assert.ok(lights(1600).every((c) => !c), 'with less movement, not by itself');
  m.startGlint();
  assert.deepEqual(lights(1600).filter((c) => c), glint, 'but once when asked');
  m.still = false;

  m.keyDown('Enter', false);
  m.keyDown('Enter', false);
  while (m.where !== 'title') m.frame();
  assert.deepEqual(lights(1500).filter((c) => c).slice(0, 18), glint, 'along with the title screen');
  m.keyDown('Space', false);
  while (m.where !== 'game') m.frame();
  m.startGlint();
  assert.ok(lights(1600).every((c) => !c));
});

test('everything fits: menus on the desktop, and text in its boxes', () => {
  for (const menu of MENUS) { const b = menuBox(menu); assert.ok(b.x + b.w <= 320 && b.y + b.h < 200); }
  const { m } = desk(), seen: string[][] = [RAINCHILD];
  const notice = m.desktop.notice.bind(m.desktop);
  m.desktop.notice = (...lines) => { seen.push(lines); notice(...lines); };
  m.act('1992');
  m.act('modern');
  assert.equal(seen.length, 3);
  for (const line of seen.flat()) assert.ok(line.length <= DIALOG_COLUMNS, line);
});

test('the About Rainchild box shows the version, clear of the OK button', () => {
  const shown = (version: string) => { const { m } = desk(); m.desktop.version = version; m.desktop.view = 'rainchild'; m.frame(); return m.pixels.slice(); };
  const none = shown(''), long = shown('10.10.10-rc');
  const changed = [...none.keys()].filter((i) => none[i] !== long[i]).map((i) => i % 320);
  assert.ok(changed.length > 100);
  assert.ok(Math.max(...changed) < 135, 'the button starts at 135');
});

test('the About box shows the saved high score, and says so when there is none', () => {
  const store = new Store(), m = newMachine(new Memory(store));
  const shown = () => { m.frame(); return m.desktop.highScore; };
  m.click(20, 5);
  m.click(20, 14);
  assert.equal(m.desktop.view, 'about');
  assert.equal(shown(), 0);
  const none = m.pixels.slice();
  m.memory.offerScore(4321);
  assert.equal(shown(), 4321);
  assert.notDeepEqual(m.pixels, none);
  m.memory.toggle('saveHighScore');
  assert.equal(shown(), undefined);
  m.click(160, 170);
  assert.equal(m.desktop.view, 'files', 'OK closes it');
});

test('the links for keyboards and screen readers are the same ones as in the About boxes', () => {
  const page = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
  const links = [...page.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(links.sort(), Object.values(LINKS).sort());
});
