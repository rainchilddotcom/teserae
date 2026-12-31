// What the tests of the shell share: a machine, storage, and ways to play.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game, KEY } from '../src/core/game.ts';
import { ORIGINAL } from '../src/core/options.ts';
import type { Options } from '../src/core/options.ts';
import { Machine } from '../src/shell/machine.ts';
import { textWidth } from '../src/shell/paint.ts';
import { Memory } from '../src/shell/settings.ts';
import type { Settings } from '../src/shell/settings.ts';
import { loadAssets } from '../tools/assets.mts';

export const README = readFileSync(new URL('../original/Read_me.txt', import.meta.url), 'latin1');
export const assets = loadAssets();

/** Browser storage, for tests. */
export class Store {
  readonly items = new Map<string, string>();
  getItem(k: string) { return this.items.get(k) ?? null; }
  setItem(k: string, v: string) { this.items.set(k, v); }
}
/** A page that has just been opened. */
export const newMachine = (memory = new Memory()) => new Machine(assets, README, () => 1, memory);
/** The usual settings, but the ST's fixed order of pieces, so that games can be compared. */
export function fixedOrder(): Memory {
  const memory = new Memory();
  memory.settings.trueRandom = false;
  return memory;
}

export const run = (m: Machine, frames: number) => { for (let i = 0; i < frames; i++) m.frame(); };
export const press = (m: Machine, code: string) => { m.keyDown(code, false); m.frame(); m.keyUp(code); m.frame(); };

/** On the title screen, with these settings. Unless told otherwise, in the ST's fixed order of pieces. */
export function onTitle(change: Partial<Settings> = {}, store = new Store()) {
  const memory = new Memory(store);
  for (const [id, value] of Object.entries({ trueRandom: false, ...change }) as [keyof Settings, boolean][]) if (memory.settings[id] !== value) memory.toggle(id);
  const m = newMachine(memory);
  m.act('boot');
  run(m, 60);
  assert.equal(m.where, 'title');
  return m;
}
/** The same, with a game started. */
export function playing(change: Partial<Settings> = {}, store = new Store()) {
  const m = onTitle(change, store);
  press(m, 'Space');
  run(m, 30);
  assert.equal(m.where, 'game');
  return m;
}
/** A game on its own, without the machine around it: the original's rules, except for these. */
export function core(options: Partial<Options>, seed = 1) {
  const g = new Game(assets, seed, { ...ORIGINAL, ...options });
  g.frame(KEY.space);
  g.frame(KEY.space | 0x80);
  return g;
}

/** What the Control Panel draws, and where. It is a picture, so there is nothing in the page to look things up in. */
export function drawnPanel(m: Machine) {
  const texts: { t: string; x: number; y: number }[] = [], sprites: { rows: string; x: number; y: number }[] = [], lines: { x: number; y: number; w: number; h: number }[] = [];
  let box = { x: 0, y: 0, w: 0, h: 0 };
  const p = {
    window(b: typeof box) { box = b; }, box() {}, rect(x: number, y: number, w: number, h: number) { lines.push({ x, y, w, h }); },
    sprite(rows: string[], x: number, y: number) { sprites.push({ rows: rows.join(), x, y }); }, text(t: string, x: number, y: number) { texts.push({ t, x, y }); },
  };
  m.panel.draw(p as never, m.memory.settings);
  return { texts, sprites, lines, box };
}
/** Click the middle of some words on the Control Panel, wherever they are. If they are there twice, the first. */
export function clickWords(m: Machine, words: string) {
  const at = drawnPanel(m).texts.find(({ t }) => t === words);
  assert.ok(at, `"${words}" is on the panel`);
  m.click(at.x + (textWidth(words) >> 1), at.y + 4);
}
