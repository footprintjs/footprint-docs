/** What a card says about a name and its options. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { words } from '../src/cards/words.ts';
import { breakable, cardOf, marked } from '../src/index.ts';
import { reference } from './shop.mjs';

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
  assert.deepEqual(card('print()').first.map(({ name, type, line }) => [name, type, line]), [['receipt', 'Receipt', 'What stands on it.'], ['ink', 'string', 'The ink.'], ['wide', 'boolean', 'Wide paper.'], ['extra', 'object', '']]);
});

test('a call with a long tail of options leads to all of them', () => {
  const { more, others } = card('shop.sell()', { of: ['RetryOptions'], first: ['what'], rest: 'RetryOptions' });
  assert.deepEqual([more, others], [[], '/shop/api/shop/interfaces/RetryOptions/']);
});

test('a mistake in the list stops the build, and says where it is', () => {
  assert.throws(() => card('noSuchName()'), /has "noSuchName\(\)", and the reference does not know it/);
  assert.throws(() => card('sell()', { of: ['RetryOptions'], first: ['tries'] }), /"sell\(\)" has no option "tries"\. It has: what, /);
  assert.throws(() => card('sell()', { of: ['Receipt'] }), /"sell\(\)" takes nothing that is made of "Receipt"/);
  assert.throws(() => card('Listener', { of: ['NoSuchType'] }), /"Listener" takes its options from "NoSuchType", and the reference does not know that/);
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

test('a line of a comment is text, and only its code is code', () => {
  assert.equal(marked('Use `a < b`, and <b>nothing</b> \\*else\\* &lt;i&gt;.'), 'Use <code>a &lt; b</code>, and &lt;b&gt;nothing&lt;/b&gt; *else* &lt;i&gt;.');
  assert.equal(breakable('.addSubFlowChart()'), '.<wbr>add<wbr>Sub<wbr>Flow<wbr>Chart()');
  assert.equal(breakable('a<b'), 'a&lt;b');
});
