// The release script, in throwaway repositories with a stand-in for GitHub.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../tools/release.mts', import.meta.url));

/** A project with version 1.0.0-rc.1 released, and 1.0.0-rc.2 pushed and ready. */
function project(t: TestContext) {
  const home = mkdtempSync(join(tmpdir(), 'teserae-release-')), hub = join(home, 'hub.git'), here = join(home, 'here');
  t.after(() => rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));
  mkdirSync(here);
  const git = (...words: string[]) => execFileSync('git', words, { cwd: here, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const commit = (version: string, message: string, testing = 'node --version') => {
    writeFileSync(join(here, 'package.json'), JSON.stringify({ version, scripts: { test: testing, build: 'node --version' } }));
    git('add', '.');
    git('commit', '--quiet', '--message', message);
  };
  execFileSync('git', ['init', '--quiet', '--bare', hub]);
  git('init', '--quiet', '--initial-branch=main');
  for (const [name, value] of [['user.name', 'Test'], ['user.email', 'test@example.com'], ['commit.gpgsign', 'false'], ['tag.gpgsign', 'false'], ['core.autocrlf', 'false']]) git('config', name, value);
  git('remote', 'add', 'origin', hub);
  commit('1.0.0-rc.1', 'The first trial');
  git('tag', '--annotate', '--message=1.0.0-rc.1', 'v1.0.0-rc.1');
  commit('1.0.0-rc.2', 'Something new');
  git('push', '--quiet', '--set-upstream', 'origin', 'main', '--tags');
  /** Run the script, typing this. */
  const release = (typed = 'It is better.\n\nyes\n') => new Promise<{ code: number | null; said: string }>((done) => {
    const program = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', script], { cwd: here });
    let said = '';
    for (const out of [program.stdout, program.stderr]) out.on('data', (d) => { said += d; });
    program.stdin.on('error', () => {}); // it may stop before it reads anything
    program.on('close', (code) => done({ code, said }));
    program.stdin.end(typed);
  });
  const released = () => execFileSync('git', ['tag', '--list'], { cwd: hub, encoding: 'utf8' }).trim().split('\n');
  /** It must refuse, say why, and leave no tag anywhere. */
  const refuses = async (why: RegExp, typed?: string) => {
    const before = [released(), git('tag', '--list')];
    const { code, said } = await release(typed);
    assert.equal(code, 1, said);
    assert.match(said, why);
    assert.deepEqual([released(), git('tag', '--list')], before);
  };
  return { git, commit, release, released, refuses, hub, here };
}

// Each has its own repository, so they can all run at once.
describe('npm run release', { concurrency: true }, () => {
  test('a release: shows what is new, then tags it with the description and sends it', async (t) => {
    const { git, release, released } = project(t);
    const { code, said } = await release('Now with "quotes", $money and\n# a second line\n\nYES\n');
    assert.equal(code, 0, said);
    assert.match(said, /1\.0\.0-rc\.2, a trial release, from main/);
    assert.match(said, /New since v1\.0\.0-rc\.1:\s+Something new\n/);
    assert.deepEqual(released(), ['v1.0.0-rc.1', 'v1.0.0-rc.2']);
    assert.equal(git('tag', '--list', '--format=%(objecttype) %(contents)', 'v1.0.0-rc.2'), 'tag Teserae 1.0.0-rc.2\n\nNow with "quotes", $money and\n# a second line');
  });

  test('nothing is released without a description and a yes', async (t) => {
    const { refuses } = project(t);
    await refuses(/needs a description/, '\n');
    await refuses(/did not say yes/, 'It is better.\n\ny\n');
    await refuses(/did not say yes/, 'It is better.\n');
  });

  test('only main and hotfix- branches, exactly as they are on GitHub', async (t) => {
    const { git, commit, refuses, release, here } = project(t);
    writeFileSync(join(here, 'forgotten.txt'), '');
    await refuses(/not committed/);
    rmSync(join(here, 'forgotten.txt'));
    git('switch', '--quiet', '--create', 'feature');
    await refuses(/you are on "feature"/);
    git('switch', '--quiet', '--create', 'hotfix-1', 'main');
    await refuses(/not on GitHub yet/);
    git('push', '--quiet', 'origin', 'hotfix-1');
    commit('1.0.0', 'Fix it');
    await refuses(/not the same as GitHub's/);
    git('push', '--quiet', 'origin', 'hotfix-1');
    const { code, said } = await release();
    assert.equal(code, 0, said);
    assert.match(said, /1\.0\.0, a real release, from hotfix-1/);
  });

  test('the number must be a new one, and later than the last', async (t) => {
    const { git, commit, refuses, release } = project(t);
    const now = (version: string) => { commit(version, version); git('push', '--quiet'); };
    now('1.0.0-rc.1');
    await refuses(/released already/);
    now('0.9.9');
    await refuses(/not newer than 1\.0\.0-rc\.1/);
    now('1.0.0-rc2');
    await refuses(/should look like/);
    now('1.0.0-rc.10');
    assert.equal((await release()).code, 0, 'ten comes after one');
    now('1.0.0-rc.9');
    await refuses(/not newer than 1\.0\.0-rc\.10/);
    now('1.0.0');
    assert.equal((await release()).code, 0, 'the real thing comes after its trials');
  });

  test('it stops if the tests fail, or if GitHub refuses the tag', async (t) => {
    const { git, commit, refuses, hub } = project(t);
    commit('1.0.0-rc.3', 'Break it', 'node -e process.exit(1)');
    git('push', '--quiet');
    await refuses(/npm test failed/);
    commit('1.0.0-rc.3', 'Mend it');
    git('push', '--quiet');
    writeFileSync(join(hub, 'hooks', 'pre-receive'), '#!/bin/sh\necho "not today" >&2\nexit 1\n', { mode: 0o755 });
    await refuses(/did not accept the tag[\s\S]*not today/);
  });
});
