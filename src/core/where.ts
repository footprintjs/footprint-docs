/** Where in the text of a comment is a place, as Markdown sees it: in a list, in a table, in a piece of code? */
import { codeOf } from './code.ts';
import type { Part } from './typedoc.ts';

/** Does the text end inside a list? Then what stands to the right belongs to the list. */
export function inList(text: string) {
  for (const paragraph of text.split(/\n[ \t]*\n/).reverse()) {
    // After an empty item only a line further to the right belongs to the list.
    if (/^[ \t>]*(?:[-*+]|\d{1,9}[.)])(?:[ \t]+\S|[ \t]*\n[ \t]+\S|[ \t]*$(?![^]))/m.test(paragraph)) return true;
    if (/^\n*\S/.test(paragraph)) return false;
  }
  return false;
}
/**
 * Where a block of code must stand that comes at the end of the text: under the first letter of the item of a list that it
 * belongs to, or at 0 in no list. Further to the right it may be no block, and then its marks and its code are words.
 * `isNew`: the last line has nothing but space and marks of lists, so the block can begin on it.
 */
export function blockAt(text: string): { column: number; isNew: boolean } {
  /** Where the words of each open item begin. */
  let items: number[] = [];
  let [isInWords, isNew, isEmpty] = [false, true, false];
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    const isLast = i === lines.length - 1;
    let at = line.search(/\S|$/);
    isNew = isLast;
    if (at === line.length) {
      // An item without words ends at an empty line. The last line is not empty: the block stands on it.
      if (isLast) items = items.filter((column) => column <= at);
      else if (isEmpty) items = items.slice(0, -1);
      [isInWords, isEmpty] = [false, false];
      return;
    }
    isEmpty = false;
    const open = items.filter((column) => column <= at);
    const now = [...open];
    const isInParagraph = isInWords && open.length === items.length;
    for (let rest = line.slice(at); ; rest = line.slice(at)) {
      const [all, mark, space] = /^([-*+]|\d{1,9}[.)])( +|$)/.exec(rest) ?? [];
      const words = all === undefined ? '' : rest.slice(all.length);
      // The last item may have nothing but the block, which comes right behind the text.
      const hasWords = !!words || isLast;
      // `- - -` is a line across the page. And in the middle of a paragraph only some marks begin a list, also right behind each other.
      if (mark === undefined || at - (now.at(-1) ?? 0) > 3 || /^([-*])(?: *\1){2,} *$/.test(rest) || (isInParagraph && !(hasWords && /^(?:[-*+]|1[.)])$/.test(mark)))) {
        if (rest.trim()) isNew = false;
        break;
      }
      at += mark.length + (words || isLast ? (space!.length > 4 ? 1 : Math.max(1, space!.length)) : 1);
      now.push(at);
      isEmpty = !words;
      if (isEmpty || space!.length > 4) { if (words) isNew = false; break; }
    }
    // A line that goes on with the words of an item may stand anywhere.
    if (now.length > open.length || !isInWords) items = now;
    isInWords = !/^ {4}/.test(line.slice(items.at(-1) ?? 0));
  });
  return { column: items.at(-1) ?? 0, isNew };
}
/**
 * Where the words are code for Markdown, although TypeDoc does not say so: lines that stand far to the right, and lines between
 * two ~~~. There a < is a < already. Only what is surely such a piece counts, each with its first letter and its end.
 */
export function hiddenCode(parts: Part[]): [from: number, to: number][] {
  const text = parts.map((part) => part.text).join('');
  const found = (one: RegExpExecArray): [number, number] => [one.index, one.index + one[0].length];
  let at = 0;
  const places = parts.map((part) => ({ part, from: at, to: (at += part.text.length) }));
  const far = [...text.matchAll(/(?<=\S[^\n]*\n(?:[ \t]*\n)+)(?: {4}|\t)[^\n]*(?:\n(?:[ \t]*\n)*(?: {4}|\t)[^\n]*)*/g)]
    .filter(({ index }) => !inList(text.slice(0, index)))
    .map(found)
    // It begins in the words, and has no block of code of TypeDoc in it: that one may end somewhere else.
    .filter(([start, end]) => places.every(({ part, from, to }) => part.kind !== 'code' || to <= start || (from >= end) || (from > start && codeOf(part.text).language === undefined)));
  const between = [...text.matchAll(/(?<![^\n])(~{3,})[^\n~]*\n(?:[^\n]*\n)*?\1~*[ \t]*(?![^\n])/g)].map(found)
    .filter(([start, end]) => places.some(({ part, from, to }) => part.kind === 'text' && from <= start && end <= to));
  // One may be inside another one. The first one that begins has it all.
  return [...far, ...between].sort(([a], [b]) => a - b).reduce<[number, number][]>((done, [start, end]) => (start < (done.at(-1)?.[1] ?? 0) ? [...done.slice(0, -1), [done.at(-1)![0], Math.max(done.at(-1)![1], end)]] : [...done, [start, end]]), []);
}

/** Is this place in a table? There a | ends a cell, also inside a piece of code. */
export function inTable(text: string, at: number) {
  const from = text.slice(0, at).search(/(?:(?!\n[ \t]*\n)[^])*$/);
  const [paragraph] = text.slice(from).split(/\n[ \t]*\n/, 1) as [string];
  const line = /^[ \t>]*(?=[^\n]*\|)[|: \t-]*-[|: \t-]*$/m.exec(paragraph);
  return !!line && at - from >= paragraph.lastIndexOf('\n', line.index - 2) + 1;
}
