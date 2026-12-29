// Just enough Atari ST around the processor to run Teserae: RAM, a GEMDOS
// program loader, the handful of system calls it makes, the palette, the
// keyboard data register, sound chip writes, and Timer B counting screen lines.
import { Cpu68000 } from './cpu68000.ts';
import type { Bus } from './cpu68000.ts';

export const RAM_SIZE = 0x100000; // 1 MB
const BASE_PAGE = 0x10000;
/** Where a loaded program's text segment starts. */
export const TEXT = BASE_PAGE + 0x100;
const RTE_STUB = 0x800;

export interface YmWrite { reg: number; value: number; }

export class AtariST implements Bus {
  readonly ram = new Uint8Array(RAM_SIZE);
  private readonly view = new DataView(this.ram.buffer);
  /** $FF8000-$FFFFFF. Most registers simply remember what was written. */
  private readonly io = new Uint8Array(0x8000);
  readonly cpu: Cpu68000;

  /** The byte in the keyboard chip's data register. */
  keyByte = 0;
  /** State of the XBIOS Random() generator; 0 means "seed from ticks200". */
  randomSeed = 0;
  ticks200 = 0;
  /** Sound chip writes since the host last emptied this. */
  ymWrites: YmWrite[] = [];
  private ymReg = 0;
  private timerCount = 0;
  private waitedForBeam = false;
  exited = false;

  constructor() {
    this.cpu = new Cpu68000(this, {
      trap: (n) => this.trap(n),
      lineA: () => true, // the game only hides the mouse pointer
    });
    this.write16(RTE_STUB, 0x4e73);
    for (let v = 2; v < 256; v++) this.write32(v * 4, RTE_STUB);
    this.write32(0x42e, RAM_SIZE); // phystop
  }

  // ---- memory ----------------------------------------------------------

  read8(a: number): number {
    if (a < RAM_SIZE) return this.ram[a];
    if (a < 0xff8000) throw this.cpu.fault(`bus error reading $${a.toString(16)}`);
    if (a === 0xfffc02) return this.keyByte;
    if (a === 0xff8209) { this.waitedForBeam = true; return 0xf0; } // "near the end of the line"
    if (a === 0xfffa21) return this.timerCount & 0xff;
    return this.io[a - 0xff8000];
  }
  read16(a: number): number {
    if (a < RAM_SIZE) return this.view.getUint16(a);
    return (this.read8(a) << 8) | this.read8(a + 1);
  }
  read32(a: number): number { return ((this.read16(a) << 16) | this.read16(a + 2)) >>> 0; }
  write8(a: number, v: number) {
    if (a < RAM_SIZE) { this.ram[a] = v; return; }
    if (a < 0xff8000) throw this.cpu.fault(`bus error writing $${a.toString(16)}`);
    if ((a & 0xffff00) === 0xff8800) {
      // The sound chip repeats every 4 bytes across this page, and the music
      // player relies on it to write many registers with one MOVEM.
      if ((a & 3) === 0) this.ymReg = v & 15;
      else if ((a & 3) === 2) this.ymWrites.push({ reg: this.ymReg, value: v });
    }
    else if (a === 0xfffa21) { if (!(this.io[0x7a1b] & 15)) this.timerCount = v || 256; }
    else if (a === 0xfffa1b && !(this.io[0x7a1b] & 15) && v & 15) this.timerCount = this.io[0x7a21] || 256;
    this.io[a - 0xff8000] = v;
  }
  write16(a: number, v: number) {
    if (a < RAM_SIZE) { this.view.setUint16(a, v); return; }
    this.write8(a, v >> 8);
    this.write8(a + 1, v & 0xff);
  }
  write32(a: number, v: number) { this.write16(a, v >>> 16); this.write16(a + 2, v & 0xffff); }

  // ---- program loading -------------------------------------------------

  /** Load a GEMDOS program, relocate it, and point the processor at it. */
  load(prg: Uint8Array) {
    const p = new DataView(prg.buffer, prg.byteOffset, prg.byteLength);
    if (p.getUint16(0) !== 0x601a) throw new Error('not a GEMDOS program');
    const text = p.getUint32(2), data = p.getUint32(6), bss = p.getUint32(10), sym = p.getUint32(14);
    this.ram.set(prg.subarray(28, 28 + text + data), TEXT);
    let at = 28 + text + data + sym;
    let off = at + 4 <= prg.length && p.getUint16(26) === 0 ? p.getUint32(at) : 0;
    at += 4;
    while (off) {
      this.write32(TEXT + off, (this.read32(TEXT + off) + TEXT) >>> 0);
      let b = prg[at++];
      while (b === 1) { off += 254; b = prg[at++]; }
      if (!b) break;
      off += b;
    }
    const page = [BASE_PAGE, RAM_SIZE, TEXT, text, TEXT + text, data, TEXT + text + data, bss];
    page.forEach((v, i) => this.write32(BASE_PAGE + i * 4, v));

    const cpu = this.cpu;
    cpu.sr = 0x0300; // user mode
    cpu.r[15] = RAM_SIZE - 0x9000;
    cpu.otherSp = 0x8000;
    cpu.push32(BASE_PAGE);
    cpu.push32(0);
    cpu.pc = TEXT;
  }

  // ---- system calls ----------------------------------------------------

  private trap(n: number): boolean {
    const cpu = this.cpu, sp = cpu.r[15];
    const fn = this.read16(sp);
    if (n === 14) {
      switch (fn) {
        case 2: case 3: cpu.r[0] = RAM_SIZE - 0x8000; return true; // Physbase, Logbase
        case 4: cpu.r[0] = 0; return true; // Getrez: low resolution
        case 5: case 6: cpu.r[0] = 0; return true; // Setscreen, Setpalette
        case 17: cpu.r[0] = this.random(); return true;
        case 26: cpu.r[0] = 0; return true; // Jdisint
      }
    }
    if (n === 1) {
      switch (fn) {
        case 0: this.exited = true; cpu.stopped = true; return true; // Pterm0
        case 9: return true; // Cconws
        case 0x20: { // Super
          const arg = this.read32(sp + 2);
          if (cpu.s) { cpu.r[0] = 0; cpu.setSupervisor(0); cpu.r[15] = sp; cpu.otherSp = arg; }
          else { cpu.r[0] = cpu.otherSp; cpu.setSupervisor(1); cpu.r[15] = arg || sp; }
          return true;
        }
      }
    }
    throw cpu.fault(`system call trap #${n} function ${fn} is not implemented`);
  }
  /** XBIOS Random(), as in TOS. */
  private random(): number {
    if (this.randomSeed === 0) this.randomSeed = ((this.ticks200 << 16) + this.ticks200) >>> 0;
    this.randomSeed = (Math.imul(this.randomSeed, 3141592621) + 1) >>> 0;
    return this.randomSeed >>> 8;
  }

  // ---- video -----------------------------------------------------------

  get palette(): number[] {
    return Array.from({ length: 16 }, (_, i) => this.read16(0xff8240 + i * 2) & 0xfff);
  }
  /** The screen address the video chip will pick up at the next refresh. */
  get videoBase() { return (this.read8(0xff8201) << 16) | (this.read8(0xff8203) << 8); }

  /**
   * End of one displayed line: Timer B counts it and may interrupt.
   * Returns true if the handler then waited for the end of the next line too,
   * as the border-opening code does. That line is already drawn with the old
   * palette and Timer B was not running to count it.
   */
  endOfLine(run: (handlerDone: () => boolean) => void): boolean {
    if ((this.io[0x7a1b] & 15) !== 8) return false;
    if (--this.timerCount > 0) return false;
    this.timerCount = this.io[0x7a21] || 256;
    this.waitedForBeam = false;
    const back = this.cpu.pc, sp = this.cpu.r[15];
    if (this.cpu.interrupt(6, 0x120 / 4)) run(() => this.cpu.pc === back && this.cpu.r[15] === sp);
    return this.waitedForBeam;
  }
}
