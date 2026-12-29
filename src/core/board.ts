// The well: 12 columns with walls at 0 and 11, 21 rows with a floor at 20.
// Cells are addressed linearly without checking columns, as in the original, so
// there is also a walled row above the top and some empty space below the floor.

export const COLS = 12;
const ABOVE = COLS, ROWS = 21, BELOW = 3 * COLS;

export class Board {
  private readonly cells = new Uint8Array(ABOVE + ROWS * COLS + BELOW);
  constructor() {
    this.cells[0] = this.cells[COLS - 1] = 1;
    this.cells.fill(1, ABOVE + 20 * COLS, ABOVE + 21 * COLS);
    this.clear();
  }
  clear() {
    for (let r = 0; r < 20; r++) {
      const i = ABOVE + r * COLS;
      this.cells.fill(0, i, i + COLS);
      this.cells[i] = this.cells[i + COLS - 1] = 1;
    }
  }
  collides(piece: Uint8Array, x: number, y: number): boolean {
    const base = ABOVE + y * COLS + x;
    for (let i = 0; i < 16; i++) if (piece[i] && this.cells[base + (i >> 2) * COLS + (i & 3)]) return true;
    return false;
  }
  place(piece: Uint8Array, x: number, y: number) {
    const base = ABOVE + y * COLS + x;
    for (let i = 0; i < 16; i++) if (piece[i]) this.cells[base + (i >> 2) * COLS + (i & 3)] = 1;
  }
  isFull(row: number): boolean {
    const i = ABOVE + row * COLS;
    for (let c = 0; c < COLS; c++) if (!this.cells[i + c]) return false;
    return true;
  }
  /** Move rows above `row` down by one. The top row is left as it was. */
  remove(row: number) { this.cells.copyWithin(ABOVE + COLS, ABOVE, ABOVE + row * COLS); }
  /** The 21 real rows, for tests. */
  get rows() { return this.cells.subarray(ABOVE, ABOVE + ROWS * COLS); }
}
