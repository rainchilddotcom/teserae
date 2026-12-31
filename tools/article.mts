// Fills in the boss key's article. Its listings are cut from the disassembly
// and from the real source on every build, so they cannot go out of date.
//   {{asm 00554-00562 01532}}              address ranges in the disassembly
//   {{ts core/game.ts :: first :: last}}   lines, by the text they start with,
//                                          and &&& between one piece and the next
//   {{drawing layers}}                     a diagram from drawings.mts
//   {{file teserae.prg type}}              a file from original/, as a data: address
import { readFileSync } from 'node:fs';
import { PLAIN } from '../src/article/plain.ts';
import type { Step } from '../src/article/plain.ts';
import { alphabet, drawing } from './drawings.mts';
import { readWork } from './tokens.mts';
import type { Work } from './tokens.mts';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8').replace(/\r/g, '');

const symbols = new Map((JSON.parse(read('disasm/symbols_full.json')) as { name: string; val: number }[]).map((s) => [s.val, s.name]));
/** The original's own name for an address, if it has one, or for one just before. */
function nameOf(address: number): string | undefined {
  if (symbols.has(address)) return symbols.get(address);
  return symbols.has(address - 2) ? `${symbols.get(address - 2)}+2` : undefined;
}

const code = new Map<number, string>();
for (const line of read('disasm/code_disasm.asm').split('\n')) {
  const m = line.match(/^\s+([0-9a-f]{5}): (?:[0-9a-f]{4}\s+)+(.*)$/);
  if (m) code.set(parseInt(m[1], 16), m[2]);
}
/** Places jumped to that have no name of their own get one, such as .1544 */
const targets = new Set<number>();
for (const text of code.values()) {
  const m = text.match(/^(?:b|db)\w+(?:\.\w)? .*\$([0-9a-f]{5})\b/);
  if (m && !symbols.has(parseInt(m[1], 16))) targets.add(parseInt(m[1], 16));
}
const local = (address: number) => `.${address.toString(16)}`;
const label = (address: number) => symbols.get(address) ?? (targets.has(address) ? local(address) : undefined);

function instruction(text: string): string {
  const [body, note] = text.split(/\s*;\s*/);
  const named = body
    .replace(/\(\$([0-9a-f]{6})\)\.l/g, (all, a: string) => nameOf(parseInt(a, 16)) ?? all)
    .replace(/(?<![#(])\$([0-9a-f]{5})\b/g, (all, a: string) => { const n = parseInt(a, 16); return nameOf(n) ?? (targets.has(n) ? local(n) : all); })
    .replace(/#\$0*([0-9a-f])/g, '#$$$1');
  const [op, ...rest] = named.trim().split(' ');
  const hardware = note && /^[A-Z0-9_]+$/.test(note) ? `; ${note}` : '';
  return `        ${op.padEnd(9)}${rest.join(' ').padEnd(hardware ? 22 : 0)}${hardware}`.trimEnd();
}
function asm(ranges: string): string {
  return ranges.trim().split(/\s+/).map((range) => {
    const [from, to = from] = range.split('-').map((a) => parseInt(a, 16));
    const addresses = [...code.keys()].filter((a) => a >= from && a <= to);
    if (addresses[0] !== from || addresses.at(-1) !== to) throw new Error(`article: no instructions at ${range}`);
    return addresses.map((a) => (label(a) ? `${label(a)}:\n` : '') + instruction(code.get(a)!)).join('\n');
  }).join('\n        ...\n');
}

const ts = (spec: string) => spec.split('&&&').map(tsPiece).join('\n\n');
function tsPiece(spec: string): string {
  const [file, first, last] = spec.split('::').map((s) => s.trim());
  const lines = read(`src/${file}`).split('\n');
  const starts = lines.flatMap((l, i) => (l.trim().startsWith(first) ? [i] : []));
  if (starts.length !== 1) throw new Error(`article: "${first}" is on ${starts.length} lines of ${file}`);
  const from = starts[0], indent = lines[from].search(/\S/);
  // A closing brace must match the indentation of the line that opened the block.
  const to = lines.findIndex((l, i) => i >= from && l.trim().startsWith(last) && (last !== '}' || l.search(/\S/) === indent));
  if (to < 0) throw new Error(`article: "${last}" does not follow "${first}" in ${file}`);
  return lines.slice(from, to + 1).map((l) => l.slice(indent)).join('\n');
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function figure(title: string, text: string, comment: RegExp): string {
  if (text.split('\n').length > 24) throw new Error(`article: a listing is too long:\n${text}`);
  return `<figure><figcaption>${title}</figcaption><pre tabindex="0"><code>${escape(text).replace(comment, '<i>$&</i>')}</code></pre></figure>`;
}

/** Marks each line with the step that explains it. Every line of code must have one, so none is forgotten when a listing changes. */
function mark(listing: string, wanted: (string | undefined)[]): string {
  const lines = listing.split('\n'), words = lines.map((l) => l.replace(/<[^>]+>/g, '').trim());
  const stepOf = new Map<number, number>();
  wanted.forEach((where, step) => {
    if (!where) return;
    const [, from, to, start] = where.match(/^(\d+)-(\d+) (.+)$/)!;
    if (!words[Number(from)]?.startsWith(start)) throw new Error(`article: line ${from} is "${words[Number(from)]}", not "${start}"`);
    for (let n = Number(from); n <= Number(to); n++) {
      if (stepOf.has(n) || n >= lines.length) throw new Error(`article: line ${n} is explained twice, or does not exist: ${where}`);
      stepOf.set(n, step);
    }
  });
  return lines.map((l, n) => {
    const step = stepOf.get(n);
    if (step === undefined && words[n] && !/^(\.\.\.|\}|\/\/.*|\/\*\*.*\*\/)$/.test(words[n])) throw new Error(`article: nothing explains "${words[n]}"`);
    return `<span class="line"${step === undefined ? '' : ` data-step="${step}"`}>${l}\n</span>`;
  }).join('');
}
/** Under a pair of listings: a tour of the lines, in plain English. See src/shell/explain.ts. */
function explained(pair: string, steps: Step[]): string {
  let side = -1;
  const marked = pair.replace(/<code>([\s\S]*?)<\/code>/g, (_, listing: string) => {
    side++;
    return `<code>${mark(listing, steps.map((s) => (side ? s.ts : s.asm)))}</code>`;
  });
  return `<div class="explained">
${marked}
<div class="guide">
<button type="button" class="start">Explain it line by line</button>
<div class="tour" hidden>
<div aria-live="polite">${steps.map((s, i) => `<p class="step" hidden><b>${i + 1} of ${steps.length}</b> ${s.text}</p>`).join('')}</div>
<button type="button" class="before">Back</button> <button type="button" class="after">Next</button> <button type="button" class="done">Close</button>
</div>
</div>
</div>`;
}

/** The AI tokens spent on each piece of work. The notes appear with CSS alone: see .spent in article.css. */
function tokenChart(work: Work[]): string {
  const most = Math.max(...work.map((w) => w.written));
  // The dates are read as written, or they would change with the time zone of the computer that builds the page.
  const day = (w: Work) => new Date(`${w.date.slice(0, 10)}T00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const row = (w: Work, i: number) => `<li><button type="button" aria-describedby="spent${i}"><span class="job">${escape(w.title)}</span> <span class="track"><span class="bar" style="width:${(w.written / most * 100).toFixed(2)}%"></span></span> <span class="count">${count(w.written)}</span></button>
<div class="tip" id="spent${i}"><b>${day(w)}</b>${w.commit ? `, commit ${w.commit}` : w.soFar ? ', so far' : ''}<br>${escape(w.note)}</div></li>`;
  const group = (by: Work['by'], name: string) => `<p class="tool">${name}</p>
<ol class="${by}">
${work.map((w, i) => (w.by === by ? row(w, i) : '')).filter(Boolean).join('\n')}
</ol>`;
  return `<div class="spent">
${group('agy', 'Antigravity: taking it apart')}
${group('claude', 'Claude Code: putting it back together')}
</div>`;
}
const count = (n: number) => n.toLocaleString('en');

export function buildArticle(): string {
  const work = readWork(), sum = (what: 'written' | 'read') => work.reduce((n, w) => n + w[what], 0);
  const million = (n: number, places: number) => `${(n / 1e6).toFixed(places)} million`;
  const tokens: Record<string, string> = {
    chart: tokenChart(work), written: million(sum('written'), 2), read: million(sum('read'), 0), ratio: count(Math.round(sum('read') / sum('written'))),
  };
  let page = read('src/article/article.html')
    .replace(/\{\{asm ([^}]+)\}\}/g, (_, ranges: string) => figure('68000, 1992', asm(ranges), /;.*$/gm))
    .replace(/\{\{ts (.+?) ?\}\}(?=<\/div>)/g, (_, spec: string) => figure('TypeScript', ts(spec), /\/\*\*[\s\S]*?\*\/|\/\/.*$/gm));
  let pairs = 0;
  page = page.replace(/<div class="pair">[\s\S]*?<\/div>/g, (pair) => explained(pair, PLAIN[pairs++]));
  if (pairs !== PLAIN.length) throw new Error('article: src/article/plain.ts does not match the listings');
  page = page.replace(/\{\{file (\S+) (\S+)\}\}/g, (_, name: string, type: string) => `data:${type};base64,${readFileSync(new URL(`original/${name}`, root)).toString('base64')}`);
  page = page.replace(/\{\{tokens (\w+)\}\}/g, (_, name: string) => tokens[name]);
  page = page.replace(/\{\{drawing (\w+)\}\}/g, (_, name: string) => drawing(name)) + alphabet();
  if (page.includes('{{')) throw new Error('article: a listing was not filled in');
  return page;
}
export const articleStyle = () => read('src/article/article.css');
