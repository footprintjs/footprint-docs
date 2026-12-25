/** A list of names, each with what is said about it (`dl`), as a list with one item for each name. Markdown has no other form for it. */
import type { Element } from 'hast';
import { element, isBlock, isElement, trimmed, words } from './tree.ts';

/** Some have a `div` around a name and what is said about it. A few names one after the other share what follows. */
export function named(node: Element): Element {
  const parts = node.children.filter(isElement).flatMap((one) => (one.tagName === 'div' ? one.children.filter(isElement) : [one]));
  const items: { names: Element[]; about: Element[] }[] = [];
  for (const part of parts) {
    if (part.tagName !== 'dt' && part.tagName !== 'dd') throw new Error(`a <${part.tagName}> between the names of a list`);
    if (part.tagName === 'dt' && (!items.length || items.at(-1)!.about.length)) items.push({ names: [], about: [] });
    if (!items.length) throw new Error('a <dd> before its <dt>');
    items.at(-1)![part.tagName === 'dt' ? 'names' : 'about'].push(part);
  }
  return element('ul', items.map(({ names, about }) => {
    const name = names.flatMap(({ children }, i) => [...(i ? [words(', ')] : []), ...trimmed(children)]);
    const isLong = about.length > 1 || about.some((one) => one.children.some(isBlock));
    if (isLong) return element('li', [element('p', name), ...about.map(({ children }) => element('div', children))]);
    // A name about which nothing is said has no colon either.
    const said = about.map(({ children }) => trimmed(children)).filter(({ length }) => length);
    return element('li', [...name, ...said.flatMap((children) => [words(': '), ...children])]);
  }));
}
