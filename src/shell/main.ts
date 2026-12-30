import type { Assets } from '../core/assets.ts';
import { HEIGHT, WIDTH } from '../video/picture.ts';
import { GLOW_HEIGHT, GLOW_WIDTH, SIDE, TOP, TUBE_HEIGHT, TUBE_WIDTH, brighten, glowOf, surround, tubePattern } from '../video/monitor.ts';
import { Clock } from './clock.ts';
import { explain } from './explain.ts';
import { Fingers } from './fingers.ts';
import { keyName } from './keys.ts';
import { LIGHTS, SLIM_T, marble } from './logos.ts';
import { DESK_HEIGHT } from './desktop.ts';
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
const heading = $<HTMLCanvasElement>('logo'), headed = heading.getContext('2d')!;
let light = -1;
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
let crt = false, lines = HEIGHT, enlarge = 1;
/** Whether fingers are in use, and whether the touch pad is showing. */
let touch = matchMedia('(pointer: coarse)').matches, padded = false;
/** Room for the touch pad: on both sides together, or under the picture. */
const PAD_SIDES = 2 * 132, PAD_UNDER = 250;
/** The pad is for playing, and for the Control Panel, whose lines are too thin for fingers. */
const wantsPad = () => touch && machine.stage !== 'desktop';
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
  padded = wantsPad();
  document.body.classList.toggle('touch', touch);
  // With the pad there is no room to waste, so leave out the monitor's case and the borders the game never uses.
  const cased = crt && !padded;
  const w = cased ? TUBE_WIDTH : WIDTH, h = cased ? TUBE_HEIGHT : crt ? HEIGHT : lines, thin = cased ? THIN_CASE : 0;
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
  const cw = crt ? TUBE_WIDTH : WIDTH, ch = crt ? TUBE_HEIGHT : lines;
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
  immerse();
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
  if (link.className === 'back') { machine.toggleBoss(); showBoss(); unlockSound(); } else article.querySelector(link.hash)?.scrollIntoView();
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

const say = $('say');
let shown = '';
function tick(now: number) {
  requestAnimationFrame(tick);
  if (machine.boss) return;
  const n = clock.frames(now);
  for (let i = 0; i < n; i++) machine.frame();
  if (machine.memory.settings.crt !== crt || machine.lines !== lines || wantsPad() !== padded) { fingers.clear(); resize(); }
  else if (n) show();
  if (machine.light !== light) headed.putImageData(headings.get(light = machine.light)!, 0, 0);
  if (padded) labelPad();
  for (const [paper, name] of [[note, 'start'], [pausedNote, 'paused'], [recordNote, 'record']] as const) {
    const hidden = machine.note !== name;
    if (paper.hidden === hidden) continue;
    if (name === 'record' && !hidden) writeRecord(machine.record!);
    paper.hidden = hidden;
  }
  if (outside && !['desktop', 'panel'].includes(machine.stage)) setOutside(false);
  speaker.mute(!machine.memory.settings.music);
  const words = machine.panelOpen ? machine.panel.describe(machine.memory.settings) : machine.where === 'desktop' ? machine.desktop.describe() : '';
  if (say.textContent !== words) say.textContent = words;
  speaker.update(machine.musicOn);
  if (machine.where !== shown) {
    shown = machine.where;
    document.body.dataset.where = shown;
    if (shown === 'desktop') immerse();
    for (const b of document.querySelectorAll<HTMLButtonElement>('#controls button')) b.disabled = shown !== 'desktop';
    for (const a of document.querySelectorAll<HTMLElement>('#controls a')) a.hidden = shown !== 'desktop';
  }
}

/** Call after any click or key press that might have booted the game. */
const unlockSound = () => {
  if (machine.where !== 'desktop' && !machine.boss) speaker.unlock();
  immerse();
};

/** Set while we hold the full screen, and once someone has left it by hand. */
let immersed = false, declined = false;
/** When the full screen ended, and when the page was last hidden or shown again. */
let ended = -Infinity, switched = -Infinity;
/**
 * On a phone, play in full screen and sideways: it hides the address bar, and
 * thumbs reach better. Going in needs a tap, so this is called from clicks too.
 * iPhones allow neither, so the page suggests turning the phone instead.
 */
function immerse() {
  const phone = touch && Math.min(screen.width, screen.height) < 600;
  if (machine.where === 'desktop') declined = false;
  // The boss page should look like any other page, so it gets the address bar back.
  const wanted = phone && machine.where !== 'desktop' && !machine.boss;
  if (!wanted && immersed) {
    immersed = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); // this unlocks the direction too
  } else if (wanted && !immersed && !declined && !document.fullscreenElement && document.documentElement.requestFullscreen) {
    immersed = true;
    document.documentElement.requestFullscreen({ navigationUI: 'hide' })
      .then(() => (screen.orientation as unknown as { lock?(to: string): Promise<void> }).lock?.('landscape'), () => { immersed = false; })
      .catch(() => {}); // full screen, but free to turn
  }
}
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement || !immersed) return;
  immersed = false;
  ended = performance.now();
  // By hand, so leave it until the next time the game is started. But phones also
  // end it when you go to another app, just before or after saying that you left.
  declined = !document.hidden && ended - switched > 1500;
});
/** The page was hidden, or is back. The next tap after coming back goes to full screen again. */
function switchedPage() {
  switched = performance.now();
  if (switched - ended < 1500) declined = false;
  // Some browsers bring back their address bar but still call it full screen. End it properly, so it can be asked for again.
  if (!document.hidden && immersed) {
    immersed = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
}

// ---- the touch pad ----
const pad = $('pad'), turn = $('turn'), padKeys = [...pad.querySelectorAll<HTMLButtonElement>('[data-key]')];
const extra = (code: string) => pad.querySelector<HTMLButtonElement>(`[data-tap=${code}]`)!;
/** In the Control Panel, left and right go up and down the list. */
const IN_PANEL: Record<string, string> = { ArrowLeft: 'ArrowUp', ArrowRight: 'ArrowDown' };
/** The phone has the last word: its silent mode and vibration settings apply. iPhones and Firefox do not allow it at all. */
const buzz = () => { navigator.vibrate?.(1); };
const fingers = new Fingers({
  down: (code) => { buzz(); machine.keyDown(machine.panelOpen ? IN_PANEL[code] ?? code : code, false); },
  up: (code) => machine.keyUp(code),
  now: () => performance.now(),
  later: (what, ms) => { setTimeout(what, ms); },
});
const TURN = { desktop: '', panel: 'Change', title: 'Start', play: 'Turn', paused: 'Turn', over: 'Continue' };
/** Say what each button does now. */
function labelPad() {
  const { stage } = machine;
  for (const b of padKeys) b.classList.toggle('held', fingers.isDown(b.dataset.key!));
  const leave = extra('Backspace'), music = String(machine.memory.settings.music);
  if (extra('KeyM').ariaPressed !== music) extra('KeyM').ariaPressed = music;
  if (pad.dataset.stage === stage && leave.hidden !== machine.mayLeave) return;
  pad.dataset.stage = stage;
  turn.querySelector('span')!.textContent = TURN[stage];
  extra('KeyP').textContent = stage === 'paused' ? 'Resume' : 'Pause';
  extra('KeyP').hidden = stage !== 'play' && stage !== 'paused';
  extra('F1').textContent = stage === 'panel' ? 'Close' : 'Settings';
  leave.hidden = !machine.mayLeave;
  padKeys[0].ariaLabel = stage === 'panel' ? 'Up' : 'Left';
  padKeys[1].ariaLabel = stage === 'panel' ? 'Down' : 'Right';
}
const keyUnder = (e: PointerEvent) => document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('#pad [data-key]')?.dataset.key;
pad.addEventListener('pointerdown', (e) => {
  const code = keyUnder(e);
  if (!code || e.button !== 0) return;
  e.preventDefault();
  fingers.put(e.pointerId, code);
});
// A thumb can slide between the arrows. Between buttons, it keeps the last one.
addEventListener('pointermove', (e) => {
  if (!fingers.has(e.pointerId)) return;
  const code = keyUnder(e);
  if (code && code !== 'Space' && !fingers.on(e.pointerId, 'Space')) fingers.put(e.pointerId, code);
});
for (const type of ['pointerup', 'pointercancel'] as const) addEventListener(type, (e) => fingers.lift(e.pointerId));
/** Press a key and let go again. */
function tap(code: string) { fingers.put(-1, code); fingers.lift(-1); }
pad.addEventListener('click', (e) => {
  const b = (e.target as Element).closest('button');
  if (!b) return;
  if (b.dataset.key) { if (e.detail === 0) tap(b.dataset.key); } // from a screen reader or a keyboard
  else if (['F1', 'Escape', 'KeyM'].includes(b.dataset.tap!)) { buzz(); machine.keyDown(b.dataset.tap!, false); }
  else tap(b.dataset.tap!);
  showBoss();
  unlockSound();
});
for (const type of ['contextmenu', 'dblclick']) pad.addEventListener(type, (e) => e.preventDefault());
// Chrome gives a bump of its own on a long press, even when its menu is stopped. So
// take each touch before it can become one. That stops clicks too, so make them here.
const pressed = new Map<number, HTMLButtonElement>();
pad.addEventListener('touchstart', (e) => {
  for (const t of e.changedTouches) {
    const b = (t.target as Element).closest('button');
    if (!b) continue;
    if (e.cancelable) e.preventDefault();
    pressed.set(t.identifier, b);
    if (b.dataset.tap) b.classList.add('pressed');
  }
}, { passive: false });
for (const type of ['touchend', 'touchcancel'] as const) pad.addEventListener(type, (e) => {
  for (const t of e.changedTouches) {
    const b = pressed.get(t.identifier);
    pressed.delete(t.identifier);
    b?.classList.remove('pressed');
    if (!b || type === 'touchcancel') continue;
    if (b.dataset.key) { showBoss(); unlockSound(); } // the key itself went down with the finger
    else if (b.contains(document.elementFromPoint(t.clientX, t.clientY))) b.click();
  }
});
/** The first touch brings the pad out, and a real keyboard puts it away. */
function useTouch(on: boolean) { if (touch !== on) { touch = on; document.body.classList.toggle('touch', on); } }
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
let settled = 0;
addEventListener('resize', () => {
  clearTimeout(settled);
  settled = window.setTimeout(() => { if (!machine.boss) resize(); }, 150);
});
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  useTouch(false);
  // Leave Enter and Space alone when a button or a link has the focus.
  if (['Enter', 'NumpadEnter', 'Space'].includes(e.code) && (e.target as Element).closest?.('a, button') && machine.where === 'desktop') return;
  if (machine.keyDown(keyName(e.code, e.key), e.repeat)) e.preventDefault();
  showBoss();
  unlockSound();
});
addEventListener('keyup', (e) => machine.keyUp(keyName(e.code, e.key)));
addEventListener('blur', () => {
  fingers.clear();
  machine.keyboard.clear();
  if (!touch) machine.lookAway(); // phones say this for less, such as a glance at the notifications
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) machine.lookAway();
  switchedPage();
  clock.reset(); speaker.hold(document.hidden || machine.boss);
});
/** Whether the mouse is in the border, where the ST's own pointer cannot follow. */
let outside = false;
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
  if (touch && (machine.stage === 'title' || machine.stage === 'over')) tap('Space'); // where else would you tap?
  const [x, y] = position(e);
  machine.desktop.move(x, y);
  if (outside) machine.desktop.pointer.seen = false;
  machine.click(x, y); showBoss(); unlockSound(); openLink();
});
canvas.addEventListener('wheel', (e) => { machine.desktop.scrollBy(Math.sign(e.deltaY) * 3); }, { passive: true });
heading.addEventListener('pointerenter', () => machine.shine());
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
machine.still = lessMotion.matches;
lessMotion.addEventListener('change', () => { machine.still = lessMotion.matches; });
$('run').addEventListener('click', () => { machine.act(machine.desktop.open('game')); unlockSound(); $('run').blur(); });
$('read').addEventListener('click', () => { machine.desktop.open('readme'); $('read').blur(); });
// ---- the home screen ----
/** Android's offer to install the page. Kept for the button, so that it never pops up by itself. */
interface InstallOffer extends Event { prompt(): Promise<unknown> }
let offer: InstallOffer | undefined;
const offered = $('offer'), how = $('how');
const isApp = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
/** iPhones and iPads have no such offer, so there the button explains how. Only they have `standalone`. */
const isApple = 'standalone' in navigator && navigator.maxTouchPoints > 1;
function showInstall(on: boolean) { if (offered.hidden === on) { offered.hidden = !on; resize(); } }
if (document.getElementById('manifest')) {
  if (isApple && !isApp) showInstall(true);
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e as InstallOffer; showInstall(true); });
  addEventListener('appinstalled', () => { offer = undefined; showInstall(false); });
}
$('install').addEventListener('click', () => {
  if (offer) void offer.prompt().catch(() => {}); // it can be used only once: the browser sends another if they say no
  else how.textContent = 'It’s in your browser’s Share menu, as “Add to Home Screen”.';
  offer = undefined;
  showInstall(false);
  resize();
});

$('story').addEventListener('click', () => { $('story').blur(); if (!machine.boss) machine.toggleBoss(); showBoss(); });
$('options').addEventListener('click', () => { machine.act('panel'); $('options').blur(); });

icon.href = GAME_ICON;
resize();
requestAnimationFrame(tick);
