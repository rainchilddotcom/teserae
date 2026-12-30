// Publishes the version in package.json: `npm run release`. RELEASING.md says
// what to do before that. It checks everything first, then asks for a
// description and a "yes". Until then it changes nothing.
//
// All it makes is a tag. GitHub does the rest: see .github/workflows/release.yml.
import { execFileSync, execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const git = (...words: string[]) => execFileSync('git', words, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
function stop(why: string): never {
  console.error(`\nNot released: ${why}`);
  process.exit(1);
}
/** Something to sort by. A trial comes before the real thing, so 1.0.0-rc.2 is older than 1.0.0. */
function parts(version: string): number[] {
  const found = version.match(/^(\d+)\.(\d+)\.(\d+)(?:-rc\.(\d+))?$/);
  if (!found) stop(`"${version}" should look like 1.2.3, or 1.2.3-rc.1 for a trial.`);
  return found.slice(1).map((n) => (n === undefined ? Infinity : Number(n)));
}
function newer(a: string, b: string): boolean {
  const x = parts(a), y = parts(b), i = x.findIndex((n, at) => n !== y[at]);
  return i >= 0 && x[i] > y[i];
}

const version: string = JSON.parse(readFileSync('package.json', 'utf8')).version, tag = `v${version}`;
const trial = parts(version)[3] !== Infinity;

// ---- is it safe? ----
const branch = git('branch', '--show-current');
if (branch !== 'main' && !branch.startsWith('hotfix-')) stop(`you are on "${branch}". Merge it, then release from main.`);
if (git('status', '--porcelain')) stop('some changes are not committed yet.');
try { git('fetch', '--quiet', '--tags', 'origin'); } catch (e) { stop(`could not reach GitHub.\n${(e as { stderr?: string }).stderr ?? e}`); }
let there = '';
try { there = git('rev-parse', '--verify', '--quiet', `refs/remotes/origin/${branch}`); } catch { stop(`"${branch}" is not on GitHub yet. Push it first.`); }
if (git('rev-parse', 'HEAD') !== there) stop(`this copy of "${branch}" is not the same as GitHub's. Push or pull first.`);
if (git('tag', '--list', tag)) stop(`${tag} has been released already. Change the number: npm version <number> --no-git-tag-version`);
let last = '';
try { last = git('describe', '--tags', '--abbrev=0', '--match', 'v*'); } catch { /* the first release */ }
if (last && !newer(version, last.slice(1))) stop(`${version} is not newer than ${last.slice(1)}.`);

// ---- does it work? ----
for (const command of ['npm test', 'npm run build']) {
  console.log(`\nRunning ${command}...`);
  try { execSync(command, { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', maxBuffer: 1 << 28 }); } catch (e) {
    console.error((e as { stdout?: string }).stdout, (e as { stderr?: string }).stderr);
    stop(`${command} failed.`);
  }
}

// ---- is it what you want? ----
console.log(`\n${version}, ${trial ? 'a trial release' : 'a real release'}, from ${branch}. It replaces the game on the public page.`);
console.log(`\nNew since ${last || 'the beginning'}:\n${git('log', '--no-merges', '--format=  %s', last ? `${last}..HEAD` : 'HEAD') || '  nothing'}`);

const answers = createInterface({ input: process.stdin })[Symbol.asyncIterator]();
const answer = async () => { const { value, done } = await answers.next(); return done ? undefined : (value as string).trim(); };
console.log('\nDescribe it in a line or two, for the release page. Finish with an empty line:');
const lines: string[] = [];
for (let line = await answer(); line; line = await answer()) lines.push(line);
if (!lines.length) stop('it needs a description.');
console.log(`Publish ${version}? Type yes:`);
if ((await answer())?.toLowerCase() !== 'yes') stop('you did not say yes.');

// The workflow puts everything after the first line on the release page.
execFileSync('git', ['tag', '--annotate', '--cleanup=whitespace', '--file=-', tag], { input: `Teserae ${version}\n\n${lines.join('\n')}\n` });
try { git('push', '--quiet', 'origin', `refs/tags/${tag}`); } catch (e) {
  git('tag', '--delete', tag); // so that it can be tried again
  stop(`GitHub did not accept the tag.\n${(e as { stderr?: string }).stderr ?? e}`);
}
console.log(`\n${tag} is on its way. Watch it under Actions: https://github.com/rainchilddotcom/teserae/actions`);
process.exit(0); // or it would wait for more typing
