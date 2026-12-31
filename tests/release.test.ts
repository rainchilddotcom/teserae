// The release script, in throwaway repositories with a stand-in for GitHub.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../tools/release.mts', import.meta.url));

const workflow = readFileSync(new URL('../.github/workflows/release.yml', import.meta.url), 'utf8').replace(/\r/g, '');

/** A project with version 1.0.0-rc.1 released, and something new since. */
function project(t: TestContext) {
  const home = mkdtempSync(join(tmpdir(), 'teserae-release-')), hub = join(home, 'hub.git'), here = join(home, 'here');
  t.after(() => rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));
  mkdirSync(here);
  const git = (...words: string[]) => execFileSync('git', words, { cwd: here, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const commit = (message: string, testing = 'node --version') => {
    writeFileSync(join(here, 'count.mjs'), "import { writeFileSync } from 'node:fs';\nwriteFileSync('tokens.json', '[1]');\nconsole.log('counted the tokens');\n");
    writeFileSync(join(here, 'tokens.json'), '[]');
    writeFileSync(join(here, 'package.json'), JSON.stringify({ version: '1.0.0-rc.1', scripts: { tokens: 'node count.mjs', test: testing, build: 'node --version' }, other: 'kept' }, null, 2));
    git('add', '.');
    git('commit', '--quiet', '--allow-empty', '--message', message);
  };
  execFileSync('git', ['init', '--quiet', '--bare', hub]);
  git('init', '--quiet', '--initial-branch=main');
  for (const [name, value] of [['user.name', 'Test'], ['user.email', 'test@example.com'], ['commit.gpgsign', 'false'], ['tag.gpgsign', 'false'], ['core.autocrlf', 'false']]) git('config', name, value);
  git('remote', 'add', 'origin', hub);
  commit('The first trial');
  git('tag', 'v1.0.0-rc.1');
  commit('Something new');
  git('push', '--quiet', '--set-upstream', 'origin', 'main', '--tags');
  /** Run the script for this version, typing this. */
  const release = (version = '1.0.0-rc.2', typed = 'It is better.\n\nyes\n') => new Promise<{ code: number | null; said: string }>((done) => {
    const program = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', script, ...(version ? [version] : [])], { cwd: here });
    let said = '';
    for (const out of [program.stdout, program.stderr]) out.on('data', (d) => { said += d; });
    program.stdin.on('error', () => {}); // it may stop before it reads anything
    program.on('close', (code) => done({ code, said }));
    program.stdin.end(typed);
  });
  /** Everything on GitHub, and everything here. */
  const state = () => [execFileSync('git', ['for-each-ref'], { cwd: hub, encoding: 'utf8' }), git('for-each-ref', 'refs/heads', 'refs/tags'), git('branch', '--show-current'), git('status', '--porcelain')];
  /** It must refuse, say why, and leave everything as it was. */
  const refuses = async (why: RegExp, version?: string, typed?: string) => {
    const before = state(), { code, said } = await release(version, typed);
    assert.equal(code, 1, said);
    assert.match(said, why);
    assert.deepEqual(state(), before);
  };
  return { git, commit, release, refuses, state, hub, here };
}

// Each has its own repository, so they can all run at once.
describe('npm run release', { concurrency: true }, () => {
  test('a release: sends a branch with the version, the tokens and the description, and no tag', async (t) => {
    const { git, release, here } = project(t);
    const { code, said } = await release('1.0.0-rc.2', 'Now with "quotes", $money and\n# a second line\n\nYES\n');
    assert.equal(code, 0, said);
    assert.match(said, /1\.0\.0-rc\.2, a trial release, from main/);
    assert.match(said, /New since v1\.0\.0-rc\.1:\s+Something new\n/);
    assert.match(said, /counted the tokens/);
    assert.match(said, /\/compare\/main\.\.\.release-1\.0\.0-rc\.2\?expand=1&title=Teserae\+1\.0\.0-rc\.2&body=Now\+with\+%22quotes%22%2C\+%24money\+and%0A%23\+a\+second\+line/);
    const there = 'origin/release-1.0.0-rc.2';
    assert.equal(git('show', `${there}:RELEASE.md`), 'Teserae 1.0.0-rc.2\n\nNow with "quotes", $money and\n# a second line');
    assert.equal(git('show', `${there}:tokens.json`), '[1]');
    assert.equal(git('show', `${there}:package.json`), readFileSync(join(here, 'package.json'), 'utf8').replace('rc.1', 'rc.2'));
    assert.equal(git('log', '--format=%s', `origin/main..${there}`), 'Teserae 1.0.0-rc.2');
    // Here, all is as it was.
    assert.deepEqual([git('branch', '--show-current'), git('status', '--porcelain'), git('tag', '--list'), git('branch', '--list', 'release-*')], ['main', '', 'v1.0.0-rc.1', '']);
  });

  test('nothing is sent without a description and a yes', async (t) => {
    const { refuses, here } = project(t);
    await refuses(/needs a description/, undefined, '\n');
    await refuses(/did not say yes/, undefined, 'It is better.\n\ny\n');
    await refuses(/did not say yes/, undefined, 'It is better.\n');
    assert.ok(!existsSync(join(here, 'RELEASE.md')));
  });

  test('only from main and hotfix- branches, exactly as they are on GitHub', async (t) => {
    const { git, commit, refuses, release, here } = project(t);
    writeFileSync(join(here, 'forgotten.txt'), '');
    await refuses(/not committed/);
    rmSync(join(here, 'forgotten.txt'));
    git('switch', '--quiet', '--create', 'feature');
    await refuses(/you are on "feature"/);
    git('switch', '--quiet', '--create', 'hotfix-1', 'main');
    await refuses(/not on GitHub yet/);
    git('push', '--quiet', 'origin', 'hotfix-1');
    commit('Fix it');
    await refuses(/not the same as GitHub's/);
    git('push', '--quiet', 'origin', 'hotfix-1');
    const { code, said } = await release('1.0.0');
    assert.equal(code, 0, said);
    assert.match(said, /1\.0\.0, a real release, from hotfix-1/);
    assert.match(said, /\/compare\/hotfix-1\.\.\.release-1\.0\.0\?/);
    assert.doesNotMatch(said, /counted the tokens/, 'the chart follows main');
  });

  test('the number must be a new one, and later than the last', async (t) => {
    const { git, refuses, release } = project(t);
    await refuses(/should look like/, '');
    await refuses(/should look like/, '1.0.0-rc2');
    await refuses(/released already/, '1.0.0-rc.1');
    await refuses(/not newer than 1\.0\.0-rc\.1/, '0.9.9');
    assert.equal((await release('1.0.0-rc.10')).code, 0, 'ten comes after one');
    await refuses(/a branch called release-1\.0\.0-rc\.10 already/, '1.0.0-rc.10');
    git('tag', 'v1.0.0-rc.10');
    git('push', '--quiet', '--tags');
    await refuses(/not newer than 1\.0\.0-rc\.10/, '1.0.0-rc.9');
    assert.equal((await release('1.0.0')).code, 0, 'the real thing comes after its trials');
  });

  test('it stops if the tests fail, or if GitHub refuses the branch', async (t) => {
    const { git, commit, refuses, hub } = project(t);
    commit('Break it', 'node -e process.exit(1)');
    git('push', '--quiet');
    await refuses(/npm test failed/);
    commit('Mend it');
    git('push', '--quiet');
    writeFileSync(join(hub, 'hooks', 'pre-receive'), '#!/bin/sh\necho "not today" >&2\nexit 1\n', { mode: 0o755 });
    await refuses(/did not accept the branch[\s\S]*not today/);
  });

  test('GitHub publishes a merged release once, and nothing else', (t) => {
    const { git, here } = project(t);
    assert.match(workflow, /\n  push:\n    branches: \[main, 'hotfix-\*'\]\n    paths: \[RELEASE\.md\]\n/, 'other merges do not even start it');
    // The step itself, run as GitHub would.
    const step = workflow.match(/run: \|\n((?: {10}.*\n)+)/)![1].replace(/^ {10}/gm, '');
    assert.match(step, /GITHUB_OUTPUT/);
    writeFileSync(join(here, 'step.sh'), step);
    const found = () => {
      writeFileSync(join(here, 'output'), '');
      // Through Git, which has a bash of its own on Windows. The one Windows finds may be for Linux.
      execFileSync('git', ['-c', 'alias.step=!bash -e -o pipefail step.sh', 'step'], { cwd: here, env: { ...process.env, GITHUB_OUTPUT: 'output' }, stdio: ['ignore', 'ignore', 'pipe'] });
      return readFileSync(join(here, 'output'), 'utf8').trim();
    };
    const set = (version: string, first: string) => {
      writeFileSync(join(here, 'package.json'), JSON.stringify({ version }));
      writeFileSync(join(here, 'RELEASE.md'), `${first}\n\nIt is better.\n`);
    };
    assert.equal(found(), '', 'no release has been prepared');
    set('1.0.0-rc.2', 'Teserae 1.0.0-rc.1');
    assert.equal(found(), '', 'only the number was changed');
    set('1.0.0-rc.2', 'Teserae 1.0.0-rc.2');
    assert.equal(found(), 'tag=v1.0.0-rc.2');
    git('tag', 'v1.0.0-rc.2');
    assert.equal(found(), '', 'it is out already');
  });
});
