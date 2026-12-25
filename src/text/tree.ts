/** The tree of a finished page, and small questions about it. */
import type { Element, ElementContent, Nodes } from 'hast';

export const isElement = (node: Nodes): node is Element => node.type === 'element';
/** A property as one piece of text. A list, such as the classes of an element, has a space between its words. */
export const property = ({ properties }: Element, name: string): string | undefined => {
  const value = properties[name];
  return value === undefined || value === null || value === false ? undefined : Array.isArray(value) ? value.join(' ') : String(value);
};
export const hasClass = (node: Element, name: string): boolean => (property(node, 'className') ?? '').split(/\s+/).includes(name);
/** All letters inside, as they are. */
export const lettersOf = (node: Nodes): string => (node.type === 'text' ? node.value : 'children' in node ? node.children.map(lettersOf).join('') : '');
/** The same as one line. */
export const lineOf = (node: Nodes): string => lettersOf(node).replace(/\s+/g, ' ').trim();

/** Each element inside, in the order of the page. */
export function* inside(node: Nodes): Generator<Element> {
  if (!('children' in node)) return;
  for (const child of node.children) {
    if (isElement(child)) yield child;
    yield* inside(child);
  }
}
export function find(node: Nodes, is: (one: Element) => boolean): Element | undefined {
  for (const one of inside(node)) if (is(one)) return one;
  return undefined;
}
const BLOCK = new Set(['p', 'div', 'ul', 'ol', 'pre', 'table', 'blockquote', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'dl', 'figure', 'section', 'article']);
/** Does it begin a line of its own, or does something in it? */
export const isBlock = (node: ElementContent): boolean => isElement(node) && (BLOCK.has(node.tagName) || node.children.some(isBlock));

export const element = (tagName: string, children: ElementContent[], properties: Element['properties'] = {}): Element => ({ type: 'element', tagName, properties, children });
export const words = (value: string): ElementContent => ({ type: 'text', value });
/** Without the empty space at both ends, which a text would show between a name and its colon. */
export function trimmed(nodes: readonly ElementContent[]): ElementContent[] {
  const isEmpty = (node: ElementContent | undefined) => node?.type === 'text' && !node.value.trim();
  const all = [...nodes];
  while (isEmpty(all[0])) all.shift();
  while (isEmpty(all.at(-1))) all.pop();
  const first = all[0];
  if (first?.type === 'text') all[0] = words(first.value.trimStart());
  const last = all.at(-1);
  if (last?.type === 'text') all[all.length - 1] = words(last.value.trimEnd());
  return all;
}
