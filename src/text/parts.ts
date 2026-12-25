/** The parts of a page that Starlight has of its own, as plain HTML: a note, tabs, a card that is a link, a tree of files. */
import type { Element, ElementContent } from 'hast';
import { element, find, hasClass, inside, isElement, lineOf, property, trimmed, words } from './tree.ts';

const bold = (text: string): Element => element('p', [element('strong', [words(text)])]);
const role = (name: string) => (one: Element) => property(one, 'role') === name;

/** A note is a quote that begins with its title. */
function note(node: Element): ElementContent[] {
  const content = find(node, (one) => hasClass(one, 'starlight-aside__content'));
  return [element('blockquote', [bold(property(node, 'ariaLabel') ?? ''), ...(content ?? node).children])];
}
/** All tabs, one after the other, each under its name. The page shows one and hides the others. */
function tabs(node: Element): ElementContent[] {
  const all = [...inside(node)];
  const names = new Map(all.filter(role('tab')).map((tab) => [property(tab, 'id'), lineOf(tab)]));
  return node.children.filter(isElement).filter(role('tabpanel')).flatMap((panel) => [bold(names.get(property(panel, 'ariaLabelledBy')) ?? ''), element('div', panel.children)]);
}
/** The title and the words of a card stand one under the other, and only the look of the page says so. */
function linkCard(node: Element): ElementContent[] {
  const link = find(node, ({ tagName }) => tagName === 'a');
  const about = find(node, (one) => hasClass(one, 'description'));
  return link ? [element('p', [link, ...(about ? [words(': '), about] : [])])] : node.children;
}
const isAbout = (node: ElementContent) => isElement(node) && hasClass(node, 'comment');
/** A folder is an item with a list in it. Its picture says that it is a folder, and here the list does. */
function files(node: Element): ElementContent[] {
  const flat = (one: ElementContent): ElementContent[] => {
    if (!isElement(one)) return [one];
    if (one.tagName === 'svg' || hasClass(one, 'sr-only')) return [];
    // What is said about a file stands behind its name.
    const [name, about] = [one.children.filter((child) => !isAbout(child)), one.children.filter(isAbout)];
    const children = name.flatMap(flat);
    if (about.length) return [element('span', [element('span', trimmed(children)), words(': '), ...trimmed(about.flatMap(flat))])];
    return one.tagName === 'details' || one.tagName === 'summary' ? children : [{ ...one, children }];
  };
  return node.children.flatMap(flat);
}

const PARTS: readonly [is: (node: Element) => boolean, plain: (node: Element) => ElementContent[]][] = [
  [(node) => hasClass(node, 'starlight-aside'), note],
  [({ tagName }) => tagName === 'starlight-tabs', tabs],
  [(node) => hasClass(node, 'sl-link-card'), linkCard],
  [({ tagName }) => tagName === 'starlight-file-tree', files],
  // The link beside a heading, to the heading.
  [(node) => hasClass(node, 'sl-anchor-link'), () => []],
];
/** The part in plain HTML, or nothing when it is none of Starlight's. */
export const plainPart = (node: Element): ElementContent[] | undefined => PARTS.find(([is]) => is(node))?.[1](node);
