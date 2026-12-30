import type { Assets } from '../core/assets.ts';
import { HEIGHT, WIDTH } from '../video/picture.ts';
import { GLOW_HEIGHT, GLOW_WIDTH, SIDE, TOP, TUBE_HEIGHT, TUBE_WIDTH, brighten, glowOf, surround, tubePattern } from '../video/monitor.ts';
import { Clock } from './clock.ts';
import { LIGHTS, marble } from './logos.ts';
import { Machine } from './machine.ts';
import { Memory } from './settings.ts';
import { Speaker } from './speaker.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

// The build stores each array as its kind and its bytes in base 64.
const KINDS = { u8: Uint8Array, u16: Uint16Array, i16: Int16Array };
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
async function gunzip(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
function unpack() {
  const data = JSON.parse($('data').textContent!) as {
    readme: string; assets: Record<string, [keyof typeof KINDS, string]>; tune: { gzip: string; loopTo: number };
  };
  const assets = Object.fromEntries(Object.entries(data.assets).map(([name, [kind, text]]) => {
    return [name, new KINDS[kind](fromBase64(text).buffer)];
  }));
  return { assets: assets as unknown as Assets, readme: data.readme, tune: data.tune };
}

/** Like the ST's Random(), seeded from a counter running at 200 Hz. */
function seed(): number {
  const ticks = Math.floor(Date.now() / 5) >>> 0;
  return ((ticks << 16) + ticks) >>> 0;
}

const { assets, readme, tune } = unpack();
/** The page's heading, for each step of its glint. */
const headings = new Map(LIGHTS.map((lit) => {
  const { pixels, w, h } = marble(assets, lit);
  return [lit, new ImageData(new Uint8ClampedArray(pixels.buffer), w, h)];
}));
const heading = $<HTMLCanvasElement>('logo'), headed = heading.getContext('2d')!;
let light = -1;
/** Some browsers forbid even asking for storage. */
function storage(): Storage | undefined {
  try { return localStorage; } catch { return undefined; }
}
const machine = new Machine(assets, readme, seed, new Memory(storage()));
const speaker = new Speaker(gunzip(fromBase64(tune.gzip)), tune.loopTo);
const canvas = $<HTMLCanvasElement>('screen'), mask = $<HTMLCanvasElement>('mask'), glow = $<HTMLCanvasElement>('glow'), monitor = $('monitor');
// Every pixel is worked out here and copied over, so ask for canvases that suit that. Leave
// as little as possible to the graphics card: an earlier, heavier version of the CRT look came
// with display driver timeouts in Firefox while the window was being resized.
const copied: CanvasRenderingContext2DSettings = { alpha: false, willReadFrequently: true };
const context = canvas.getContext('2d', copied)!, glowing = glow.getContext('2d', copied)!;
const flat = new ImageData(new Uint8ClampedArray(machine.pixels.buffer), WIDTH, HEIGHT);
const tube = new Uint32Array(TUBE_WIDTH * TUBE_HEIGHT), onScreen = new Uint32Array(tube.length);
const image = (width: number, height: number) => {
  const pixels = new Uint32Array(width * height);
  return { pixels, data: new ImageData(new Uint8ClampedArray(pixels.buffer), width, height) };
};
/** The bright picture at its own size and at double, and the glow. */
const bright = [image(TUBE_WIDTH, TUBE_HEIGHT), image(TUBE_WIDTH * 2, TUBE_HEIGHT * 2)], halo = image(GLOW_WIDTH, GLOW_HEIGHT);
glow.width = GLOW_WIDTH;
glow.height = GLOW_HEIGHT;
const clock = new Clock();

/** The case is this many ST pixels thick if there is room, and at least the other. */
const CASE = 16, THIN_CASE = 7;
let crt = false, lines = HEIGHT, enlarge = 1;
/** The introduction's column when it is beside the monitor, with gaps, in CSS pixels. */
const BESIDE = 264 + 28 + 2 * 16;

/**
 * The largest size where every ST pixel is a whole number of screen pixels. The
 * CRT is soft anyway, so it may take a size in between if that is much larger.
 */
function resize() {
  crt = machine.memory.settings.crt;
  lines = machine.lines;
  const ratio = window.devicePixelRatio || 1;
  // Not innerWidth: on phones that grows to fit whatever is too wide.
  const { clientWidth, clientHeight } = document.documentElement;
  const w = crt ? TUBE_WIDTH : WIDTH, h = crt ? TUBE_HEIGHT : lines, thin = crt ? THIN_CASE : 0;
  // The case is 1 thick on top and 1.75 below. Without it, always leave room for
  // the game's 240 lines, so pixels stay the same size when the height changes.
  const fitIn = (width: number, height: number) => Math.min(width / (w + 2 * thin), height / (Math.max(h, HEIGHT) + 2.75 * thin));
  // Put the introduction wherever it leaves the picture larger.
  const game = $('game');
  game.className = 'above';
  let wide = clientWidth * ratio, high = (clientHeight - $('intro').offsetHeight) * ratio;
  if (fitIn(wide - BESIDE * ratio, clientHeight * ratio) >= fitIn(wide, high)) {
    game.className = 'beside';
    wide -= BESIDE * ratio;
    high = clientHeight * ratio;
  }
  const fit = fitIn(wide, high);
  const whole = Math.floor(fit), scale = whole < 1 || (crt && whole < fit * 0.85) ? fit : whole;
  const side = Math.floor(Math.min(CASE * scale, (wide - w * scale) / 2, (high - h * scale) / 2.75));
  const across = Math.round(w * scale), down = Math.round(h * scale); // in screen pixels
  // At a size in between, draw at double size and let the browser fit it: sharper than stretching the original.
  enlarge = scale === whole ? 1 : crt ? 2 : 1;
  if (canvas.width !== w * enlarge || canvas.height !== h * enlarge) { canvas.width = w * enlarge; canvas.height = h * enlarge; }
  for (const c of [canvas, mask, glow]) { c.style.width = `${across / ratio}px`; c.style.height = `${down / ratio}px`; }
  canvas.style.imageRendering = scale === whole ? '' : 'auto';
  monitor.className = crt ? 'crt' : '';
  monitor.style.setProperty('--side', `${side / ratio}px`);
  mask.hidden = glow.hidden = !crt;
  if (crt) paintMask(across, down, scale);
  // Centring can leave it part way between two screen pixels. Move it with left and top, not
  // a transform: that would really draw it half way, and the pattern breaks up into bands.
  monitor.style.left = monitor.style.top = '';
  const at = canvas.getBoundingClientRect(), nudge = (n: number) => `${(Math.round(n * ratio) - n * ratio) / ratio}px`;
  monitor.style.left = nudge(at.left);
  monitor.style.top = nudge(at.top);
  show(true);
}
function paintMask(w: number, h: number, scale: number) {
  if (mask.width === w && mask.height === h) return;
  mask.width = w;
  mask.height = h;
  const c = mask.getContext('2d')!, tile = new OffscreenCanvas(3, h);
  tile.getContext('2d')!.putImageData(new ImageData(tubePattern(scale, h), 3, h), 0, 0);
  c.fillStyle = c.createPattern(tile, 'repeat')!;
  c.fillRect(0, 0, w, h);
}
/** Leaves the screen alone if nothing has changed, unless `anew`, so an idle desktop costs next to nothing. */
function show(anew = false) {
  if (!crt) { context.putImageData(flat, 0, 0); return; }
  surround(machine.pixels, machine.borders, tube);
  if (!anew && tube.every((p, i) => p === onScreen[i])) return;
  onScreen.set(tube);
  glowOf(tube, halo.pixels);
  glowing.putImageData(halo.data, 0, 0);
  const { pixels, data } = bright[enlarge - 1];
  brighten(tube, enlarge, pixels);
  context.putImageData(data, 0, 0);
}

// ---- the boss key ----
const article = $('article'), icon = $<HTMLLinkElement>('icon'), title = document.title;
const svg = (body: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">${body}</svg>`)}`;
/** The logo's T, white on black. Solid, because an outline is a jumble in a 16-pixel tab. */
const GAME_ICON = svg('<g shape-rendering="crispEdges"><path d="M0 0h16v16H0z"/><path fill="#fff" d="M2 2h12v5h-2V5h-3v7h2v2H5v-2h2V5H4v2H2z"/></g>');
const BLOG_ICON = svg('<path fill="#57606a" d="M2 1h12v14H2z"/><path stroke="#fff" d="M4 4.5h8M4 7.5h8M4 10.5h5"/>');

/** Make the page match the machine. Everything is already loaded, so it is instant. */
function showBoss() {
  const on = machine.boss;
  if (article.hidden !== on) return;
  article.hidden = !on;
  $('game').hidden = on;
  document.title = on ? `${article.querySelector('h1')!.textContent} | Low Level Notes` : title;
  icon.href = on ? BLOG_ICON : GAME_ICON;
  speaker.hold(on || document.hidden);
  clock.reset();
  if (on) article.focus({ preventScroll: true });
  else resize();
}
article.addEventListener('click', (e) => {
  const link = (e.target as Element).closest('a');
  if (!link) return;
  if (!link.getAttribute('href')!.startsWith('#')) return; // a download, or another site
  e.preventDefault(); // keep the links out of the address bar and history
  if (link.className === 'back') { machine.toggleBoss(); showBoss(); unlockSound(); } else article.querySelector(link.hash)?.scrollIntoView();
});

const say = $('say');
let shown = '';
function tick(now: number) {
  requestAnimationFrame(tick);
  if (machine.boss) return;
  const n = clock.frames(now);
  for (let i = 0; i < n; i++) machine.frame();
  if (machine.memory.settings.crt !== crt || machine.lines !== lines) resize();
  else if (n) show();
  if (machine.light !== light) headed.putImageData(headings.get(light = machine.light)!, 0, 0);
  speaker.mute(!machine.memory.settings.music);
  const words = machine.panelOpen ? machine.panel.describe(machine.memory.settings) : machine.where === 'desktop' ? machine.desktop.describe() : '';
  if (say.textContent !== words) say.textContent = words;
  speaker.update(machine.musicOn);
  if (machine.where !== shown) {
    shown = machine.where;
    document.body.dataset.where = shown;
    for (const b of document.querySelectorAll<HTMLButtonElement>('#controls button')) b.disabled = shown !== 'desktop';
    for (const a of document.querySelectorAll<HTMLElement>('#controls a')) a.hidden = shown !== 'desktop';
  }
}

/** Call after any click or key press that might have booted the game. */
const unlockSound = () => { if (machine.where !== 'desktop' && !machine.boss) speaker.unlock(); };

/** Only ever from a click, so browsers allow it. */
function openLink() {
  if (machine.link) window.open(machine.link, '_blank', 'noopener');
  machine.link = undefined;
}

const position = (e: MouseEvent): [number, number] => {
  const r = canvas.getBoundingClientRect();
  const x = Math.floor(((e.clientX - r.left) * canvas.width) / r.width / enlarge), y = Math.floor(((e.clientY - r.top) * canvas.height) / r.height / enlarge);
  return crt ? [x - SIDE, y - TOP] : [x, y];
};

/** Dragging the edge of a window sends a flood of these, so wait for a pause. */
let settled = 0;
addEventListener('resize', () => {
  clearTimeout(settled);
  settled = window.setTimeout(() => { if (!machine.boss) resize(); }, 150);
});
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  // Leave Enter and Space alone when a button has the focus.
  if (['Enter', 'NumpadEnter', 'Space'].includes(e.code) && e.target instanceof HTMLButtonElement && machine.where === 'desktop') return;
  if (machine.keyDown(e.code, e.repeat)) e.preventDefault();
  showBoss();
  unlockSound();
});
addEventListener('keyup', (e) => machine.keyUp(e.code));
addEventListener('blur', () => machine.keyboard.clear());
document.addEventListener('visibilitychange', () => { clock.reset(); speaker.hold(document.hidden || machine.boss); });
canvas.addEventListener('pointermove', (e) => machine.desktop.move(...position(e)));
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId); // so a drag can stray off the picture
  machine.press(...position(e));
});
for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, () => machine.desktop.release());
canvas.addEventListener('pointerleave', () => { machine.desktop.pointer.seen = false; });
canvas.addEventListener('click', (e) => { machine.desktop.move(...position(e)); machine.click(...position(e)); showBoss(); unlockSound(); openLink(); });
canvas.addEventListener('wheel', (e) => { machine.desktop.scrollBy(Math.sign(e.deltaY) * 3); }, { passive: true });
heading.addEventListener('pointerenter', () => machine.shine());
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
machine.still = lessMotion.matches;
lessMotion.addEventListener('change', () => { machine.still = lessMotion.matches; });
$('run').addEventListener('click', () => { machine.act(machine.desktop.open('game')); unlockSound(); $('run').blur(); });
$('read').addEventListener('click', () => { machine.desktop.open('readme'); $('read').blur(); });
$('story').addEventListener('click', () => { $('story').blur(); if (!machine.boss) machine.toggleBoss(); showBoss(); });
$('options').addEventListener('click', () => { machine.act('panel'); $('options').blur(); });

icon.href = GAME_ICON;
resize();
requestAnimationFrame(tick);
