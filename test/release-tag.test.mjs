// Which releases may go to npm: scripts/release-tag.sh, on shallow copies of a small repository, as GitHub makes them.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/release-tag.sh', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'release-tag-'));
after(() => rmSync(dir, { recursive: true }));

const up = join(dir, 'up');
mkdirSync(up);
const who = ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false'];
const git = (cwd, ...args) => execFileSync('git', [...who, ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const version = (name) => {
  writeFileSync(join(up, 'package.json'), JSON.stringify({ version: name }));
  git(up, 'add', 'package.json');
  git(up, 'commit', '-m', name);
  git(up, 'tag', `v${name}`);
};

git(up, 'init', '-b', 'main');
version('0.0.1');
version('0.0.2');
git(up, 'switch', '-c', 'side');
version('0.0.3');
version('0.0.4');
git(up, 'switch', 'main');
git(up, 'merge', '--no-ff', '-m', 'merge', 'side');
version('0.0.5');
git(up, 'tag', 'v9.9.9');
git(up, 'switch', '-c', 'out', 'v0.0.2');
version('0.0.6');
git(up, 'switch', '--orphan', 'lone');
version('0.0.7');
git(up, 'switch', 'main');
// A tag with the name of the branch, at a commit that main never was at.
git(up, 'tag', 'main', 'v0.0.6');

const cases = [
  ['v0.0.5', 'the newest commit of main', /^v0\.0\.5 is the version/, 0],
  ['v0.0.2', 'an older commit of main', /^v0\.0\.2 is the version/, 0],
  ['v9.9.9', 'a tag that is not the version', /^::error::The tag is v9\.9\.9, but package\.json says v0\.0\.5\./, 1],
  ['v0.0.4', 'a commit inside a merged pull request', /^::error::main was never at/, 1],
  ['v0.0.6', 'a commit that is not on main, with a tag called main on it', /^::error::main was never at/, 1],
  ['v0.0.7', 'a commit with no shared history', /^::error::main was never at/, 1],
];
for (const [tag, name, says, status] of cases) {
  test(`${status ? 'refused' : 'may go'}: ${name}`, () => {
    const copy = join(dir, tag);
    git(dir, 'clone', '--depth', '1', '--branch', tag, `file://${up}`, copy);
    const run = spawnSync('bash', [script], { cwd: copy, encoding: 'utf8', env: { ...process.env, TAG: tag, GITHUB_SHA: git(copy, 'rev-parse', 'HEAD') } });
    assert.match(run.stdout, says, run.stderr);
    assert.equal(run.status, status);
  });
}
