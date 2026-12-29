import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Machine } from '../src/shell/machine.ts';
import { BLACK } from '../src/shell/paint.ts';
import { buildArticle } from '../tools/article.mts';
import { loadAssets } from '../tools/assets.mts';

const README = readFileSync(new URL('../original/Read_me.txt', import.meta.url), 'latin1');
const assets = loadAssets();
const run = (m: Machine, n: number) => { for (let i = 0; i < n; i++) m.frame(); };
const press = (m: Machine, code: string) => { m.keyDown(code, false); m.frame(); m.keyUp(code); m.frame(); };
const picture = (m: Machine) => Buffer.from(m.pixels.buffer).toString('latin1');
function playing(frames = 0) {
  const m = new Machine(assets, README, () => 1);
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
  assert.equal(m.desktop.view, 'readme', 'it leaves an open window alone');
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

test('"Older posts" ends the game, keeps a high score, and the next game starts cleanly', () => {
  const m = playing();
  m.game!.score = 1234;
  press(m, 'KeyP');
  m.leaveArticle();
  assert.equal(m.where, 'game', 'only from the article');
  m.keyDown('Escape', false);
  m.leaveArticle();
  assert.ok(!m.boss);
  assert.equal(m.where, 'title');
  assert.equal(m.game!.highScore, 1234);
  run(m, 1);
  assert.ok(m.pixels.every((p) => p === BLACK));
  run(m, 40);
  press(m, 'Space');
  run(m, 40);
  assert.equal(m.where, 'game');
  assert.ok(!m.game!.paused);
  assert.equal(m.game!.score, 0);

  const d = new Machine(assets, README, () => 1);
  d.keyDown('Escape', false);
  d.leaveArticle();
  assert.equal(d.where, 'desktop', 'with no game to leave, it just goes back');
});

test('the article: listings filled in, tags balanced, links that lead somewhere', () => {
  const page = buildArticle();
  assert.equal(page.match(/<figure>/g)!.length, 12);
  assert.match(page, /lea +lev\+2\(pc\),a0/, "with the original's own names");
  for (const tag of ['figure', 'pre', 'code', 'div', 'i', 'p', 'h2', 'main', 'table']) {
    assert.equal(page.match(new RegExp(`<${tag}[ >]`, 'g'))!.length, page.match(new RegExp(`</${tag}>`, 'g'))!.length, tag);
  }
  for (const [, id] of page.matchAll(/href="#(\w+)"/g)) assert.ok(page.includes(`id="${id}"`), id);
});
