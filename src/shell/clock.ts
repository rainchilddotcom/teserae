/** Turns the browser's irregular refreshes into a steady 50 frames a second. */
export const FRAME_MS = 20;
const MOST_AT_ONCE = 5;

export class Clock {
  private last: number | undefined;
  private owed = 0;
  /** How many frames to run now. Time beyond a short stall is dropped. */
  frames(now: number): number {
    this.owed += this.last === undefined ? 0 : Math.max(0, now - this.last);
    this.last = now;
    // Refresh times are rounded, so allow a hair's breadth either way.
    const n = Math.floor(this.owed / FRAME_MS + 1e-6);
    if (n > MOST_AT_ONCE) { this.owed = 0; return MOST_AT_ONCE; }
    this.owed -= n * FRAME_MS;
    return n;
  }
  reset() { this.last = undefined; this.owed = 0; }
}
