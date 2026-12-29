// Runs the original's music player on its own, without the game.
import { readFileSync } from 'node:fs';
import { AtariST } from './atari-st.ts';
import type { YmWrite } from './atari-st.ts';

const PLAYER = 0x20000, INIT = 0, TICK = 0x1a, RETURN = 0x700, STACK = 0x8000;
const code = readFileSync(new URL('../../assets/musix.bin', import.meta.url));

export class MusicPlayer {
  private readonly st = new AtariST();
  constructor() {
    this.st.ram.set(code, PLAYER);
    this.st.cpu.setSupervisor(1);
    this.call(INIT, 1);
  }
  /** One fiftieth of a second. Returns what was sent to the sound chip. */
  tick(): YmWrite[] {
    this.st.ymWrites = [];
    this.call(TICK, 0);
    return this.st.ymWrites;
  }
  /** Everything the player remembers. If this repeats, so does the tune. */
  get memory(): Uint8Array { return this.st.ram.subarray(0, 0x40000); }

  private call(entry: number, d0: number) {
    const { cpu } = this.st;
    cpu.r[0] = d0;
    cpu.r[15] = STACK;
    cpu.push32(RETURN);
    cpu.pc = PLAYER + entry;
    for (let n = 0; cpu.pc !== RETURN; n++) {
      if (n > 100_000) throw new Error('the music player did not return');
      cpu.step();
    }
  }
}

/** An opening, then a loop: found by watching the player's memory repeat. */
export const TUNE_START = 4096, TUNE_LOOP = 28032;

/**
 * The tune as a register dump: what the sound chip is told, not sound itself. One run of bytes for each
 * register: its value at every tick. In register 13's, 255 means "not written",
 * because writing it restarts the envelope even if the value is the same.
 */
export function dumpTune(): Uint8Array {
  const ticks = TUNE_START + TUNE_LOOP, out = new Uint8Array(ticks * 14), player = new MusicPlayer();
  const now = new Uint8Array(14);
  for (let t = 0; t < ticks; t++) {
    now[13] = 255;
    for (const { reg, value } of player.tick()) if (reg < 14) now[reg] = value;
    for (let r = 0; r < 14; r++) out[r * ticks + t] = now[r];
  }
  return out;
}
