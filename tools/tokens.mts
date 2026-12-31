// Counts the AI tokens spent on each commit on main, for the chart on the story page.
// Run it when a pull request is ready, so that its own row goes in with it:
//   npm run tokens -- "A short title" "A note of one line"
// Everything since the last commit on GitHub's main is one row, "so far", whatever
// branch it is on. The first run after the merge counts it up to that moment and
// adds the commit. `npm run release` does that too. The rows are in
// src/article/tokens.json, where the words can be changed by hand.
//
// The counts come from Claude Code's own logs on this computer, worktrees included.
// Only numbers are taken from them. A chat that began in another folder is left out,
// even if it was moved here later. Two pull requests worked on at once are not told
// apart: whatever comes before a merge counts towards it. Claude Code deletes old
// logs, so finished rows are never counted again.
//
// A cloud session has only its own logs. There, the command above adds that session
// to the row, under its id, and changes nothing else. Its count can also be sent here:
//   npm run tokens -- --count                              print it, and write nothing
//   npm run tokens -- --cloud <session> <written> <read>   put it on the newest row
// Giving a session again replaces its count. A row lists its sessions by the last
// seven characters of their ids, because the file is public and a whole id is an address.
import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

/** Tokens the AI wrote, and tokens it was given to read, most of them many times over. */
interface Count { written: number; read: number }
/** One chat, here or in the cloud, and the last characters of its id. */
interface Session extends Count { id: string }
export interface Work extends Count {
  /** When it was finished. */
  date: string;
  by: 'agy' | 'claude';
  commit?: string;
  /** Set until the commit is on main and has been counted in full. */
  soFar?: true;
  title: string;
  note: string;
  /** What the counts are made of. The oldest rows do not say. */
  sessions?: Session[];
}
const root = new URL('../', import.meta.url), path = 'src/article/tokens.json', file = new URL(path, root);
export const readWork = (): Work[] => JSON.parse(readFileSync(file, 'utf8'));
const add = (counts: Count[]): Count => counts.reduce((sum, c) => ({ written: sum.written + c.written, read: sum.read + c.read }), { written: 0, read: 0 });
/** Each row on a line, and each of its sessions on a line below. */
const asText = ({ sessions, ...row }: Work) => (sessions ? `${JSON.stringify(row).slice(0, -1)},"sessions":[\n${sessions.map((s) => `    ${JSON.stringify(s)}`).join(',\n')}\n  ]}` : JSON.stringify(row));

const git = (...words: string[]) => execFileSync('git', words, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
/** The rows as they were in a commit. */
function rowsIn(commit: string): Work[] {
  try { return JSON.parse(git('show', `${commit}:${path}`)); } catch { return []; } // before there were any
}

/** Now, or a second after the newest of these rows if that is later, because they are told apart by their dates.
 * As Git writes it: the local time, then how far that is from UTC. */
function timeAfter(work: Work[]): string {
  const now = new Date(Math.max(Date.now(), ...work.map((w) => Date.parse(w.date) + 1000))), ahead = -now.getTimezoneOffset(), two = (n: number) => String(Math.floor(n)).padStart(2, '0');
  const there = new Date(now.getTime() + ahead * 60_000).toISOString().slice(0, 19);
  return `${there}${ahead < 0 ? '-' : '+'}${two(Math.abs(ahead) / 60)}:${two(Math.abs(ahead) % 60)}`;
}

interface Reply extends Count { at: number; session: string }
/** Every reply in the logs of this project, or of everything on this computer, and the sessions that have a log. */
async function replies(everything = false): Promise<{ all: Reply[]; logged: Set<string> }> {
  const logs = join(homedir(), '.claude', 'projects'), plain = (s: string) => s.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
  // The main copy, even when this is one of its worktrees.
  const project = everything ? '' : dirname(git('rev-parse', '--path-format=absolute', '--git-common-dir'));
  const ours = (folder: string) => everything || folder.toLowerCase() === plain(project) || folder.toLowerCase().startsWith(plain(`${project}/.claude/worktrees/`));
  const slashes = (s: string) => `${s.replaceAll('\\', '/').toLowerCase()}/`;
  const folders = existsSync(logs) ? readdirSync(logs).filter(ours) : [];
  if (!folders.length) throw new Error('Claude Code has no logs for this folder');
  // A reply is logged once for each of its parts, and again in any copy of the session, so go by its id.
  const found = new Map<string, Count & { at: number; sessions: Set<string> }>(), began = new Map<string, { at: number; cwd: string }>();
  for (const name of folders.flatMap((f) => readdirSync(join(logs, f), { recursive: true }).map((n) => join(f, String(n)))).filter((n) => n.endsWith('.jsonl'))) {
    for await (const line of createInterface({ input: createReadStream(join(logs, name)) })) {
      if (!line.includes('"usage"')) continue;
      let entry;
      try { entry = JSON.parse(line); } catch { continue; } // a line still being written
      const { id, usage } = entry.message ?? {}, session = String(entry.sessionId);
      if (entry.type !== 'assistant' || !id || !usage) continue;
      const at = Date.parse(entry.timestamp), written = usage.output_tokens ?? 0;
      const read = (usage.input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0);
      const same = found.get(id) ?? { at, written, read, sessions: new Set<string>() };
      found.set(id, { at: Math.min(at, same.at), written: Math.max(written, same.written), read: Math.max(read, same.read), sessions: same.sessions.add(session) });
      const start = began.get(session);
      if (!start || at < start.at) began.set(session, { at, cwd: String(entry.cwd) });
    }
  }
  // By session and not by file, because its helpers have files of their own and can start in another folder.
  const general = (session: string) => !everything && !slashes(began.get(session)!.cwd).startsWith(slashes(project));
  // A copied reply belongs to the session that began first.
  const first = (sessions: Set<string>) => [...sessions].sort((a, b) => began.get(a)!.at - began.get(b)!.at || (a < b ? -1 : 1))[0];
  const all = [...found.values()].filter((r) => ![...r.sessions].some(general)).map(({ sessions, ...r }) => ({ ...r, session: first(sessions) }));
  return { all, logged: new Set([...began.keys()].map(shortId)) };
}

function stop(why: string): never {
  console.error(why);
  process.exit(1);
}
const show = (n: number) => n.toLocaleString('en');
/** Enough of an id to tell sessions apart, but not to find one. */
const shortId = (id: string) => id.slice(-7);

async function main(words: string[]) {
  if (words[0] === '--count') {
    const { written, read } = add((await replies(true)).all);
    return console.log(`Everything logged on this computer: ${show(written)} written, ${show(read)} read`);
  }
  let sent: Session | undefined;
  if (words[0] === '--cloud') {
    const [, id, ...counts] = words, [written, read] = counts.map((n) => Number(n.replaceAll(',', '')));
    if (!/^((session|cse)_)?(?!session_|cse_)\w{7,}$/.test(id ?? '') || !(written > 0) || !(read > 0)) stop('Say which session, by its id or the last 7 characters, then its counts: --cloud <session> <written> <read>');
    sent = { id: shortId(id), written, read };
    words = [];
  }
  try { git('fetch', '--quiet', 'origin', '+refs/heads/main:refs/remotes/origin/main'); } catch (e) { stop(`Nothing counted: could not reach GitHub.\n${(e as { stderr?: string }).stderr ?? e}`); }

  let work = readWork();
  const merged = rowsIn('origin/main').map((w) => w.date);
  /** The row for what is not on main yet. */
  const own = work.findLast((w) => w.soFar && !merged.includes(w.date));
  const [title = own?.title, note = own?.note ?? ''] = words;
  const save = () => writeFileSync(file, `[\n${work.map((w) => `  ${asText(w)}`).join(',\n')}\n]\n`);
  const putLast = (sessions: Session[]) => {
    work = work.filter((w) => w !== own);
    work.push({ date: timeAfter(work), by: 'claude', ...add(sessions), title: title!, note, soFar: true, sessions });
  };
  /** Give a row this cloud session, instead of any count it had for it. A session can go on to
   * another pull request, so what it spent on the others is left to their rows. */
  const withCloud = (row: Work | undefined, session: Session): Session[] => {
    const same = (s: Session) => s.id === session.id;
    const others = add(work.filter((w) => w !== row).flatMap((w) => w.sessions?.filter(same) ?? []));
    return [...(row?.sessions ?? []).filter((s) => !same(s)), { ...session, written: session.written - others.written, read: session.read - others.read }];
  };

  if (process.env.CLAUDE_CODE_REMOTE === 'true') {
    const id = process.env.CLAUDE_CODE_REMOTE_SESSION_ID;
    if (!id || sent) stop('Use --count here, and --cloud on the computer with the other logs.');
    if (!title) stop('Give a title and a note, to add this session to the chart.');
    putLast(withCloud(own, { id: shortId(id), ...add((await replies(true)).all) }));
    save();
    return console.log(`This session: ${show(work.at(-1)!.sessions!.at(-1)!.written)} tokens, as "${title}"`);
  }

  const { all, logged } = await replies();
  /** What each session spent between two times. One with no log here, such as a cloud session, keeps the count this row has for it. */
  const spent = (from: number, to: number, row?: Work) => {
    const some = Map.groupBy(all.filter((r) => r.at >= from && r.at < to).sort((a, b) => a.at - b.at), (r) => r.session);
    const here = [...some].map(([id, r]): Session => ({ id: shortId(id), ...add(r) })).filter((s) => s.written);
    return [...here, ...(row?.sessions ?? []).filter((s) => !logged.has(s.id))];
  };
  let last = Math.max(...work.filter((w) => !w.soFar).map((w) => Date.parse(w.date)));
  const finished: Work[] = [];
  for (const [commit, date, subject] of git('log', '--first-parent', '--reverse', '--format=%h%x09%cI%x09%s', 'origin/main').split('\n').map((l) => l.split('\t'))) {
    const at = Date.parse(date);
    if (at <= last) continue;
    // The row that came with this commit, with any changes made to it since.
    const before = rowsIn(`${commit}^`).map((w) => w.date), brought = rowsIn(commit).findLast((w) => w.soFar && !before.includes(w.date));
    const row = work.find((w) => w.soFar && w.date === brought?.date) ?? brought;
    work = work.filter((w) => w !== row);
    const sessions = spent(last, at, row), count = add(sessions);
    last = at;
    if (!count.written) { console.log(`${commit}  no tokens logged, so left out: ${subject}`); continue; }
    finished.push({ date, by: 'claude', written: count.written, read: count.read, commit, title: row?.title ?? subject.replace(/ \(#\d+\)$/, ''), note: row?.note ?? '', sessions });
    console.log(`${commit}  ${show(count.written)} tokens: ${finished.at(-1)!.title}${row?.note ? '' : ' (it has no note yet)'}`);
  }
  work = [...work.filter((w) => !w.soFar), ...finished, ...work.filter((w) => w.soFar)];

  const now = spent(last, Infinity, own);
  if (title && now.length) putLast(now);
  if (sent) {
    const row = work.findLast((w) => w.sessions?.some((s) => s.id === sent.id)) ?? work.at(-1)!;
    if (!row.sessions) stop(`"${row.title}" is too old to list its sessions. Add to its counts by hand.`);
    row.sessions = withCloud(row, sent);
    Object.assign(row, add(row.sessions));
    console.log(`${sent.id}  ${show(row.sessions.at(-1)!.written)} tokens, in "${row.title}"`);
  }
  save();
  console.log(`Since the last commit: ${show(add(now).written)} tokens${title ? `, as "${title}"` : ', not in the chart: give a title and a note to add them'}`);
}
if (import.meta.main ?? process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
