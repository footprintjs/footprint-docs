/** A library with every shape once, read by the real TypeDoc. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { readBook } from '../src/core/book.ts';
import { doorPage } from '../src/core/door.ts';
import { pageOf } from '../src/core/page.ts';
import { toMarkdown } from '../src/core/write.ts';
import { file, read } from './typedoc.mjs';

test('a library with every shape once has the pages that a person has read and found right', async () => {
  const book = readBook(await read('small', ['first', 'second', 'third'].map((name) => file(`library/${name}.ts`)), file('library/tsconfig.json'), { excludeProtected: false }));
  const site = {
    book, plain: true, uses: () => [], mark: () => undefined,
    href: (at, anchor) => `/${at}/${anchor ? `#${anchor}` : ''}`,
    foreign: ({ packageName, qualifiedName }) => `https://${packageName}/${qualifiedName}`,
    source: (name) => ({ title: name, href: `/code/${name}` }),
  };
  const pages = [...book.doors.map((door) => `# ${door.name}\n\n${doorPage(door, [], site)}`), ...book.entries.map((entry) => `# ${entry.title}\n\n${toMarkdown(pageOf(entry, site), { rich: false })}`)].join('\n---\n\n');
  const expected = file('library/expected.md');
  // After a change that is meant: UPDATE=1 node --test test/shapes.test.mjs, and read the difference before you commit it.
  if (process.env.UPDATE) writeFileSync(expected, pages);
  assert.equal(pages, readFileSync(expected, 'utf8'));
});
