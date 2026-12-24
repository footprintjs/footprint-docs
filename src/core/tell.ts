/** What the comments of a name say, as Markdown: their words, and after them each tag with its own name. Nothing that a comment says gets lost. */
import { codeOf, inTicks } from './code.ts';
import { after, isList, markdown, summary } from './comment.ts';
import { calls, comments, tagged } from './outline.ts';
import type { Foreign, Node, Part, Tag } from './typedoc.ts';

/** A word about a type, and the code that belongs to it: `optional`, or `default` with `5`. */
export interface Note { word: string; code?: string }

/** They put a name on a shelf, and are no words about it. */
const SHELVES = ['@category', '@group', '@module'];
const DEFAULTS = ['@default', '@defaultValue'];
const WORDS: Record<string, string> = { See: 'See also', Param: 'Parameter', 'Type param': 'Type parameter', 'Default value': 'Default' };
function wordOf(tag: string) {
  const word = tag.slice(1).replace(/(?<=\p{Ll})(?=\p{Lu})/gu, ' ').toLowerCase().replace(/^./, (letter) => letter.toUpperCase());
  return WORDS[word] ?? word;
}

export const once = <T>(all: T[]) => all.filter((one, i) => all.findIndex((other) => JSON.stringify(other) === JSON.stringify(one)) === i);
export const isShort = (value?: string): value is string => value !== undefined && value !== '...' && value.length < 40;

/** TypeDoc takes a default as it stands in the file, with the * in front of each later line. */
const withoutStars = (part: Part): Part => {
  const lines = part.text.split('\n');
  // Between the marks at both ends: the first line of the default, and the later ones.
  const later = lines.slice(2, -1);
  if (part.kind !== 'code' || !later.length || !later.every((line) => /^\s*\*/.test(line))) return part;
  return { ...part, text: [...lines.slice(0, 2), ...later.map((line) => line.replace(/^\s*\* ?/, '')), ...lines.slice(-1)].join('\n') };
};
/** The numbers of the ways to call it that have something which others do not have. None when all of them have it, or when it is said about the name itself. */
function waysWith(of: Node, has: (way: Node) => boolean): number[] {
  const ways = calls(of);
  const those = ways.flatMap((way, i) => (has(way) ? [i + 1] : []));
  return those.length < ways.length && !has({ ...of, signatures: [] }) ? those : [];
}
const onlyFor = (ways: number[]) => (ways.length ? `, ${ways.length > 1 ? 'ways' : 'way'} ${ways.join(' and ')}` : '');
/** What a tag says, when that is one line of code and nothing else. */
function lineOfCode({ content }: Tag): string | undefined {
  const [one, ...more] = content.filter(({ text }) => text.trim());
  const code = one?.kind === 'code' && !more.length ? codeOf(one.text).code.trim() : '';
  return code && !code.includes('\n') ? code : undefined;
}
/** The value that it has when nobody gives one. A longer one is no note, and `rest` has it. */
export const defaults = (of: Node): Note[] => [
  ...(isShort(of.defaultValue) ? [{ word: 'default', code: of.defaultValue }] : []),
  ...tagged(of, ...DEFAULTS).flatMap((tag) => { const code = lineOfCode(tag); return code ? [{ word: 'default', code }] : []; }),
];

export function teller(linkOf: (target: number | Foreign) => string | undefined, plain = false) {
  const text = (parts: Part[] = []) => markdown(parts, linkOf, plain);
  /** An example may have a title, and it stands above it. */
  const content = ({ tag, name, content: given }: Tag) => {
    const said = text(DEFAULTS.includes(tag) ? given.map(withoutStars) : given);
    if (tag !== '@example' || !name) return said;
    const title = text(name.split(/(`[^`]+`)/).map((one): Part => ({ kind: one.startsWith('`') ? 'code' : 'text', text: one })));
    return `**${title}**\n\n${said}`.trim();
  };
  /** Each tag of that name. `before`: the words in front of it, when nothing else on the page says what it is. */
  const tags = (of: Node, name: string, before = '') => tagged(of, name).map((tag) => after(before, content(tag))).filter(Boolean);

  const says = (one: Node | undefined, words: string) => !!one?.comment && text(summary(one.comment)) === words;
  /** The words of the comments. When there are different ones, each says what it belongs to: a way to call it, or to read or to set it. */
  function summaries(of: Node): string[] {
    const all = once(comments(of).map((one) => text(summary(one))).filter(Boolean));
    if (all.length < 2) return all;
    return all.map((one) => {
      const ways = waysWith(of, ({ comment }) => says({ ...of, comment }, one));
      return after(ways.length ? `**${ways.join(', ')}.** ` : says(of.getSignature, one) ? '**To read it:** ' : says(of.setSignature, one) ? '**To set it:** ' : '', one);
    });
  }
  /** Every other tag, also one that nobody here knows. `placed`: the ones that the page shows in another place. `noted`: a short default is a note already. */
  function rest(of: Node, { placed = [], noted = false }: { placed?: string[]; noted?: boolean } = {}): string[] {
    const all = comments(of);
    const names = once(all.flatMap(({ blockTags = [] }) => blockTags.map(({ tag }) => tag))).filter((tag) => ![...SHELVES, ...placed].includes(tag));
    return [
      ...once(all.flatMap(({ modifierTags = [] }) => modifierTags)).map((tag) => `**${wordOf(tag)}${onlyFor(waysWith(of, ({ comment }) => !!comment?.modifierTags?.includes(tag)))}.**`),
      ...names.flatMap((name) => tagged(of, name).flatMap((tag) => {
        if (noted && DEFAULTS.includes(name) && lineOfCode(tag)) return [];
        const only = onlyFor(waysWith(of, ({ comment }) => !!comment?.blockTags?.some((one) => JSON.stringify(one) === JSON.stringify(tag))));
        const word = `${wordOf(name)}${tag.name && name !== '@example' ? ` ${inTicks(tag.name)}` : ''}${only}`;
        const said = content(tag);
        return !said ? [`**${word}.**`] : [after(name === '@remarks' && !only && !isList(said) ? '' : `**${word}:** `, said)];
      })),
    ];
  }
  return { text, tags, summaries, rest };
}
export type Teller = ReturnType<typeof teller>;
