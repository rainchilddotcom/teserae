import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import type { Machine } from '../src/shell/machine.ts';
import { buildArticle } from '../tools/article.mts';
import { readWork } from '../tools/tokens.mts';
import { newMachine, onTitle, playing, press, run } from './helpers.ts';

const picture = (m: Machine) => Buffer.from(m.pixels.buffer).toString('latin1');

test('Escape freezes everything, and the game is paused on the way back, then carries on from the same moment', () => {
  const m = playing(), same = playing();
  for (const each of [m, same]) run(each, 100);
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
  assert.equal(m.note, 'paused', 'time to get ready');
  const { x, y, counter } = m.game!;
  run(m, 100);
  assert.deepEqual([m.game!.x, m.game!.y, m.game!.counter], [x, y, counter]);

  // The pause is the game's own, so afterwards it matches one that was paused in the ordinary way.
  same.lookAway();
  run(same, 100);
  for (const each of [m, same]) press(each, 'KeyP');
  assert.equal(m.stage, 'play');
  for (let i = 0; i < 300; i++) { run(m, 1); run(same, 1); assert.equal(picture(m), picture(same)); }
});

test('Escape works everywhere, a held Escape counts once, and held keys are forgotten', () => {
  const m = newMachine();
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

test('only a game in play is paused: not the title, a finished game or the Control Panel', () => {
  const there = (m: Machine) => { m.toggleBoss(); m.toggleBoss(); return m.stage; };
  assert.equal(there(onTitle()), 'title');
  const m = playing();
  m.keyDown('F1', false);
  assert.equal(there(m), 'panel');
  m.keyDown('F1', false);
  assert.equal(m.stage, 'play', 'closing the Control Panel carries straight on');
  m.game!.dead = true;
  assert.equal(there(m), 'over');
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
  assert.doesNotMatch(page, /desktop|boss/i, 'nothing in it gives the game away');
  const m = playing();
  run(m, 100);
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
  for (const tag of ['figure', 'pre', 'code', 'div', 'i', 'p', 'h2', 'main', 'table', 'svg']) {
    assert.equal(page.match(new RegExp(`<${tag}[ >]`, 'g'))!.length, page.match(new RegExp(`</${tag}>`, 'g'))!.length, tag);
  }
  // Every step of a tour has lines to point at, and every line a step.
  for (const [, box] of page.matchAll(/<div class="explained">([\s\S]*?)<button type="button" class="done">/g)) {
    const steps = box.match(/<p class="step"/g)!.length, used = new Set([...box.matchAll(/data-step="(\d+)"/g)].map((m) => Number(m[1])));
    assert.deepEqual([...used].sort((a, b) => a - b), [...Array(steps).keys()]);
  }
  assert.equal(page.match(/<div class="tour"/g)!.length, 6);
  for (const [, id] of page.matchAll(/href="#(\w+)"/g)) assert.ok(page.includes(`id="${id}"`), id);
});

test('quotes and dashes are the plain ones from the keyboard', () => {
  const root = new URL('../', import.meta.url), names = ['README.md', 'RELEASING.md', 'SPEC.md', 'REIMPLEMENTATION_SPEC.md'];
  for (const name of readdirSync(new URL('src', root), { recursive: true }).map(String)) if (/\.(ts|js|json|html|css|svg)$/.test(name)) names.push(`src/${name}`);
  assert.ok(names.length > 20);
  // Curly quotes, the long dashes, the minus sign and the ellipsis.
  for (const name of names) assert.doesNotMatch(readFileSync(new URL(name.replaceAll('\\', '/'), root), 'utf8'), /[\u2018-\u201f\u2010-\u2015\u2212\u2026\u00a0]/, name);
});

test('the chart of tokens has a bar and a note for every piece of work, in order', () => {
  const page = buildArticle(), work = readWork();
  const bars = [...page.matchAll(/class="bar" style="width:([\d.]+)%"/g)].map((m) => Number(m[1]));
  assert.equal(bars.length, work.length);
  assert.equal(Math.max(...bars), 100);
  work.forEach((w, i) => {
    assert.ok(w.written > 0 && w.read > 0 && w.title, w.title);
    if (w.sessions) for (const what of ['written', 'read'] as const) assert.equal(w.sessions.reduce((n, s) => n + s[what], 0), w[what], `the sessions of ${w.title} do not add up`);
    if (i) assert.ok(Date.parse(w.date) > Date.parse(work[i - 1].date), `${w.title} is out of order`);
    assert.ok(page.includes(`aria-describedby="spent${i}"`) && page.includes(`id="spent${i}"`));
  });
});

test('the article offers the original files, byte for byte', () => {
  const page = buildArticle();
  for (const [shown, name] of [['TESERAE.PRG', 'teserae.prg'], ['READ_ME.TXT', 'Read_me.txt']]) {
    const data = page.match(new RegExp(`base64,([^"]+)" download="${shown}"`))![1];
    assert.ok(Buffer.from(data, 'base64').equals(readFileSync(new URL(`../original/${name}`, import.meta.url))), name);
  }
});
