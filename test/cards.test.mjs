/** What a card says about a name and its options. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { words } from '../src/cards/words.ts';
import { breakable, cardOf, createReference, marked } from '../src/index.ts';
import { reference } from './shop.mjs';
import { file, read } from './typedoc.mjs';

const card = (call, more = {}) => cardOf({ call, ...more }, reference);
const RETRY = { of: ['RetryOptions'], first: ['what', 'attempts'] };

test('a card has what the comment begins with, the first options, and the others behind them', () => {
  const { name, line, href, door, first, more } = card('shop.sell()', RETRY);
  assert.deepEqual([name, line, href, door], ['shop.sell()', 'Sells one thing. It waits for the bank, and tries again as told. The bank may say no.', '/shop/api/shop/classes/Shop/#sell', undefined]);
  assert.deepEqual(first, [
    { name: 'what', type: 'string', needed: true, line: 'The thing.', href: '/shop/api/shop/classes/Shop/#sell' },
    { name: 'attempts', type: 'number', needed: true, line: 'How often, with the first try.', href: '/shop/api/shop/interfaces/RetryOptions/#attempts' },
  ]);
  assert.deepEqual(more.map((one) => [one.name, one.type, one.needed]), [['again', 'function', false], ['waitMs', 'number', false]]);
});

test('a method has the word before it that the list gives it, and else its dot', () => {
  assert.equal(card('sell()', RETRY).name, '.sell()');
  assert.equal(card('Shop.sell()', RETRY).name, '.sell()');
  assert.equal(card('Shop.constructor').name, 'new Shop()');
  assert.equal(card('print()', { as: 'print a receipt' }).name, 'print a receipt');
  assert.deepEqual([card('print()').name, card('print()').door], ['print()', 'shop']);
});

test('an option is needed when nobody can leave it out', () => {
  const needed = (call, more) => { const { first } = card(call, more); return first.filter((one) => one.needed).map((one) => one.name); };
  // The options of the constructor may be left out, so none of them is needed.
  assert.deepEqual(needed('Shop.constructor', { of: ['RetryOptions'] }), ['name']);
  // One has a default, and of the others there may be none.
  assert.deepEqual(needed('send()'), []);
  assert.deepEqual(card('send()').first.map(({ name }) => name), ['way', '...things']);
  assert.deepEqual(needed('print()'), ['receipt']);
  assert.deepEqual(needed('Receipt'), ['total']);
  // Nobody but the library calls a listener.
  assert.deepEqual([card('Listener.onSale').name, needed('Listener.onSale')], ['onSale', []]);
});

test('options that stand right in the brackets are told one by one', () => {
  // `ink` must be there when there are options, and there may be none.
  assert.deepEqual(card('print()').first.map(({ name, type, line, needed }) => [name, type, line, needed]), [['receipt', 'Receipt', 'What stands on it.', true], ['ink', 'string', 'The ink.', false], ['wide', 'boolean', 'Wide paper.', false], ['extra', 'object', '', false]]);
});

test('a call with a long tail of options leads to all of them', () => {
  const { more, others } = card('shop.sell()', { ...RETRY, rest: 'RetryOptions' });
  assert.deepEqual([more, others], [[], '/shop/api/shop/interfaces/RetryOptions/']);
});

test('a mistake in the list stops the build, and says where it is', () => {
  assert.throws(() => card('noSuchName()'), /has "noSuchName\(\)", and the reference does not know it/);
  assert.throws(() => card('sell()', { of: ['RetryOptions'], first: ['tries'] }), /"sell\(\)" has no option "tries"\. It has: what, /);
  assert.throws(() => card('sell()', { of: ['Receipt'] }), /"sell\(\)" takes nothing that is made of "Receipt"/);
  assert.throws(() => card('Listener', { of: ['NoSuchType'] }), /"Listener" takes its options from "NoSuchType", and the reference does not know that/);
  // An option that nobody can leave out may not hide behind "more options".
  assert.throws(() => card('sell()', { of: ['RetryOptions'], first: ['what'] }), /"sell\(\)" needs attempts, and `first` does not say so\./);
  assert.throws(() => card('new print()'), /has "new print\(\)", and nobody can make one with `new`/);
  assert.throws(() => card('print()', { rest: 'NoSuchType' }), /leaves its other options to "NoSuchType"/);
});

test('a type is told in a word or two', () => {
  const type = (name, more = {}) => ({ type: 'reference', name, target: -1, ...more });
  const known = (name) => type(name, { target: reference.book.entries.find((one) => one.name === name).node.id });
  const basic = (name) => ({ type: 'intrinsic', name });
  const union = (...types) => ({ type: 'union', types });
  const literal = (value) => ({ type: 'literal', value });
  for (const [one, expected] of [
    [undefined, ''],
    [basic('unknown'), 'any value'],
    [basic('any'), 'any value'],
    [literal({ value: '1', negative: true }), '-1n'],
    [{ type: 'typeOperator', operator: 'keyof', target: type('X') }, 'name of a field of X'],
    [{ type: 'templateLiteral', head: 'x-', tail: [] }, 'string'],
    [{ type: 'tuple', elements: [] }, 'list'],
    [{ type: 'predicate', name: 'value' }, 'boolean'],
    [{ type: 'conditional', trueType: basic('string'), falseType: basic('number') }, 'string or number'],
    [type('Extract', { typeArguments: [type('X'), basic('string')] }), 'string'],
    [union(basic('undefined'), basic('string')), 'string'],
    [union(literal(false), literal(true), basic('number')), 'number or boolean'],
    [union(literal('inline'), literal('deferred')), "'inline' or 'deferred'"],
    [{ type: 'typeOperator', operator: 'readonly', target: { type: 'array', elementType: basic('string') } }, 'list of string'],
    [type('Readonly', { typeArguments: [type('Partial', { typeArguments: [type('X')] })] }), 'object'],
    [type('ReadonlyArray', { typeArguments: [basic('number')] }), 'list of number'],
    [type('T', { refersToTypeParameter: true }), 'any value'],
    [type('L', { refersToTypeParameter: true }), 'object'],
    [{ type: 'array', elementType: type('L', { refersToTypeParameter: true }) }, 'list of object'],
    [{ type: 'reflection', declaration: { signatures: [{}] } }, 'function'],
    [{ type: 'reflection', declaration: { children: [] } }, 'object'],
    [type('AbortSignal'), 'AbortSignal'],
    // Two values are the better words. Five are too many for a line, so there the name stands.
    [known('Payer'), "'guest' or 'member'"],
    [known('Way'), 'Way'],
    [known('print'), 'function'],
    [{ type: 'indexedAccess', objectType: known('Receipt'), indexType: literal('payer') }, "'guest' or 'member'"],
  ]) assert.equal(words(one, reference.book, [{ name: 'T' }, { name: 'L', type: basic('object') }]), expected);
});

const json = await read('its-package', [file('kettle/kettle.ts')], file('kettle/tsconfig.json'));
// With one entry point TypeDoc does not write its name, so the only row of `doors` says it.
const kettles = createReference({ json, site: 'https://a.dev', doors: [{ door: 'kettle', job: 'Tea.', names: ['brew'] }], source: (title) => ({ title, href: 'https://code.dev/' }) });
const said = (call, more = {}) => { const { name, door, first } = cardOf({ call, ...more }, kettles); return [name, door, first.map((one) => `${one.name}: ${one.type}${one.needed ? ', needed' : ''}`).join('; ')]; };

test('the options of a class are the ones of its constructor, however the list writes it', () => {
  const of = ['KettleOptions'];
  const its = 'label: string; size: number, needed';
  assert.deepEqual(said('new Kettle()', { of }), ['new Kettle()', 'kettle', its]);
  assert.deepEqual(said('new Kettle(options)', { of }), ['new Kettle()', 'kettle', its]);
  assert.deepEqual(said('Kettle', { of }), ['Kettle', 'kettle', its]);
  assert.deepEqual(said('Kettle.constructor'), ['new Kettle()', undefined, 'options: KettleOptions, needed']);
  // A constructor without words of its own makes what its class says.
  assert.equal(cardOf({ call: 'new Kettle()' }, kettles).line, 'A kettle. It has a constructor without words.');
});

test('with more than one way to call it, an option is needed when each way takes it', () => {
  assert.equal(said('pour()')[2], 'from: string or number, needed; most: number');
  assert.equal(said('pour(from, most)')[2], said('pour()')[2]);
  assert.equal(said('open()')[2], 'path: string; url: URL');
});

test('a parameter that is taken apart right there has a name that somebody can read', () => {
  assert.equal(said('brew()')[2], 'options: KettleOptions, needed');
  assert.equal(said('brew()', { of: ['KettleOptions'] })[2], 'label: string; size: number, needed');
  assert.equal(said('odd()')[2], 'field: name of a field of KettleOptions, needed; id: string, needed; many: 1n, needed; two: list, needed; is: function, needed');
});

test('options right in the brackets are needed one by one', () => {
  assert.equal(said('steep()')[2], 'milk: boolean; minutes: number, needed');
});

test('a field is needed only when the call takes that object and nothing else', () => {
  const its = (call, ...of) => said(call, { of })[2];
  assert.equal(its('change()', 'KettleOptions'), 'label: string; size: number');
  // A text is enough, so the card shows that too.
  assert.equal(its('find()', 'KettleOptions'), 'label: string; size: number; kettle: string or KettleOptions, needed');
  assert.equal(its('look()'), 'path: string; where: string or object, needed');
  assert.equal(its('fill()'), "kind: 'tin' or 'bag'; tin: string; bag: string; by: object, needed");
  assert.equal(its('each()', 'KettleOptions'), 'label: string; size: number; tell: function, needed');
  // A letter is what it extends, and a list of them needs what each of them needs.
  for (const call of ['keep()', 'all()']) assert.equal(its(call, 'KettleOptions'), 'label: string; size: number, needed');
  assert.equal(its('boil()', 'KettleOptions'), 'label: string; size: number, needed; at: number; stop: function or boolean; end: object, needed');
  assert.equal(its('nest()'), 'all: list of any value, needed');
  // With `first`, nothing says that `size` must be there.
  assert.deepEqual(said('find()', { of: ['KettleOptions'], first: ['kettle'] })[2], 'kettle: string or KettleOptions, needed');
});

test('a type that is made of others has the fields of all of them', () => {
  assert.equal(said('pot()', { of: ['PotOptions'] })[2], "label: string; size: number, needed; lid: string, needed; size: 'small' or 'big', needed");
  assert.equal(said('close()', { of: ['LidOptions'] })[2], 'lid: string, needed; size: number, needed');
  // Its own card has only the fields that stand in it. The page has its whole type.
  assert.equal(said('PotOptions')[2], '');
  // Two options may have one name, and none of them gets lost.
  const { first, more } = cardOf({ call: 'pot()', of: ['PotOptions'], first: ['size', 'lid'] }, kettles);
  assert.deepEqual([first, more].map((some) => some.map(({ name, type }) => `${name}: ${type}`)), [['size: number', 'lid: string'], ['label: string', "size: 'small' or 'big'"]]);
});

test('nobody gives a function its `this`', () => {
  assert.equal(said('own()')[2], 'to: number, needed');
});

test('options that are not there stop the build', () => {
  assert.throws(() => said('pot()', { of: ['Size'] }), /"pot\(\)" takes its options from "Size", and that has no fields to show\./);
  assert.throws(() => said('kettle()', { of: ['KettleOptions'] }), /"kettle\(\)" takes nothing that is made of "KettleOptions"/);
  assert.deepEqual(said('Size'), ['Size', 'kettle', '']);
});

test('in the list a name is a name, also one that looks like a word, and a value goes before a type with the same name', () => {
  assert.deepEqual([said('counter')[0], said('Mode')[0], cardOf({ call: 'Mode' }, kettles).href], ['counter', 'Mode', '/api/kettle/variables/Mode/']);
});

test('the marks of Markdown are no letters on a card', () => {
  assert.equal(marked(cardOf({ call: 'Kettle.heat()' }, kettles).line), 'Heats it to <strong>so many</strong> degrees. See the guide &copy; <code>a &lt; b</code>.');
  assert.equal(marked('_One_, *two* and __three__, but snake_case_names and 2*3*4'), '<em>One</em>, <em>two</em> and <strong>three</strong>, but snake_case_names and 2*3*4');
  assert.equal(marked('``a ` b`` and <https://a.dev/x>'), '<code>a ` b</code> and https://a.dev/x');
  assert.equal(marked('[<img src=x>](/a) & <b onclick=x()>'), '&lt;img src=x&gt; &amp; &lt;b onclick=x()&gt;');
});

test('a line of a comment is text, and only its code is code', () => {
  assert.equal(marked('Use `a < b`, and <b>nothing</b> \\*else\\* &lt;i&gt;.'), 'Use <code>a &lt; b</code>, and &lt;b&gt;nothing&lt;/b&gt; *else* &lt;i&gt;.');
  assert.equal(breakable('.addSubFlowChart()'), '.<wbr>add<wbr>Sub<wbr>Flow<wbr>Chart()');
  assert.equal(breakable('a<b'), 'a&lt;b');
});

test('a type that names itself has an end', () => {
  assert.equal(said('stir()')[2], "leaf: string or list of Leaf, needed; ...teas: list of 'black' or list of 'green' or list of Black");
  assert.equal(said('Leaf')[0], 'Leaf');
  // TypeScript allows no field that names itself, but TypeDoc also reads code with mistakes.
  const loop = { id: 1, name: 'Loop', kind: 256, children: [{ id: 2, name: 'a', kind: 1024 }] };
  const own = { type: 'indexedAccess', objectType: { type: 'reference', name: 'Loop', target: 1 }, indexType: { type: 'literal', value: 'a' } };
  loop.children[0].type = { type: 'array', elementType: own };
  assert.equal(words(own, { place: () => ({ entry: { node: loop } }) }), 'list of object');
});

test('a field of a type parameter is the one of what it extends', () => {
  assert.equal(said('Lid')[2], 'first: number, needed; label: string, needed; second: any value, needed; size: \'big\', needed; third: any value, needed');
  assert.equal(said('Spout.flow()')[2], 'size: number, needed');
  assert.equal(said('sip()')[2], 'much: any value or number, needed');
});
