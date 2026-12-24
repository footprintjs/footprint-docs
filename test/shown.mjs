/** What a browser makes of a page: each element, with its address if it has one, and all the text. */
import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri';
import { fromHtml } from 'hast-util-from-html';

export const processor = await createSatteriMarkdownProcessor({});
export async function shown(source) {
  const [elements, words] = [[], []];
  const walk = (one) => {
    if (one.type === 'text') words.push(one.value);
    if (one.type === 'element') elements.push(`${one.tagName}${one.properties.href === undefined ? '' : ` ${one.properties.href}`}`);
    if (one.type === 'comment') elements.push('comment');
    for (const child of one.children ?? []) walk(child);
  };
  walk(fromHtml((await processor.render(source)).code, { fragment: true }));
  return { elements, words: words.join('') };
}
/** The lists and the quotes around the first element with this name. */
export async function around(source, name) {
  const find = (one, outside) => {
    if (one.tagName === name) return outside.join(' ');
    for (const child of one.children ?? []) { const found = find(child, /^(?:ul|ol|li|blockquote)$/.test(one.tagName) ? [...outside, one.tagName] : outside); if (found !== undefined) return found; }
  };
  return find(fromHtml((await processor.render(source)).code, { fragment: true }), []) ?? 'none';
}
/** The parts of a comment, as TypeDoc gives them. */
export const text = (value) => ({ kind: 'text', text: value });
export const code = (value) => ({ kind: 'code', text: value });
export const link = (label, target) => ({ kind: 'inline-tag', tag: '@link', text: label, target });
