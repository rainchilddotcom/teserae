import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Machine } from '../src/shell/machine.ts';
import { Memory } from '../src/shell/settings.ts';
import { buildArticle } from '../tools/article.mts';
import { loadAssets } from '../tools/assets.mts';

const README = readFileSync(new URL('../original/Read_me.txt', import.meta.url), 'latin1');
const assets = loadAssets();
const run = (m: Machine, n: number) => { for (let i = 0; i < n; i++) m.frame(); };
const press = (m: Machine, code: string) => { m.keyDown(code, false); m.frame(); m.keyUp(code); m.frame(); };
const picture = (m: Machine) => Buffer.from(m.pixels.buffer).toString('latin1');
function playing(frames = 0) {
  const items = new Map<string, string>();
  const store = { getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => { items.set(k, v); } };
  const memory = new Memory(store);
  memory.settings.trueRandom = false; // the ST's fixed order, so that games can be compared
  const m = new Machine(assets, README, () => 1, memory);
  m.keyDown('Enter', false);
  run(m, 60);
  press(m, 'Space');
  run(m, 40 + frames);
  assert.equal(m.where, 'game');
  return m;
}

test('Escape freezes everything, and Escape again carries on exactly as if nothing had happened', () => {
  const m = playing(100), same = playing(100);
  const before = picture(m);
  m.keyDown('Escape', false);
  assert.ok(m.boss);
  for (const key of ['ArrowLeft', 'Space', 'KeyP', 'Backspace', 'ArrowDown']) {
    assert.equal(m.keyDown(key, false), false, 'the page keeps its keys');
    m.keyUp(key);
  }
  run(m, 500);
  assert.equal(picture(m), before);
  m.keyDown('Escape', false);
  assert.ok(!m.boss);
  same.keyboard.clear();
  for (let i = 0; i < 300; i++) { run(m, 1); run(same, 1); assert.equal(picture(m), picture(same)); }
});

test('Escape works everywhere, a held Escape counts once, and held keys are forgotten', () => {
  const m = new Machine(assets, README, () => 1);
  const there = () => { m.keyDown('Escape', false); m.keyDown('Escape', true); assert.ok(m.boss); run(m, 5); m.keyDown('Escape', false); assert.ok(!m.boss); };
  there();
  m.desktop.open('readme');
  there();
  assert.equal(m.desktop.view, 'reader', 'it leaves an open window alone');
  m.keyDown('Enter', false);
  m.desktop.open('game');
  m.keyDown('Enter', false);
  there(); // while booting
  assert.equal(m.where, 'booting');
  run(m, 60);
  there();
  assert.equal(m.where, 'title');
  press(m, 'Space');
  there(); // on the black screen between the two
  run(m, 40);
  m.keyDown('ArrowLeft', false);
  there();
  assert.equal(m.keyboard.last, 0);
});

test('a game paused with P is still paused afterwards', () => {
  const m = playing();
  press(m, 'KeyP');
  m.keyDown('Escape', false);
  m.keyDown('Escape', false);
  assert.ok(m.game!.paused);
});

test('the article is always left exactly where it was opened, whichever way', () => {
  const page = buildArticle();
  assert.equal(page.match(/<a href="#" class="back">Back to previous page</g)!.length, 2, 'at the top and the bottom');
  assert.doesNotMatch(page, /desktop/i, 'nothing in it gives the game away');
  const m = playing(100);
  m.game!.score = 1234;
  const { level, x, y } = m.game!;
  m.keyDown('Escape', false);
  m.toggleBoss(); // the link
  assert.equal(m.where, 'game');
  assert.deepEqual([m.game!.score, m.game!.level, m.game!.x, m.game!.y], [1234, level, x, y]);
});

test('the article: listings filled in, tags balanced, links that lead somewhere', () => {
  const page = buildArticle();
  assert.equal(page.match(/<figure>/g)!.length, 12);
  assert.match(page, /lea +lev\+2\(pc\),a0/, "with the original's own names");
  for (const tag of ['figure', 'pre', 'code', 'div', 'i', 'p', 'h2', 'main', 'table']) {
    assert.equal(page.match(new RegExp(`<${tag}[ >]`, 'g'))!.length, page.match(new RegExp(`</${tag}>`, 'g'))!.length, tag);
  }
  // Every step of a tour has lines to point at, and every line a step.
  for (const [, box] of page.matchAll(/<div class="explained">([\s\S]*?)<button type="button" class="done">/g)) {
    const steps = box.match(/<p class="step"/g)!.length, used = new Set([...box.matchAll(/data-step="(\d+)"/g)].map((m) => Number(m[1])));
    assert.deepEqual([...used].sort((a, b) => a - b), [...Array(steps).keys()]);
  }
  assert.equal(page.match(/<details class="plain">/g)!.length, 6);
  for (const [, id] of page.matchAll(/href="#(\w+)"/g)) assert.ok(page.includes(`id="${id}"`), id);
});

test('the article offers the original files, byte for byte', () => {
  const page = buildArticle();
  for (const [shown, name] of [['TESERAE.PRG', 'teserae.prg'], ['READ_ME.TXT', 'Read_me.txt']]) {
    const data = page.match(new RegExp(`base64,([^"]+)" download="${shown}"`))![1];
    assert.ok(Buffer.from(data, 'base64').equals(readFileSync(new URL(`../original/${name}`, import.meta.url))), name);
  }
});
