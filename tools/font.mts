// Reads letters out of a TrueType font, for the lettering in the story page's
// diagrams. It knows only what that needs: plain characters, their widths and
// their outlines. Kerning and everything cleverer is ignored.
import { readFileSync } from 'node:fs';

type Point = [x: number, y: number];
/** A curve to `to`, pulled towards `by`. Without `by` it is a straight line. */
interface Stroke { by?: Point; to: Point }
/** Sizes are in ems: 1 is the height of a line of text. y counts down from the baseline, as in SVG. */
export interface Letter { width: number; shapes: { start: Point; strokes: Stroke[] }[] }

export class Font {
  private readonly data: DataView;
  private readonly tables = new Map<string, number>();
  private readonly em: number;
  private readonly glyphs = new Map<number, number>();

  constructor(file: URL) {
    const bytes = readFileSync(file), data = this.data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let i = 0, at = 12; i < data.getUint16(4); i++, at += 16) this.tables.set(bytes.toString('latin1', at, at + 4), data.getUint32(at + 8));
    this.em = data.getUint16(this.table('head') + 18);
    this.readCharacters();
  }
  private table(name: string): number {
    const at = this.tables.get(name);
    if (at === undefined) throw new Error(`font: there is no "${name}" table, so it is not the kind this can read`);
    return at;
  }

  /** Which glyph draws each character: the format 4 part of the cmap table, which every such font has. */
  private readCharacters() {
    const { data } = this, cmap = this.table('cmap');
    const parts = Array.from({ length: data.getUint16(cmap + 2) }, (_, i) => cmap + data.getUint32(cmap + 8 + i * 8));
    const at = parts.find((p) => data.getUint16(p) === 4);
    if (at === undefined) throw new Error('font: no list of characters that this can read');
    const size = data.getUint16(at + 6), ends = at + 14, starts = ends + size + 2, deltas = starts + size, offsets = deltas + size;
    for (let i = 0; i < size; i += 2) {
      const start = data.getUint16(starts + i), delta = data.getUint16(deltas + i), offset = data.getUint16(offsets + i);
      for (let c = start; c <= data.getUint16(ends + i) && c < 0xffff; c++) {
        const glyph = offset ? data.getUint16(offsets + i + offset + (c - start) * 2) : c;
        if (glyph) this.glyphs.set(c, (glyph + delta) & 0xffff);
      }
    }
  }

  letter(character: string): Letter {
    const glyph = this.glyphs.get(character.codePointAt(0)!);
    if (glyph === undefined) throw new Error(`font: no letter for "${character}"`);
    // The last width in the table stands for every glyph after it.
    const widths = this.data.getUint16(this.table('hhea') + 34);
    const width = this.data.getUint16(this.table('hmtx') + Math.min(glyph, widths - 1) * 4) / this.em;
    return { width, shapes: this.contours(glyph).map((points) => this.trace(points)) };
  }

  /** The points around each shape in a glyph. Some are on the outline, and the rest pull it towards them. */
  private contours(glyph: number): { x: number; y: number; on: boolean }[][] {
    const { data } = this, loca = this.table('loca'), long = data.getInt16(this.table('head') + 50);
    const place = (g: number) => (long ? data.getUint32(loca + g * 4) : data.getUint16(loca + g * 2) * 2);
    if (place(glyph) === place(glyph + 1)) return []; // nothing to draw, such as a space
    let at = this.table('glyf') + place(glyph);
    const count = data.getInt16(at);
    at += 10;
    if (count < 0) return this.assembled(at);

    const ends = Array.from({ length: count }, (_, i) => data.getUint16(at + i * 2)), total = ends[count - 1] + 1;
    at += count * 2;
    at += 2 + data.getUint16(at); // instructions for small sizes on old screens
    const flags: number[] = [];
    while (flags.length < total) {
      const flag = data.getUint8(at++);
      for (let again = flag & 8 ? data.getUint8(at++) : 0; again >= 0; again--) flags.push(flag);
    }
    /** Each number is the step from the last: one byte and a sign, two bytes, or none if it is the same. */
    const steps = (short: number, same: number) => {
      let v = 0;
      return flags.map((flag) => {
        if (flag & short) v += flag & same ? data.getUint8(at++) : -data.getUint8(at++);
        else if (!(flag & same)) { v += data.getInt16(at); at += 2; }
        return v;
      });
    };
    const xs = steps(2, 16), ys = steps(4, 32);
    return ends.map((end, i) => {
      const from = i ? ends[i - 1] + 1 : 0;
      return flags.slice(from, end + 1).map((flag, k) => ({ x: xs[from + k], y: ys[from + k], on: !!(flag & 1) }));
    });
  }
  /** A glyph made of others, such as an i from its stem and its dot. */
  private assembled(at: number): ReturnType<Font['contours']> {
    const { data } = this, all: ReturnType<Font['contours']> = [];
    for (let flags = 0x20; flags & 0x20;) {
      flags = data.getUint16(at);
      const part = data.getUint16(at + 2);
      if (!(flags & 2) || flags & 0xc8) throw new Error('font: a letter is put together in a way that this cannot read');
      const [dx, dy] = flags & 1 ? [data.getInt16(at + 4), data.getInt16(at + 6)] : [data.getInt8(at + 4), data.getInt8(at + 5)];
      at += flags & 1 ? 8 : 6;
      for (const points of this.contours(part)) all.push(points.map((p) => ({ x: p.x + dx, y: p.y + dy, on: p.on })));
    }
    return all;
  }

  /** From points to strokes. Between two pulling points in a row there is one on the outline, halfway, that the font leaves out. */
  private trace(points: { x: number; y: number; on: boolean }[]): Letter['shapes'][number] {
    const at = (p: { x: number; y: number }): Point => [p.x / this.em, -p.y / this.em];
    const whole = points.flatMap((p, i) => {
      const next = points[(i + 1) % points.length];
      return p.on || next.on ? [p] : [p, { x: (p.x + next.x) / 2, y: (p.y + next.y) / 2, on: true }];
    });
    const first = whole.findIndex((p) => p.on), round = [...whole.slice(first + 1), ...whole.slice(0, first + 1)], strokes: Stroke[] = [];
    for (let i = 0; i < round.length; i++) strokes.push(round[i].on ? { to: at(round[i]) } : { by: at(round[i]), to: at(round[++i]) });
    return { start: at(whole[first]), strokes };
  }
}
