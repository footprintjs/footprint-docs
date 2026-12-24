/**
 * What may stand on a page of the reference. A comment of the code is written as words (core/comment.ts), and nothing trusts
 * that: `onlyOurs` sees each piece of HTML that Markdown finds on such a page, and each one must be a piece that we write.
 * `stranger` reads the finished page as a browser does, after every step of the site.
 */
import { fromHtml } from 'hast-util-from-html';
import { exactly } from '../core/exactly.ts';
import { isSafe } from '../core/letters.ts';

type Node = { type: string; tagName?: string; properties?: Record<string, unknown>; children?: Node[] };

const ELEMENTS = new Set([
  ...['p', 'a', 'b', 'strong', 'em', 'del', 'code', 'pre', 'br', 'wbr', 'hr', 'span', 'div', 'ul', 'ol', 'li', 'blockquote'],
  ...['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'table', 'thead', 'tbody', 'tr', 'th', 'td'],
  // The frame that Starlight puts around a block of code, with a button to copy it, and its marks in the code.
  ...['figure', 'figcaption', 'button', 'svg', 'path', 'mark', 'ins'],
]);
/** Where the build puts its scripts and its styles. A site may have them on another host. */
export interface Assets { js: string; css: string }
/** Starlight's own script and style for a block of code. */
const own = ({ js, css }: Assets): Record<string, [string, RegExp]> => ({
  script: ['src', new RegExp(`^${exactly(js)}ec\\.\\w+\\.js$`)],
  link: ['href', new RegExp(`^${exactly(css)}ec\\.\\w+\\.css$`)],
});

/** The HTML that core/write.ts, core/door.ts, pages.ts and cards/marked.ts write, tag by tag. */
const OURS = /^<(?:\/?(?:p|a|b|strong|em|code|pre|span|div|ul|li)|w?br|(?:p|a|code|pre|span|div|ul) class="ref-[\w -]+"(?: href="[^"]*"| style="--in:\d+"| data-pagefind-ignore)?|a href="[^"]*")>$/;
export const NAME = 'only-our-html';
/** A step for the Markdown processor. `pageOf`: the page of the reference that a file is, if it is one. */
export const onlyOurs = (pageOf: (file: URL | undefined) => string | undefined) => ({
  name: NAME,
  html({ value }: { value: string }, { fileURL }: { fileURL?: URL }) {
    const page = pageOf(fileURL);
    const other = page === undefined ? undefined : value.match(/<[^>]*>?/g)?.find((tag) => !OURS.test(tag));
    if (other) throw new Error(`The page ${page} has ${other}, and that is not from us. Look for it in the comments of the code.`);
  },
});

/** What a page has that it may not have, or nothing. It is read as a browser reads it: inside a whole document, with something after it. */
export function stranger(html: string, assets: Assets = { js: '/_astro/', css: '/_astro/' }): string | undefined {
  const OWN = own(assets);
  const document = fromHtml(`<!doctype html><html><head></head><body><main>${html}</main><footer></footer></body></html>`) as Node;
  const root = document.children!.find(({ tagName }) => tagName === 'html')!;
  const body = root.children!.at(-1)!;
  // A `<body onload>` in the middle of a page gives its attributes to the body of the page.
  for (const { tagName, properties = {} } of [root, body]) for (const property of Object.keys(properties)) return `<${tagName} ${property}>`;
  const [main, footer, ...more] = body.children!;
  if (footer?.tagName !== 'footer' || footer.children!.length || more.length) return 'an element that does not end, or an end without its beginning';
  const all: Node[] = [...main!.children!];
  for (let node; (node = all.pop()); ) {
    all.push(...(node.children ?? []));
    const { type, tagName = '', properties = {} } = node;
    if (type === 'comment') return 'a comment of HTML';
    if (type !== 'element') continue;
    const [name, address] = OWN[tagName] ?? [];
    if (name ? !address!.test(String(properties[name])) || node.children?.length : !ELEMENTS.has(tagName)) return `<${tagName}>`;
    for (const [property, value] of Object.entries(properties)) {
      if (/^on/i.test(property)) return `<${tagName} ${property}>`;
      if (/^(?:href|src|xLinkHref|formAction)$/.test(property) && !isSafe(String(value))) return `<${tagName} ${property}="${value}">`;
    }
  }
  return undefined;
}
