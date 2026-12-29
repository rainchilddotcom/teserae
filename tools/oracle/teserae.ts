// Runs the original Teserae one frame at a time and exposes what it did.
// Offsets are relative to the start of the text segment, as in disasm/.
import { readFileSync } from 'node:fs';
import { AtariST, TEXT } from './atari-st.ts';
import type { YmWrite } from './atari-st.ts';

const ROOT = new URL('../../', import.meta.url);
export const UNPACKED = new URL('assets/teserae_unpacked.prg', ROOT);
export const PACKED = new URL('original/teserae.prg', ROOT);

export const KEY = { left: 0x4b, right: 0x4d, down: 0x50, space: 0x39, pause: 0x19, help: 0x62 } as const;
export const released = (key: number) => key | 0x80;

const SYNC_GAME = 0x468, SYNC_TITLE = 0x236, VBL_FLAG = 0x3be8;
const VISSCRN = 0x89dc, INVIS = 0x89e0;
export const LINE_BYTES = 160;
/** Lines shown: 200 normal plus the opened lower border. */
export const LINES = 240;
/** Lines a 50 Hz ST displays with the lower border open: 200 and about 47 more. */
const OPEN_LINES = 247;
const LIMIT = 60_000_000;

/** Variables, as [offset, bytes]. */
export const VARS = {
  mask: [0x556, 2], level: [0x395a, 2], levelok: [0x395c, 4], tetcnt: [0x3960, 2], gotatet: [0x3962, 2],
  score: [0x3964, 4], hiscore: [0x3972, 4], xpos: [0x3980, 2], ypos: [0x3982, 2],
  picnum: [0x3984, 2], picwait: [0x3986, 2], nextshape: [0x3988, 4], currshape: [0x398c, 4],
  urdead: [0x3990, 2], glint: [0x3992, 2], blkout: [0x89d6, 2], counter: [0x8a1a, 2],
  animnum: [0x8a40, 2], pauseon: [0x8a42, 2], textx: [0x8a46, 2], texty: [0x8a48, 2],
} as const satisfies Record<string, readonly [number, number]>;
export type VarName = keyof typeof VARS;

export const BOARD = 0x39b0, PIECE = 0x3aac;

export class Oracle {
  readonly st = new AtariST();
  /** Frames completed since boot. */
  frames = 0;
  /** Buffer on screen during the last frame, and its palette for every line. */
  shownBase = 0;
  linePalettes: number[][] = [];
  /** Sound chip writes made by the last frame's music tick. */
  music: YmWrite[] = [];

  constructor(opts: { seed?: number; program?: URL } = {}) {
    this.st.randomSeed = (opts.seed ?? 1) >>> 0;
    this.st.load(readFileSync(opts.program ?? UNPACKED));
    this.runToSync();
    this.st.ymWrites = [];
  }

  // ---- running ---------------------------------------------------------

  private runUntil(done: () => boolean) {
    const cpu = this.st.cpu;
    for (let i = 0; i < LIMIT; i++) {
      if (done() || this.st.exited) return;
      cpu.step();
    }
    throw cpu.fault('ran too long without reaching the expected point');
  }
  /** Run until the game is idle, waiting for the next screen refresh. */
  private runToSync() {
    const { cpu, ram } = this.st;
    this.runUntil(() => (cpu.pc === TEXT + SYNC_GAME || cpu.pc === TEXT + SYNC_TITLE) && ram[TEXT + VBL_FLAG] === 0);
  }

  /** One screen refresh, and one pass of the main loop. */
  frame(key?: number) {
    const st = this.st;
    if (st.exited) throw new Error('the game has exited');
    if (key !== undefined) st.keyByte = key;
    this.shownBase = st.videoBase; // the video chip latches this at the refresh
    st.ymWrites = [];
    if (!st.cpu.interrupt(4, 0x70 / 4)) throw new Error('the refresh interrupt was masked');
    this.runToSync();
    this.music = st.ymWrites;
    this.linePalettes = [];
    if (!st.exited) {
      // Go on past the lines we keep: the game stops its line timer down there,
      // and would start the next frame's colours late if it never got to.
      for (let y = 0; y < OPEN_LINES; y++) {
        const palette = st.palette;
        this.linePalettes.push(palette);
        const waited = st.endOfLine((done) => this.runUntil(done));
        if (waited) { y++; this.linePalettes.push(palette); }
      }
      this.linePalettes.length = LINES;
    }
    this.frames++;
  }
  run(frames: number, key?: number) { for (let i = 0; i < frames; i++) this.frame(key); }

  /** From the title screen, press and release Space, leaving a game running. */
  startGame() {
    this.frame(KEY.space);
    this.st.keyByte = released(KEY.space);
    if (this.onTitle) throw new Error('the game did not start');
  }
  get onTitle() { return this.st.cpu.pc === TEXT + SYNC_TITLE; }

  // ---- looking inside --------------------------------------------------

  get(name: VarName): number {
    const [off, bytes] = VARS[name];
    return bytes === 2 ? this.st.read16(TEXT + off) : this.st.read32(TEXT + off);
  }
  /** Change a variable, to set up a situation quickly in tests. */
  poke(name: VarName, value: number) {
    const [off, bytes] = VARS[name];
    if (bytes === 2) this.st.write16(TEXT + off, value); else this.st.write32(TEXT + off, value);
  }
  bytes(offset: number, length: number) { return this.st.ram.slice(TEXT + offset, TEXT + offset + length); }
  setBytes(offset: number, data: ArrayLike<number>) { this.st.ram.set(data, TEXT + offset); }
  /** 21 rows of 12 cells. */
  get board() { return this.bytes(BOARD, 21 * 12); }

  /** The buffer drawn in the last frame; it goes on screen in the next one. */
  get invis() { return this.st.read32(TEXT + INVIS); }
  get visscrn() { return this.st.read32(TEXT + VISSCRN); }
  buffer(base: number) { return this.st.ram.slice(base, base + LINES * LINE_BYTES); }

  /** The last frame as the player saw it: 320 x 240 RGB. */
  picture(): Uint8Array {
    const buf = this.buffer(this.shownBase);
    const out = new Uint8Array(320 * LINES * 3);
    let o = 0;
    for (let y = 0; y < LINES; y++) {
      const pal = this.linePalettes[y];
      for (let x = 0; x < 320; x++) {
        const c = pal[pixel(buf, x, y)];
        for (const shift of [8, 4, 0]) out[o++] = Math.round((((c >> shift) & 7) * 255) / 7);
      }
    }
    return out;
  }
}

/** Colour index of one pixel in an ST low-resolution buffer. */
export function pixel(buf: Uint8Array, x: number, y: number): number {
  const at = y * LINE_BYTES + (x >> 4) * 8 + ((x >> 3) & 1), bit = 7 - (x & 7);
  let v = 0;
  for (let p = 0; p < 4; p++) v |= ((buf[at + p * 2] >> bit) & 1) << p;
  return v;
}
