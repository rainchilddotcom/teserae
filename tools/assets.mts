// Reads the original's data from assets/ into the form the game core uses.
import { readFileSync } from 'node:fs';
import type { Assets } from '../src/core/assets.ts';

const file = (name: string) => readFileSync(new URL(`../assets/${name}`, import.meta.url));

function words(b: Uint8Array, offset: number, count: number): Uint16Array {
  return Uint16Array.from({ length: count }, (_, i) => (b[offset + i * 2] << 8) | b[offset + i * 2 + 1]);
}

export function loadAssets(): Assets {
  const text = file('teserae_unpacked.prg').subarray(28); // offsets below are into the text segment
  const picture = (n: number) => words(file(`piccy${n}.bin`), 34, 16000);
  const bytes = (from: number, to: number) => Uint8Array.from(text.subarray(from, to));
  return {
    tiles: picture(1),
    frame: picture(2),
    title: picture(3),
    font: Uint8Array.from(file('font.bin')),
    smallFont: words(text, 0x153f2, 161 * 16),
    cursor: words(text, 0xb4b2, 16),
    shapes: bytes(0x3abc, 0x3b3c),
    scrollX: Int16Array.from(words(text, 0x8a4a, 401)),
    scrollY: Int16Array.from(words(text, 0x8d70, 601)),
    wave: bytes(0x9226, 0x9920),
    scrollText: bytes(0x9920, 0xb350),
    introText: bytes(0xb350, 0xb4b2),
    wallpaperColours: words(text, 0x89a6, 8),
    gamePalette: words(text, 0x8946, 16),
    borderPalette: words(text, 0x8966, 16),
    titlePalette: words(text, 0x8986, 16),
  };
}
