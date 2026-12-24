/** A small library, made by hand as TypeDoc describes one. */
import assert from 'node:assert/strict';
import { readBook } from '../src/core/book.ts';
import { pageOf } from '../src/core/page.ts';
import { toMarkdown } from '../src/core/write.ts';

let ids = 0;
export const say = (text) => ({ summary: [{ kind: 'text', text }] });
export const node = (name, kind, more = {}) => ({ id: ++ids, name, kind, ...more });
export const basic = (name) => ({ type: 'intrinsic', name });
export const to = (target, name, typeArguments) => ({ type: 'reference', target, name, typeArguments });
export const call = (name, parameters, type, more = {}) => node(name, 4096, { parameters, type, ...more });
export const given = (name, type, more = {}) => node(name, 32768, { type, ...more });
export function library() {
  ids = 0;
  const Policy = node('Policy', 256, { comment: say('How often to try. Once is enough for most.'), children: [node('times', 1024, { type: basic('number'), comment: say('At least 1.'), flags: { isReadonly: true } })] });
  const Runner = node('Runner', 128, {
    comment: say('Runs things.'), sources: [{ fileName: 'runner.ts', line: 7 }],
    children: [
      node('constructor', 512, { signatures: [node('Runner', 16384, { type: to(0, 'Runner'), parameters: [given('policy', to(Policy.id, 'Policy'), { comment: say('The rules.') })] })] }),
      node('run', 2048, { signatures: [call('run', [], basic('string'), { comment: say('Runs it.') })] }),
      node('attachAll', 2048, { signatures: [call('attachAll', [], basic('void'))] }),
    ],
  });
  const run = node('runner', 64, { signatures: [call('runner', [given('policy', to(Policy.id, 'Policy'), { flags: { isOptional: true } })], to(Runner.id, 'Runner'))] });
  const text = { type: 'reference', name: 'Outside', target: { packageName: 'other', packagePath: 'dist/types/a.d.ts', qualifiedName: 'Outside' } };
  const Late = node('Late', 128, { comment: say('Runs later.'), extendedTypes: [to(Runner.id, 'Runner')], children: [node('run', 2048, { inheritedFrom: to(Runner.children[1].id, 'Runner.run'), signatures: [call('run', [], basic('string'))] }), node('own', 1024, { type: text }), node('lost', 1024, { type: basic('string'), inheritedFrom: { type: 'reference', target: -1, name: 'Hidden.lost' } })] });
  return {
    schemaVersion: '2.0', name: 'small', packageVersion: '1.2.3',
    children: [
      node('small', 2, { comment: say('The main door.'), children: [Policy, Runner, run] }),
      node('small/more', 2, { children: [Late, node('Engine', 4194304, { target: Runner.id }), node('Policy', 4194304, { target: Policy.id })] }),
    ],
  };
}
export const book = readBook(library());
export const entry = (at) => book.entries.find((one) => one.at === at) ?? assert.fail(`no ${at}`);
export const href = (at, anchor) => `/x/${at}/${anchor ? `#${anchor}` : ''}`;
export const site = { book, href, foreign: ({ qualifiedName }) => `https://other.dev/${qualifiedName}`, source: (file, line) => ({ title: `${file}, ${line}`, href: `https://code/${file}#L${line}` }), uses: () => [], mark: () => undefined };
export const text = (at, rich = false) => toMarkdown(pageOf(entry(at), site), { rich });

