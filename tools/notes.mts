// Draws the sticky notes' handwriting, src/notes/*.svg, from the font beside it,
// and letters.json, one drawing of each letter for the story page's diagrams.
// Only needed to change a note or add one: the build uses the finished drawings.
// Windows only, because it borrows Windows' own text drawing: npm run notes
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

/** A line of a note, or two: one for a mouse and one for a touch screen. */
type Line = string | { mouse: string; touch: string };
interface Note { about: string; lines: Line[]; height: number; digits?: boolean; extra?: string }
const NOTES: Record<string, Note> = {
  start: { about: 'The sticky note about starting the game.', lines: [{ mouse: 'Click', touch: 'Tap' }, 'TESERAE.PRG', 'to start!'], height: 735 },
  paused: { about: 'The sticky note for a paused game.', lines: ['Paused!', { mouse: 'Press P', touch: 'Tap here' }, 'to carry on'], height: 735 },
  record: {
    about: 'The sticky note for a new high score.', lines: ['New', 'high score!'], height: 840, digits: true,
    extra: '<g id="figures"></g>\n<path class="pen" d="M400 806C560 786 800 782 1030 794"/>\n',
  },
};
const WIDTH = 1420, FIRST = 185, STEP = 245, DIGITS = [...'0123456789'];

/** Every letter and sign on the keyboard, except |, which separates the texts below. */
const LETTERS = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).filter((c) => c !== '|');

const texts = new Set([...DIGITS, ...LETTERS, 'nn', 'n n']);
for (const { lines } of Object.values(NOTES)) for (const l of lines) for (const t of typeof l === 'string' ? [l] : [l.mouse, l.touch]) texts.add(t);

/** Each text's width and outline, 200 units high, with its baseline at 0. */
const OUTLINE = `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationCore, WindowsBase, PresentationFramework
$plain = [Globalization.CultureInfo]::InvariantCulture
$face = @(@([Windows.Media.Fonts]::GetFontFamilies($env:NOTES_FONT))[0].GetTypefaces())[0]
$drawn = @($env:NOTES_TEXTS -split '\\|' | ForEach-Object {
  $t = New-Object Windows.Media.FormattedText $_, $plain, ([Windows.FlowDirection]::LeftToRight), $face, 200, ([Windows.Media.Brushes]::Black), 1.0
  $shape = $t.BuildGeometry((New-Object Windows.Point 0, (-$t.Baseline)))
  @{ text = $_; width = $t.Width; path = [Windows.Media.PathGeometry]::CreateFromGeometry($shape).ToString($plain) }
})
ConvertTo-Json $drawn -Compress`;
const folder = new URL('../src/notes/', import.meta.url);
const drawn = JSON.parse(execFileSync('powershell', ['-NoProfile', '-Command', OUTLINE], {
  encoding: 'utf8', maxBuffer: 1 << 26, env: { ...process.env, NOTES_FONT: folder.href, NOTES_TEXTS: [...texts].join('|') },
})) as { text: string; width: number; path: string }[];
const outlines = new Map(drawn.map((d) => [d.text, d]));

/** The outline in whole units, each step relative to the last, which is much shorter. */
function shorten(path: string, dx: number, dy: number): string {
  let out = '', last = '', x = 0, y = 0, startX = 0, startY = 0;
  const spaced = (ns: number[]) => ns.map((n, i) => (i && n >= 0 ? ' ' : '') + n).join('');
  for (const [, letter, rest] of path.replace(/^F1/, '').matchAll(/([MLCQHVZz])([^MLCQHVZz]*)/g)) {
    const command = letter.toUpperCase(), numbers = (rest.match(/-?[\d.]+(?:E-?\d+)?/g) ?? []).map(Number);
    if (command === 'Z') { out += 'z'; last = 'z'; x = startX; y = startY; continue; }
    const size = { M: 2, L: 2, H: 1, V: 1, Q: 4, C: 6 }[command]!;
    for (let i = 0; i < numbers.length; i += size) {
      let at = numbers.slice(i, i + size);
      if (command === 'H') at = [at[0], y - dy];
      if (command === 'V') at = [x - dx, at[0]];
      const to = at.map((n, k) => Math.round(n + (k % 2 ? dy : dx))), by = to.map((n, k) => n - (k % 2 ? y : x));
      const step = command === 'H' || command === 'V' ? 'l' : command.toLowerCase();
      if (command === 'M') { out += `M${spaced(to)}`; last = 'M'; [startX, startY] = to; }
      else if (by.some((n) => n)) { out += (step !== last ? step : by[0] < 0 ? '' : ' ') + spaced(by); last = step; }
      [x, y] = to.slice(-2);
    }
  }
  return out;
}
/** Words in the middle of a line. */
function centred(text: string, line: number): string {
  const { width, path } = outlines.get(text)!;
  return `<path d="${shorten(path, (WIDTH - width) / 2, FIRST + line * STEP)}"/>`;
}

for (const [name, note] of Object.entries(NOTES)) {
  const lines = note.lines.map((l, i) => typeof l === 'string' ? centred(l, i)
    : `<g class="mouse-only">${centred(l.mouse, i)}</g>\n<g class="touch-only">${centred(l.touch, i)}</g>`);
  const digits = DIGITS.map((d) => `<path id="digit${d}" data-width="${Math.round(outlines.get(d)!.width)}" d="${shorten(outlines.get(d)!.path, 0, 0)}"/>`);
  const svg = `<!-- ${note.about} Each line is one drawing of its words, so it looks the same on every device.
     ${note.digits ? 'The digits are separate, for the page to write the score with. ' : ''}Drawn with Shantell Sans Medium; see OFL.txt. -->
<svg class="words" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${note.height}" fill="currentColor" aria-hidden="true">
${note.digits ? `<defs>\n${digits.join('\n')}\n</defs>\n` : ''}${lines.join('\n')}
${note.extra ?? ''}</svg>
`;
  writeFileSync(new URL(`${name}.svg`, folder), svg);
  console.log(`src/notes/${name}.svg  ${(svg.length / 1024).toFixed(1)} KB`);
}

// Each letter's width and outline, and a space, which is only a width.
const letters: Record<string, [width: number, outline: string]> = { ' ': [Math.round(outlines.get('n n')!.width - outlines.get('nn')!.width), ''] };
for (const c of LETTERS) letters[c] = [Math.round(outlines.get(c)!.width), shorten(outlines.get(c)!.path, 0, 0)];
const json = `{\n${Object.entries(letters).map((e) => e.map((v) => JSON.stringify(v)).join(':')).join(',\n')}\n}\n`;
writeFileSync(new URL('letters.json', folder), json);
console.log(`src/notes/letters.json  ${(json.length / 1024).toFixed(1)} KB`);
