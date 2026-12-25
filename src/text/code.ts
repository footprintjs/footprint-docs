/** A block of code: its letters, its language and its title, without the marks, the numbers and the button that a page puts around them. */
import type { Element } from 'hast';
import { element, find, hasClass, inside, lettersOf, lineOf, property, words } from './tree.ts';

/** In a frame of Expressive Code each line is an element, and an empty line holds a line end. Everywhere else the line ends are in the text. */
function lettersIn(pre: Element): string {
  const lines = [...inside(pre)].filter((one) => hasClass(one, 'ec-line'));
  // Beside `code` there may be a number of the line.
  if (lines.length) return lines.map((line) => lettersOf(find(line, (one) => hasClass(one, 'code')) ?? line).replace(/\n$/, '')).join('\n');
  return lettersOf(pre).replace(/\n$/, '');
}

/** `pre`, or the frame around it, as a `pre` with nothing but its letters. */
export function plainCode(node: Element): Element {
  const pre = node.tagName === 'pre' ? node : find(node, ({ tagName }) => tagName === 'pre');
  if (!pre) throw new Error('a frame for code, and no code in it');
  const head = pre === node ? undefined : find(node, ({ tagName }) => tagName === 'figcaption');
  const title = head && find(head, (one) => hasClass(one, 'title'));
  const language = property(pre, 'dataLanguage') ?? '';
  // Expressive Code writes `plaintext` where the author named no language.
  return element('pre', [words(lettersIn(pre))], { language: language === 'plaintext' ? '' : language, title: title ? lineOf(title) : '' });
}
export const isCode = (node: Element): boolean => node.tagName === 'pre' || hasClass(node, 'expressive-code');
