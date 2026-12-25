/** The words of a page as Markdown, and Markdown as its tree. */
import type { Element } from 'hast';
import { toMdast } from 'hast-util-to-mdast';
import type { Code, Nodes, Root } from 'mdast';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown, gfmToMarkdown } from 'mdast-util-gfm';
import { toMarkdown } from 'mdast-util-to-markdown';
import { gfm } from 'micromark-extension-gfm';
import { lettersOf, property } from './tree.ts';

/** What code.ts has made. The title stands behind the language, as it does in the file of a guide. */
function code(node: Element): Code {
  const title = property(node, 'title');
  const lang = property(node, 'language') || null;
  const quote = title?.includes('"') ? "'" : '"';
  // Without a language, the first word behind the marks would be taken for one.
  return { type: 'code', lang: lang ?? (title ? 'text' : null), meta: title ? `title=${quote}${title}${quote}` : null, value: lettersOf(node) };
}
/** Marked, or put in later: the words count, and Markdown has no form for the rest. */
const plain = ['mark', 'ins', 'u', 'dfn', 'cite'];

export const markdownOf = (tree: Nodes): string =>
  toMarkdown(tree, { extensions: [gfmToMarkdown({ tablePipeAlign: false })], bullet: '-', emphasis: '*', rule: '-', fences: true, listItemIndent: 'one' });
/** `node` is what tell.ts has made. */
export const written = (node: Element): string =>
  markdownOf(toMdast({ type: 'root', children: [node] }, { handlers: { pre: (_, one: Element) => code(one), ...Object.fromEntries(plain.map((name) => [name, (state: { all(one: Element): never }, one: Element) => state.all(one)])) } }) as Nodes);
/** Markdown as a reader of it understands it. */
export const read = (markdown: string): Root => fromMarkdown(markdown, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
