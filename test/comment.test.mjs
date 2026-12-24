/** A comment of the code as Markdown: it keeps its words and its code, and puts nothing else on a page. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { after, firstSentence, markdown, opening } from '../src/core/comment.ts';
import { stranger } from '../src/starlight/guard.ts';
import { around, code, link, processor, shown, text } from './shown.mjs';

test('a comment cannot put anything on the page but words, code and links to pages', async () => {
  const run = 'javascript:alert(1)';
  const hostile = {
    'HTML in the words': [text('A <img src=x onerror=alert(1)> and <script>alert(1)</script> and <!-- x')],
    'HTML after a new line': [text('A\n<svg onload=alert(1)>\n\n<iframe src=x>')],
    'a lone ` before a piece of code': [text('odd ` tick, '), code('`<img src=x>`'), text(' end')],
    'a ` that has its \\ already': [text('odd \\` tick, '), code('`<img src=x>`'), text(' end')],
    'a ` after two \\': [text('odd \\\\` tick, '), code('`<img src=x>`'), text(' end')],
    'an address that runs': [text(`[x](${run}) and [x]( <${run}>) and [x](\n${run}) and [x](JaVaScRiPt:alert(1)) and [x](data:text/html,x)`)],
    'an address that runs, after a \\': [text(`[x\\](${run}) and [x\\\\](${run}) and [x\\\\\\](${run})`)],
    'an address in another place': [text(`[x] and [y] and [z]\n\n[x]: ${run}\n> [y]: ${run}\n\n- [z\\\\]: <${run}>`)],
    'an address in <>': [text(`<${run}>`)],
    'a < and what comes after it from a {@link}': [text('<'), link('img src=x onerror=alert(1)'), text('> and <'), link('b'), text('>')],
    'a link whose words and address have an empty {@label} between them': [text('[x]'), link(''), text(`(${run})`)],
    'a \\ before a piece of code': [text('a \\'), link('b'), text(' c \\'), code('`<img src=x>`')],
    'code that has a list in it': [text('a '), code('`x\n- <img src=x>`'), text(' b '), code('`y\n\n<img src=x>`')],
    'the words of a link': [link('<img src=x>', '/a'), link('a](/b) ` [', '/a'), link(`a\\](${run})`, '/a'), link('Foo <img src=x> bar')],
    'the address of a link': [link('x', run), link('x', 'data:text/html,x'), link('x', `/a) [y](${run}`), link('x', '/a <b>')],
  };
  for (const [name, parts] of Object.entries(hostile)) {
    const { elements } = await shown(markdown(parts, () => undefined));
    for (const one of elements) assert.match(one, /^(?:p|code|ul|li|blockquote|a \/a)$/, name);
  }
  // What a comment may have.
  assert.deepEqual((await shown(markdown([text('Array\\<T\\> and <https://a.dev/x> and a[0] and 1 < 2')], () => undefined))), { elements: ['p', 'a https://a.dev/x'], words: 'Array<T> and https://a.dev/x and a[0] and 1 < 2\n' });
  assert.throws(() => markdown([{ kind: 'new kind', text: 'x' }], () => undefined), /"x", a new kind/);
  const { elements } = await shown(markdown([text('A [guide](https://a.dev/b), [one](#c), **much** and [d].\n\n[d]: /e\n\n- a list')], () => undefined));
  assert.deepEqual(elements, ['p', 'a https://a.dev/b', 'a #c', 'strong', 'a /e', 'ul', 'li']);
});

test('what a comment cannot have here is shown as it is written, and stops nothing', async () => {
  const path = (value) => ({ kind: 'relative-link', text: value });
  for (const [written, elements, parts] of [
    ['An ![image](https://a.dev/x.png)', ['p', 'a https://a.dev/x.png']],
    ['See [^1].\n\n[^1]: https://a.dev', ['p', 'p', 'a https://a.dev']],
    ['- [ ] one\n- [x] two', ['ul', 'li', 'li']],
    [':::note\nOne.\n:::', ['p']],
    [':::tip[A title]\nOne.\n:::', ['p']],
    ['A [guide](../x.md)', ['p'], [text('A [guide]('), path('../x.md'), text(')')]],
    ['A [guide](../_b_/*b*/~~c~~.md)', ['p'], [text('A [guide]('), path('../_b_/*b*/~~c~~.md'), text(')')]],
    ['list[i](x) and _a_', ['p', 'em'], [text('list[i]('), path('x'), text(') and _a_')]],
  ]) {
    const source = markdown(parts ?? [text(written)], () => undefined);
    const { code } = await processor.render(source);
    const page = await shown(source);
    assert.equal(stranger(code), undefined, written);
    assert.deepEqual(page.elements, elements, written);
    const plainly = written.replace(/^- /gm, '').replaceAll('_a_', 'a').replace(/(?<=!)\[image\]\(.*\)/, 'image').replace(/\s+/g, '');
    assert.equal(page.words.replace(/\s+/g, ''), plainly, written);
    assert.equal(markdown(parts ?? [text(written)], () => undefined, true), written);
  }
});

test('a ! before a link is a !, and the link is no image', async () => {
  for (const before of ['Stop!', 'Stop\\!', 'Stop\\\\!']) {
    const { elements, words } = await shown(markdown([text(before), link('Policy', '/a')], () => undefined));
    assert.deepEqual([elements, words.trim()], [['p', 'a /a', 'code'], before === 'Stop\\\\!' ? 'Stop\\!Policy' : 'Stop!Policy'], before);
  }
  assert.equal(markdown([{ kind: 'text', text: 'Done!' }], () => undefined), 'Done!');
});

test('a note in a frame is not begun by a comment', () => {
  // Only Starlight makes a frame of it, so the words themselves are looked at.
  assert.equal(markdown([{ kind: 'text', text: ':::note\nOne.\n:::' }], () => undefined), '\\:::note\nOne.\n\\:::');
});

test('the plain text says a comment as the code does', () => {
  const parts = [{ kind: 'text', text: "A Box<T> of it, isn't it" }];
  assert.equal(markdown(parts, () => undefined), "A Box&lt;T> of it, isn't it");
  assert.equal(markdown(parts, () => undefined, true), "A Box<T> of it, isn't it");
});

/** As TypeDoc does it: what stands in ` is a piece of its own. */
const parts = (text) => text.split(/(`[^`]*`)/).filter(Boolean).map((one) => ({ kind: one.startsWith('`') ? 'code' : 'text', text: one }));
test('a comment keeps its code, loses its headings, and has a first sentence', () => {
  const first = (text, name) => firstSentence({ summary: parts(text) }, name);
  assert.equal(markdown(parts('# Title\nUse `a. B` and e.g. This one. Then more.'), () => undefined), '**Title**\nUse `a. B` and e.g. This one. Then more.');
  assert.equal(first('Use `a. B` and e.g. This one. Then more.'), 'Use `a. B` and e.g. This one.');
  assert.equal(first('run — starts `a. B` now. More.', 'run'), 'Starts `a. B` now.');
  assert.equal(first('`run()` - starts. More.', 'run'), 'Starts.');
  assert.equal(first('$run.a\\b — starts. More.', '$run.a\\b'), 'Starts.');
  assert.equal(first('[KEY] — starts. More.', '[KEY]'), 'Starts.');
  assert.equal(first('K — starts. More.', '[KEY]'), 'K — starts.', 'another name');
  assert.equal(firstSentence({ summary: [{ kind: 'text', text: 'Odd ` tick ' }, { kind: 'code', text: '`<img src=x>. B`' }, { kind: 'text', text: ' end. More.' }] }), 'Odd \\` tick `<img src=x>. B` end.');
  assert.equal(markdown([{ kind: 'inline-tag', tag: '@link', text: 'Policy', target: 4 }], (id) => `/p${id}`), '[`Policy`](/p4)');
  assert.equal(markdown([{ kind: 'text', text: 'A <T> of it' }], () => undefined), 'A &lt;T> of it');
});

test('a card takes as many sentences of the first paragraph as it has room for', () => {
  const comment = { summary: parts('Tries again. It waits first, e.g. 200 ms. Then it stops.\n\nNot this. Nor this.') };
  assert.equal(opening(comment, 200), 'Tries again. It waits first, e.g. 200 ms. Then it stops.');
  assert.equal(opening(comment, 41), 'Tries again. It waits first, e.g. 200 ms.');
  assert.equal(opening(comment, 40), 'Tries again.');
  // The first sentence stays whole.
  assert.equal(opening(comment, 3), 'Tries again.');
  assert.equal(opening({ summary: parts('`again` — tries once more. And then?') }, 99, 'again'), 'Tries once more. And then?');
  assert.equal(opening(undefined, 99), '');
  // Code is no sentence, also right behind the mark of a list.
  for (const start of ['', '- ', '> ', '1. ']) assert.equal(opening({ summary: [text(start), code('```\n<b>x</b>```')] }, 99), '');
  // Half of the bold words would show their marks.
  for (const bold of ['**', '__']) assert.equal(opening({ summary: parts(`${bold}Never. Not once.${bold} Or twice. And then?`) }, 3), `${bold}Never. Not once.${bold} Or twice.`);
  assert.equal(opening({ summary: parts('A **b `c** d. E` f. G.') }, 3), 'A **b `c** d. E` f.');
  assert.equal(opening({ summary: parts('2 ** 3 is 8. And 3 ** 2 is 9.') }, 3), '2 ** 3 is 8.');
});

test('a block of code ends where it ends, whatever is in it, and what comes after it is on the page as before', async () => {
  for (const [name, parts, elements, words] of [
    ['one that never ends', [text('Before.\n'), code('```\nlet a;'), text('After.')], 'p pre code p', 'Before. let a; After.'],
    ['one with ticks in it', [code('````\n```\n<b>x</b>\n```\n````'), text('\n\nAfter.')], 'pre code p', '``` <b>x</b> ``` After.'],
    ['one in the middle of a line', [text('So: '), code('```\n<b>x</b>\n```'), text(' and more')], 'p pre code p', 'So: <b>x</b> and more'],
    ['one in a list', [text('- one\n  '), code('```\n  a\n  ```'), text('\n- two')], 'ul li pre code li', 'one a two'],
    ['one after a list with an empty item', [text('-\nk\n    '), code('```\n<b>\n    ```')], 'ul li p pre code', 'k <b>'],
    ['one in a quote', [text('> one\n> '), code('```\n> a\n> ```'), text('\n> two')], 'blockquote p pre code p', 'one a two'],
    ['one in a quote in a quote, where a line has too few marks', [text('>> one\n>> '), code('```\n> a\nb\n>> ```'), text('\n>> two')], 'blockquote blockquote p pre code p', 'one a b two'],
    ['one in a quote that begins far to the right', [text('\t> '), code('```\n\t> <b>\n\t> ```')], 'blockquote pre code', '<b>'],
    ['ticks that TypeDoc did not take for code', [text('a\n```\n<b>x</b>\n\nAfter.')], 'p p', 'a ``` <b>x</b> After.'],
    ['~~~ that never ends', [text('a\n\n~~~\n<b>x</b>\n\nAfter.')], 'p p p', 'a ~~~ <b>x</b> After.'],
    ['~~~ with an end', [text('a\n\n~~~\nMap<string, number>\n~~~\n\nAfter.')], 'p pre code p', 'a Map<string, number> After.'],
    ['~~~ with a line in it that stands far to the right', [text('~~~\n\n    <b>\n~~~\n\nAfter.')], 'pre code p', '<b> After.'],
    ['lines that a tab moves to the right', [text('So:\n\n\t<b>\n\nAfter.')], 'p pre code p', 'So: <b> After.'],
    ['lines that stand far to the right', [text('So:\n\n    Map<string> `a` [x](javascript:x())\n\nAfter <b>.')], 'p pre code p', 'So: Map<string> `a` [x](javascript:x()) After <b>.'],
  ]) {
    const page = await shown(markdown(parts, () => undefined));
    assert.deepEqual([page.elements.filter((one) => one !== 'span').join(' '), page.words.replace(/\s+/g, ' ').trim()], [elements, words], name);
  }
});

test('a block of code is a block wherever it stands, and what comes after it is not a part of it', async () => {
  const before = [
    ...['', 'word', '- x', '-', '- ', '-   x', '-     x', '   - x', '1. x', '2. x', '10. x', '- x\n  - y', '- x\n    - y', '1. x\n   - y\n     - z', '* x\n1. y', '- - -', '- x\n- - -'],
    // In the middle of a paragraph not every mark begins a list.
    ...['word\n- x', 'word\n2. x', 'word\n*', 'word\n    - x', 'word\n    *', 'word\n\n    *', '- x\nword', '- x\n\nword', '- x\n\n  y', '> x', '> - x', '>     - x', '- > x', '> > x'],
    // The block is all that the item has. And marks that are no list and no heading of the line of words above them.
    ...['> word\n> - ', '> word\n> -', 'word\n--', 'word\n---', 'word\n=', '- x\n  =', '- x\n  - y\n    ='],
    ...['', 'word\n', '- x\n', '- x\n  '].flatMap((line) => ['- ', '1. ', '10. ', '-', '10.', '- - ', '- 10. ', '- 10.', '1. - ', '10. 1. '].map((marks) => line + marks)),
  ];
  const block = '```ts\n<b>x</b>\n\n  <b>y</b>\n```';
  for (const start of before)
    for (const between of ['\n', '\n\n', ''])
      for (const quote of between ? ['', '> ', '>'] : [''])
        for (let far = 0; far <= 10; far++) {
          const space = quote + ' '.repeat(far);
          const { elements, words } = await shown(markdown([text(`A.\n\n${start}${between}${space}`), code(block.replaceAll('\n', `\n${space}`)), text('\n\nThe end.')], () => undefined));
          const name = JSON.stringify([start, between, space]);
          assert.ok(elements.includes('pre') && !elements.some((one) => /^(?:b|h\d)$/.test(one)) && /<b>x<\/b>\n[^\n]*\n[ >]*<b>y<\/b>\n\s*The end\./.test(words.replace(/\n\n+(?=The)/, '\n')), `${name}: ${words}`);
        }
});

test('a block of code stays in the item or in the quote that it is in, and its lines keep their distance to each other', () => {
  for (const [start, far, expected, space = ' '.repeat(far)] of [
    ['- x\n', 6, '- x\n  ```\n  a\n    b\n  ```'],
    ['- x\nword\n', 2, '- x\nword\n  ```\n  a\n    b\n  ```'],
    ['word\n\n2. x\n', 3, 'word\n\n2. x\n   ```\n   a\n     b\n   ```'],
    ['word\n\n    far\n2. x\n', 3, 'word\n\n    far\n2. x\n   ```\n   a\n     b\n   ```'],
    // The item begins with it, right under a line of words, which may not become a heading.
    ['Options:\n- ', 2, 'Options:\n- ```\n  a\n    b\n  ```', ''],
    ['Options:\n1. ', 3, 'Options:\n1. ```\n   a\n     b\n   ```', ''],
    // Under a line of words only 1. begins a list with numbers, also behind another mark.
    ['Options:\n- 10. ', 6, 'Options:\n- 10. \n  ```\n  a\n    b\n  ```', ''],
    ['- x\n- 10. ', 6, '- x\n- 10. ```\n      a\n        b\n      ```', ''],
    ['Options:\n* \n', 2, 'Options:\n* \n```\na\n  b\n```'],
    ['- \n', 2, '- \n  ```\n  a\n    b\n  ```'],
    // An item without words ends at an empty line, and one that has some in its next line does not.
    ['10. \n\n', 4, '10. \n\n```\na\n  b\n```'],
    ['- \n  x\n\n', 2, '- \n  x\n\n  ```\n  a\n    b\n  ```'],
    // What stays behind is no line under a heading. In code it is what it was.
    ['Options:\n=', 0, 'Options:\n\\=\n```\na\n  b\n```'],
    ['word\n\n    =', 4, 'word\n\n    =\n```\na\n  b\n```', ''],
    // These are no items of a list, so it is in none.
    ['word\n10. x\n', 4, 'word\n10. x\n```\na\n  b\n```'],
    ['- x\n', 1, '- x\n```\na\n  b\n```'],
  ])
    assert.equal(markdown([text(`A.\n\n${start}${space}`), code(['```', 'a', '  b', '```'].join(`\n${' '.repeat(far)}`))], () => undefined), `A.\n\n${expected}`);
  const quote = (...more) => markdown([text(`A.\n\n${more[0]}> `), code(['```', 'a', '```'].join(`\n${more[1] ?? ''}> `))], () => undefined);
  assert.equal(quote('word\n\n    ', '    '), 'A.\n\nword\n\n> ```\n> a\n> ```');
  assert.equal(quote('- x\n\n    ', '    '), 'A.\n\n- x\n\n    > ```\n    > a\n    > ```');
});

test('a block of code is in the same item of a list as anything else that stands there', async () => {
  const lists = ['- ', '1. ', '10. ', '- - ', '- 10. ', '1. - '];
  for (const line of ['', 'word\n', '- x\n', '- x\n\n  '])
    for (const marks of lists)
      for (const words of ['', 'y'])
        for (const between of words ? ['\n', '\n\n'] : ['', '\n', '\n\n'])
          for (const far of between ? [0, 2, 3, 4, 6] : [0]) {
            const start = `A.\n\n${line}${marks}${words}${between}${' '.repeat(far)}`;
            // A heading begins a block of its own too. So far to the right, or in the middle of the words, it is none, and says nothing.
            const expected = await around(`${start}# B`, 'h1');
            // An empty item right under another one is words here: see `tame()`.
            if (expected === 'none' || (line === '- x\n' && marks === '- ' && !words && between === '\n\n')) continue;
            assert.equal(await around(markdown([text(start), code('```\nB\n```')], () => undefined), 'pre'), expected, JSON.stringify(start));
          }
});

test('what Markdown would make of the words by itself, and nobody meant', async () => {
  for (const [name, parts, elements, words] of [
    ['a heading under its own line', [text('Title\n---\nmore\n===\nend')], 'p hr p', 'Title more === end'],
    ['a line under a heading and a mark of a list', [text('# ~~~\n*\n===\n~~~ x\n# y\n===')], 'p strong strong', '~~~ * === ~~~ x y ==='],
    ['a heading without words before code', [text('#\n\n    <b>\nx')], 'p pre code span span p', '# <b> x'],
    ['a heading with code in it, one with a link, and an empty one', [text('## Use '), code('`run`'), text(' now ##\nA\n# '), link('b', '/b'), text(' in C#\n#\n## end \\\\\nZ #'), link('c', '/c')], 'p strong code strong a /b code strong a /c code', 'Use run now A b in C# # end \\ Z #c'],
    ['a heading in a list or in a quote', [text('# One\n- ## Two\n> ### Three\n1. #### Four')], 'p strong ul li strong blockquote p strong ol li strong', 'One Two Three Four'],
    ['the settings of a page', [text('---\na: b\n---')], 'hr p hr', 'a: b'],
    ['one hyphen of two', [text('Use --force.')], 'p', 'Use --force.'],
    ['a new cell in the middle of a piece of code', [text('| a | b |\n|---|---|\n| '), code('`x | y`'), text(' | z |')], 'table thead tr th th tbody tr td code td', 'a b x | y z'],
    ['an address that goes on into the code', [text('See https://a.dev/'), code('`<b>`')], 'p a https://a.dev/ code', 'See https://a.dev/<b>'],
    ['the same without its https', [text('_www.a.dev/'), code('`<b>`')], 'p a http://www.a.dev/ code', '_www.a.dev/<b>'],
    ['an address after a < that is a letter', [text('\\<https://a.dev/>'), code('`<b>`')], 'p a https://a.dev/ code', '<https://a.dev/><b>'],
    ['an address that goes on into a link', [text('See https://a.dev/'), link('Policy', '/a')], 'p a https://a.dev/ a /a code', 'See https://a.dev/Policy'],
  ]) {
    const page = await shown(markdown(parts, () => undefined));
    assert.deepEqual([page.elements.join(' '), page.words.replace(/\s+/g, ' ').trim()], [elements, words], name);
  }
  assert.deepEqual((await shown(markdown([code('`a`'), code('`b`')], () => undefined))).elements, ['p', 'code', 'code']);
});

test('a list or a block of code goes under the words in front of it', () => {
  assert.equal(after('**See also:** ', 'one'), '**See also:** one');
  for (const said of ['- one\n- two', '1. one', '```ts\na\n```', '> one', '| a |\n|---|']) assert.equal(after('**See also:** ', said), `**See also:**\n\n${said}`);
  assert.equal(after('', '- one'), '- one');
});

test('a comment is as far to the left as it can be, and what stands to the right in it stays there', () => {
  assert.equal(markdown([text('One.\n   Two.\n     - three')], () => undefined), 'One.\nTwo.\n  - three');
});
