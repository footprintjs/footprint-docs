/** The last step of the build: the texts of a finished site, and the list of its pages. The site here is a few files. */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { listOf, pagesOf } from '../src/index.ts';
import { pageTexts } from '../src/starlight/index.ts';
import { reference } from './shop.mjs';

const about = 'Sells things.';
const button = (to) => `<copy-for-agent class="copy-for-agent"><a href="${to}" type="text/markdown">text</a><button hidden>Copy</button></copy-for-agent>`;
const MENU = ['', ['Begin', ['/shop/guides/open/', '/shop/guides/open/#key', '/shop/film/', 'https://b.dev/']], ['Names', ['/shop/api/', '/shop/api/shop/']]]
  .filter(Boolean).map(([label, items]) => `<li><details><summary><span class="group-label">${label}</span></summary><ul>${items.map((to) => `<li><a href="${to}">To ${to}</a></li>`).join('')}</ul></details></li>`).join('');
const page = (title, { to, line = about, body = '<p>Words.</p>' } = {}) =>
  `<html><head><meta name="description" content="${line}"></head><body><nav id="starlight__sidebar"><ul class="top-level">${MENU}</ul></nav><main><h1 id="_top">${title}</h1>${to ? button(to) : ''}<div class="sl-markdown-content">${body}</div></main></body></html>`;
const SITE = {
  'guides/open/index.html': page('Open a shop', { to: '/shop/guides/open.md', line: 'How to begin.', body: '<p>See <a href="/shop/api/">all</a>.</p>' }),
  'guides/close/index.html': page('Close it', { to: '/shop/guides/close.md' }),
  'index.html': page('shop', { to: '/shop/index.md', line: 'Welcome.' }),
  // In the menu, and without the button.
  'film/index.html': page('A film', { line: 'Look.', body: '<video></video>' }),
  '404.html': '<html><head></head><body>Lost</body></html>',
  'api/index.html': page('API reference', { to: '/shop/api.md' }),
  'api/shop/functions/print/index.html': page('print()', { to: '/shop/api/shop/functions/print.md' }),
  'api/shop/functions/print.md': pagesOf(reference).find(({ id }) => id === 'api/shop/functions/print').text,
  'api/llms.txt': listOf(reference),
};
/** Builds a site out of these files, and gives back what is there afterwards. */
function build(change = {}, made = reference) {
  const dir = mkdtempSync(join(tmpdir(), 'page-texts-'));
  try {
    for (const [file, text] of Object.entries({ ...SITE, ...change })) {
      if (text === undefined) continue;
      mkdirSync(dirname(join(dir, file)), { recursive: true });
      writeFileSync(join(dir, file), text);
    }
    pageTexts({ reference: () => made, about }).hooks['astro:build:done']({ dir: pathToFileURL(`${dir}/`) });
    const read = (file) => (existsSync(join(dir, file)) ? readFileSync(join(dir, file), 'utf8') : undefined);
    return Object.fromEntries(['guides/open.md', 'guides/close.md', 'index.md', 'film.md', 'api.md', 'api/shop/functions/print.md', 'llms.txt', ...Object.keys(SITE)].map((file) => [file, read(file)]));
  } finally {
    rmSync(dir, { recursive: true });
  }
}

test('each page with the button has its text beside it, and its head says where', () => {
  const site = build();
  assert.equal(site['guides/open.md'], '# Open a shop\n\nFrom the docs of shop 1.2.3: https://a.dev/shop/guides/open/\n\nSee [all](https://a.dev/shop/api/).\n\nAll pages of these docs: https://a.dev/shop/llms.txt\n'.replace('1.2.3', reference.book.version));
  assert.match(site['index.md'], /^# shop\n\nFrom the docs of shop [\d.]+: https:\/\/a\.dev\/shop\/\n/);
  assert.match(site['guides/open/index.html'], /<link rel="alternate" type="text\/markdown" href="\/shop\/guides\/open\.md"><\/head>/);
  assert.equal(site['film.md'], undefined);
  assert.equal(site['film/index.html'], SITE['film/index.html']);
});

test('a page of the reference keeps the text that was made from the code, between the same two lines', () => {
  const [before, after] = [SITE, build()].map((site) => site['api/shop/functions/print.md']);
  const [title, ...rest] = before.trimEnd().split('\n');
  assert.equal(after, [title, '', `From the docs of shop ${reference.book.version}: https://a.dev/shop/api/shop/functions/print/`, ...rest, '', 'All pages of these docs: https://a.dev/shop/llms.txt', ''].join('\n'));
  assert.match(build()['api.md'], /^# API reference\n/);
});

test('llms.txt has the pages in the order of the menu, then the others, and then the list of all names', () => {
  assert.equal(build()['llms.txt'], `# shop ${reference.book.version}

> Sells things.

## Begin

- [Open a shop](https://a.dev/shop/guides/open.md): How to begin.
- [A film](https://a.dev/shop/film/): Look.
- [To https://b.dev/](https://b.dev/)

## Other pages

- [Close it](https://a.dev/shop/guides/close.md)
- [shop](https://a.dev/shop/index.md): Welcome.

## The names of the library

- [Every name](https://a.dev/shop/api/llms.txt): One line about each, with a link to its text.
`);
});

test('a mistake stops the build, and the message has the page', () => {
  for (const [change, says] of [
    [{ 'guides/open/index.html': page('Open', { to: '/shop/guides/open.md', body: '<p>a</p><form></form>' }) }, /There is no text of the page \/shop\/guides\/open\/: <form>, and the text of the page would lose it\./],
    [{ 'guides/open/index.html': page('Open', { to: '/shop/guides/open.md', body: ' ' }) }, /no text of the page \/shop\/guides\/open\/: it has no words\./],
    [{ 'guides/open/index.html': page('Open', { to: '/guides/open.md' }) }, /The button of \/shop\/guides\/open\/ leads to \/guides\/open\.md, and the text is at \/shop\/guides\/open\.md\./],
    [{ 'llms.txt': 'mine' }, /has an llms\.txt already/],
    [{ 'api/llms.txt': undefined }, /There is no \/shop\/api\/llms\.txt/],
    [Object.fromEntries(Object.keys(SITE).filter((file) => file.endsWith('.html')).map((file) => [file, page('x')])), /found no page with the button/],
  ]) assert.throws(() => build(change), says);
});
