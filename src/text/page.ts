/** The parts of a finished page of Starlight: its title, its line for a search engine, its words, and the menu beside it. */
import type { Element } from 'hast';
import { fromHtml } from 'hast-util-from-html';
import { find, hasClass, inside, isElement, lineOf, property } from './tree.ts';

export interface Item { readonly label: string; readonly href: string }
/** A group of the menu. The items outside of a group are in one without a name. */
export interface Group { readonly label: string; readonly items: readonly Item[] }
export interface Finished {
  readonly title: string;
  /** From `description` of the page. The page itself does not show it, so it is only for a list of pages. */
  readonly description: string;
  readonly words: Element;
  readonly menu: readonly Group[];
}

const byId = (id: string) => (one: Element) => property(one, 'id') === id;

/** The groups in the order of the menu. A group inside of another one stands behind it, under both names. */
function menuOf(page: Element): Group[] {
  const top = find(page, byId('starlight__sidebar'));
  const groups: { label: string; items: Item[] }[] = [];
  const walk = (list: Element, label: string) => {
    const own = { label, items: [] as Item[] };
    groups.push(own);
    for (const item of list.children.filter(isElement)) {
      const [link, group] = ['a', 'details'].map((name) => item.children.filter(isElement).find(({ tagName }) => tagName === name));
      if (link) own.items.push({ label: lineOf(link), href: property(link, 'href')! });
      if (!group) continue;
      const name = find(group, (one) => hasClass(one, 'group-label'));
      const inner = group.children.filter(isElement).find(({ tagName }) => tagName === 'ul');
      if (inner) walk(inner, [label, name ? lineOf(name) : ''].filter(Boolean).join(': '));
    }
  };
  const list = top && find(top, (one) => one.tagName === 'ul' && hasClass(one, 'top-level'));
  if (list) walk(list, '');
  return groups.filter(({ items }) => items.length);
}

export function finished(html: string): Finished {
  const page = fromHtml(html).children.filter(isElement).find(({ tagName }) => tagName === 'html')!;
  const [title, body] = [find(page, byId('_top')), find(page, (one) => hasClass(one, 'sl-markdown-content'))];
  if (!title || !body) throw new Error('it has no title or no words where Starlight puts them');
  const about = [...inside(page)].find((one) => one.tagName === 'meta' && property(one, 'name') === 'description');
  return { title: lineOf(title), description: (about && property(about, 'content')) ?? '', words: body, menu: menuOf(page) };
}
