/** Nothing that a comment says gets lost. A small library has a mark in each place where a comment can stand, and each mark is on a page. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createReference, pagesOf } from '../src/index.ts';
import { shown } from './shown.mjs';
import { file, read } from './typedoc.mjs';

const files = ['places/places.ts', 'places/more.ts'].map(file);
const json = await read('places', files, file('places/tsconfig.json'));
const pages = pagesOf(createReference({ json, site: 'https://a.dev', doors: json.children.map(({ name }) => ({ door: name, job: 'A door.', names: [] })), source: (title) => ({ title, href: 'https://code.dev/' }) }));
const marksIn = (text) => new Set(text.match(/mark\d+/g));

test('each mark of the code is on a page, for a reader and for an AI', async () => {
  const written = marksIn(files.map((path) => readFileSync(path, 'utf8')).join('\n'));
  const known = marksIn(JSON.stringify(json));
  // TypeDoc itself leaves these out: words about a parameter that has a `@param` too, words on the key of a mapped type or on a type parameter in its brackets, and `@privateRemarks`.
  assert.deepEqual([...written].filter((mark) => !known.has(mark)), ['mark027', 'mark161', 'mark191', 'mark201']);
  const text = marksIn(pages.map((page) => page.text).join('\n'));
  const rich = marksIn((await Promise.all(pages.map(async ({ body }) => (await shown(body)).words))).join('\n'));
  assert.deepEqual([...known].filter((mark) => !text.has(mark)), []);
  assert.deepEqual([...known].filter((mark) => !rich.has(mark)), []);
});
