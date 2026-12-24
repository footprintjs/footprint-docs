/** The steps of the build of a site, one by one. The example is a whole site: `npm run example`. */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { createReference, pagesOf, typedocAddresses } from '../src/index.ts';
import { linkedNames, quiet } from '../src/starlight/build.ts';
import { referencePages, textList, textPages, withReference } from '../src/starlight/index.ts';
import { dot, guidesOf, homeOf, onRequest } from '../src/starlight/menu.ts';
import { options, reference } from './shop.mjs';

const { book } = reference;
const own = () => reference;

/** The settings of a site, as Astro gives them to a step of the build. */
const steps = () => ({ hastPlugins: [], mdastPlugins: [] });
const settings = ({ build, ...more } = {}) => ({ base: '/shop', root: new URL('file:///site/'), srcDir: new URL('file:///site/src/'), build: { format: 'directory', assets: '_astro', ...build }, markdown: { processor: { options: steps() } }, ...more });
const setUp = (config, more = {}) => referencePages({ reference: own, ...more }).hooks['astro:config:setup']({ config });

/** What the docs have after the loader. `before`: what an earlier build has left. */
const load = async (html, made = own, { config = settings(), before = {} } = {}) => {
  const [stored, kept] = [new Map(Object.entries(before.stored ?? {})), before.meta ?? new Map()];
  if (config.markdown.processor.options.mdastPlugins.length === 0) config.markdown.processor.options.mdastPlugins.push({ name: 'only-our-html' });
  const context = {
    store: { set: (one) => stored.set(one.id, one), clear: () => stored.clear() }, meta: kept, config,
    parseData: async ({ data }) => data, generateDigest: (text) => `digest of ${text}`, renderMarkdown: async (body, { fileURL }) => ({ html, from: fileURL.pathname }),
  };
  await withReference({ name: 'docs', load: async () => stored.set('guide', stored.get('guide') ?? 'a new guide') }, made).load(context);
  return { stored, meta: kept };
};

test('the docs get each page with its look and its place in the search, after their own pages', async () => {
  const { stored } = await load('<p>a</p><script type="module" src="/shop/_astro/ec.a1.js"></script>');
  const pages = pagesOf(reference);
  assert.deepEqual([...stored.keys()], ['guide', ...pages.map(({ id }) => id)]);
  for (const { id, title, description, body } of pages) {
    const { data, filePath, ...one } = stored.get(id);
    const place = `src/content/docs/${id === 'api' ? 'api/index' : id}.md`;
    assert.deepEqual(data, { title, description, editUrl: false, head: [{ tag: 'link', attrs: { rel: 'stylesheet', href: '/shop/reference.css' } }], pagefind: true });
    // Astro shows `rendered`, and makes the page again only when its digest is another one.
    assert.deepEqual(one, { id, body, digest: `digest of ${body}${title}`, rendered: { html: '<p>a</p><script type="module" src="/shop/_astro/ec.a1.js"></script>', from: `/site/${place}` } });
    assert.equal(filePath, place);
  }
});

test('a reference in another folder, and a site with its pages in another folder', async () => {
  const { stored } = await load('<p>a</p>', () => createReference({ ...options, path: 'docs/api' }), { config: settings({ srcDir: new URL('file:///site/site/') }) });
  assert.equal(stored.get('docs/api').filePath, 'site/content/docs/docs/api/index.md');
});

test('the finished guides are made again when the names are others, because their links lead to names', async () => {
  const first = await load('<p>a</p>');
  const again = async (made) => (await load('<p>a</p>', made, { before: { stored: { guide: 'a finished guide' }, meta: new Map(first.meta) } })).stored.get('guide');
  assert.equal(await again(own), 'a finished guide');
  assert.equal(await again(() => createReference({ ...options, json: { ...options.json, name: 'other' } })), 'a new guide');
  assert.equal(await again(() => createReference({ ...options, owners: { main: [], words: { shop: 'Shop', till: 'Shop' } } })), 'a new guide');
  assert.equal(await again(() => createReference({ ...options, path: 'docs/api' })), 'a new guide');
});

test('a page with something strange on it stops the build', async () => {
  await assert.rejects(load('<p>a<img src="x"></p>'), /The page api has <img>, which no page of the reference may have/);
  // The script of a site that begins somewhere else.
  await assert.rejects(load('<script type="module" src="/_astro/ec.a1.js"></script>'), /<script>/);
  // A site may have its scripts on another host.
  const script = '<script type="module" src="https://cdn.dev/x/_astro/ec.a1.js"></script>';
  for (const assetsPrefix of ['https://cdn.dev/x', 'https://cdn.dev/x/', { fallback: 'https://cdn.dev/x' }, { js: 'https://cdn.dev/x', fallback: 'https://other.dev' }]) await load(script, own, { config: settings({ build: { assetsPrefix } }) });
  await assert.rejects(load(script, own, { config: settings({ build: { assetsPrefix: 'https://other.dev' } }) }), /<script>/);
});

test('a setting that does not go with the reference stops the build, and says which one it is', async () => {
  assert.throws(() => setUp(settings({ base: '/' })), /`base` is \/ in astro\.config, and \/shop\/ in createReference\(\)\. They must be the same/);
  assert.throws(() => setUp(settings({ build: { format: 'file' } })), /needs `build\.format: 'directory'`.*This site has 'file'/);
  assert.throws(() => setUp(settings({ markdown: { processor: { options: { remarkPlugins: [] } } } })), /needs the Markdown processor that Astro has by itself/);
  assert.throws(() => setUp(settings({ markdown: {} })), /needs the Markdown processor/);
  const config = settings();
  config.markdown.processor.options.mdastPlugins.push({ name: 'another step' });
  await assert.rejects(load('<p>a</p>', own, { config }), /withReference\(\) needs referencePages\(\) in the integrations/);
});

test('on a page of the reference each piece of HTML must be one of ours, and other pages are not looked at', () => {
  const config = settings();
  setUp(config);
  const [step] = config.markdown.processor.options.mdastPlugins;
  const see = (value, path) => () => step.html({ value }, { fileURL: path && new URL(`file:///site/src/content/docs/${path}`) });
  // A site may write bold words in the job of a door, and in the one of a neighbour.
  const loud = createReference({ ...options, doors: options.doors.map((one) => ({ ...one, job: `**All** _of_ \`it\`.` })), neighbours: [{ name: 'bank', job: 'Pays __now__.', href: 'https://bank.dev/' }] });
  assert.match(pagesOf(loud)[0].body, /<p><strong>All<\/strong> <em>of<\/em> <code>it<\/code>\.<\/p>.*<p>Pays <strong>now<\/strong>\.<\/p>/);
  for (const { body } of [...pagesOf(reference), pagesOf(loud)[0]]) for (const tag of body.match(/<[^>]*>/g)) assert.doesNotThrow(see(tag, 'api/shop/classes/Shop.md'), tag);
  for (const tag of ['<b onclick="x()">', '<div style="position:fixed">', '<div class="ref-names" id="a">', '<img src=x>', '<a href="/a" target="b">', '<!-- a -->', '<p class="mine">', '<b', '</script>'])
    assert.throws(see(`<p>${tag}`, 'api/shop/classes/Shop.md'), (error) => error.message === `The page api/shop/classes/Shop has ${tag}, and that is not from us. Look for it in the comments of the code.`, tag);
  for (const page of ['api/index.md', 'api/shop.md']) assert.throws(see('<img src=x>', page), /not from us/, page);
  // The site may have a page of its own in the same folder.
  for (const page of ['guides/open.md', 'api/own.md', undefined]) assert.doesNotThrow(see('<img src=x>', page), page);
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
  for (const closed of ['a', 'pre', 'h2', 'h6', 'summary', 'button']) visit('code', 'shop.sell()', closed);
  visit('code', 'npm install', 'p');
  visit('h2', 'Next');
  visit('code', 'print()', 'p');
  visit('code', 'print()', 'p', 'api/shop/functions/print.md');
  visit('code', 'shop.sell()', 'p');
  // On the page of Shop, `sell()` is its own method.
  visit('h2', 'Next');
  visit('code', 'sell()', 'p', 'api/shop/classes/Shop.md');
  // The page of Receipt says its own name.
  visit('h2', 'Next');
  visit('code', 'Receipt', 'p', 'api/shop/interfaces/Receipt.md');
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

test('an address from before is only an address, whatever is in it', () => built((dir, finish) => {
  finish({ moved: () => [['old.html', '/shop/"><script>x()</script>']] });
  const stub = readFileSync(join(dir, 'api/old.html'), 'utf8');
  assert.equal(stub.split('<script>').length, 2);
  assert.ok(stub.includes('location.replace("/shop/\\">\\u003cscript>x()\\u003c/script>"+location.hash)') && stub.includes('<a href="/shop/&#34;&#62;&#60;script&#62;x()&#60;/script&#62;">'), stub);
}));

test('the build stops when the search has read the pages before they are weighed', () => built((dir, finish) => {
  mkdirSync(join(dir, 'pagefind'));
  assert.throws(() => finish(), /must come before starlight/);
}));

test('Astro gets the two steps for its Markdown', () => {
  const config = settings();
  setUp(config);
  const { hastPlugins, mdastPlugins } = config.markdown.processor.options;
  assert.deepEqual([hastPlugins, mdastPlugins].map((all) => all.map(({ name }) => name)), [['linked-names'], ['only-our-html']]);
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
  for (const kind of ['classes', 'interfaces', 'types', 'enums', 'variables']) assert.deepEqual(await marked(`api/shop/${kind}/Any`), ['/shop/api/shop/'], kind);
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
