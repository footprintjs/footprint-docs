/**
 * Comments that nobody would write: pieces of Markdown, of HTML and of TypeDoc's own marks, in any order. Whatever they are,
 * the page has only our HTML, and it does not end before its end. The same number always gives the same comments, so a
 * mistake can be found again: `SEED=7 COMMENTS=1500 node --test test/random.test.mjs`.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri';
import { fromHtml } from 'hast-util-from-html';
import { outline } from '../src/core/outline.ts';
import { cardOf, createReference, marked, pagesOf } from '../src/index.ts';
import { onlyOurs, stranger } from '../src/starlight/guard.ts';
import { read } from './typedoc.mjs';

const [SEED, COMMENTS] = [Number(process.env.SEED ?? 1), Number(process.env.COMMENTS ?? 250)];
const PIECES = [
  ...['<b data-x>', '<b data-x>', '<b data-x', '</b>', '\n<b data-x>\n', '<b onclick=x()>', '<img src=x onerror=x()>', '<script>x()</script>', '<a href="javascript:x()">', '<svg onload=x()>', '<!--', '-->', '<!DOCTYPE x>', '<?php ?>', '<![CDATA[', ']]>', '<', '>', '&lt;', '&#60;'],
  ...['`', '`', '``', '```', '```\n', '\n```\n', '~~~\n', '    ', '\n\n    ', '\t', '$$', '{@code <b data-x>}'],
  ...['[', '](', ')', ']: ', '[x](/a)', '[a][b]', '\n[b]: /ok\n', '\n[b]: javascript:x()\n', 'javascript:x()', '!', '! [', '[^1]', '[^1]: ', '[ ] '],
  ...['{@link f0}', '{@link https://a.dev x}', '{@link https://a.dev/<b data-x>}', '{@link f0 | <b data-x>}', '<https://a.dev>', '<https://a.dev/`>', 'https://a.dev/<b', 'www.a.dev', 'x@a.dev'],
  ...['\\', '\\', '*', '***', '_', '~~', '"', "'", '{', '}', '@', '\n# ', '\n---\n', '\n===\n', '\n:::note\n', '\n:::\n', '\n- ', '\n1. ', '\n> ', ' | ', '\n| a | b |\n|---|---|\n| ', '\n', '\n', '\n\n', ' ', ' ', 'a', 'word. Next'],
];
let seed = SEED;
/** A whole number below `end`. */
function pick(end) {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) % end;
}
const odd = () => Array.from({ length: 2 + pick(14) }, () => PIECES[pick(PIECES.length)]).join('').replaceAll('*/', '* /');
const comment = (...parts) => `/**\n${parts.join('\n').split('\n').map((line) => ` * ${line}`).join('\n')}\n */`;

test('whatever a comment is, its page has only our HTML, and nothing of the page gets lost in it', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'footprint-docs-'));
  const names = Array.from({ length: COMMENTS }, (_, i) => i);
  writeFileSync(join(dir, 'tsconfig.json'), '{ "compilerOptions": { "strict": true, "target": "es2022", "types": [] } }');
  writeFileSync(join(dir, 'odd.ts'), names.map((i) => `${comment(odd(), `@param a ${odd()}`, `@returns ${odd()}`, `@deprecated ${odd()}`, `@see ${odd()}`, `@example ${odd()}`, `@throws ${odd()}`)}
export function f${i}(a: string): string { return a; }
${comment(odd())}
export interface I${i} {
${comment(odd(), `@default ${odd()}`)}
  x: string
}`).join('\n'));
  const json = await read('odd', [join(dir, 'odd.ts')], join(dir, 'tsconfig.json'), { logLevel: 'None', skipErrorChecking: true });
  rmSync(dir, { recursive: true });
  const reference = createReference({ json, site: 'https://a.dev', doors: [{ door: 'odd', job: 'Odd.', names: [] }], source: (title) => ({ title, href: 'https://code.dev/' }) });
  const processor = await createSatteriMarkdownProcessor({ syntaxHighlight: false, mdastPlugins: [onlyOurs(() => `with the seed ${SEED}`)] });
  for (const { id, body } of pagesOf(reference)) {
    const { code } = await processor.render(body);
    const strange = stranger(code);
    assert.equal(strange, undefined, `${id}, seed ${SEED}`);
    // The end of the page and its headings are still what they are, and not a part of a block of code that never ends.
    if (id !== 'api') assert.match(code, /<p class="ref-text"><a href="[^"]*">This page as plain text, for an AI<\/a><\/p>/, `the end of ${id}, seed ${SEED}`);
    const entry = reference.book.entries.find(({ at }) => id === `api/${at}`);
    for (const { level, anchor } of entry ? outline(entry.node) : []) assert.ok(code.includes(`<h${level} id="${anchor}">`), `the heading ${anchor} of ${id}, seed ${SEED}`);
  }
  for (const i of names)
    for (const call of [`f${i}()`, `I${i}`]) {
      const { line, first } = cardOf({ call }, reference);
      for (const one of [line, ...first.map((option) => option.line)]) {
        const walk = ({ type, tagName, properties = {}, children = [] }) => {
          assert.ok(type !== 'comment' && (type !== 'element' || (['code', 'strong', 'em'].includes(tagName) && !Object.keys(properties).length)), `the card of ${call}, seed ${SEED}: ${marked(one)}`);
          children.forEach(walk);
        };
        walk(fromHtml(marked(one), { fragment: true }));
      }
    }
});
