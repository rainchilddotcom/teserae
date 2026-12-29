/** The ST operating system's Random(). The game keeps only the low 3 bits. */
export class Random {
  seed: number;
  constructor(seed: number) { this.seed = seed >>> 0; }
  next(): number {
    this.seed = (Math.imul(this.seed, 3141592621) + 1) >>> 0;
    return this.seed >>> 8;
  }
  shape(): number { return this.next() & 7; }
}
