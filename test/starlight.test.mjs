/** The steps of the build of a site, one by one. The example is a whole site: `npm run example`. */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { createReference, typedocAddresses } from '../src/index.ts';
import { linkedNames, quiet, referencePages, textList, textPages, withReference } from '../src/starlight/index.ts';
import { dot, guidesOf, homeOf, onRequest } from '../src/starlight/menu.ts';
import { options, reference } from './shop.mjs';

const { book } = reference;
const own = () => reference;

const load = async (html, made = own) => {
  const stored = [];
  const context = { store: { set: (one) => stored.push(one) }, parseData: async ({ data }) => data, generateDigest: String, renderMarkdown: async () => ({ html }), config: { build: { assets: '_astro' } } };
  await withReference({ name: 'docs', load: async () => stored.push('the docs') }, made).load(context);
  return stored;
};

test('the docs get each page with its look and its place in the search, after their own pages', async () => {
  const [docs, ...stored] = await load('<p>a</p><script type="module" src="/shop/_astro/ec.a1.js"></script>');
  assert.equal(docs, 'the docs');
  assert.equal(stored.length, 1 + book.doors.length + book.entries.length);
  for (const { id, data, filePath } of stored) {
    assert.ok(data.pagefind && data.editUrl === false && data.head.some(({ attrs }) => attrs.href === '/shop/reference.css'), id);
    assert.equal(filePath, `src/content/docs/${id === 'api' ? 'api/index' : id}.md`);
  }
  const [first] = (await load('<p>a</p>', () => createReference({ ...options, path: 'docs/api' }))).slice(1);
  assert.equal(first.filePath, 'src/content/docs/docs/api/index.md');
});

test('a page with something strange on it stops the build', async () => {
  await assert.rejects(load('<p>a<img src="x"></p>'), /The page api has <img>, which no page of the reference may have/);
  // The script of a site that begins somewhere else.
  await assert.rejects(load('<script type="module" src="/_astro/ec.a1.js"></script>'), /<script>/);
});

test('each name and each door has its plain text at an address of its own, and the overview has none', async () => {
  const { getStaticPaths, GET } = textPages(own);
  const paths = await getStaticPaths();
  assert.deepEqual(paths.map(({ params }) => params.page), [...book.doors, ...book.entries].map(({ at }) => at));
  const text = await GET(paths.at(-1));
  assert.match(await text.text(), /^# closeAll\(\)\n/);
  assert.equal(text.headers.get('content-type'), 'text/markdown; charset=utf-8');
  const list = await textList(own)({});
  assert.match(await list.text(), /every name/);
  assert.equal(list.headers.get('content-type'), 'text/plain; charset=utf-8');
});

test('a section links a name once, and never inside a link, a heading or a block of code, and never to its own page', () => {
  const [plugin, parents, links] = [linkedNames(reference), new Map(), []];
  const at = (path) => ({
    fileURL: new URL(`file:///site/src/content/docs/${path}`), parent: (one) => parents.get(one), textContent: (one) => one.text,
    wrapNode: (one, link) => links.push(`${one.text} ${link.properties.href}`),
  });
  const visit = (tagName, text, inside, path = 'guides/a.mdx') => { const one = { type: 'element', tagName, text }; if (inside) parents.set(one, { type: 'element', tagName: inside }); plugin.element.visit(one, at(path)); };
  plugin.before();
  visit('code', 'print()', 'p');
  visit('code', 'print()', 'p');
  for (const closed of ['a', 'pre', 'h2']) visit('code', 'shop.sell()', closed);
  visit('code', 'npm install', 'p');
  visit('h2', 'Next');
  visit('code', 'print()', 'p');
  visit('code', 'print()', 'p', 'api/shop/functions/print.md');
  visit('code', 'shop.sell()', 'p');
  // On the page of Shop, `sell()` is its own method.
  visit('h2', 'Next');
  visit('code', 'sell()', 'p', 'api/shop/classes/Shop.md');
  const link = 'print() /shop/api/shop/functions/print/';
  assert.deepEqual(links, [link, link, 'shop.sell() /shop/api/shop/classes/Shop/#sell']);
});

test('the search hears the title of a page of the reference, and its text only softly', () => {
  const page = '<main data-pagefind-body class="a"><h1 id="_top" class="b">x</h1></main>';
  assert.equal(quiet(page, false), '<main data-pagefind-body data-pagefind-weight="0.1" class="a"><h1 id="_top" data-pagefind-weight="10" class="b">x</h1></main>');
  assert.match(quiet(page, true), /<h1 id="_top" data-pagefind-weight="5"/);
  assert.throws(() => quiet('<main><h1 id="_top">x</h1></main>', false), /no main part/);
});

const built = (run) => {
  const dir = mkdtempSync(join(tmpdir(), 'footprint-docs-'));
  try {
    for (const { at } of [...book.entries, ...book.doors]) {
      mkdirSync(join(dir, 'api', at), { recursive: true });
      writeFileSync(join(dir, 'api', at, 'index.html'), '<main data-pagefind-body><h1 id="_top">x</h1></main>');
    }
    run(dir, (more = {}) => referencePages({ reference: own, ...more }).hooks['astro:build:done']({ dir: pathToFileURL(`${dir}/`) }));
  } finally { rmSync(dir, { recursive: true }); }
};

test('the build weighs each page for the search, and a door with a mark less', () => built((dir, finish) => {
  finish();
  for (const { at } of [...book.entries, ...book.doors]) assert.match(readFileSync(join(dir, 'api', at, 'index.html'), 'utf8'), new RegExp(`data-pagefind-weight="0\\.1".*data-pagefind-weight="${at.startsWith('more') ? 5 : 10}"`), at);
  assert.ok(!existsSync(join(dir, 'api/modules')), 'an address that nobody had before');
}));

test('an address from before leads to the page of now, with the place on it', () => built((dir, finish) => {
  finish({ moved: typedocAddresses });
  for (const [old, now] of typedocAddresses(reference)) {
    const stub = readFileSync(join(dir, 'api', old), 'utf8');
    assert.ok(stub.includes(`location.replace("${now}"+location.hash)`) && stub.includes(`content="0;url=${now}"`) && stub.includes('content="noindex"') && stub.includes(`href="https://a.dev${now}"`), old);
    assert.ok(existsSync(join(dir, now.replace('/shop/', ''), 'index.html')), old);
  }
}));

test('the build stops when the search has read the pages before they are weighed', () => built((dir, finish) => {
  mkdirSync(join(dir, 'pagefind'));
  assert.throws(() => finish(), /must come before starlight/);
}));

test('Astro gets the step that links the names', () => {
  const hastPlugins = [];
  referencePages({ reference: own }).hooks['astro:config:setup']({ config: { markdown: { processor: { options: { hastPlugins } } } } });
  assert.deepEqual(hastPlugins.map(({ name }) => name), ['linked-names']);
});

// --- the menu

const link = (href, more = {}) => ({ type: 'link', href, label: href, isCurrent: false, attrs: {}, ...more });
const marks = (items) => items.flatMap((item) => (item.type === 'group' ? marks(item.entries) : item.attrs['aria-current'] ? [item.href] : []));

test('on the page of a name, the menu marks its door, and only there', async () => {
  const marked = async (id) => {
    const sidebar = [{ type: 'group', entries: [link('/shop/api/shop/'), { type: 'group', entries: [link('/shop/api/shop/more/')] }] }];
    await onRequest({ locals: { starlightRoute: { id, sidebar } } }, () => undefined);
    return marks(sidebar);
  };
  assert.deepEqual(await marked('api/shop/more/functions/closeAll'), ['/shop/api/shop/more/']);
  assert.deepEqual(await marked('api/shop/functions/print'), ['/shop/api/shop/']);
  assert.deepEqual(await marked('api/shop'), []);
  assert.deepEqual(await marked('guides/open'), []);
});

test('on the page of a guide its feature is marked, and it is the way back', () => {
  const homes = [{ href: '/shop/features/sell/', guides: ['guides/open/#till', 'guides/pay/'] }, { href: '/shop/features/send/', guides: ['guides/open/'] }];
  assert.equal(homeOf(homes, 'guides/open'), homes[0]);
  const run = (id, more = {}) => {
    const route = { id, sidebar: [{ type: 'group', entries: homes.map(({ href }) => link(href, { attrs: { style: 'color:red' }, ...more })) }], pagination: {} };
    guidesOf(homes)({ locals: { starlightRoute: route } }, () => undefined);
    return route;
  };
  const guide = run('guides/pay');
  assert.deepEqual(marks(guide.sidebar), ['/shop/features/sell/']);
  assert.match(guide.sidebar[0].entries[0].attrs.style, /^color:red;font-weight/);
  assert.equal(guide.pagination.prev.href, '/shop/features/sell/');
  const other = run('blog/first');
  assert.deepEqual([marks(other.sidebar), other.pagination.prev], [[], undefined]);
  // A page that has its own place in the menu keeps it.
  assert.deepEqual(marks(run('guides/pay', { isCurrent: true }).sidebar), []);
  assert.match(dot('red', 'blue'), /red 3px,blue 3\.5px/);
});
