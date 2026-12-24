/**
 * Two real libraries, as they are on npm: nothing that TypeDoc read may be lost or told wrongly. A library made for a test has
 * only what its author thought of, and these have what people write.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fromHtml } from 'hast-util-from-html';
import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri';
import ts from 'typescript';
import { createReference, pagesOf } from '../src/index.ts';
import { doorPage } from '../src/core/door.ts';
import { pageOf } from '../src/core/page.ts';
import { plain } from '../src/core/print.ts';
import { toMarkdown } from '../src/core/write.ts';
import { onlyOurs, stranger } from '../src/starlight/guard.ts';
import { file, read } from './typedoc.mjs';

async function library(name, least) {
  const { exports } = JSON.parse(readFileSync(file(`../node_modules/${name}/package.json`), 'utf8'));
  const doors = Object.values(exports).map((door) => door.types ?? door.import?.types).filter(Boolean).map((path) => file(`../node_modules/${name}/${path}`));
  // TypeScript leaves out what is in node_modules, unless it is named.
  const dir = mkdtempSync(join(tmpdir(), 'footprint-docs-'));
  const tsconfig = join(dir, 'tsconfig.json');
  const compilerOptions = { strict: true, target: 'es2022', module: 'esnext', moduleResolution: 'bundler', noEmit: true, types: [] };
  writeFileSync(tsconfig, JSON.stringify({ compilerOptions, files: doors }));
  const json = await read(name, doors, tsconfig, { exclude: [], externalPattern: [], excludeExternals: false, skipErrorChecking: true });
  rmSync(dir, { recursive: true });
  const reference = createReference({ json, site: 'https://a.dev', doors: json.children.map((door) => ({ door: door.name, job: 'A door.', names: [] })), source: (path, line) => ({ title: path, href: `https://code.dev/${path}#L${line}` }) });
  return { name, least, reference, all: reference.book.entries.map((entry) => ({ entry, blocks: pageOf(entry, reference.inText) })) };
}
const libraries = [await library('footprintjs', { comments: 1500, shapes: 3000 }), await library('foottrace', { comments: 500, shapes: 1000 })];

const membersOf = (node) => node.children ?? node.type?.declaration?.children ?? [];
const isInherited = ({ inheritedFrom }) => inheritedFrom?.target >= 0;
const KIND = { constructor: 512, property: 1024, method: 2048, newSignature: 16384, accessor: 262144 };

for (const { name, reference, all, least } of libraries) test(`${name}: each comment of the code is on its page`, () => {
  /** Only letters and digits, because a page may set the same words in another way. */
  const words = (text) => text.replace(/^```\w*$/gm, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const said = (parts) => words(parts.map((part) => (part.kind === 'inline-tag' ? part.text.replace(/^import\(.*\)\./, '') : part.text)).join(''));
  const pageOfWords = (text) => words(text.replace(/\[`?([^\]]*?)`?\]\([^)\s]*\)/g, '$1'));
  let count = 0;
  const lost = [];
  /** Everything that a comment can say about this part and about each part of it. */
  function look(at, page, start, isDoor = false) {
    const has = (node, parts) => { if (parts?.length) { count++; if (!page.includes(said(parts))) lost.push(`${at}, ${node.name}: ${said(parts)}`); } };
    const walk = (node) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) return node.forEach(walk);
      if (isInherited(node)) return;
      const { summary, blockTags = [], modifierTags = [] } = node.comment ?? {};
      has(node, summary);
      for (const { tag, name: title, content } of blockTags) {
        if (['@category', '@group', '@module'].includes(tag)) continue;
        has(node, content);
        if (title) has(node, [{ kind: 'text', text: title }]);
      }
      // The words on the members of a union, and the ones of `@param options.size`.
      for (const parts of [...(node.elementSummaries ?? []), ...Object.values(node.highlightedProperties ?? {})]) has(node, parts);
      for (const tag of modifierTags) if (!page.toLowerCase().includes(words(tag.replace(/(?<=\p{Ll})(?=\p{Lu})/gu, ' ')).toLowerCase())) lost.push(`${at}, ${node.name}: ${tag}`);
      for (const [key, value] of Object.entries(node)) if (!['comment', 'sources', 'elementSummaries', 'highlightedProperties'].includes(key) && !(isDoor && key === 'children' && node === start)) walk(value);
    };
    walk(start);
  }
  for (const { entry, blocks } of all) look(entry.at, pageOfWords(toMarkdown(blocks, { rich: false })), entry.node);
  for (const door of reference.book.doors) {
    const page = pageOfWords(doorPage(door, [], reference.inText));
    look(door.at, page, door.node, true);
    // A name that is handed out again may have a comment of its own there.
    for (const { node } of door.again) look(door.at, page, node);
  }
  assert.deepEqual(lost, []);
  assert.ok(count > least.comments, `only ${count} comments`);
});

for (const { name, all, least } of libraries) test(`${name}: each shape and each type is TypeScript`, () => {
  let count = 0;
  const check = (at, code) => {
    count++;
    const { parseDiagnostics } = ts.createSourceFile('x.ts', code, ts.ScriptTarget.Latest);
    assert.deepEqual(parseDiagnostics.map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText, ' ')), [], `${at}\n${code}`);
  };
  for (const { entry, blocks } of all)
    for (const block of blocks) {
      if (block.is === 'shape') {
        const code = plain(block.words);
        const head = /^(?:abstract class|class|interface|type|const) \S+/.test(code);
        const [first, ...ways] = head ? code.split(/\n\n?(?=[(<]|new )/) : ['', code];
        if (first) check(entry.at, /^(?:abstract class|class|interface)/.test(first) ? `${first} {}` : /^type/.test(first) && membersOf(entry.node).length ? `${first} = {}` : `declare ${first}`);
        // A constructor has its name here, for the reader. TypeScript writes it without one.
        for (const way of ways) check(entry.at, /^(?:static|abstract) /m.test(way) ? `declare abstract class X { ${way} }` : `interface X { ${way.replace(/^new [\w$]+/gm, 'new ')} }`);
      }
      const types = block.is === 'facts' ? block.types : block.is === 'items' ? block.items.flatMap((item) => item.types) : [];
      for (const type of types) check(entry.at, `declare function f(): ${plain(type)};`);
    }
  assert.ok(count > least.shapes, `only ${count} shapes`);
});

/** So many of each kind the two libraries have. A kind that neither has would be a kind that nobody looked at. */
const seen = { static: 0, optionalMethod: 0, optionalField: 0, readonly: 0, new: 0 };
for (const { name, all } of libraries) test(`${name}: a member says what the code says about it: static, abstract, optional, read only`, () => {
  for (const { entry, blocks } of all) {
    const members = membersOf(entry.node);
    for (const member of members.filter((one) => !isInherited(one))) {
      const { isStatic = false, isOptional = false, isAbstract = false, isReadonly = false } = member.flags ?? {};
      const at = blocks.findIndex((block) => block.is === 'heading' && block.level === 3 && block.title === (member.kind === KIND.method ? `${member.name}()` : member.name));
      const next = blocks[at + 1];
      const where = `${entry.at} ${member.name}`;
      if (member.kind === KIND.method) {
        const ways = plain(next.words).split(/\n(?=\S)/).filter((line) => !/^[)}\]>]/.test(line));
        assert.equal(ways.length, member.signatures.length, where);
        for (const way of ways) assert.ok(new RegExp(`^${isStatic ? 'static ' : ''}${isAbstract ? 'abstract ' : ''}${/^\w+$/.test(member.name) ? member.name : '\\S+?'}${isOptional ? '\\?' : ''}[(<]`).test(way), `${where}: ${way}`);
        seen.static += isStatic; seen.optionalMethod += isOptional;
      }
      if (member.kind === KIND.property || member.kind === KIND.accessor) {
        const { getSignature: get, setSignature: set } = member;
        const expected = { static: isStatic, abstract: isAbstract, 'read only': isReadonly || (!!get && !set), 'write only': !!set && !get, optional: isOptional };
        for (const [note, is] of Object.entries(expected)) assert.equal(next.notes.some(({ word }) => word === note), is, `${where}: ${note}`);
        seen.optionalField += isOptional; seen.readonly += isReadonly;
      }
    }
    // In a type, `new` is the only word between what can be made and what can be called.
    const made = JSON.stringify(members.filter((one) => one.kind !== KIND.constructor && !isInherited(one)).concat(entry.node.type ?? [], entry.node.signatures ?? [])).split(`"kind":${KIND.newSignature},`).length - 1;
    seen.new += made;
    assert.ok((toMarkdown(blocks, { rich: false }).match(/\bnew (?=[(<])/g) ?? []).length >= made, `${entry.at} lost a new`);
  }
});
test('the two libraries have a member of each kind', () => assert.ok(Object.values(seen).every(Boolean), JSON.stringify(seen)));

for (const { name, reference } of libraries) test(`${name}: each finished page has only what a page may have, and each link in it leads to a page that is there`, async () => {
  const processor = await createSatteriMarkdownProcessor({ mdastPlugins: [onlyOurs(() => name)] });
  const pages = pagesOf(reference);
  const places = new Map();
  const links = [];
  for (const { id, body } of pages) {
    const { code } = await processor.render(body);
    assert.equal(stranger(code), undefined, id);
    const anchors = new Set();
    const walk = (one) => {
      if (/^h[1-6]$/.test(one.tagName)) anchors.add(one.properties.id);
      if (one.tagName === 'a') links.push([id, String(one.properties.href)]);
      for (const child of one.children ?? []) walk(child);
    };
    walk(fromHtml(code, { fragment: true }));
    places.set(`/${id}/`, anchors);
  }
  assert.ok(links.length > pages.length);
  for (const [id, href] of links) {
    const [path, anchor] = href.split('#');
    if (!path.startsWith('/api/') || /\.(?:md|txt)$/.test(path)) continue;
    const there = places.get(path);
    assert.ok(there, `${id} leads to ${href}, and there is none`);
    if (anchor) assert.ok(there.has(anchor), `${id} leads to ${href}, and that page has no such place`);
  }
});
