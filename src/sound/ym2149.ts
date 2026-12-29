// The Atari ST's sound chip, the Yamaha YM2149: three square waves, one noise
// source and one envelope, mixed by 14 registers.

/** Steps a second: the ST clocks the chip at 2 MHz, and it divides that by 8. */
export const STEP_RATE = 250_000;

/** Loudness of the chip's 32 levels, 1.5 dB apart. Level 0 is silence. */
const LEVELS = Float64Array.from({ length: 32 }, (_, n) => (n ? 2 ** ((n - 31) / 4) : 0));

export class Ym2149 {
  private readonly regs = new Uint8Array(14);
  private readonly toneCount = [0, 0, 0];
  private readonly toneOut = [0, 0, 0];
  private noiseCount = 0;
  private noise = 1;
  private envCount = 0;
  /** Steps since the envelope was restarted, kept below 64 once repeating. */
  private envAt = 0;

  constructor() { this.regs[7] = 0x3f; }

  write(reg: number, value: number) {
    this.regs[reg] = value;
    if (reg === 13) { this.envAt = 0; this.envCount = 0; }
  }

  /** Advance one step and return the three voices added up, 0 to 3. */
  step(): number {
    const r = this.regs;
    if (++this.noiseCount >= 2 * (r[6] & 31 || 1)) {
      this.noiseCount = 0;
      const bit = (this.noise ^ (this.noise >> 3)) & 1;
      this.noise = (this.noise >> 1) | (bit << 16);
    }
    if (++this.envCount >= ((r[12] << 8) | r[11] || 1)) {
      this.envCount = 0;
      if (++this.envAt === 64) this.envAt = (r[13] & 9) === 8 ? 0 : 32;
    }
    let sum = 0;
    for (let v = 0; v < 3; v++) {
      if (++this.toneCount[v] >= (((r[v * 2 + 1] & 15) << 8) | r[v * 2] || 1)) {
        this.toneCount[v] = 0;
        this.toneOut[v] ^= 1;
      }
      const mixer = r[7] >> v;
      if ((this.toneOut[v] | (mixer & 1)) & (this.noise | (mixer >> 3)) & 1) {
        const volume = r[8 + v];
        sum += LEVELS[volume & 16 ? this.envelope() : volume & 15 ? (volume & 15) * 2 + 1 : 0];
      }
    }
    return sum;
  }

  /** Register 13: 8 continue, 4 attack (start upwards), 2 alternate, 1 hold. */
  private envelope(): number {
    const shape = this.regs[13], up = (shape >> 2) & 1, at = this.envAt & 31;
    if (this.envAt < 32) return up ? at : 31 - at;
    if (!(shape & 8)) return 0;
    const second = up ^ ((shape >> 1) & 1);
    if (shape & 1) return second ? 31 : 0;
    return second ? at : 31 - at;
  }
}
