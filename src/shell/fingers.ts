// Turns fingers on the touch pad into key presses. It knows nothing about the
// DOM, so it can be tested.

/** The game looks 50 times a second, so a quicker tap than this could be missed. */
export const SHORTEST = 50;

interface Keys { down(code: string): void; up(code: string): void; now(): number; later(what: () => void, ms: number): void }

export class Fingers {
  private readonly held = new Map<number, { code: string; since: number }>();
  /** A key whose release is being held back, because the tap was so short. */
  private late: { code: string } | undefined;
  private readonly keys: Keys;
  constructor(keys: Keys) { this.keys = keys; }

  isDown(code: string) { return [...this.held.values()].some((f) => f.code === code); }

  /** A finger lands on a key, or slides to another. */
  put(id: number, code: string) {
    const before = this.held.get(id);
    if (before?.code === code) return;
    // The game only hears the last key to change, so let go of the old one first.
    if (before) { this.held.delete(id); if (!this.isDown(before.code)) this.keys.up(before.code); }
    this.settle();
    const already = this.isDown(code);
    this.held.set(id, { code, since: this.keys.now() });
    if (!already) this.keys.down(code);
  }
  /** A finger is lifted. */
  lift(id: number) {
    const finger = this.held.get(id);
    if (!finger) return;
    this.held.delete(id);
    if (this.isDown(finger.code)) return;
    this.settle();
    const left = SHORTEST - (this.keys.now() - finger.since);
    if (left <= 0) { this.keys.up(finger.code); return; }
    const late = this.late = { code: finger.code };
    this.keys.later(() => { if (this.late === late) this.settle(); }, left);
  }
  on(id: number, code: string) { return this.held.get(id)?.code === code; }
  has(id: number) { return this.held.has(id); }
  clear() { for (const id of [...this.held.keys()]) this.lift(id); this.settle(); }

  private settle() {
    const late = this.late;
    this.late = undefined;
    if (late && !this.isDown(late.code)) this.keys.up(late.code);
  }
}
