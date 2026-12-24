/** What a site gives to the reference, and the pages that it gets. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createReference, listOf, pagesOf, typedocAddresses } from '../src/index.ts';
import { entry, options, reference } from './shop.mjs';
import { shown } from './shown.mjs';

/** A library with one door. TypeDoc does not write the name of that. */
const says = { summary: [{ kind: 'text', text: 'Begins.' }] };
const one = createReference({
  json: { schemaVersion: '2.0', name: 'init', children: [{ id: 1, name: '__init__', kind: 64, signatures: [{ id: 2, name: '__init__', kind: 4096, comment: says, type: { type: 'intrinsic', name: 'void' } }] }] },
  site: 'https://a.dev', doors: [{ door: 'init', job: 'Begins.', names: ['__init__'] }], source: (title) => ({ title, href: 'https://code.dev/' }),
});
const pages = pagesOf(reference);
const page = (id) => pages.find((one) => one.id === id) ?? assert.fail(`no ${id}`);

test('there is a page for the overview, for each door and for each name', () => {
  assert.deepEqual(pages.map(({ id }) => id), [
    'api', 'api/shop', 'api/more',
    ...['classes/Shop', 'interfaces/Listener', 'interfaces/Receipt', 'interfaces/RetryOptions', 'types/Payer', 'types/Way', 'functions/print'].map((at) => `api/shop/${at}`),
    'api/more/functions/closeAll',
  ]);
  for (const { title, description, body } of pages) assert.ok(title && description && body, title);
});

test('the overview has each door with its job, its first names and how many it has, and then the other libraries', () => {
  const { body, text } = page('api');
  assert.equal(text, undefined);
  assert.match(body, /<a class="ref-door" href="\/shop\/api\/shop\/"><b>shop<\/b><\/a> <span class="ref-note">7 names<\/span><p>Sell things\.<\/p><p class="ref-first"><a href="\/shop\/api\/shop\/classes\/Shop\/"><code>Shop<\/code><\/a> <a href="\/shop\/api\/shop\/functions\/print\/"><code>print\(\)<\/code><\/a><\/p>/);
  // One of its own, and `Store`, which has its home at the other door.
  assert.match(body, /<b>more<\/b><\/a> <span class="ref-note">2 names<\/span>/);
  assert.match(body, /<a class="ref-door" href="https:\/\/bank\.dev\/"><b>bank<\/b><\/a><p>Pays\.<\/p><\/li><\/ul>/);
  assert.match(body, /New here\? Begin with the \[Quick start\]\(\/shop\/start\/\)\./);
  // Four names are enough to see what a door is about.
  const [shop, more] = options.doors;
  const many = pagesOf(createReference({ ...options, doors: [{ ...shop, names: ['Shop', 'print', 'Listener', 'Receipt', 'Way'] }, more] }))[0].body;
  assert.deepEqual([...many.matchAll(/<code>(.*?)<\/code>/g)].map(([, name]) => name).slice(0, 5), ['Shop', 'print()', 'Listener', 'Receipt', 'closeAll()']);
  const { begin: _, neighbours: __, ...few } = options;
  assert.doesNotMatch(pagesOf(createReference(few))[0].body, /New here|bank/);
});

test('the page of a name leads to the features, the guides and the examples that use it', () => {
  const { body, text } = page('api/shop/functions/print');
  assert.match(body, /\*\*Features:\*\*\n\n- \[Sell\]\(\/shop\/features\/sell\/\)/);
  assert.match(body, /\*\*Guides:\*\*\n\n- \[Open a shop\]\(\/shop\/guides\/open\/\)/);
  assert.match(body, /\*\*Examples:\*\*\n\n- \[One\]\(https:\/\/code\.dev\/One\)\n- and 1 more/);
  assert.match(body, /<a href="\/shop\/api\/shop\/functions\/print\.md">This page as plain text, for an AI<\/a>/);
  assert.match(text, /\[Sell\]\(https:\/\/a\.dev\/shop\/features\/sell\/\)/);
  // The feature shows a method of Shop and the options of it.
  const names = (name) => reference.uses(entry(name)).find(({ kind }) => kind === 'Features').links.map(({ title }) => title);
  assert.deepEqual([names('RetryOptions'), names('Shop'), names('Way')], [['Sell'], [], []]);
});

test('a page of plain text has whole addresses, and a name in it leads to its text', () => {
  for (const { id, text } of pages.slice(1)) {
    assert.match(text, /^# /, id);
    for (const [, link] of text.matchAll(/\]\((?!#)([^)\s]+)\)/g)) assert.match(link, /^https:\/\//, id);
  }
  assert.match(page('api/shop').text, /\[`print\(\)`\]\(https:\/\/a\.dev\/shop\/api\/shop\/functions\/print\.md\) Prints a receipt\./);
});

test('a door with a mark shows it on each of its pages, and no other door does', () => {
  for (const { id, body } of pages) assert.equal(body.includes('For few'), id === 'api/more/functions/closeAll', id);
});

test('one list has every name, for an AI', () => {
  const list = listOf(reference);
  for (const { title, at } of reference.book.entries) assert.ok(list.includes(`- [${title}](https://a.dev/shop/api/${at}.md): `), at);
  assert.match(list, /^# shop.*: every name\n/);
  assert.match(list, /## more\n\nAll shops at once\./);
});

test("TypeDoc's own addresses are known, each with the page of the same name", () => {
  const old = new Map(typedocAddresses(reference));
  assert.equal(old.get('modules/shop.html'), '/shop/api/shop/');
  assert.equal(old.get('functions/shop.print.html'), '/shop/api/shop/functions/print/');
  assert.equal(old.size, reference.book.entries.length + reference.book.doors.length);
  // With one door it writes no name of a door, and calls the list of all names `modules.html`.
  assert.deepEqual(typedocAddresses(one), [['modules.html', '/api/init/'], ['functions/__init__.html', '/api/init/functions/__init__/']]);
});

test('a name is its letters, also one that looks like bold words', () => {
  assert.match(pagesOf(one)[0].body, /<code>__init__\(\)<\/code>/);
});

test('the site says where it begins and where its reference is, with or without its slashes', () => {
  const at = (more) => { const { base: _, ...rest } = options; const { base, path, api } = createReference({ ...rest, ...more }); return [base, path, api]; };
  assert.deepEqual(at({}), ['/', 'api', '/api/']);
  assert.deepEqual(at({ base: 'shop', path: '/docs/api/' }), ['/shop/', 'docs/api', '/shop/docs/api/']);
  assert.deepEqual(pagesOf(createReference({ ...options, path: 'docs/api' })).slice(0, 2).map(({ id }) => id), ['docs/api', 'docs/api/shop']);
  assert.throws(() => at({ path: '/' }), /`path` is the folder/);
});

test('the words of the site are words, whatever is in them', async () => {
  const [shop, more] = options.doors;
  const own = createReference({
    ...options, doors: [{ ...shop, job: 'Reads a Map<K, V> with `a < b`.' }, more], begin: { title: 'A Box<T> [new]', href: '/shop/a (b)/' },
    texts: [{ kind: 'Guides <b>', inWords: true, texts: [{ title: 'Work with `Promise<T>` and Map<K> [1]', href: '/shop/a/', text: '`print()`' }] }],
  });
  const [overview] = pagesOf(own);
  assert.match(overview.body, /<p>Reads a Map&lt;K, V&gt; with <code>a &lt; b<\/code>\.<\/p>/);
  const { elements, words } = await shown(overview.body);
  assert.ok(elements.includes('a /shop/a%20%28b%29/') && words.includes('Begin with the A Box<T> [new].'), words);
  const page = await shown(pagesOf(own).find(({ id }) => id === 'api/shop/functions/print').body);
  assert.ok(page.elements.includes('a /shop/a/') && page.words.includes('Guides <b>:') && page.words.includes('Work with Promise<T> and Map<K> [1]'), page.words);
});

test('what is missing or wrong in the options stops the build, and says what it is', () => {
  for (const name of ['json', 'site', 'doors', 'source']) assert.throws(() => createReference({ ...options, [name]: undefined }), new RegExp(`createReference\\(\\) needs \`${name}\`: `));
  assert.throws(() => createReference({ ...options, site: 'a.dev' }), /`site` is "a\.dev", and it must be a whole address/);
  const feature = (api) => () => createReference({ ...options, features: [{ name: 'Sell', href: '/', api: [api] }] });
  assert.throws(feature({ call: 'shop.gone()' }), /The feature "Sell" has "shop\.gone\(\)", and shop has no such name, or more than one\./);
  assert.throws(feature({ call: 'print()', of: ['GoneOptions'] }), /The feature "Sell" has "GoneOptions"/);
});

test('a mistake in the doors stops the build, and says where it is', () => {
  const [first, second] = options.doors;
  const made = (doors) => () => createReference({ ...options, doors });
  assert.throws(made([first]), /`doors` says nothing about "more"/);
  assert.throws(made([first, second, { door: 'shop/none', job: '', names: [] }]), /has no such door\. It has: shop, more\./);
  assert.throws(made([first, { ...second, names: ['closeNone'] }]), /has "closeNone" at "more", and that door does not hand it out/);
  // A name that lives at another door may be one of the first here.
  assert.doesNotThrow(made([first, { ...second, names: ['Store'] }]));
});
