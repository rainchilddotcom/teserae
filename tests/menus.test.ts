import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DIALOG_COLUMNS, RAINCHILD, scrollerText, wrap } from '../src/shell/desktop.ts';
import { Machine } from '../src/shell/machine.ts';
import { ENTRY_HEIGHT, LINKS, MENUS, menuBox } from '../src/shell/menus.ts';
import type { Settings } from '../src/shell/settings.ts';
import { CHOICES, Memory, as1992, defaults } from '../src/shell/settings.ts';
import { loadAssets } from '../tools/assets.mts';

const README = readFileSync(new URL('../original/Read_me.txt', import.meta.url), 'latin1');
const assets = loadAssets();
function desk() {
  const items = new Map<string, string>();
  const store = { getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => { items.set(k, v); } };
  const visit = () => new Machine(assets, README, () => 1, new Memory(store));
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
  m.click(160, 170);
  pick(m, 'Desk', 'About Rainchild...');
  assert.equal(m.desktop.view, 'rainchild');
  for (const [y, link] of [[139, LINKS.site], [151, LINKS.source]] as const) {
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
  m.click(150, 21 + CHOICES.findIndex((c) => c.id === 'crt') * 10);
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
