/** A finished page as Markdown. The HTML here is what Astro 7 and Starlight 0.42 write. A whole page with every part: test/pages, and `npm run example`. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { textAt } from '../src/text/address.ts';
import { check } from '../src/text/check.ts';
import { listText } from '../src/text/list.ts';
import { finished } from '../src/text/page.ts';
import { framed, textOf } from '../src/text/text.ts';
import { element, words } from '../src/text/tree.ts';

const source = { href: 'https://a.dev/shop/guides/open/', library: 'shop 1.0.0', list: 'https://a.dev/shop/llms.txt' };
const page = (body, title = 'Open a shop') => finished(`<!DOCTYPE html><html><head><title>x</title><meta name="description" content="How to begin."></head><body><main><h1 id="_top">${title}</h1><copy-for-agent><a href="/x.md">text</a></copy-for-agent><div class="sl-markdown-content">${body}</div><footer>Edit page</footer></main></body></html>`);
/** The Markdown between the head and the last line. */
const body = (html) => textOf(page(html), source).split('\n').slice(4, -3).join('\n');
const shows = (html, markdown) => assert.equal(body(html), markdown);
const stops = (html, says) => assert.throws(() => textOf(page(html), source), says);

test('a text has its title, where it is from, the words of the page and the address of the list, and nothing else', () => {
  assert.equal(textOf(page('<p>Take the key.</p>'), source), '# Open a shop\n\nFrom the docs of shop 1.0.0: https://a.dev/shop/guides/open/\n\nTake the key.\n\nAll pages of these docs: https://a.dev/shop/llms.txt\n');
  assert.match(textOf(page('<p>a</p>', 'The *key* of <code>a_b</code>'), source), /^# The \\\*key\\\* of a\\?_b\n/);
  stops('<p> </p><script>x()</script>', /it has no words/);
  assert.throws(() => finished('<h1 id="_top">x</h1>'), /no title or no words/);
});

test('a text that is there already gets the same head and the same last line', () => {
  assert.equal(framed('# print()\n\nPrints.\n', source), '# print()\n\nFrom the docs of shop 1.0.0: https://a.dev/shop/guides/open/\n\nPrints.\n\nAll pages of these docs: https://a.dev/shop/llms.txt\n');
  assert.throws(() => framed('Prints.', source), /does not begin with a title/);
});

test('the text of a page is at its address with .md, and the one of the first page at index.md', () => {
  assert.equal(textAt('/shop/guides/open/', '/shop/'), '/shop/guides/open.md');
  assert.equal(textAt('/shop/', '/shop/'), '/shop/index.md');
  assert.equal(textAt('/', '/'), '/index.md');
});

const lines = (...all) => all.map((line) => `<div class="ec-line"><div class="gutter"><div class="ln">1</div></div><div class="code">${line || '\n'}</div></div>`).join('');
const frame = (code, { title = '', language = 'js' } = {}) => `<div class="expressive-code"><link rel="stylesheet" href="/ec.css"><script type="module" src="/ec.js"></script><figure class="frame not-content"><figcaption class="header">${title && `<span class="title">${title}</span>`}<span class="sr-only">Terminal window</span></figcaption><pre data-language="${language}"><code>${code}</code></pre><div class="copy"><div aria-live="polite"></div><button title="Copy to clipboard" data-code="x"><div></div></button></div></figure></div>`;

test('a block of code keeps each letter, its language and its title, and nothing of its frame', () => {
  shows(frame(lines('<span class="indent">  </span><mark>if</mark> (a &lt; b) {', '', '<ins>}</ins>'), { title: 'a.js' }), '```js title="a.js"\n  if (a < b) {\n\n}\n```');
  shows(frame(lines('plain'), { language: 'plaintext' }), '```\nplain\n```');
  shows(frame(lines('plain'), { language: 'plaintext', title: 'say "a"' }), '```text title=\'say "a"\'\nplain\n```');
  shows(frame(lines('```js', 'x', '```'), { language: 'md' }), '````md\n```js\nx\n```\n````');
  // Astro's own `<Code>`, and a block that a site writes by hand.
  shows('<pre class="astro-code" data-language="ts"><code><span class="line">a</span>\n<span class="line"></span>\n<span class="line">  b</span></code></pre>', '```ts\na\n\n  b\n```');
  shows('<pre><span>one\n</span><span>  two\n</span></pre>', '```\none\n  two\n```');
  shows(`<ul><li><p>Run it:</p>${frame(lines('a', '  b'))}</li></ul>`, '- Run it:\n\n  ```js\n  a\n    b\n  ```');
});

test('a table keeps its rows, and a line inside of a cell stays in it', () => {
  shows('<table class="stacks" role="table"><thead><tr role="row"><th>Name</th><th>Is</th></tr></thead><tbody><tr><td><code>a | b</code></td><td>One<br>two</td></tr><tr><td></td><td>c | d</td></tr></tbody></table>', '| Name | Is |\n| - | - |\n| `a \\| b` | One two |\n| | c \\| d |');
  shows('<table><caption>All of them</caption><thead><tr><th>a</th></tr></thead><tbody><tr><td>b</td></tr></tbody></table>', 'All of them\n\n| a |\n| - |\n| b |');
  // A list in a cell has more than one line, and a table of Markdown has no place for it.
  stops('<table><thead><tr><th>a</th></tr></thead><tbody><tr><td><ul><li>b</li><li>c</li></ul></td></tr></tbody></table>', /row of a table 2 is|the page says/);
  stops('<div role="table"><div role="row"><span role="cell">a</span></div></div>', /<div role="table">.*Make it a <table>/);
});

test('a heading is one line, and the link beside it is not in the text', () => {
  shows('<div class="sl-heading-wrapper level-h2"><h2 id="a">The <code>key</code></h2><a class="sl-anchor-link" href="#a"><span aria-hidden="true"><svg><path d="M0 0"></path></svg></span><span class="sr-only">Section titled “The key”</span></a></div><p>Take it.</p>', '## The `key`\n\nTake it.');
  shows('<h3><a href="/shop/api/">create<wbr>Shop()</a></h3><h2>Two<br>lines</h2>', '### [createShop()](https://a.dev/shop/api/)\n\n## Two lines');
});

test('each link has its whole address, as seen from its page', () => {
  shows('<p><a href="/shop/x/">a</a> <a href="#b">b</a> <a href="../c/">c</a> <a href="https://d.dev/">d</a> <a href="mailto:e@f.dev">e</a></p>', '[a](https://a.dev/shop/x/) [b](https://a.dev/shop/guides/open/#b) [c](https://a.dev/shop/guides/c/) [d](https://d.dev/) [e](mailto:e@f.dev)');
  shows('<p>See https://a.dev/x_y, or <a href="https://b.dev/">https://b.dev/</a>.</p>', 'See https\\://a.dev/x_y, or <https://b.dev/>.');
  // An icon with a link has its words in a label.
  shows('<p>a <a href="https://b.dev/" aria-label="GitHub"><svg aria-hidden="true"></svg></a><a href="/c/"></a></p>', 'a [GitHub](https://b.dev/)');
});

test('the parts of Starlight are plain: a note, tabs, a card with a link, a tree of files', () => {
  shows('<aside aria-label="Look out" class="starlight-aside starlight-aside--caution"><p class="starlight-aside__title" aria-hidden="true"><svg aria-hidden="true"></svg>Look out</p><div class="starlight-aside__content"><p>It is <strong>hot</strong>.</p></div></aside>', '> **Look out**\n>\n> It is **hot**.');
  shows('<starlight-tabs data-sync-key="p"><div class="tablist-wrapper not-content"><ul role="tablist"><li role="presentation" class="tab"><a role="tab" href="#tab-panel-0" id="tab-0" aria-selected="true"> <svg aria-hidden="true"></svg> npm </a></li><li role="presentation" class="tab"><a role="tab" href="#tab-panel-1" id="tab-1" aria-selected="false">pnpm</a></li></ul></div><div id="tab-panel-0" aria-labelledby="tab-0" role="tabpanel"><p>One.</p></div><div id="tab-panel-1" aria-labelledby="tab-1" role="tabpanel" hidden><p>Two.</p></div><starlight-tabs-restore></starlight-tabs-restore></starlight-tabs>', '**npm**\n\nOne.\n\n**pnpm**\n\nTwo.');
  shows('<div class="sl-link-card"><span class="sl-flex stack"><a href="/shop/x/"><span class="title">The key</span></a><span class="description">Where it is.</span></span><svg aria-hidden="true"></svg></div>', '[The key](https://a.dev/shop/x/): Where it is.');
  shows('<starlight-file-tree class="not-content"><ul><li class="directory"><details open><summary><span class="tree-entry"><span><span><span class="sr-only">Directory</span><svg aria-hidden="true"></svg></span>src/</span></span></summary><ul><li class="file"><span class="tree-entry"><span><span><svg aria-hidden="true"></svg></span>a.ts</span> <span class="comment"> the door</span></span></li></ul></details></li></ul></starlight-file-tree>', '- src/\n  - a.ts: the door');
});

test('a list of names has an item for each one, and what opens a hidden part is its title', () => {
  shows('<dl><div><dt><a href="/k/">key</a> <i>string</i> <b>needed</b></dt><dd>Which <code>one</code>.</dd></div><div><dt> way </dt><dd>\n How.\n</dd></div></dl>', '- [key](https://a.dev/k/) *string* **needed**: Which `one`.\n- way: How.');
  shows('<dl><dt>a</dt><dd> </dd><dt>b</dt><dd>B.</dd></dl>', '- a\n- b: B.');
  shows('<dl><dt>a</dt><dt>b</dt><dd><p>One.</p><p>Two.</p></dd></dl>', '- a, b\n\n  One.\n\n  Two.');
  shows('<details><summary>More options</summary><p>Many.</p></details>', '**More options**\n\nMany.');
  stops('<dl><dd>a</dd></dl>', /a <dd> before its <dt>/);
  stops('<dl><dt>a</dt><p>b</p></dl>', /a <p> between the names of a list/);
});

test('a picture and a film are one line with their words, and what says nothing is not there', () => {
  shows('<div role="img" aria-label="Four  footprints."><picture><source srcset="a.avif"><img src="a.webp" alt=""></picture></div><p>a</p>', 'Picture: Four footprints.\n\na');
  shows('<svg role="img"><title>A leaf</title><text>noise</text></svg><p>a <svg aria-hidden="true"><text>noise</text></svg><img src="/b.png" alt="A cup"> <img src="/c.png" alt=""></p>', 'Picture: A leaf\n\na ![A cup](https://a.dev/b.png)');
  shows('<h2 id="t">The film</h2><video aria-labelledby="t"><source src="/f.mp4"></video><iframe title="A map" src="https://m.dev/"></iframe>', '## The film\n\n[Film: The film](https://a.dev/f.mp4) [Frame: A map](https://m.dev/)');
  for (const [html, says] of [['<svg><text>a</text></svg>', /<svg> without words/], ['<video src="a.mp4"></video>', /<video> without words/], ['<canvas></canvas>', /<canvas> without words/], ['<div role="img"></div>', /<div> without words/], ['<img src="a.png">', /<img> without `alt`/]]) stops(`<p>a</p>${html}`, says);
});

test('an element that the text cannot tell stops the build, and one that nobody reads is left out', () => {
  for (const name of ['form', 'fieldset', 'select', 'textarea', 'math', 'object', 'meter', 'dialog']) stops(`<p>a</p><${name}></${name}>`, new RegExp(`<${name}>, and the text of the page would lose it`));
  stops('<p>a</p><input type="radio">', /<input>/);
  shows('<p>a</p><style>p {}</style><script>x()</script><button type="button">Stop</button><p hidden>b</p><p aria-hidden="true">c</p><!-- d --><my-part><p>e</p></my-part>', 'a\n\ne');
  shows('<ul class="contains-task-list"><li><input type="checkbox" checked disabled> Water</li><li><input type="checkbox" disabled> Leaves</li></ul>', '- [x] Water\n- [ ] Leaves');
});

test('words that look like Markdown stay the words that they are', () => {
  shows('<p>1. not a list</p><p># no heading</p><p>a * b * c, x_y, [no](link), &lt;b&gt;, &amp;amp; 10<sup>6</sup> H<sub>2</sub>O <mark>m</mark> <q>said</q></p>', '1\\. not a list\n\n\\# no heading\n\na \\* b \\* c, x_y, \\[no]\\(link), \\<b>, \\&amp; 10^6 H_2O m “said”');
  shows('<p>word<sup><a href="#fn-1" id="fnref-1">1</a></sup></p>', 'word [1](https://a.dev/shop/guides/open/#fn-1)');
});

test('a text that has lost something of its page stops the build, and says what', () => {
  const tree = (...all) => element('div', all);
  const code = element('pre', [words('a\n  b')]);
  const link = element('p', [words('see '), element('a', [words('it')], { href: 'https://a.dev/' })]);
  assert.doesNotThrow(() => check(tree(code, link), '```\na\n  b\n```\n\nsee [it](https://a.dev/)\n'));
  for (const [page, markdown, says] of [
    [tree(code), 'a\n', /block of code 1 is “a\n {2}b” on the page, and nothing in its text/],
    [tree(code), '```\na\nb\n```\n', /block of code 1 is “a\n {2}b” on the page, and “a\nb” in its text/],
    [tree(link), 'see it\n', /link 1 is “https:\/\/a\.dev\/” on the page, and nothing/],
    [tree(link), 'see [it](https://a.dev/) <b>now</b>\n', /it has HTML: <b>/],
    [tree(element('h2', [words('Next')])), '### Next\n', /heading 1 is “h2 Next” on the page, and “h3 Next”/],
    [tree(element('p', [words('one two three')])), 'one three\n', /the page says “onetwothree”, and its text says “onethree”/],
    [tree(element('p', [words('one')])), 'one two\n', /the page says “one”, and its text says “onetwo”/],
  ]) assert.throws(() => check(page, markdown), says);
});

test('the parts of a finished page: its title, its line, its words and the groups of its menu', () => {
  const item = (label, href) => `<li><a href="${href}"><span>${label}</span></a></li>`;
  const group = (label, items) => `<li><details open><summary><span class="group-label"><span class="large">${label}</span></span><svg></svg></summary><ul>${items}</ul></details></li>`;
  const html = `<html><head><meta name="description" content="How &amp; why."></head><body><nav><sl-sidebar-pane id="starlight__sidebar"><ul class="top-level">${item('First', '/a/')}${group('Begin', item('Open', '/b/') + group('Deep', item('Down', '/c/')))}${group('Empty', '')}</ul></sl-sidebar-pane></nav><main><h1 id="_top"> The  key </h1><div class="sl-markdown-content"><p>a</p></div></main></body></html>`;
  const { title, description, menu } = finished(html);
  assert.deepEqual([title, description], ['The key', 'How & why.']);
  assert.deepEqual(menu, [
    { label: '', items: [{ label: 'First', href: '/a/' }] },
    { label: 'Begin', items: [{ label: 'Open', href: '/b/' }] },
    { label: 'Begin: Deep', items: [{ label: 'Down', href: '/c/' }] },
  ]);
  assert.deepEqual(page('<p>a</p>').menu, []);
});

test('llms.txt has the form that llmstxt.org asks for', () => {
  assert.equal(
    listText({ title: 'shop 1.0.0', about: 'Sells things.', sections: [{ title: 'Begin', lines: [{ title: 'Open [a] shop', href: 'https://a.dev/open.md', about: 'How *to* begin.' }, { title: 'Close', href: 'https://a.dev/close/' }] }, { title: 'Nothing', lines: [] }] }),
    '# shop 1.0.0\n\n> Sells things.\n\n## Begin\n\n- [Open \\[a\\] shop](https://a.dev/open.md): How \\*to\\* begin.\n- [Close](https://a.dev/close/)\n',
  );
});
