// Feeds the tune to the browser in short blocks, always a little ahead.
import { Tune } from '../sound/tune.ts';

const BLOCK_SECONDS = 0.1, AHEAD_SECONDS = 0.4, VOLUME = 0.6;

export class Speaker {
  private context: AudioContext | undefined;
  private output: GainNode | undefined;
  private tune: Tune | undefined;
  private nextFrame = 0;
  private silent = false;
  private readonly dump: Promise<Uint8Array>;
  private data: Uint8Array | undefined;
  private readonly loopTo: number;

  constructor(dump: Promise<Uint8Array>, loopTo: number) {
    this.dump = dump;
    this.loopTo = loopTo;
    this.dump.then((d) => { this.data = d; }, (e) => console.error('No music:', e));
  }

  /** Browsers allow sound only from a click or key press, so call this in one. */
  unlock() {
    try { this.context ??= new AudioContext(); } catch { return; } // no sound here: play on without it
    void this.context.resume();
  }

  /** Call often. Starts the tune from the top when `on` becomes true. */
  update(on: boolean) {
    const c = this.context;
    if (!on) { this.stop(); return; }
    if (!c || !this.data || c.state !== 'running') return;
    if (!this.tune) {
      this.tune = new Tune(this.data, this.loopTo, c.sampleRate);
      this.output = new GainNode(c, { gain: this.silent ? 0 : VOLUME });
      this.output.connect(c.destination);
      this.nextFrame = 0;
    }
    const now = c.currentTime * c.sampleRate, size = Math.round(BLOCK_SECONDS * c.sampleRate);
    // Starting, or fallen behind after a stall.
    if (this.nextFrame < now) this.nextFrame = Math.ceil(now + 0.03 * c.sampleRate);
    while (this.nextFrame < now + AHEAD_SECONDS * c.sampleRate) {
      const buffer = c.createBuffer(1, size, c.sampleRate);
      this.tune.render(buffer.getChannelData(0));
      const source = new AudioBufferSourceNode(c, { buffer });
      source.connect(this.output!);
      source.start(this.nextFrame / c.sampleRate);
      this.nextFrame += size;
    }
  }
  /** Silence it without stopping, so the tune keeps its place in time. */
  mute(silent: boolean) {
    if (silent === this.silent) return;
    this.silent = silent;
    if (this.output) this.output.gain.value = silent ? 0 : VOLUME;
  }
  /** Freeze or continue in place, for when the page is hidden. */
  hold(held: boolean) {
    if (this.context) void (held ? this.context.suspend() : this.context.resume());
  }
  private stop() {
    this.output?.disconnect();
    this.output = this.tune = undefined;
  }
}
