// Counts the AI tokens spent on each commit, for the chart on the story page.
// Run it when a commit is ready, so that its own row goes in with it:
//   npm run tokens -- "A short title" "A note of one line"
// That row can only count up to now. The next run finds the finished commit and
// corrects it, and adds any commits that were made without running this. The rows
// are in src/article/tokens.json, where the words can be changed by hand.
//
// The counts come from Claude Code's own logs on this computer. Only numbers are
// taken from them. It deletes old logs, so rows already in the file are kept.
import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

export interface Work {
  /** When it was finished. */
  date: string;
  by: 'agy' | 'claude';
  /** Tokens the AI wrote, and tokens it was given to read, most of them many times over. */
  written: number;
  read: number;
  commit?: string;
  /** Set until the commit has been made and counted in full. */
  soFar?: true;
  title: string;
  note: string;
}
const root = new URL('../', import.meta.url), file = new URL('src/article/tokens.json', root);
export const readWork = (): Work[] => JSON.parse(readFileSync(file, 'utf8'));

/** Now, as Git writes it: the local time, then how far that is from UTC. */
function localTime(): string {
  const now = new Date(), ahead = -now.getTimezoneOffset(), two = (n: number) => String(Math.floor(n)).padStart(2, '0');
  const there = new Date(now.getTime() + ahead * 60_000).toISOString().slice(0, 19);
  return `${there}${ahead < 0 ? '-' : '+'}${two(Math.abs(ahead) / 60)}:${two(Math.abs(ahead) % 60)}`;
}

interface Reply { at: number; written: number; read: number }
async function replies(): Promise<Reply[]> {
  const folder = join(homedir(), '.claude', 'projects', fileURLToPath(root).replace(/[\\/]$/, '').replace(/[^a-zA-Z0-9]/g, '-'));
  if (!existsSync(folder)) throw new Error('Claude Code has no logs for this folder');
  // A reply is logged once for each of its parts, and again in any copy of the session, so go by its id.
  const found = new Map<string, Reply>();
  for (const name of readdirSync(folder, { recursive: true }).map(String).filter((n) => n.endsWith('.jsonl'))) {
    for await (const line of createInterface({ input: createReadStream(join(folder, name)) })) {
      if (!line.includes('"usage"')) continue;
      let entry;
      try { entry = JSON.parse(line); } catch { continue; } // a line still being written
      const { id, usage } = entry.message ?? {};
      if (entry.type !== 'assistant' || !id || !usage) continue;
      const at = Date.parse(entry.timestamp), written = usage.output_tokens ?? 0;
      const read = (usage.input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0);
      const same = found.get(id) ?? { at, written, read };
      found.set(id, { at: Math.min(at, same.at), written: Math.max(written, same.written), read: Math.max(read, same.read) });
    }
  }
  return [...found.values()];
}

if (import.meta.main ?? process.argv[1] === fileURLToPath(import.meta.url)) {
  const work = readWork(), all = await replies();
  const spent = (from: number, to: number) => {
    const some = all.filter((r) => r.at >= from && r.at < to);
    return { written: some.reduce((n, r) => n + r.written, 0), read: some.reduce((n, r) => n + r.read, 0) };
  };
  const log = execFileSync('git', ['log', '--reverse', '--format=%h%x09%aI%x09%s'], { cwd: root, encoding: 'utf8' });
  let waiting = work.at(-1)?.soFar ? work.pop() : undefined;
  let last = Math.max(...work.map((w) => Date.parse(w.date)));
  for (const [commit, date, title] of log.trim().split('\n').map((l) => l.split('\t'))) {
    const at = Date.parse(date);
    if (at <= last) continue;
    const { written, read } = spent(last, at);
    last = at;
    if (!written) { console.log(`${commit}  no tokens logged, so left out: ${title}`); continue; }
    const words = waiting ?? { title, note: '' };
    waiting = undefined;
    work.push({ date, by: 'claude', written, read, commit, title: words.title, note: words.note });
    console.log(`${commit}  ${written.toLocaleString('en')} tokens: ${words.title}`);
  }
  const now = spent(last, Infinity), [title = waiting?.title, note = waiting?.note ?? ''] = process.argv.slice(2);
  if (title && now.written) work.push({ date: localTime(), by: 'claude', ...now, title, note, soFar: true });
  writeFileSync(file, `[\n${work.map((w) => `  ${JSON.stringify(w)}`).join(',\n')}\n]\n`);
  console.log(`Since the last commit: ${now.written.toLocaleString('en')} tokens${title ? `, as "${title}"` : ', not in the chart: give a title and a note to add them'}`);
}
