// The page: it connects the machine to the screen, the keyboard, the mouse and
// the speaker. The machine itself knows nothing about browsers.
import type { Assets } from '../core/assets.ts';
import { HEIGHT, WIDTH } from '../video/picture.ts';
import { GLOW_HEIGHT, GLOW_WIDTH, SIDE, TOP, TUBE_HEIGHT, TUBE_WIDTH, brighten, glowOf, surround, tubePattern } from '../video/monitor.ts';
import { Clock } from './clock.ts';
import { explain } from './explain.ts';
import { fullScreen } from './fullscreen.ts';
import { offerHomeScreen } from './homescreen.ts';
import { isEnter, keyName } from './keys.ts';
import { LIGHTS, SLIM_T, marble } from './logos.ts';
import { DESK_HEIGHT } from './desktop.ts';
import { Machine } from './machine.ts';
import { $ } from './page.ts';
import { Memory } from './settings.ts';
import { Speaker } from './speaker.ts';
import { touchPad } from './touchpad.ts';

// The build stores each array as its kind and its bytes in base 64.
const KINDS = { u8: Uint8Array, u16: Uint16Array, i16: Int16Array };
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
async function gunzip(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
function unpack() {
  const data = JSON.parse($('data').textContent!) as {
    version: string; readme: string; assets: Record<string, [keyof typeof KINDS, string]>; tune: { gzip: string; loopTo: number };
  };
  const assets = Object.fromEntries(Object.entries(data.assets).map(([name, [kind, text]]) => {
    return [name, new KINDS[kind](fromBase64(text).buffer)];
  }));
  return { assets: assets as unknown as Assets, readme: data.readme, tune: data.tune, version: data.version };
}

/** Like the ST's Random(), seeded from a counter running at 200 Hz. */
function seed(): number {
  const ticks = Math.floor(Date.now() / 5) >>> 0;
  return ((ticks << 16) + ticks) >>> 0;
}

const { assets, readme, tune, version } = unpack();
/** The page's heading, for each step of its glint. */
const headings = new Map(LIGHTS.map((lit) => {
  const { pixels, w, h } = marble(assets, lit);
  return [lit, new ImageData(new Uint8ClampedArray(pixels.buffer), w, h)];
}));
const heading = $<HTMLCanvasElement>('logo'), headingContext = heading.getContext('2d')!;
/** Which step of the glint the heading shows. */
let litColour = -1;
/** Some browsers forbid even asking for storage. */
function storage(): Storage | undefined {
  try { return localStorage; } catch { return undefined; }
}
const machine = new Machine(assets, readme, seed, new Memory(storage()));
machine.desktop.version = version;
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
/** What the page was last laid out for: the CRT look, the picture's height, and how much larger the canvas is than the picture. */
let crt = false, pictureHeight = HEIGHT, enlarge = 1;
/** Whether the mouse is in the border, where the ST's own pointer cannot follow. */
let outside = false;
/** Whether fingers are in use, and whether the touch pad is showing. */
let touch = matchMedia('(pointer: coarse)').matches, padded = false;
/** Room for the touch pad: on both sides together, or under the picture. Keep in step with #pad in page.css. */
const PAD_SIDES = 2 * 132, PAD_UNDER = 250;
/** The pad is for playing, and for the Control Panel, whose lines are too thin for fingers. */
const wantsPad = () => touch && machine.stage !== 'desktop';
/** The introduction's column when it is beside the monitor, with gaps, in CSS pixels. Keep in step with #game.beside in page.css. */
const BESIDE = 264 + 28 + 2 * 16;

/**
 * The largest size where every ST pixel is a whole number of screen pixels. The
 * CRT is soft anyway, so it may take a size in between if that is much larger.
 */
function resize() {
  crt = machine.memory.settings.crt;
  pictureHeight = machine.pictureHeight;
  const ratio = window.devicePixelRatio || 1;
  // Not innerWidth: on phones that grows to fit whatever is too wide.
  const { clientWidth, clientHeight } = document.documentElement;
  padded = wantsPad();
  // With the pad there is no room to waste, so leave out the monitor's case and the borders the game never uses.
  const cased = crt && !padded;
  const w = cased ? TUBE_WIDTH : WIDTH, h = cased ? TUBE_HEIGHT : crt ? HEIGHT : pictureHeight, thin = cased ? THIN_CASE : 0;
  // The case is 1 thick on top and 1.75 below. Without it, always leave room for
  // the game's 240 lines, so pixels stay the same size when the height changes.
  const fitIn = (width: number, height: number) => Math.min(width / (w + 2 * thin), height / (Math.max(h, HEIGHT) + 2.75 * thin));
  // Put the introduction wherever it leaves the picture larger.
  const game = $('game');
  game.className = padded ? 'under' : 'above';
  let wide = clientWidth * ratio, high = (clientHeight - (padded ? PAD_UNDER : $('intro').offsetHeight)) * ratio;
  if (padded) {
    if (fitIn(wide - PAD_SIDES * ratio, clientHeight * ratio) >= fitIn(wide, high)) {
      game.className = 'sides';
      wide -= PAD_SIDES * ratio;
      high = clientHeight * ratio;
    }
  } else if (fitIn(wide - BESIDE * ratio, clientHeight * ratio) >= fitIn(wide, high)) {
    game.className = 'beside';
    wide -= BESIDE * ratio;
    high = clientHeight * ratio;
  }
  const fit = Math.max(fitIn(wide, high), 0.1); // a hidden frame has no size at all
  const whole = Math.floor(fit), scale = whole < 1 || padded || (crt && whole < fit * 0.85) ? fit : whole;
  const side = !cased ? 0 : Math.floor(Math.min(CASE * scale, (wide - w * scale) / 2, (high - h * scale) / 2.75));
  // The canvases always hold the whole tube. Without the case, the tube's box cuts its borders off.
  const cw = crt ? TUBE_WIDTH : WIDTH, ch = crt ? TUBE_HEIGHT : pictureHeight;
  const across = Math.round(cw * scale), down = Math.round(ch * scale); // in screen pixels
  // At a size in between, draw at double size and let the browser fit it: sharper than stretching the original.
  enlarge = scale === whole ? 1 : crt ? 2 : 1;
  if (canvas.width !== cw * enlarge || canvas.height !== ch * enlarge) { canvas.width = cw * enlarge; canvas.height = ch * enlarge; }
  const cutX = crt && padded ? Math.round(SIDE * scale) : 0, cutY = crt && padded ? Math.round(TOP * scale) : 0;
  const box = $('tube').style;
  box.width = `${(across - 2 * cutX) / ratio}px`;
  box.height = `${(down - cutY) / ratio}px`;
  for (const c of [canvas, mask, glow]) {
    c.style.width = `${across / ratio}px`;
    c.style.height = `${down / ratio}px`;
    c.style.left = `${-cutX / ratio}px`;
    c.style.top = `${-cutY / ratio}px`;
  }
  canvas.style.imageRendering = scale === whole || (padded && !crt) ? '' : 'auto';
  monitor.className = crt ? 'crt' : '';
  monitor.style.setProperty('--side', `${side / ratio}px`);
  // Where the ST's picture starts within the monitor, and the size of its pixels, for the note.
  monitor.style.setProperty('--px', `${scale / ratio}px`);
  monitor.style.setProperty('--x', `${(side + (cased ? SIDE * scale : 0)) / ratio}px`);
  monitor.style.setProperty('--y', `${(side + (cased ? TOP * scale : 0)) / ratio}px`);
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
/** The logo's T, white on black. */
const GAME_ICON = svg(`<g shape-rendering="crispEdges"><path d="M0 0h16v16H0z"/><path fill="#fff" d="${SLIM_T.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h-${w}z`).join('')}"/></g>`);
const BLOG_ICON = svg('<path fill="#57606a" d="M2 1h12v14H2z"/><path stroke="#fff" d="M4 4.5h8M4 7.5h8M4 10.5h5"/>');

const STORY = 'story';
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
  screenMode.update();
  // On a phone, Back should close the story, not leave the page.
  if (on && touch && history.state !== STORY) history.pushState(STORY, '');
  else if (!on && history.state === STORY) history.back();
}
addEventListener('popstate', () => { if (machine.boss) { machine.toggleBoss(); showBoss(); } });
article.addEventListener('click', (e) => {
  const link = (e.target as Element).closest('a');
  if (!link) return;
  if (!link.getAttribute('href')!.startsWith('#')) return; // a download, or another site
  e.preventDefault(); // keep the links out of the address bar and history
  if (link.className === 'back') { machine.toggleBoss(); afterInput(); } else article.querySelector(link.hash)?.scrollIntoView();
});

explain(article);

// ---- sticky notes ----
/** How to start, how to carry on when the game is paused, and news of a high score. */
const note = $('note'), pausedNote = $('paused'), recordNote = $('record');
note.addEventListener('click', () => { machine.started = true; });
pausedNote.addEventListener('click', () => { machine.comeBack(); pausedNote.blur(); unlockSound(); });

recordNote.addEventListener('click', () => { machine.record = undefined; recordNote.blur(); });
/** Write the score by hand: there is no font, only a drawing of each digit. */
function writeRecord(score: number) {
  const digits = [...String(score)], width = (d: string) => Number($(`digit${d}`).dataset.width);
  let x = 0;
  const row = digits.map((d) => { const use = `<use href="#digit${d}" x="${x}"/>`; x += width(d); return use; });
  $('figures').innerHTML = row.join('');
  $('figures').setAttribute('transform', `translate(${710 - x * 0.7} 732) scale(1.4)`);
  $('record-score').textContent = String(score);
}

function showNotes() {
  for (const [paper, name] of [[note, 'start'], [pausedNote, 'paused'], [recordNote, 'record']] as const) {
    const hidden = machine.note !== name;
    if (paper.hidden === hidden) continue;
    if (name === 'record' && !hidden) writeRecord(machine.record!);
    paper.hidden = hidden;
  }
}

// ---- every refresh ----
const spoken = $('say');
/** Tell screen readers what an open window, menu or the Control Panel says. */
function speak() {
  let words = '';
  if (machine.panelOpen) words = machine.panel.describe(machine.memory.settings);
  else if (machine.where === 'desktop') words = machine.desktop.describe();
  if (spoken.textContent !== words) spoken.textContent = words;
}
let lastWhere = '';
/** The page's own buttons and links work only on the desktop. */
function updateControls() {
  if (machine.where === lastWhere) return;
  lastWhere = machine.where;
  const onDesktop = lastWhere === 'desktop';
  document.body.dataset.where = lastWhere;
  if (onDesktop) screenMode.update();
  for (const b of document.querySelectorAll<HTMLButtonElement>('#controls button')) b.disabled = !onDesktop;
  for (const a of document.querySelectorAll<HTMLElement>('#controls a')) a.hidden = !onDesktop;
}
function tick(now: number) {
  requestAnimationFrame(tick);
  if (machine.boss) return;
  const frames = clock.frames(now);
  for (let i = 0; i < frames; i++) machine.frame();
  if (machine.memory.settings.crt !== crt || machine.pictureHeight !== pictureHeight || wantsPad() !== padded) { pad.clear(); resize(); }
  else if (frames) show();
  if (machine.litColour !== litColour) headingContext.putImageData(headings.get(litColour = machine.litColour)!, 0, 0);
  if (padded) pad.label();
  showNotes();
  if (outside && !['desktop', 'panel'].includes(machine.stage)) setOutside(false);
  speak();
  speaker.mute(!machine.memory.settings.music);
  speaker.update(machine.musicOn);
  updateControls();
}

/** Call after any click or key press that might have booted the game. */
function unlockSound() {
  if (machine.where !== 'desktop' && !machine.boss) speaker.unlock();
  screenMode.update();
}
/** The same, if it might also have been the boss key. */
function afterInput() { showBoss(); unlockSound(); }

const screenMode = fullScreen(machine, () => touch), pad = touchPad(machine, afterInput);
/** The first touch brings the pad out, and a real keyboard puts it away. */
function useTouch(on: boolean) {
  touch = on;
  document.body.classList.toggle('touch', on);
}
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') useTouch(true); }, true);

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
let settleTimer = 0;
addEventListener('resize', () => {
  clearTimeout(settleTimer);
  settleTimer = window.setTimeout(() => { if (!machine.boss) resize(); }, 150);
});
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  useTouch(false);
  // Leave Enter and Space alone when a button or a link has the focus.
  const onControl = (e.target as Element).closest?.('a, button');
  if (onControl && (isEnter(e.code) || e.code === 'Space') && machine.where === 'desktop') return;
  if (machine.keyDown(keyName(e.code, e.key), e.repeat)) e.preventDefault();
  afterInput();
});
addEventListener('keyup', (e) => machine.keyUp(keyName(e.code, e.key)));
addEventListener('blur', () => {
  pad.clear();
  machine.keyboard.clear();
  if (!touch) machine.lookAway(); // phones say this for less, such as a glance at the notifications
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) machine.lookAway();
  screenMode.pageSwitched();
  clock.reset();
  speaker.hold(document.hidden || machine.boss);
});
function setOutside(on: boolean) { outside = on; canvas.classList.toggle('outside', on); }
canvas.addEventListener('pointermove', (e) => {
  const [x, y] = position(e), { desktop } = machine;
  desktop.move(x, y);
  const pointing = machine.stage === 'desktop' || machine.stage === 'panel', dragging = (e.buttons & 1) === 1;
  setOutside(pointing && !dragging && (x < 0 || y < 0 || x >= WIDTH || y >= DESK_HEIGHT));
  if (outside) desktop.pointer.seen = false;
});
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId); // so a drag can stray off the picture
  machine.press(...position(e));
});
for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, () => machine.desktop.release());
canvas.addEventListener('pointerleave', () => { machine.desktop.pointer.seen = false; });
canvas.addEventListener('click', (e) => {
  if (touch && (machine.stage === 'title' || machine.stage === 'over')) pad.tap('Space'); // where else would you tap?
  const [x, y] = position(e);
  machine.desktop.move(x, y);
  if (outside) machine.desktop.pointer.seen = false;
  machine.click(x, y);
  afterInput();
  openLink();
});
canvas.addEventListener('wheel', (e) => { machine.desktop.scrollBy(Math.sign(e.deltaY) * 3); }, { passive: true });
heading.addEventListener('pointerenter', () => machine.startGlint());
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
machine.still = lessMotion.matches;
lessMotion.addEventListener('change', () => { machine.still = lessMotion.matches; });
$('run').addEventListener('click', () => { machine.act(machine.desktop.open('game')); unlockSound(); $('run').blur(); });
$('read').addEventListener('click', () => { machine.desktop.open('readme'); $('read').blur(); });
$('story').addEventListener('click', () => { $('story').blur(); if (!machine.boss) machine.toggleBoss(); showBoss(); });
$('options').addEventListener('click', () => { machine.act('panel'); $('options').blur(); });

offerHomeScreen(resize);
icon.href = GAME_ICON;
useTouch(touch);
resize();
requestAnimationFrame(tick);
