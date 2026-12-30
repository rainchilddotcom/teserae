import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Script, createContext } from 'node:vm';
import { inflateSync } from 'node:zlib';
import { KEY } from '../src/core/game.ts';
import { Clock } from '../src/shell/clock.ts';
import { wrap } from '../src/shell/desktop.ts';
import { Keyboard, keyName } from '../src/shell/keys.ts';
import { Machine } from '../src/shell/machine.ts';
import { Memory } from '../src/shell/settings.ts';
import { BLACK, WHITE } from '../src/shell/paint.ts';
import { loadAssets } from '../tools/assets.mts';
import { buildPage } from '../tools/build.mts';
import { iconPng, installFiles, installable, webCopy } from '../tools/install.mts';

const README = readFileSync(new URL('../original/Read_me.txt', import.meta.url), 'latin1');
const assets = loadAssets();
/** The usual settings, but the ST's fixed order of pieces, so that games can be compared. */
function fixed() {
  const memory = new Memory();
  memory.settings.trueRandom = false;
  return memory;
}
const machine = () => new Machine(assets, README, () => 1, fixed());
const run = (m: Machine, n: number) => { for (let i = 0; i < n; i++) m.frame(); };
const isBlack = (m: Machine) => m.pixels.every((p) => p === BLACK);
function booted() {
  const m = machine();
  m.click(136, 72);
  run(m, 60);
  assert.equal(m.where, 'title');
  return m;
}
const tap = (m: Machine, code: string) => { m.keyDown(code, false); m.frame(); m.keyUp(code); m.frame(); };

test('clicking TESERAE.PRG boots to the title, through a black screen', () => {
  const m = machine();
  assert.equal(m.where, 'desktop');
  m.click(136, 72);
  assert.equal(m.where, 'booting');
  assert.equal(m.lines, 200);
  run(m, 5);
  assert.ok(!isBlack(m));
  run(m, 30);
  assert.ok(isBlack(m));
  run(m, 25);
  assert.equal(m.where, 'title');
  assert.equal(m.lines, 240, 'the program opens the lower border');
  assert.ok(!isBlack(m));
});

test('the desktop: missing the icon does nothing, Enter boots, and the readme opens and closes', () => {
  const m = machine();
  m.click(300, 200);
  assert.equal(m.where, 'desktop');
  m.click(244, 72);
  assert.equal(m.desktop.view, 'reader');
  m.keyDown('PageDown', false);
  assert.ok(m.desktop.scroll > 0);
  m.keyDown('Enter', false);
  assert.equal(m.desktop.view, 'files');
  m.keyDown('ArrowLeft', false);
  m.keyDown('Enter', false);
  assert.equal(m.where, 'booting');
});

test('Space starts a game after half a second of black, and Help returns to the desktop', () => {
  const m = booted();
  m.keyDown('Space', false);
  m.frame();
  assert.equal(m.where, 'game');
  let black = 0;
  while (isBlack(m)) { black++; m.frame(); }
  assert.equal(black, 25);
  m.keyUp('Space');
  run(m, 10);
  tap(m, 'Backspace');
  assert.equal(m.where, 'desktop');
  assert.equal(m.lines, 200);
  assert.ok(!isBlack(m));
  m.keyDown('Enter', false);
  run(m, 60);
  assert.equal(m.where, 'title');
});

test('keys: the game sees the last byte sent, and the browser\'s own repeat is ignored', () => {
  const k = new Keyboard();
  k.down('ArrowLeft');
  assert.equal(k.last, KEY.left);
  k.down('Space');
  k.up('Space');
  assert.equal(k.last, KEY.space | 0x80, 'releasing one key hides another still held');
  k.down('KeyQ');
  assert.equal(k.last, KEY.space | 0x80);

  const m = booted();
  m.keyDown('ArrowLeft', false);
  m.keyDown('Space', false);
  m.keyDown('ArrowLeft', true);
  assert.equal(m.keyboard.last, KEY.space);
  assert.equal(m.keyDown('KeyQ', false), false, 'keys we do not use are left to the browser');
});

test('the clock gives 50 frames a second at any refresh rate, and forgets long pauses', () => {
  for (const hz of [30, 50, 59.94, 60, 75, 120, 144, 240]) {
    const c = new Clock();
    let n = 0;
    for (let i = 0; i <= hz * 20; i++) n += c.frames((i * 1000) / hz);
    assert.ok(Math.abs(n - 1000) <= 1, `${hz} Hz gave ${n}`);
  }
  const c = new Clock();
  c.frames(0);
  assert.ok(c.frames(60_000) <= 5);
  assert.equal(c.frames(60_020), 1);
});

test('the desktop keeps to 200 lines, with white border below, whatever is open', () => {
  const m = machine();
  const border = () => m.pixels.subarray(200 * 320).every((p) => p === WHITE);
  m.desktop.move(160, 235);
  assert.equal(m.desktop.pointer.y, 199, 'the pointer stops at the edge');
  for (const view of ['files', 'menu', 'reader', 'about', 'rainchild', 'notice'] as const) { m.desktop.view = view; m.frame(); assert.ok(border(), view); }
  m.togglePanel();
  m.frame();
  assert.ok(border(), 'panel');
  m.togglePanel();
  m.act('boot');
  m.frame();
  assert.ok(border(), 'booting');
});

test('the readme fits its window with no words lost', () => {
  const lines = wrap(README, 35);
  assert.ok(lines.every((l) => l.length <= 35), lines.find((l) => l.length > 35));
  const words = (s: string) => s.split(/\s+/).filter(Boolean).join(' ');
  assert.equal(words(lines.join('\n')), words(README));
});

test('the built page is one self-contained file, and its game plays exactly like the source', () => {
  const page = buildPage();
  assert.doesNotMatch(page, /<(img|iframe)|<link(?![^>]+href="data:)|<script[^>]+src=|https?:\/\/(?!www\.w3\.org\/2000\/svg|www\.rainchild\.com['"]|github\.com\/rainchilddotcom\/teserae(\/issues)?['"]|sndh\.atari\.org\/\?ID=2180"|www\.stformat\.com\/stf38\/|www\.atarimania\.com\/(mags\/pdf|games)\/)/);
  const code = page.split('<script type="module">')[1].split('</script>')[0];
  // Run everything but main.ts, which needs a browser.
  const library = code.slice(0, code.lastIndexOf('const module0 = '));
  const name = library.match(/const (module\d+) = \(\(\) => \{(?:(?!\n\}\)\(\);)[\s\S])*class Machine/)![1];
  const box = createContext({ Uint8Array, Uint16Array, Int16Array, Uint32Array });
  const Built = new Script(`${library}\n${name}.Machine`).runInContext(box) as typeof Machine;
  const ours = machine(), theirs = new Built(assets, README, () => 1, fixed());
  const script = ['Enter', '', 'Space', 'ArrowLeft', 'Space', 'ArrowDown', 'KeyP', 'KeyP', 'ArrowRight', 'Backspace'];
  for (const key of script) for (const m of [ours, theirs]) {
    if (key) m.keyDown(key, false);
    run(m, 70);
    if (key) m.keyUp(key);
    run(m, 70);
    if (m === theirs) assert.deepEqual(Buffer.from(theirs.pixels.buffer).equals(Buffer.from(ours.pixels.buffer)), true, `after ${key}`);
  }
});

test('the readme scroll bar: drag, page, and hold the arrows', () => {
  const m = machine(), d = m.desktop, x = 306, last = d.lines.length - 20, bottom = 185;
  const drag = (from: number, to: number) => { m.press(x, from); d.move(x, to); d.release(); m.click(x, to); };
  d.open('readme');

  drag(d.thumb.y + 4, 400); // well off the bottom of the screen
  assert.equal(d.scroll, last);
  assert.equal(d.view, 'reader', 'letting go outside the window does not close it');
  assert.equal(d.thumb.y + d.thumb.h, bottom, 'the thumb reaches the end of the track');
  drag(d.thumb.y + 4, -50);
  assert.equal(d.scroll, 0);

  const grabbed = d.thumb.y + 10;
  m.press(x, grabbed);
  d.move(x, grabbed);
  assert.equal(d.scroll, 0, 'the thumb does not jump when picked up');
  for (let y = grabbed, seen = 0; y < grabbed + 60; y++) { d.move(x, y); assert.ok(d.scroll >= seen); seen = d.scroll; }
  const kept = d.scroll;
  d.release();
  d.move(x, 30);
  assert.equal(d.scroll, kept, 'moving after letting go does nothing');
  m.click(x, 30);

  d.scroll = 0;
  m.press(x, bottom - 2);
  d.release(); m.click(x, bottom - 2);
  assert.equal(d.scroll, 19, 'below the thumb: down a page');
  m.press(x, 38);
  d.release(); m.click(x, 38);
  assert.equal(d.scroll, 0, 'above it: up a page');

  m.press(x, bottom + 5);
  assert.equal(d.scroll, 1);
  run(m, 14);
  assert.equal(d.scroll, 1);
  run(m, 10);
  assert.ok(d.scroll > 3, 'holding an arrow repeats');
  d.release();
  const stopped = d.scroll;
  run(m, 30);
  assert.equal(d.scroll, stopped);
  m.click(x, bottom + 5);
  m.click(14, 19);
  assert.equal(d.view, 'files', 'the close box still works');
});

test('only the web copy can be put on a home screen', () => {
  assert.doesNotMatch(buildPage(), /rel="manifest"|apple-touch-icon|og:/);
  const page = installable(buildPage()), manifest = JSON.parse(String(installFiles['manifest.json']));
  const linked = [...page.matchAll(/<link rel="(?:manifest|apple-touch-icon)"[^>]* href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(linked, ['manifest.json', 'icon-180.png']);
  for (const { src, sizes } of [...manifest.icons, { src: 'icon-180.png', sizes: '180x180' }]) {
    const png = Buffer.from(installFiles[src] as Uint8Array), size = png.readUInt32BE(16);
    assert.equal(png.toString('latin1', 1, 4), 'PNG');
    assert.equal(`${size}x${size}`, sizes);
    const rows = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
    assert.equal(rows.length, size * (size + 1));
    assert.equal(rows[(size >> 1) * (size + 1) + 1 + (size >> 1)], 255, 'the stem of the T crosses the middle');
    assert.equal(rows[1], 0);
  }
  // Android may keep only the middle circle, 80% across.
  const round = iconPng(512, 22);
  const rows = inflateSync(Buffer.from(round).subarray(41, 41 + Buffer.from(round).readUInt32BE(33)));
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) if (rows[y * 513 + 1 + x]) assert.ok(Math.hypot(x - 255.5, y - 255.5) < 512 * 0.4);
});

test('a shared link has a title, a description and a picture', () => {
  const page = installable(buildPage()), tag = (name: string) => page.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]+)">`))?.[1];
  assert.match(page, /<meta name="description" content="[^"]{50,160}">/);
  assert.ok(tag('og:title') && tag('og:description'));
  assert.equal(tag('twitter:card'), 'summary_large_image');
  assert.equal(tag('og:image'), `${tag('og:url')}preview.png`);
  const png = Buffer.from(installFiles['preview.png'] as Uint8Array);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)].map(String), [tag('og:image:width'), tag('og:image:height')]);
  const rows = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
  assert.ok(rows.filter((v) => v > 100).length > rows.length / 4, 'the title screen is showing');
});

test('offline: the web copy keeps every file or none, updates itself, and leaves other pages alone', async () => {
  let scope = 'https://example.com/teserae/';
  type Kept = Map<string, Response>;
  const store = new Map<string, Kept>([['someone-else', new Map()]]);
  const caches = {
    open: async (name: string) => { if (!store.has(name)) store.set(name, new Map()); const kept = store.get(name)!; return { put: async (url: string, r: Response) => { kept.set(url, r); }, match: async (url: string) => kept.get(url)?.clone() }; },
    keys: async () => [...store.keys()], delete: async (name: string) => store.delete(name),
  };
  let server: Record<string, string | Uint8Array> | undefined;
  const fetch = async (what: string | { url: string }) => {
    if (!server) throw new TypeError('offline');
    const name = (typeof what === 'string' ? what : what.url).slice(scope.length) || 'index.html';
    return Object.hasOwn(server, name) ? new Response(server[name] as BodyInit) : new Response('', { status: 404 });
  };
  /** The browser's side of it: start a helper, and send it things. */
  const start = (code: string) => {
    const heard: Record<string, (e: object) => void> = {};
    const self = { registration: { scope }, skipWaiting: async () => {}, clients: { claim: async () => {} }, addEventListener: (type: string, f: (e: object) => void) => { heard[type] = f; } };
    new Script(code).runInContext(createContext({ self, caches, fetch, crypto, URL, Uint8Array }));
    const wait = (type: string) => { let done: Promise<void> | undefined; heard[type]({ waitUntil: (p: Promise<void>) => { done = p; } }); return done!; };
    const get = async (url: string, method = 'GET') => { let answer: Promise<Response> | undefined; heard.fetch({ request: { url, method }, respondWith: (p: Promise<Response>) => { answer = p; } }); return answer && (await answer).text(); };
    return { wait, get };
  };
  const one = webCopy(buildPage()), two = webCopy(buildPage().replace('Read the story behind it', 'Read the story'));
  assert.ok(one['sw.js'] !== two['sw.js'] && webCopy(buildPage())['sw.js'] === one['sw.js'], 'a new helper only when something changed');

  server = one;
  const first = start(String(one['sw.js']));
  await first.wait('install');
  await first.wait('activate');
  server = undefined;
  for (const url of ['', 'index.html', '?from=somewhere', '#tune']) assert.equal(await first.get(scope + url), one['index.html'], url);
  assert.equal(await first.get(`${scope}manifest.json`), one['manifest.json']);
  for (const url of [`${scope}preview.png`, 'https://example.com/', 'https://example.com/other/']) assert.equal(await first.get(url), undefined, 'not ours to answer');
  assert.equal(await first.get(scope, 'POST'), undefined);

  // A release where the server still sends one old file, then all the new ones.
  server = { ...two, 'index.html': one['index.html'] };
  const second = start(String(two['sw.js']));
  await assert.rejects(second.wait('install'), /not the expected file: the page/);
  assert.equal(await first.get(scope), one['index.html'], 'the old version still works');
  server = two;
  await second.wait('install');
  await second.wait('activate');
  server = undefined;
  assert.equal(await second.get(scope), two['index.html']);
  assert.deepEqual([...store.keys()].map((k) => k.replace(/[0-9a-f]{12}$/, '')), ['someone-else', `teserae ${scope} `], 'only the old version is removed');

  // Another copy, in a folder of its own at the same address, leaves this one's files alone.
  const home = scope;
  scope += 'older/';
  server = one;
  const other = start(String(one['sw.js']));
  await other.wait('install');
  await other.wait('activate');
  server = undefined;
  assert.equal(await other.get(scope), one['index.html']);
  scope = home;
  assert.equal(await second.get(scope), two['index.html'], 'still there');

  // Damaged storage must not stop the page while there is a connection.
  server = two;
  caches.open = async () => { throw new Error('damaged'); };
  assert.equal(await second.get(scope), two['index.html']);
});

test('only the web copy has the offline helper', () => {
  assert.doesNotMatch(buildPage() + installable(buildPage()), /serviceWorker/);
  assert.match(String(webCopy(buildPage())['index.html']), /serviceWorker\?\.register\('sw\.js'\)/);
});

test('M and P go by their letters where the keyboard has them, and everything else by position', () => {
  for (const [code, key, name] of [
    ['KeyM', 'm', 'KeyM'], ['KeyM', 'M', 'KeyM'],
    ['Semicolon', 'm', 'KeyM'], ['KeyM', ',', 'Punctuation'], // French
    ['KeyR', 'p', 'KeyP'], ['KeyP', 'l', 'KeyL'], // Dvorak
    ['KeyP', 'з', 'KeyP'], // Russian
    ['ArrowLeft', 'ArrowLeft', 'ArrowLeft'], ['Space', ' ', 'Space'], ['Digit1', '1', 'Digit1'],
  ]) assert.equal(keyName(code, key), name, `${code} ${key}`);
});

test('holding Enter does not open and shut a window again and again', () => {
  const m = machine();
  m.desktop.selected = 'readme';
  m.keyDown('Enter', false);
  for (let i = 0; i < 5; i++) { assert.equal(m.keyDown('Enter', true), true); assert.equal(m.desktop.view, 'reader'); }
  assert.match(m.desktop.describe(), /^READ_ME\.TXT: +The object of the game/, 'and a screen reader hears the text');
  m.keyDown('Enter', false);
  assert.equal(m.desktop.view, 'files');
});
