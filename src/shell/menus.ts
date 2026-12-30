// The desktop's four menus. This file says what is in them; desktop.ts shows them.

import { textWidth } from './paint.ts';

/** Pages that open in a new tab. The game itself never goes online. */
export const LINKS = {
  site: 'https://www.rainchild.com',
  source: 'https://github.com/rainchilddotcom/teserae',
  atarimania: 'https://www.atarimania.com/games/atari-st-games-teserae-31175',
};

/** What the desktop can ask for. The machine carries them out. */
export type Action = 'boot' | 'panel' | 'blog' | 'hidden' | 'crt' | 'modern' | '1992' | keyof typeof LINKS | undefined;
/** Handled by the desktop itself. */
export type AboutBox = 'about' | 'rainchild';

interface Entry { label: string; does?: Action | AboutBox }
interface Menu { title: string; x: number; entries: Entry[] }

/** An entry that does nothing is a dividing line. */
const LINE: Entry = { label: '' };
export const MENUS: Menu[] = [
  { title: 'Desk', x: 8, entries: [{ label: 'About Teserae...', does: 'about' }, { label: 'About Rainchild...', does: 'rainchild' }] },
  { title: 'File', x: 56, entries: [{ label: 'Show hidden files', does: 'hidden' }] },
  { title: 'View', x: 104, entries: [{ label: 'CRT monitor', does: 'crt' }, { label: 'View Blog', does: 'blog' }] },
  { title: 'Options', x: 152, entries: [
    { label: 'Control Panel...', does: 'panel' }, LINE, { label: 'Reset to modern', does: 'modern' }, { label: 'Reset to 1992', does: '1992' },
  ] },
];

export const ENTRY_HEIGHT = 11;
export function menuBox(m: Menu) {
  const longest = Math.max(...m.entries.map((e) => textWidth(e.label)));
  return { x: m.x - 4, y: 10, w: longest + 24, h: m.entries.length * ENTRY_HEIGHT + 3 };
}
/** Which menu title is at this point of the menu bar, if any. */
export const titleAt = (x: number, y: number) => (y < 11 ? MENUS.findIndex((m) => x >= m.x - 4 && x < m.x + textWidth(m.title) + 4) : -1);
/** Which entry of a menu is at this point, or -1. */
export function entryAt(m: Menu, x: number, y: number): number {
  const b = menuBox(m), i = Math.floor((y - b.y - 1) / ENTRY_HEIGHT);
  return x >= b.x && x < b.x + b.w && m.entries[i]?.does ? i : -1;
}
/** The next entry up or down that does something, going round at the ends. */
export function step(m: Menu, from: number, by: 1 | -1): number {
  const n = m.entries.length;
  let i = from < 0 && by < 0 ? 0 : from;
  do i = (i + by + n) % n; while (!m.entries[i].does);
  return i;
}
