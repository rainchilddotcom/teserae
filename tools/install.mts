// What the web copy has and the single file does not. For phones, a description
// and icons, so that it can go on the home screen like an app. For chat programs,
// a title and a picture to show when someone shares the link. And a helper that
// keeps it working without a connection.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { SLIM_T } from '../src/shell/logos.ts';
import { Machine } from '../src/shell/machine.ts';
import { Memory } from '../src/shell/settings.ts';
import { loadAssets } from './assets.mts';

/** Where the game will be. Chat programs need the picture's full address. */
const SITE = 'https://rainchilddotcom.github.io/teserae/';

/** A PNG from rows of bytes, each starting with a 0 for "no filter". Colour type 0 is grey, and 2 is RGB. */
function png(width: number, height: number, type: 0 | 2, rows: Uint8Array): Uint8Array {
  const chunk = (name: string, data: Uint8Array) => {
    const body = Buffer.concat([Buffer.from(name, 'latin1'), data]), length = Buffer.alloc(4), check = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    check.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, check]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bits for each colour
  header[9] = type;
  return Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', header), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', new Uint8Array())]);
}

/** The white T on black, as a grey PNG. `units` is the icon's width when the T is 12 wide. */
export function iconPng(size: number, units: number): Uint8Array {
  const u = Math.floor(size / units), left = Math.floor((size - 16 * u) / 2);
  const rows = new Uint8Array((size + 1) * size);
  for (const [x, y, w, h] of SLIM_T) {
    for (let j = left + y * u; j < left + (y + h) * u; j++) rows.fill(255, j * (size + 1) + 1 + left + x * u, j * (size + 1) + 1 + left + (x + w) * u);
  }
  return png(size, size, 0, rows);
}

/** The title screen, three times its size, in the shape chat programs show best. The game draws it itself. */
function previewPng(): Uint8Array {
  const W = 1200, H = 630, SCALE = 3;
  const readme = readFileSync(new URL('../original/Read_me.txt', import.meta.url), 'latin1');
  const machine = new Machine(loadAssets(), readme, () => 1, new Memory());
  machine.act(machine.desktop.open('game'));
  for (let i = 0; i < 600 && machine.where !== 'title'; i++) machine.frame();
  for (let i = 0; i < 100; i++) machine.frame(); // it starts out black
  const rows = new Uint8Array((W * 3 + 1) * H), left = (W - 320 * SCALE) / 2, top = (H - 200 * SCALE) / 2;
  for (let y = 0; y < 200 * SCALE; y++) for (let x = 0; x < 320 * SCALE; x++) {
    const p = machine.pixels[Math.floor(y / SCALE) * 320 + Math.floor(x / SCALE)], at = (top + y) * (W * 3 + 1) + 1 + (left + x) * 3;
    rows[at] = p & 255; rows[at + 1] = p >> 8 & 255; rows[at + 2] = p >> 16 & 255;
  }
  return png(W, H, 2, rows);
}

const icon = (size: number, purpose: string, src: string) => ({ src, sizes: `${size}x${size}`, type: 'image/png', purpose });

/** The files that go beside index.html. */
export const installFiles: Record<string, string | Uint8Array> = {
  'manifest.json': JSON.stringify({
    name: 'Teserae',
    short_name: 'Teserae',
    description: 'An unofficial remake of the 1992 Atari ST game.',
    start_url: './',
    scope: './',
    display: 'standalone',
    background_color: '#000000',
    theme_color: '#000000',
    icons: [icon(192, 'any', 'icon-192.png'), icon(512, 'any', 'icon-512.png'), icon(512, 'maskable', 'icon-round.png')],
  }, null, 2),
  'icon-180.png': iconPng(180, 18), // iPhones
  'icon-192.png': iconPng(192, 16),
  'icon-512.png': iconPng(512, 16),
  'icon-round.png': iconPng(512, 22), // Android may cut this one to a circle
  'preview.png': previewPng(),
};

const LINKS = `<link rel="manifest" id="manifest" href="manifest.json">
<link rel="apple-touch-icon" href="icon-180.png">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}">
<meta property="og:title" content="Teserae, an Atari ST game from 1992">
<meta property="og:description" content="A falling-blocks game, rebuilt to play in your browser. An unofficial remake, with the story behind it.">
<meta property="og:image" content="${SITE}preview.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The game's title screen: a marble TESERAE above a temple">
<meta name="twitter:card" content="summary_large_image">
`;

/** The page with those files linked. The single-file version cannot be installed, so it goes without. */
export function installable(page: string): string {
  if (page.split('<style>').length !== 2) throw new Error('expected exactly one <style>');
  return page.replace('<style>', () => `${LINKS}<style>`);
}

const sha256 = (content: string | Uint8Array) => createHash('sha256').update(content).digest('hex');
const HELPER = `<script>addEventListener('load', () => { navigator.serviceWorker?.register('sw.js').catch(() => {}); });</script>\n`;

/** Everything to put on a website, by file name. */
export function webCopy(page: string): Record<string, string | Uint8Array> {
  const files = { 'index.html': installable(page).replace('<style>', () => `${HELPER}<style>`), ...installFiles };
  // Nobody needs the picture for chat programs while offline.
  const kept = Object.entries(files).filter(([name]) => name !== 'preview.png').map(([name, content]) => [name === 'index.html' ? '' : name, sha256(content)]);
  const list = JSON.stringify(Object.fromEntries(kept), null, 2);
  const helper = readFileSync(new URL('../src/offline.js', import.meta.url), 'utf8').replace("'%FILES%'", () => list).replace('%VERSION%', sha256(list).slice(0, 12));
  return { ...files, 'sw.js': helper };
}
