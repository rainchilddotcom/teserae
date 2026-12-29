import type { Assets } from '../core/assets.ts';
import { HEIGHT, WIDTH } from '../video/picture.ts';
import { Clock } from './clock.ts';
import { Machine } from './machine.ts';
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
const machine = new Machine(assets, readme, seed);
const speaker = new Speaker(gunzip(fromBase64(tune.gzip)), tune.loopTo);
const canvas = $<HTMLCanvasElement>('screen');
const context = canvas.getContext('2d', { alpha: false })!;
const image = new ImageData(new Uint8ClampedArray(machine.pixels.buffer), WIDTH, HEIGHT);
const clock = new Clock();

/** The largest size where every ST pixel is a whole number of screen pixels. */
function resize() {
  const ratio = window.devicePixelRatio || 1;
  const fit = Math.min((innerWidth * ratio) / WIDTH, (innerHeight * ratio) / HEIGHT);
  const scale = (fit >= 1 ? Math.floor(fit) : fit) / ratio;
  canvas.style.width = `${WIDTH * scale}px`;
  canvas.style.height = `${HEIGHT * scale}px`;
}

let shown = '';
function tick(now: number) {
  requestAnimationFrame(tick);
  const n = clock.frames(now);
  for (let i = 0; i < n; i++) machine.frame();
  if (n) context.putImageData(image, 0, 0);
  speaker.update(machine.musicOn);
  if (machine.where !== shown) {
    shown = machine.where;
    document.body.dataset.where = shown;
    for (const b of document.querySelectorAll<HTMLButtonElement>('#controls button')) b.disabled = shown !== 'desktop';
  }
}

/** Call after any click or key press that might have booted the game. */
const unlockSound = () => { if (machine.where !== 'desktop') speaker.unlock(); };

const position = (e: MouseEvent): [number, number] => {
  const r = canvas.getBoundingClientRect();
  return [Math.floor(((e.clientX - r.left) * WIDTH) / r.width), Math.floor(((e.clientY - r.top) * HEIGHT) / r.height)];
};

addEventListener('resize', resize);
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  // Leave Enter and Space alone when a button has the focus.
  if (e.target instanceof HTMLButtonElement && machine.where === 'desktop') return;
  if (machine.keyDown(e.code, e.repeat)) e.preventDefault();
  unlockSound();
});
addEventListener('keyup', (e) => machine.keyUp(e.code));
addEventListener('blur', () => machine.keyboard.clear());
document.addEventListener('visibilitychange', () => { clock.reset(); speaker.hold(document.hidden); });
canvas.addEventListener('pointermove', (e) => machine.desktop.move(...position(e)));
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId); // so a drag can stray off the picture
  machine.press(...position(e));
});
for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, () => machine.desktop.release());
canvas.addEventListener('pointerleave', () => { machine.desktop.pointer.seen = false; });
canvas.addEventListener('click', (e) => { machine.desktop.move(...position(e)); machine.click(...position(e)); unlockSound(); });
canvas.addEventListener('wheel', (e) => { machine.desktop.scrollBy(Math.sign(e.deltaY) * 3); }, { passive: true });
$('run').addEventListener('click', () => { machine.act(machine.desktop.open('game')); unlockSound(); $('run').blur(); });
$('read').addEventListener('click', () => { machine.desktop.open('readme'); $('read').blur(); });

resize();
requestAnimationFrame(tick);
