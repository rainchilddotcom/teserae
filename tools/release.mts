// Prepares a new version for release: `npm run release -- 1.0.1`. RELEASING.md says
// what the numbers mean. It counts the AI tokens, changes the version, checks
// everything, then asks for a description and a "yes". Only then does it send
// anything: a branch, for you to make into a pull request.
//
// Merging that publishes it. GitHub does the rest: see .github/workflows/release.yml.
import { execFileSync, execSync, spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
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

const version = process.argv[2] ?? '', tag = `v${version}`, release = `release-${version}`;
const trial = parts(version)[3] !== Infinity;

// ---- is it safe? ----
const branch = git('branch', '--show-current');
if (branch !== 'main' && !branch.startsWith('hotfix-')) stop(`you are on "${branch}". Merge it, then release from main.`);
if (git('status', '--porcelain')) stop('some changes are not committed yet.');
try { git('fetch', '--quiet', '--tags', '--prune', 'origin'); } catch (e) { stop(`could not reach GitHub.\n${(e as { stderr?: string }).stderr ?? e}`); }
const exists = (ref: string) => { try { return git('rev-parse', '--verify', '--quiet', ref); } catch { return ''; } };
const there = exists(`refs/remotes/origin/${branch}`);
if (!there) stop(`"${branch}" is not on GitHub yet. Push it first.`);
if (git('rev-parse', 'HEAD') !== there) stop(`this copy of "${branch}" is not the same as GitHub's. Push or pull first.`);
if (exists(`refs/tags/${tag}`)) stop(`${tag} has been released already. Choose another number.`);
if (exists(`refs/remotes/origin/${release}`) || exists(`refs/heads/${release}`)) stop(`there is a branch called ${release} already. Merge its pull request, or delete the branch here and on GitHub.`);
let last = '';
try { last = git('describe', '--tags', '--abbrev=0', '--match', 'v*'); } catch { /* the first release */ }
if (last && !newer(version, last.slice(1))) stop(`${version} is not newer than ${last.slice(1)}.`);

// ---- does it work? ----
/** From here on there are changes to undo. Nothing else had changed, so these are all ours. */
function undo(why: string): never {
  git('reset', '--quiet', '--hard', there);
  if (git('branch', '--show-current') !== branch) { git('switch', '--quiet', branch); git('branch', '--quiet', '--delete', '--force', release); }
  stop(why);
}
function run(command: string): string {
  console.log(`\nRunning ${command}...`);
  try { return execSync(command, { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', maxBuffer: 1 << 28 }); } catch (e) {
    console.error((e as { stdout?: string }).stdout, (e as { stderr?: string }).stderr);
    undo(`${command} failed.`);
  }
}
const project = readFileSync('package.json', 'utf8');
writeFileSync('package.json', project.replace(/("version": ?)"[^"]*"/, `$1"${version}"`));
// The chart follows main, so a hotfix leaves it alone.
if (branch === 'main') console.log(run('npm run --silent tokens'));
for (const command of ['npm test', 'npm run build']) run(command);

// ---- is it what you want? ----
console.log(`\n${version}, ${trial ? 'a trial release' : 'a real release'}, from ${branch}. It will replace the game on the public page.`);
console.log(`\nNew since ${last || 'the beginning'}:\n${git('log', '--no-merges', '--format=  %s', last ? `${last}..HEAD` : 'HEAD') || '  nothing'}`);

const answers = createInterface({ input: process.stdin })[Symbol.asyncIterator]();
const answer = async () => { const { value, done } = await answers.next(); return done ? undefined : (value as string).trim(); };
console.log('\nDescribe it in a line or two, for the release page. Finish with an empty line:');
const lines: string[] = [];
for (let line = await answer(); line; line = await answer()) lines.push(line);
if (!lines.length) undo('it needs a description.');
console.log(`Send ${version} to GitHub, ready to merge? Type yes:`);
if ((await answer())?.toLowerCase() !== 'yes') undo('you did not say yes.');

// The workflow looks for the first line, and puts the rest on the release page.
const title = `Teserae ${version}`, description = lines.join('\n');
writeFileSync('RELEASE.md', `${title}\n\n${description}\n`);
try {
  git('switch', '--quiet', '--create', release);
  git('add', '--all');
  git('commit', '--quiet', '--message', title);
  git('push', '--quiet', 'origin', release);
} catch (e) { undo(`GitHub did not accept the branch.\n${(e as { stderr?: string }).stderr ?? e}`); }
git('switch', '--quiet', branch);
git('branch', '--quiet', '--delete', '--force', release); // GitHub has it now

const page = `https://github.com/rainchilddotcom/teserae/compare/${branch}...${release}?${new URLSearchParams({ expand: '1', title, body: description })}`;
console.log(`\n${version} is ready. Create the pull request, then merge it to publish:\n${page}`);
if (process.stdout.isTTY) {
  const [program, ...words] = { win32: ['rundll32', 'url.dll,FileProtocolHandler'], darwin: ['open'] }[process.platform as string] ?? ['xdg-open'];
  spawn(program, [...words, page], { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); // the address is above, if no browser opens
}
setTimeout(() => process.exit(0), 500); // or it would wait for more typing
