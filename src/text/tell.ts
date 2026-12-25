/**
 * What the text of a page tells: the words that a reader gets who listens to the page. Each element of the page is on one of
 * the lists here, and one that is on none of them stops the build, so nothing gets lost without a word.
 */
import type { Element, ElementContent } from 'hast';
import { isCode, plainCode } from './code.ts';
import { named } from './named.ts';
import { plainPart } from './parts.ts';
import { isSeen, seen } from './seen.ts';
import { element, find, isBlock, isElement, lineOf, property, words } from './tree.ts';

const list = (names: string) => new Set(names.split(' '));
/** Their words are in the text, and most of them have a form in Markdown. */
const TOLD = list('p a b strong em i del s code kbd samp var span div ul ol li blockquote h1 h2 h3 h4 h5 h6 br hr table thead tbody tfoot tr th td figure figcaption picture section article header footer main nav aside address hgroup mark ins u small abbr time cite dfn data bdi bdo');
/** Nobody reads them: what a browser loads, a place where a word may break, and what is only there for a hand, as the button that copies this text. */
const LEFT = list('script style link meta template noscript source track col colgroup wbr button copy-for-agent');
/** The properties that a text needs. */
const NEEDED = ['colSpan', 'rowSpan', 'align', 'start', 'checked'];

const inOneLine = (nodes: ElementContent[]): ElementContent[] => nodes.map((node) => (!isElement(node) ? node : node.tagName === 'br' ? words(' ') : { ...node, children: inOneLine(node.children) }));

/** The words of a page, in plain HTML and with whole addresses. `whole` makes an address whole, as seen from this page. */
export function tell(page: Element, whole: (href: string) => string): Element {
  const all = (nodes: ElementContent[]): ElementContent[] => nodes.flatMap(one);
  const one = (node: ElementContent): ElementContent[] => {
    if (node.type === 'text') return [node];
    if (!isElement(node)) return [];
    const { tagName, children } = node;
    const part = plainPart(node);
    if (part) return all(part);
    if (property(node, 'ariaHidden') === 'true') return [];
    // A tab that is not open is hidden too, and `parts.ts` has it. One with `until-found` is found by a search.
    if (property(node, 'hidden') !== undefined && property(node, 'hidden') !== 'until-found') return [];
    if (isCode(node)) return [plainCode(node)];
    if (isSeen(node)) {
      const line = seen(node, page, whole);
      if (!line) throw new Error(`<${tagName}> without words for those who do not see it. Give it an \`aria-label\`, or \`aria-hidden="true"\` when it says nothing`);
      return line;
    }
    if (LEFT.has(tagName)) return [];
    if (tagName !== 'table' && /^(?:table|grid|treegrid)$/.test(property(node, 'role') ?? '')) throw new Error(`<${tagName} role="${property(node, 'role')}">, and only its look keeps the words of its cells apart. Make it a <table>`);
    const inner = () => all(children);
    switch (tagName) {
      case 'img': {
        const [alt, src] = [property(node, 'alt'), property(node, 'src')];
        if (alt === undefined || !src) throw new Error('<img> without `alt`. Say in it what the picture shows, or give it an empty one when it says nothing');
        return alt.trim() ? [element('img', [], { src: whole(src), alt })] : [];
      }
      case 'a': {
        const [href, shown] = [property(node, 'href'), inner()];
        const label = property(node, 'ariaLabel');
        // A link that shows only an icon has its words in a label. One with no words at all says nothing.
        const isEmpty = !lineOf(element('a', shown)) && !find(element('a', shown), (one) => one.tagName === 'img');
        const said = isEmpty && label ? [words(label)] : shown;
        return href === undefined || (isEmpty && !label) ? said : [element('a', said, { href: whole(href) })];
      }
      case 'details': return children.flatMap((child) => (isElement(child) && child.tagName === 'summary' ? summary(child) : one(child)));
      // A heading of Markdown has one line.
      case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': case 'h6': return [element(tagName, inOneLine(inner()))];
      case 'dl': return all([named(node)]);
      case 'q': return [words('“'), ...inner(), words('”')];
      case 'sup': case 'sub': {
        // A small number after a word is a note, or a power. A note is a link, and the other one needs a sign.
        const isLink = !!find(node, (one) => one.tagName === 'a');
        return [words(isLink ? ' ' : tagName === 'sup' ? '^' : '_'), ...inner()];
      }
      case 'table': {
        const caption = children.filter(isElement).find((child) => child.tagName === 'caption');
        return [...(caption ? [element('p', all(caption.children))] : []), element('table', all(children.filter((child) => child !== caption)))];
      }
      case 'input':
        // A box to tick, in a list of tasks. Markdown has it.
        if (property(node, 'type') === 'checkbox' && property(node, 'disabled') !== undefined) return [element('input', [], { type: 'checkbox', checked: property(node, 'checked') !== undefined })];
    }
    // An element that a site has made: its words are in it.
    if (tagName.includes('-')) return inner();
    if (!TOLD.has(tagName)) throw new Error(`<${tagName}>, and the text of the page would lose it`);
    return [element(tagName, inner(), Object.fromEntries(NEEDED.filter((name) => name in node.properties).map((name) => [name, node.properties[name]])))];
  };
  /** What opens a hidden part is the title of that part. */
  const summary = (node: Element): ElementContent[] => {
    const inner = all(node.children);
    return lineOf(node) === '' ? [] : inner.some(isBlock) ? inner : [element('p', [element('strong', inner)])];
  };
  return element('div', all(page.children));
}
