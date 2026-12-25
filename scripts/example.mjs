/**
 * The example as a reader would have it: a folder of its own, with this package from its archive. It is built, and then its
 * pages are looked at. `npm run example`, or `npm run example -- <folder>` to keep it there.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const kept = process.argv[2] && resolve(process.argv[2]);
const dir = kept ?? mkdtempSync(join(tmpdir(), 'footprint-docs-example-'));
const run = (command, args, cwd = dir) => execFileSync(command, args, { cwd, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' });

mkdirSync(dir, { recursive: true });
cpSync(join(root, 'example'), dir, { recursive: true });
const [{ filename }] = JSON.parse(run('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', dir], root));
// This archive, and not the one that example/package.json names.
run('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts', `./${filename}`]);
// A guide that names something which the library does not have yet.
writeFileSync(join(dir, 'site/content/docs/guides/later.md'), '---\ntitle: Later\n---\n\nThen `pour()`, and look at the `index()`.\n');
// A page with every part that a page of Starlight can have, and its text.
copyFileSync(join(root, 'test/pages/parts.mdx'), join(dir, 'site/content/docs/guides/parts.mdx'));
run('npm', ['run', 'build']);

const page = (path) => readFileSync(join(dir, 'dist', path), 'utf8');
const brew = page('api/tea/functions/brew/index.html');
assert.match(brew, /<a href="\/tea\/api\/tea\/kettle\/classes\/Kettle\/">/, 'a name in a comment is no link');
assert.match(brew, /<a href="\/tea\/guides\/a-good-cup\/">A good cup<\/a>/, 'the page does not name its guide');
assert.match(brew, /<a href="\/tea\/features\/make-a-cup\/">Make a cup<\/a>/, 'the page does not name its feature');
assert.match(brew, /data-pagefind-weight="10"/, 'the search does not hear the title');
assert.match(brew, /<link rel="stylesheet" href="\/tea\/reference\.css"/, 'the page has no look');
assert.match(brew, /<a [^>]*href="\/tea\/api\/tea\/"[^>]*aria-current="true"|<a [^>]*aria-current="true"[^>]*href="\/tea\/api\/tea\/"/, 'the menu does not mark the door');
assert.equal(page('reference.css'), readFileSync(join(root, 'reference.css'), 'utf8'));
const guide = page('guides/a-good-cup/index.html');
assert.match(guide, /<a href="\/tea\/api\/tea\/functions\/brew\/"><code[^>]*>brew\(\)<\/code><\/a>/, 'a name in a guide is no link');
assert.match(guide, /<a href="\/tea\/api\/tea\/interfaces\/BrewOptions\/#minutes">/);
assert.match(guide, /font-weight:600/, 'the menu does not mark the feature of the guide');
const feature = page('features/make-a-cup/index.html');
assert.match(feature, /<a href="\/tea\/api\/tea\/functions\/brew\/">brew\(\)<\/a>/, 'there is no card');
assert.match(feature, /<summary>3 more options<\/summary>/);
assert.match(feature, /kettle\.<wbr>boil\(\)/);
assert.match(page('api/tea/functions/brew.md'), /^# brew\(\)\n/);
assert.match(page('api/llms.txt'), /- \[brew\(\)\]\(https:\/\/tea\.example\/tea\/api\/tea\/functions\/brew\.md\)/);
assert.match(page('api/functions/tea.brew.html'), /location\.replace\("\/tea\/api\/tea\/functions\/brew\/"/);
assert.ok(existsSync(join(dir, 'dist/pagefind')), 'there is no search');
assert.match(brew, /<h2 id="definition">[^]*?class="sl-anchor-link" href="#definition"/, 'the headings of a page have no links');
assert.doesNotMatch(page('guides/later/index.html'), /href="\/tea\/api\/tea\/functions/);

// The text of each page, for an AI agent. When Starlight writes one of its parts in another way, `parts.md` is not the same any more.
assert.equal(page('guides/parts.md'), readFileSync(join(root, 'test/pages/parts.md'), 'utf8'));
assert.equal(page('llms.txt'), readFileSync(join(root, 'test/pages/llms.txt'), 'utf8'));
assert.match(brew, /<copy-for-agent [^>]*><a href="\/tea\/api\/tea\/functions\/brew\.md"[^>]*>/, 'a page of the reference has no button');
assert.match(guide, /<link rel="alternate" type="text\/markdown" href="\/tea\/guides\/a-good-cup\.md">/, 'the head of a guide does not name its text');
assert.match(guide, /customElements\.define\(`copy-for-agent`|<script type="module" src="[^"]*CopyForAgent/, 'the button has no script');
assert.match(page('api/tea/functions/brew.md'), /^# brew\(\)\n\nFrom the docs of tea: https:\/\/tea\.example\/tea\/api\/tea\/functions\/brew\/\n\nFunction from `tea`\n/);
assert.match(page('features/make-a-cup.md'), /\n\*\*3 more options\*\*\n/, 'the text of a card has lost its other options');
assert.doesNotMatch(page('404.html'), /copy-for-agent/);

// Astro keeps a finished guide, and its links must be the ones of the names that there are now. `index` is a hard name for a page.
appendFileSync(join(dir, 'library/tea.ts'), '\n/** Pours. */\nexport function pour(): void {}\n/** All teas. */\nexport function index(): void {}\n');
run('npm', ['run', 'build']);
const later = page('guides/later/index.html');
for (const at of ['pour', 'index-']) {
  assert.ok(later.includes(`<a href="/tea/api/tea/functions/${at}/">`), `after a second build the guide has no link to ${at}`);
  assert.ok(existsSync(join(dir, `dist/api/tea/functions/${at}/index.html`)), at);
}
console.log(`The example is built and right${kept ? `: ${dir}` : ''}.`);
if (!kept) rmSync(dir, { recursive: true });
