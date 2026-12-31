// Opens the finished web copy in a real browser. The other tests leave out main.ts, which needs one.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { buildPage } from '../tools/build.mts';
import { webCopy } from '../tools/install.mts';
import { CHOICES } from '../src/shell/settings.ts';
import { BROWSER, Browser, until } from './browser.ts';

const TYPES: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json', png: 'image/png' };

// Without a browser it is skipped, but never on GitHub, where a release depends on it.
test('the page opens in a browser, its links work from the keyboard, and the game starts', { skip: !BROWSER && !process.env.CI && 'no Chrome or Edge found' }, async (t) => {
  assert.ok(BROWSER, 'no Chrome or Edge found');
  const files = webCopy(buildPage());
  const server = createServer((req, res) => {
    const name = req.url === '/' ? 'index.html' : req.url!.slice(1);
    if (!Object.hasOwn(files, name)) { res.writeHead(name === 'favicon.ico' ? 204 : 404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[name.split('.').pop()!] }).end(files[name]);
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  t.after(() => { server.close(); server.closeAllConnections(); });
  const browser = await Browser.start();
  t.after(() => browser.close());
  const reach = (where: string) => until(`the ${where}`, async () => {
    assert.deepEqual(browser.errors, []);
    return await browser.ask('document.body.dataset.where') === where;
  });

  await browser.open(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
  await reach('desktop');
  assert.match(await browser.ask(`document.querySelector('.warning').innerText`), /epilepsy/);
  assert.ok(await browser.ask(`document.querySelector('.warning').checkVisibility()`), 'the warning shows before anything flashes');

  await browser.ask(`followed = 0; for (const a of document.querySelectorAll('#controls a')) a.addEventListener('click', (e) => { e.preventDefault(); followed++; })`);
  const links = await browser.ask(`document.querySelectorAll('#controls a').length`);
  assert.ok(links > 0);
  for (let i = 0; i < links; i++) {
    await browser.ask(`document.querySelectorAll('#controls a')[${i}].focus()`);
    await browser.press('Enter');
  }
  assert.equal(await browser.ask('followed'), links, 'Enter follows a link instead of starting the game');
  assert.equal(await browser.ask('document.body.dataset.where'), 'desktop');

  await browser.ask('document.activeElement.blur()');
  await browser.press('Enter');
  await reach('title');
  await new Promise((done) => setTimeout(done, 500)); // the black between scenes
  await browser.press('Space');
  await reach('game');

  const visible = (id: string) => browser.ask(`document.getElementById('${id}').checkVisibility()`);
  await browser.press('Escape');
  assert.deepEqual([await visible('article'), await visible('game')], [true, false]);
  await browser.press('Escape');
  await until('the note that says the game is paused', () => visible('paused'));
  assert.equal(await visible('article'), false);
  assert.deepEqual(browser.errors, []);
});

test('the touch pad: the big button says and draws what it does, and its arrow points the way pieces turn', { skip: !BROWSER && !process.env.CI && 'no Chrome or Edge found' }, async (t) => {
  assert.ok(BROWSER, 'no Chrome or Edge found');
  const folder = mkdtempSync(join(tmpdir(), 'teserae-page-')), file = join(folder, 'teserae.html');
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  writeFileSync(file, buildPage());
  const browser = await Browser.start();
  t.after(() => browser.close());
  await browser.open(pathToFileURL(file).href);
  await until('the desktop', () => browser.ask(`document.body.dataset.where === 'desktop'`));
  await browser.ask('navigator.vibrate = undefined'); // Chrome refuses to buzz for taps that are not real
  // A finger brings the pad out, and in the Control Panel its buttons choose and change.
  await browser.ask(`document.body.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true })); document.getElementById('options').click()`);
  await until('the pad', () => browser.ask(`document.getElementById('turn').checkVisibility()`));
  const tap = (key: string) => browser.ask(`document.querySelector('#pad [data-key=${key}]').click()`);
  /** Wait for these words on the big button, with this drawing: which one, and whether it is mirrored. */
  const shows = (words: string, icon: string, mirrored = false) => until(`${words}, ${icon}, ${mirrored}`, () => browser.ask(`(() => {
    const [icon] = document.querySelectorAll('#turn svg').values().filter((s) => s.checkVisibility());
    return document.querySelector('#turn span').textContent === '${words}' && icon.dataset.icon === '${icon}' && (getComputedStyle(icon).transform === 'matrix(-1, 0, 0, 1, 0, 0)') === ${mirrored};
  })()`));
  const settings = () => browser.ask(`document.querySelector('#pad [data-tap=F1]').click()`);
  await shows('Change', 'change');
  for (let i = CHOICES.findIndex((c) => c.id === 'clockwise'); i > 0; i--) await tap('ArrowRight');
  await settings();
  await browser.ask(`document.getElementById('run').click()`);
  await shows('Play', 'play');
  await new Promise((done) => setTimeout(done, 500)); // the black between scenes
  await tap('Space');
  await shows('Rotate', 'rotate');
  await settings();
  await shows('Change', 'change');
  await tap('Space');
  await shows('Change', 'change');
  await settings();
  await shows('Rotate', 'rotate', true); // as in a mirror
  assert.deepEqual(browser.errors, []);
});
