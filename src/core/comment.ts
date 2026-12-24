/** A comment of the code as Markdown. */
import { codeOf, fenced, inTicks } from './code.ts';
import { exactly } from './exactly.ts';
import { isLetter, isSafe, label, letters, noAddress, START, tame } from './letters.ts';
import type { Comment, Foreign, Part } from './typedoc.ts';
import { hiddenCode, inList, inTable } from './where.ts';

const isCode = (text: string) => /^[\w$.()#[\]<>]+$/.test(text);
/** A block of code begins on a line of its own, and stays in the list or the quote that it is in. */
function withBlock(said: string, { code, language }: { code: string; language?: string }): { said: string; before: string } {
  const line = said.slice(said.lastIndexOf('\n') + 1);
  const [start] = new RegExp(`^${START}`).exec(line)!;
  const quotes = start.split('>').length - 1;
  // So far to the right it is no block and no quote, unless it is in a list.
  const isFar = (quotes ? /^(?:\t| {4})/ : /\t| {4}/).test(start) && !inList(said);
  const kept = !isFar ? start : quotes ? start.trimStart() : '';
  const before = kept.replace(/[^\s>]/g, ' ');
  const inside = (one: string) => {
    if (quotes) return before + one.replace(new RegExp(`^(?:[ \\t]*>){1,${quotes}} ?`), '');
    if (isFar) return one.replace(new RegExp(`^[ \\t]{0,${start.length}}`), '');
    return !one.trim() || one.startsWith(before) ? one : before + one.trimStart();
  };
  // In a quote the last line may be only its mark, and then the marks of the end stood there.
  const lines = code.replace(quotes ? /(?:^|\n)[ \t>]*$/ : /(?:^|\n)[ \t]*$/, '').split('\n').map(inside).join('\n');
  const own = line === start ? said.slice(0, said.length - start.length) + kept : `${said}\n${before}`;
  return { said: own + fenced(lines, language, before), before };
}

/** Markdown of the parts of a comment. `plain`: for a reader that shows no HTML, so nothing in it can do harm. */
export function markdown(parts: Part[], linkOf: (target: number | Foreign) => string | undefined, plain = false): string {
  const all = level(parts);
  const [source, code] = [all.map(({ text }) => text).join(''), hiddenCode(all)];
  let [said, at] = ['', 0];
  /** After a block of code: what stands before the next line. */
  let next: string | undefined;
  const words = (text: string, isLast: boolean) => {
    let out = '';
    const add = (from: number, to: number) => { const tamed = tame(text.slice(from, to), said + out, isLast && to === text.length); out += plain ? tamed : letters(tamed); };
    let from = 0;
    for (const [start, end] of code.map((one) => one.map((place) => Math.min(text.length, Math.max(from, place - at))) as [number, number])) { add(from, start); out += text.slice(start, end); from = end; }
    add(from, text.length);
    // What comes next is a link or a piece of code. It may not become a part of an address.
    return plain || isLast || /(?<!\\)<(?:https?:\/\/|mailto:)[^\s<>]*>$/.test(out) ? out : out.replace(/[^\s<]+$/, noAddress);
  };
  const written = (part: Part): string => {
    if (part.kind === 'text') return words(part.text, part === all.at(-1));
    if (part.kind === 'code') { const one = inTicks(codeOf(part.text).code); return one.includes('|') && inTable(source, at) ? one.replace(/(?<!\\)\|/g, '\\|') : one; }
    // Nobody here knows where a path in the code leads, so it is no link. The words show it as it is written.
    if (part.kind === 'relative-link') return plain ? part.text : label(part.text).replace(/[*_~]/g, '\\$&');
    if (part.kind !== 'inline-tag') throw new Error(`A comment has "${(part as Part).text}", a ${(part as Part).kind}, and the reference cannot show it.`);
    const { target } = part;
    const to = typeof target === 'string' ? target : target === undefined ? undefined : linkOf(target);
    const name = part.text.replace(/^import\(.*\)\./, '');
    const shown = isCode(name) ? inTicks(name) : plain ? name : label(name);
    return to && isSafe(to) && !/[\s()<>]/.test(to) ? `[${shown}](${to})` : shown;
  };
  for (const part of all) {
    const block = part.kind === 'code' ? codeOf(part.text) : undefined;
    if (block?.language !== undefined) ({ said, before: next } = withBlock(said, block));
    else {
      const isNext = next !== undefined && part.text.trim() && !/^[ \t]*\n/.test(part.text);
      if (isNext) said += `\n${next}`;
      let one = written(part);
      if (isNext) one = one.trimStart();
      if (part.text.trim() || part.text.includes('\n')) next = undefined;
      // A ! right before a link would make an image of it.
      if (!plain && one.startsWith('[')) said = said.replace(/(\\*)!$/, (found, before: string) => (isLetter(before) ? found : `${before}\\!`));
      // Two pieces of code that touch would be one.
      if (said.endsWith('`') && one.startsWith('`')) said += plain ? ' ' : '&#8203;';
      said += one;
    }
    at += part.text.length;
  }
  // Three of them at the very start of a page would begin its settings.
  return said.trim().replace(/^(?:-{3,}|\+{3,})(?=[ \t]*(?:\n|$))/, (line) => (line.startsWith('-') ? '***' : `\\${line}`));
}

/** The later lines of a comment may stand further to the right. The space that all of them share means nothing, and so does the space before the first word. */
function level(all: Part[]): Part[] {
  // TypeDoc may cut the words of one line into two parts.
  const joined = all.reduce<Part[]>((done, part) => { const last = done.at(-1); return last?.kind === 'text' && part.kind === 'text' ? [...done.slice(0, -1), { ...last, text: last.text + part.text }] : [...done, part]; }, []);
  // A tab goes as far as the place where it stands lets it, and in a list that is another place.
  const parts = joined.map((part) => (part.kind === 'text' ? { ...part, text: part.text.replace(/(?<=\n)[ \t]+/g, (start) => [...start].reduce((done, one) => done + (one === '\t' ? ' '.repeat(4 - (done.length % 4)) : one), '')) } : part));
  if (parts[0]?.kind === 'text') parts[0] = { ...parts[0], text: parts[0].text.trimStart() };
  const [, ...rest] = parts.map(({ text }) => text).join('').split('\n');
  const space = Math.min(...rest.filter((one) => one.trim()).map((one) => one.search(/\S/)));
  if (!Number.isFinite(space) || !space) return parts;
  const shared = new RegExp(`\\n[^\\S\\n]{0,${space}}`, 'g');
  return parts.map((part) => ({ ...part, text: part.text.replace(shared, '\n') }));
}

export const summary = (comment: Comment | undefined) => comment?.summary ?? [];

export const isList = (said: string) => /^(?:[-*+]|\d{1,9}[.)]) /.test(said);
/** `said` after a few words. A list or a block of code goes under them, because it needs a line of its own. */
export const after = (words: string, said: string) => (words && (isList(said) || /^(?:`{3}|~{3}|[>|])/.test(said)) ? `${words.trimEnd()}\n\n${said}` : words + said);

/** An end of a sentence. A point in a piece of code is none, because the code is hidden when this looks. */
const END = /(?<!\b(?:e\.g|i\.e|etc|vs|cf))[.!?](?=\s+[\p{Lu}`\u0000(]|$)/gu;

/**
 * The sentences that a comment begins with, on one line, without the name that some comments begin with: the first one, and
 * after it those of the same paragraph while all of them together have no more than `most` letters. They keep code as code and have no links.
 */
export function opening(comment: Comment | undefined, most: number, name = '', plain = false): string {
  const text = markdown(summary(comment), () => undefined, plain).split(/\n\s*\n|\n(?=[-*|`]{1,3}[ \n`])|(?:^|\n)[ \t>]*(?:```|~~~)/)[0]!.replace(/\s+/g, ' ').trim();
  const hidden: string[] = [];
  // A \` begins no code.
  const open = text.replace(/\\.|(?<!`)(`+)(?!`).*?(?<!`)\1(?!`)/g, (one) => `\u0000${hidden.push(one) - 1}\u0000`);
  const shown = (one: string) => one.replace(/\u0000(\d+)\u0000/g, (_, i) => hidden[i]!);
  const [first = text, ...longer] = [...open.matchAll(END)].map(({ index }) => shown(open.slice(0, index + 1)));
  const one = longer.filter(({ length }) => length <= most).at(-1) ?? first;
  const rest = one.replace(new RegExp(`^\`?${exactly(name)}(?:\\(\\))?\`?(?:\\(\\))?\\s+[—–-]\\s+`), '');
  return rest === one ? one : rest.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());
}
export const firstSentence = (comment: Comment | undefined, name = '', plain = false) => opening(comment, 0, name, plain);

/** The same without the marks of Markdown, for a search engine. `text` is plain. */
export const bare = (text: string) => text.replace(/[`*]/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
