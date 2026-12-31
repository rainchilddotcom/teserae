// The token counter, in throwaway repositories with made-up logs.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, test } from 'node:test';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../tools/tokens.mts', import.meta.url));
/** A time on the day it all happens. */
const at = (time: string) => `2026-01-01T${time}:00+00:00`;
const OLD = { date: at('09:00'), by: 'claude', written: 7, read: 70, commit: 'abc1234', title: 'Old', note: 'Never touched.' };

/** A project whose first commit, at 09:00, is already in the chart. */
function project(t: TestContext) {
  const home = realpathSync.native(mkdtempSync(join(tmpdir(), 'teserae-tokens-'))), here = join(home, 'here'), hub = join(home, 'hub.git');
  t.after(() => rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));
  const file = join(here, 'src/article/tokens.json');
  mkdirSync(dirname(file), { recursive: true });
  mkdirSync(join(here, 'tools'));
  copyFileSync(script, join(here, 'tools/tokens.mts'));
  const git = (words: string[], time = at('09:00')) => execFileSync('git', words, { cwd: here, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_AUTHOR_DATE: time, GIT_COMMITTER_DATE: time } }).trim();
  const rows = () => JSON.parse(readFileSync(file, 'utf8'));
  const write = (work: object[]) => writeFileSync(file, JSON.stringify(work));
  /** Commit everything, and return its short id. */
  const commit = (time: string, message: string) => {
    git(['add', '.']);
    git(['commit', '--quiet', '--allow-empty', '--message', message], at(time));
    return git(['rev-parse', '--short', 'HEAD']);
  };
  /** The same, straight onto GitHub's main. */
  const merge = (time: string, message: string) => { const id = commit(time, message); git(['push', '--quiet', 'origin', 'HEAD:main']); return id; };
  execFileSync('git', ['init', '--quiet', '--bare', hub]);
  git(['init', '--quiet', '--initial-branch=main']);
  for (const [name, value] of [['user.name', 'Test'], ['user.email', 'test@example.com'], ['commit.gpgsign', 'false'], ['core.autocrlf', 'false']]) git(['config', name, value]);
  git(['remote', 'add', 'origin', hub]);
  write([OLD]);
  merge('09:00', 'Old');

  let made = 0;
  /** Log one reply, with 10 tokens read for each one written. */
  const reply = (time: string, written: number, { session = 'one', cwd = here, folder = here, name = session, id = `reply${made++}` } = {}) => {
    const path = join(home, '.claude/projects', folder.replace(/[^a-zA-Z0-9]/g, '-'), `${name}.jsonl`);
    mkdirSync(dirname(path), { recursive: true });
    const usage = { input_tokens: written, cache_creation_input_tokens: written * 4, cache_read_input_tokens: written * 5, output_tokens: written };
    writeFileSync(path, `${JSON.stringify({ type: 'assistant', timestamp: at(time), sessionId: session, cwd, message: { id, usage } })}\n`, { flag: 'a' });
  };
  const run = (words: string[], cloud?: string, cwd = here) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', join(cwd, 'tools/tokens.mts'), ...words], {
      cwd, encoding: 'utf8', env: { ...process.env, HOME: home, USERPROFILE: home, CLAUDE_CODE_REMOTE: cloud ? 'true' : '', CLAUDE_CODE_REMOTE_SESSION_ID: cloud ?? '' },
    });
    return { code: status, said: stdout + stderr };
  };
  /** It must work, and leave the first row alone. */
  const tokens = (...words: string[]) => { const { code, said } = run(words); assert.equal(code, 0, said); assert.deepEqual(rows()[0], OLD); return said; };
  const inCloud = (session: string, ...words: string[]) => { const { code, said } = run(words, session); assert.equal(code, 0, said); return said; };
  return { home, here, file, git, rows, write, commit, merge, reply, run, tokens, inCloud };
}
/** The parts of each new row that do not depend on when the test is run. */
const brief = (rows: any[]) => rows.slice(1).map(({ title, written, read, commit, soFar }) => ({ title, written, read, ...(commit && { commit }), ...(soFar && { soFar }) }));
/** The sessions of a row, such as "one 5 50". */
const sessions = (row: any) => row.sessions.map((s: any) => `${s.id} ${s.written} ${s.read}`);

describe('npm run tokens', { concurrency: true }, () => {
  test('a branch is one row, however many commits it has, and the merge makes it final', (t) => {
    const { git, rows, commit, merge, reply, tokens } = project(t);
    git(['switch', '--quiet', '--create', 'feature']);
    reply('10:00', 1);
    commit('10:01', 'First try');
    reply('10:02', 2);
    commit('10:03', 'Second try');
    reply('10:04', 4);
    tokens('New thing', 'It is new.');
    const soFar = [{ title: 'New thing', written: 7, read: 70, soFar: true }];
    assert.deepEqual(brief(rows()), soFar);
    tokens();
    assert.deepEqual(brief(rows()), soFar, 'the same again');

    reply('10:05', 8); // a review, just before the merge
    git(['switch', '--quiet', 'main']);
    git(['merge', '--quiet', '--squash', 'feature']);
    const id = merge('10:06', 'New thing (#1)');
    reply('10:07', 16);
    assert.match(tokens(), /Since the last commit: 16 tokens/);
    const done = [{ title: 'New thing', written: 15, read: 150, commit: id }];
    assert.deepEqual(brief(rows()), done);
    assert.equal(rows()[1].date.slice(0, 19), at('10:06').slice(0, 19));
    assert.equal(rows()[1].note, 'It is new.');
    const before = JSON.stringify(rows());
    tokens();
    assert.equal(JSON.stringify(rows()), before, 'the same again');
  });

  test('what is on GitHub counts, even if this copy is behind', (t) => {
    const { git, rows, merge, reply, tokens } = project(t);
    reply('10:00', 1);
    const id = merge('10:01', 'Someone merged this (#2)');
    git(['reset', '--quiet', '--hard', 'HEAD^']);
    git(['update-ref', 'refs/remotes/origin/main', 'HEAD']);
    tokens();
    assert.deepEqual(brief(rows()), [{ title: 'Someone merged this', written: 1, read: 10, commit: id }]);
  });

  test('a waiting row belongs to the commit that brought it, not the next one along', (t) => {
    const { git, file, rows, merge, reply, tokens } = project(t);
    reply('10:00', 1);
    tokens('Mine', 'Words.');
    const mine = readFileSync(file, 'utf8');
    git(['restore', '.']);
    const other = merge('10:01', 'Quick fix'); // without that row, which is still on its branch
    writeFileSync(file, mine);
    reply('10:02', 2);
    tokens();
    const fix = { title: 'Quick fix', written: 1, read: 10, commit: other };
    assert.deepEqual(brief(rows()), [fix, { title: 'Mine', written: 2, read: 20, soFar: true }]);
    const id = merge('10:03', 'Mine (#3)');
    merge('10:04', 'Version 2');
    tokens();
    assert.deepEqual(brief(rows()), [fix, { title: 'Mine', written: 2, read: 20, commit: id }]);
  });

  test('worktrees count, and a run inside one, but not a neighbour with a longer name', (t) => {
    const { here, home, git, rows, reply, tokens, run } = project(t);
    const tree = join(here, '.claude', 'worktrees', 'blue-fox');
    reply('10:00', 1);
    reply('10:01', 2, { session: 'two', cwd: tree, folder: tree });
    const next = join(home, 'here-too');
    reply('10:02', 4, { session: 'three', cwd: next, folder: next });
    tokens('All', '');
    assert.equal(rows()[1].written, 3);
    git(['worktree', 'add', '--quiet', tree]);
    const { code, said } = run(['All', ''], undefined, tree);
    assert.equal(code, 0, said);
    assert.equal(JSON.parse(readFileSync(join(tree, 'src/article/tokens.json'), 'utf8'))[1].written, 3);
  });

  test('a chat that began elsewhere is left out, helpers and copies included', (t) => {
    const { here, home, rows, reply, tokens } = project(t);
    const elsewhere = join(home, 'elsewhere');
    // Its later replies come first in the log, and are inside the project.
    reply('10:05', 1, { session: 'general' });
    reply('10:00', 2, { session: 'general', cwd: elsewhere, id: 'copied' });
    reply('10:06', 4, { session: 'general', name: 'general/subagents/helper' });
    reply('10:00', 2, { session: 'fork', id: 'copied' });
    reply('10:07', 8, { session: 'fork' });
    reply('10:08', 16, { cwd: join(here, 'src') });
    tokens('Work', '');
    assert.equal(rows()[1].written, 24);
    assert.deepEqual(sessions(rows()[1]), ['fork 8 80', 'one 16 160']);
  });

  test('a reply logged several times is counted once, at its highest', (t) => {
    const { rows, reply, tokens } = project(t);
    for (const [name, written] of [['one', 1], ['one', 5], ['copy', 3]] as const) reply('10:00', written, { name, id: 'same' });
    tokens('Work', '');
    assert.deepEqual(brief(rows()), [{ title: 'Work', written: 5, read: 50, soFar: true }]);
  });

  test('cloud counts are listed apart, replaced and not added, and survive a recount', (t) => {
    const { file, rows, merge, reply, tokens, run } = project(t);
    reply('10:00', 1, { session: 'secret-0000001' });
    reply('10:00', 2, { session: 'secret-0000002' });
    tokens('Work', '');
    tokens('--cloud', 'session_01secretAAAAAAA', '1,000', '20,000');
    tokens('--cloud', 'AAAAAAA', '1100', '21000');
    tokens('--cloud', 'cse_01secretBBBBBBB', '5', '50');
    const all = ['0000001 1 10', '0000002 2 20', 'AAAAAAA 1100 21000', 'BBBBBBB 5 50'];
    assert.deepEqual(brief(rows()), [{ title: 'Work', written: 1108, read: 21080, soFar: true }]);
    assert.deepEqual(sessions(rows()[1]), all);
    assert.doesNotMatch(readFileSync(file, 'utf8'), /secret|session_|cse_/, 'only the end of an id is ever written down');
    const id = merge('10:01', 'Work (#4)');
    reply('10:02', 2);
    tokens('Next', '');
    // The session is on the finished row, so that is where its new figure goes.
    tokens('--cloud', 'BBBBBBB', '6', '60');
    all[3] = 'BBBBBBB 6 60';
    assert.deepEqual(brief(rows()), [{ title: 'Work', written: 1109, read: 21090, commit: id }, { title: 'Next', written: 2, read: 20, soFar: true }]);
    assert.deepEqual(sessions(rows()[1]), all);
    for (const wrong of [['AAAAAAA'], ['AAAAAAA', 'many', '5'], ['', '5', '50'], ['session_short', '5', '50'], ['A long chat', '5', '50']]) assert.equal(run(['--cloud', ...wrong]).code, 1);
  });

  test('a cloud session adds itself, and leaves the rest to this computer', (t) => {
    const { git, home, rows, commit, merge, reply, tokens, inCloud, run } = project(t);
    reply('10:00', 1);
    tokens('First', '');
    merge('10:01', 'First (#1)');
    rmSync(join(home, '.claude'), { recursive: true });
    // Now in the cloud, where there are only its own logs, in a folder of another name.
    const away = { session: 'x', cwd: '/home/user', folder: '/home/user' };
    reply('10:02', 10, away);
    git(['switch', '--quiet', '--create', 'cloudy']);
    assert.equal(run([], 'cse_01secretXXXXXXX').code, 1, 'it needs a title');
    inCloud('cse_01secretXXXXXXX', 'Second', 'From afar.');
    reply('10:03', 5, away);
    inCloud('cse_01secretXXXXXXX', 'Second', 'From afar.');
    const waiting = { title: 'First', written: 1, read: 10, soFar: true };
    assert.deepEqual(brief(rows()), [waiting, { title: 'Second', written: 15, read: 150, soFar: true }]);
    assert.deepEqual(sessions(rows()[2]), ['XXXXXXX 15 150']);
    const second = merge('10:04', 'Second (#2)');
    // The same session goes on to a second pull request: only what is new counts.
    reply('10:05', 7, away);
    inCloud('cse_01secretXXXXXXX', 'Third', '');
    assert.deepEqual(sessions(rows()[3]), ['XXXXXXX 7 70']);
    commit('10:06', 'Third');
    // Back on this computer. The log of the first is gone, so its count stands.
    rmSync(join(home, '.claude'), { recursive: true });
    reply('10:07', 3, { session: 'two' });
    tokens();
    const all = brief(rows());
    assert.deepEqual(all.map((r) => [r.title, r.written, r.commit]), [['First', 1, git(['rev-parse', '--short', `${second}^`])], ['Second', 15, second], ['Third', 10, undefined]]);
    assert.deepEqual(rows().slice(1).map(sessions), [['one 1 10'], ['XXXXXXX 15 150'], ['two 3 30', 'XXXXXXX 7 70']]);
    // Told of the whole session from here, it still leaves out what is on the other row.
    tokens('--cloud', 'XXXXXXX', '30', '300');
    assert.deepEqual(rows().slice(1).map(sessions), [['one 1 10'], ['XXXXXXX 15 150'], ['two 3 30', 'XXXXXXX 15 150']]);
  });

  test('a chat with no log here keeps its count, and one that has a log is counted afresh', (t) => {
    const { git, home, here, rows, merge, reply, tokens } = project(t);
    reply('10:00', 1, { session: 'gone' });
    reply('10:01', 2);
    tokens('Work', '');
    assert.deepEqual(sessions(rows()[1]), ['gone 1 10', 'one 2 20']);
    rmSync(join(home, '.claude/projects', here.replace(/[^a-zA-Z0-9]/g, '-'), 'gone.jsonl'));
    reply('10:02', 4);
    tokens();
    assert.deepEqual(sessions(rows()[1]).sort(), ['gone 1 10', 'one 6 60']);
    merge('10:03', 'Work (#1)');
    tokens();
    assert.deepEqual([rows()[1].written, rows()[1].commit], [7, git(['rev-parse', '--short', 'HEAD'])]);
  });

  test('two rows never have the same time, because that is how they are told apart', (t) => {
    const { rows, write, merge, reply, inCloud } = project(t);
    // A row that is waiting, from a clock a little ahead of this one.
    const date = new Date(Date.now() + 60_000).toISOString().replace(/\.\d+Z/, '+00:00');
    write([OLD, { ...OLD, date, commit: undefined, title: 'First', soFar: true }]);
    merge('10:01', 'First (#1)');
    reply('10:02', 1, { session: 'x' });
    for (let i = 0; i < 2; i++) inCloud('cse_01secretXXXXXXX', 'Second', '');
    assert.equal(rows().length, 3);
    assert.equal(Date.parse(rows()[2].date), Date.parse(date) + 1000);
  });

  test('--count prints everything on the computer, and writes nothing', (t) => {
    const { file, reply, run } = project(t);
    reply('08:00', 1000);
    reply('10:00', 234, { session: 'x', cwd: '/home/user', folder: '/home/user' });
    const before = readFileSync(file, 'utf8');
    for (const cloud of [undefined, 'cse_01secretXXXXXXX']) {
      const { code, said } = run(['--count'], cloud);
      assert.equal(code, 0, said);
      assert.match(said, /1,234 written, 12,340 read/);
    }
    assert.equal(readFileSync(file, 'utf8'), before);
  });

  test('it stops, and changes nothing, if GitHub cannot be reached', (t) => {
    const { home, file, reply, run } = project(t);
    reply('10:00', 1);
    rmSync(join(home, 'hub.git'), { recursive: true });
    const before = readFileSync(file, 'utf8'), { code, said } = run(['Work', '']);
    assert.equal(code, 1);
    assert.match(said, /could not reach GitHub/);
    assert.equal(readFileSync(file, 'utf8'), before);
  });
});
