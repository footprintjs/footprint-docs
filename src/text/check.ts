/**
 * Is the text the page? The finished Markdown is read once more, as a program that knows nothing of the page reads it, and what
 * it says is held against the words that it was made from. The first thing that is not the same stops the build.
 */
import type { Element } from 'hast';
import type { Nodes } from 'mdast';
import { inside, lettersOf, lineOf, property } from './tree.ts';
import { read } from './write.ts';

function* within(node: Nodes): Generator<Nodes> {
  yield node;
  if ('children' in node) for (const child of node.children) yield* within(child);
}
const said = (node: Nodes): string => ('value' in node ? node.value : 'alt' in node ? (node.alt ?? '') : 'children' in node ? node.children.map(said).join('') : '');
/** Markdown makes the space between two words, and the one between two parts, its own way. So the letters count without it. */
const dense = (text: string) => text.replace(/\s+/g, '');

/** An address that stands in a text as it is: some readers of Markdown make a link of it, and some do not. */
const isBare = (address: string, words: string) => [words, `mailto:${words}`, `http://${words}`].some((one) => encodeURI(one) === encodeURI(address));

/** What the text and the page must have in common, each as a list in the order of the page. */
function facts(node: Element): Record<string, string[]> {
  const all = [...inside(node)];
  const are = (name: RegExp) => all.filter(({ tagName }) => name.test(tagName));
  return {
    'block of code': are(/^pre$/).map(lettersOf),
    heading: are(/^h[1-6]$/).map((one) => `${one.tagName} ${dense(lettersOf(one))}`),
    'row of a table': are(/^tr$/).map((row) => [...inside(row)].filter(({ tagName }) => /^t[hd]$/.test(tagName)).map((cell) => dense(lettersOf(cell))).join('|')),
    link: are(/^a$/).flatMap((one) => (isBare(property(one, 'href')!, lineOf(one)) ? [] : [property(one, 'href')!])),
    picture: are(/^img$/).map((one) => property(one, 'alt')!.replace(/\s+/g, ' ').trim()),
  };
}
function factsOf(tree: Nodes): Record<string, string[]> {
  const all = [...within(tree)];
  const strange = all.find(({ type }) => type === 'html');
  if (strange) throw new Error(`it has HTML: ${said(strange)}`);
  return {
    'block of code': all.flatMap((one) => (one.type === 'code' ? [one.value] : [])),
    heading: all.flatMap((one) => (one.type === 'heading' ? [`h${one.depth} ${dense(said(one))}`] : [])),
    'row of a table': all.flatMap((one) => (one.type === 'tableRow' ? [one.children.map((cell) => dense(said(cell))).join('|')] : [])),
    link: all.flatMap((one) => (one.type === 'link' && !isBare(one.url, said(one)) ? [one.url] : [])),
    picture: all.flatMap((one) => (one.type === 'image' ? [(one.alt ?? '').replace(/\s+/g, ' ').trim()] : [])),
  };
}
const short = (text: string | undefined) => (text === undefined ? 'nothing' : `“${text.length > 80 ? `${text.slice(0, 80)}…` : text}”`);

/** `page`: the words of the page, as tell.ts has made them. `markdown`: what was written from them. */
export function check(page: Element, markdown: string): void {
  const tree = read(markdown);
  const [on, inText] = [facts(page), factsOf(tree)];
  for (const [what, all] of Object.entries(on)) {
    const text = inText[what]!;
    const at = Array.from({ length: Math.max(all.length, text.length) }, (_, i) => i).find((i) => all[i] !== text[i]);
    if (at !== undefined) throw new Error(`${what} ${at + 1} is ${short(all[at])} on the page, and ${short(text[at])} in its text`);
  }
  // The letters of everything, so that nothing is lost between those either.
  const letters = (node: Element): string => node.children.map((one) => (one.type === 'text' ? one.value : one.type !== 'element' ? '' : one.tagName === 'img' ? property(one, 'alt')! : letters(one))).join('');
  const [there, here] = [dense(letters(page)), dense(said(tree))];
  if (there === here) return;
  const from = [...there].findIndex((letter, i) => letter !== here[i]);
  const place = Math.max(0, (from < 0 ? there.length : from) - 20);
  throw new Error(`the page says ${short(there.slice(place, place + 60))}, and its text says ${short(here.slice(place, place + 60))}`);
}
