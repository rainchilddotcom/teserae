// Plays the tune's register dump (instructions, not sound) through the sound chip, at any sample rate.
import { STEP_RATE, Ym2149 } from './ym2149.ts';

const TICK_STEPS = STEP_RATE / 50;
/** The low-pass filter used to come down from 250 kHz without aliasing. */
const TAPS = 128, PHASES = 64;

function filter(rate: number): Float32Array[] {
  const cutoff = Math.min(20_000, rate * 0.42) / STEP_RATE;
  return Array.from({ length: PHASES }, (_, phase) => {
    const taps = Float32Array.from({ length: TAPS }, (_, i) => {
      const x = i - TAPS / 2 + 1 - phase / PHASES, w = (x + TAPS / 2) / TAPS;
      const sinc = x === 0 ? 2 * cutoff : Math.sin(2 * Math.PI * cutoff * x) / (Math.PI * x);
      return sinc * (0.42 - 0.5 * Math.cos(2 * Math.PI * w) + 0.08 * Math.cos(4 * Math.PI * w));
    });
    const total = taps.reduce((a, b) => a + b);
    return taps.map((t) => t / total);
  });
}

export class Tune {
  /** Which tick of the dump comes next. */
  tick = 0;
  private readonly chip = new Ym2149();
  private readonly history = new Float32Array(TAPS * 2);
  private at = 0;
  private steps = 0;
  /** Position between chip steps, from 0 to 1. */
  private phase = 0;
  private slow = 0;
  private started = false;
  private readonly taps: Float32Array[];
  private readonly stepsPerSample: number;
  private readonly settle: number;
  private readonly data: Uint8Array;
  private readonly length: number;
  private readonly loopTo: number;

  constructor(data: Uint8Array, loopTo: number, rate: number) {
    this.data = data;
    this.length = data.length / 14;
    this.loopTo = loopTo;
    this.taps = filter(rate);
    this.stepsPerSample = STEP_RATE / rate;
    this.settle = (2 * Math.PI * 10) / rate; // removes anything below about 10 Hz
  }

  render(out: Float32Array) {
    for (let i = 0; i < out.length; i++) {
      this.phase += this.stepsPerSample;
      while (this.phase >= 1) { this.phase--; this.step(); }
      const taps = this.taps[Math.floor(this.phase * PHASES)];
      let v = 0;
      for (let t = 0, h = this.at; t < TAPS; t++, h++) v += this.history[h] * taps[t];
      if (!this.started) { this.started = true; this.slow = v; }
      // The chip's output is never negative, so centre it, as the ST's circuit does.
      this.slow += (v - this.slow) * this.settle;
      out[i] = (v - this.slow) / 3;
    }
  }

  private step() {
    if (this.steps === 0) this.readTick();
    this.steps = (this.steps + 1) % TICK_STEPS;
    const v = this.chip.step();
    // Written twice, so the last TAPS values can always be read in one run.
    this.history[this.at] = this.history[this.at + TAPS] = v;
    this.at = (this.at + 1) % TAPS;
  }
  private readTick() {
    for (let r = 0; r < 14; r++) {
      const value = this.data[r * this.length + this.tick];
      if (r < 13 || value !== 255) this.chip.write(r, value);
    }
    if (++this.tick === this.length) this.tick = this.loopTo;
  }
}
