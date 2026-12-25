/** What cannot be written as words: a picture, a film, a frame. The page has words for it already, for those who do not see it. */
import type { Element, ElementContent } from 'hast';
import { element, find, inside, lineOf, property, words } from './tree.ts';

const KINDS: Readonly<Record<string, string>> = { svg: 'Picture', canvas: 'Picture', video: 'Film', audio: 'Sound', iframe: 'Frame' };
/** The words of an element that `aria-labelledby` names, or of its own label. */
function labelOf(node: Element, page: Element): string {
  const by = property(node, 'ariaLabelledBy')?.split(/\s+/) ?? [];
  const named = by.map((id) => find(page, (one) => property(one, 'id') === id)).map((one) => (one ? lineOf(one) : ''));
  const title = node.tagName === 'svg' ? find(node, ({ tagName }) => tagName === 'title') : undefined;
  return named.join(' ').trim() || property(node, 'ariaLabel')?.replace(/\s+/g, ' ').trim() || (title ? lineOf(title) : '') || (node.tagName === 'svg' ? '' : (property(node, 'title')?.trim() ?? ''));
}

export const isSeen = (node: Element): boolean => node.tagName in KINDS || (property(node, 'role') === 'img' && node.tagName !== 'img');
/** One line with its words, and nothing when it has none: then somebody has to write them. */
export function seen(node: Element, page: Element, whole: (href: string) => string): ElementContent[] | undefined {
  const label = labelOf(node, page);
  if (!label) return undefined;
  const line = words(`${KINDS[node.tagName] ?? 'Picture'}: ${label}`);
  const from = /^(?:video|audio|iframe)$/.test(node.tagName) ? (property(node, 'src') ?? [...inside(node)].map((one) => property(one, 'src')).find(Boolean)) : undefined;
  const told = from ? element('a', [line], { href: whole(from) }) : line;
  // A small one can stand inside of a sentence.
  return node.tagName in KINDS ? [words(' '), told, words(' ')] : [element('p', [told])];
}
