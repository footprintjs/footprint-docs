/**
 * The pieces of a page as Markdown. `rich`: for a site. A type keeps its links, so it is written as HTML, with the names of
 * classes that start with `ref-`. Not `rich`: for an AI, or for any reader of plain text.
 */
import { indented, inTicks } from './code.ts';
import { after } from './comment.ts';
import type { Item } from './items.ts';
import { label } from './letters.ts';
import type { Block, Link } from './page.ts';
import { plain, type Word } from './print.ts';
import type { Note } from './tell.ts';

const safe = (text: string) => text.replace(/[&<>"{}]/g, (letter) => `&#${letter.codePointAt(0)};`);
/** In HTML inside Markdown a line may not be empty, and a mark of Markdown must stay a letter. So must a quote, a dot and a hyphen, which Markdown makes into finer ones. */
const letters = (text: string) => safe(text).replace(/[*_`[\]\\~|'.-]/g, (letter) => `&#${letter.codePointAt(0)};`).replaceAll('\n', '&#10;');
/** A long type may be broken after a `<`, because a phone has room for about 40 letters. */
const word = ({ text, to, as }: Word) => {
  const inner = as ? `<span class="ref-${as}">${letters(text)}</span>` : letters(text).replaceAll('&#60;', '&#60;<wbr>');
  return to ? `<a href="${safe(to)}">${inner}</a>` : inner;
};
/** Each line of code in an element of its own, with its indent, so that the rest of a long line can stand to the right of its start. */
function lines(words: Word[]) {
  const out: Word[][] = [[]];
  for (const { text, ...more } of words) text.split('\n').forEach((part, i) => { if (i) out.push([]); if (part) out.at(-1)!.push({ text: part, ...more }); });
  return out.map((line) => (line.length ? `<span class="ref-line" style="--in:${/^ */.exec(plain(line))![0].length}">${line.map(word).join('')}</span>` : '<br>')).join('');
}
/** Words that the site gives, such as the title of a guide. A piece of code in them stays one, and everything else is letters. */
const given = (text: string, rich: boolean) => (rich ? text.split(/(`[^`]+`)/).map((one, i) => (i % 2 ? one : label(one))).join('') : text);
/** A link that is a link whatever its title and its address are. */
export const link = ({ title, href, note }: Link, rich: boolean) => `[${given(title, rich)}](${href.replace(/[\s()<>]/g, (letter) => `%${letter.charCodeAt(0).toString(16)}`)})${note ? `: ${given(note, rich)}` : ''}`;

export function toMarkdown(blocks: Block[], { rich }: { rich: boolean }): string {
  const type = (all: Word[][]) => all.map((words) => (rich ? `<code class="ref-type">${words.map(word).join('')}</code>` : inTicks(plain(words)))).join(' or ');
  const notes = (all: Note[]) => (!all.length ? '' : rich ? all.map(({ word, code }) => ` <span class="ref-note">${word}${code === undefined ? '' : ` <code>${letters(code)}</code>`}</span>`).join('') : ` (${all.map(({ word, code }) => (code === undefined ? word : `${word} ${inTicks(code)}`)).join(', ')})`);
  const item = ({ name, types: words, notes: all, text }: Item) =>
    rich
      ? `- <span class="ref-param"><code class="ref-name">${letters(name)}</code>${words.length ? ` ${type(words)}` : ''}${notes(all)}</span>${text ? `\n\n  ${indented(text)}` : ''}`
      : `- ${inTicks(name)}${words.length ? `: ${type(words)}` : ''}${notes(all)}${text ? indented(after('. ', text)) : ''}`;
  const written = blocks.map((block): string => {
    switch (block.is) {
      case 'kind': return rich
        ? `<p class="ref-kind ref-${block.label.toLowerCase()}"><b>${block.label}</b> from <a href="${safe(block.door.href)}"><code>${letters(block.door.title)}</code></a>${block.mark ? ` <span class="ref-mark">${letters(block.mark)}</span>` : ''}</p>`
        : `${block.label} from \`${block.door.title}\`${block.mark ? ` (${block.mark})` : ''}`;
      case 'heading': return `${'#'.repeat(block.level)} ${block.code ? inTicks(block.title) : block.title}`;
      case 'text': return block.text;
      case 'import': return `\`\`\`ts\n${block.text}\n\`\`\``;
      case 'shape': return rich ? `<pre class="ref-shape" data-pagefind-ignore><code>${lines(block.words)}</code></pre>` : `\`\`\`ts\n${plain(block.words)}\n\`\`\``;
      case 'facts': return rich ? `<p class="ref-facts">${type(block.types)}${notes(block.notes)}</p>` : `${type(block.types)}${notes(block.notes)}`;
      case 'items': return block.items.map(item).join('\n');
      case 'links': return `**${given(block.title, rich)}:**\n\n${block.links.map((one) => `- ${link(one, rich)}`).join('\n')}${block.more ? `\n- and ${block.more} more` : ''}`;
      case 'source': return rich ? `<p class="ref-source">In the code: <a href="${safe(block.link.href)}">${letters(block.link.title)}</a></p>` : `In the code: ${link(block.link, rich)}`;
    }
  });
  return `${written.filter(Boolean).join('\n\n')}\n`;
}
