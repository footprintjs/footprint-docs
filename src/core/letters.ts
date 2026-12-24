/** The words of a comment as Markdown that shows these letters, and makes nothing else of them. */

/** A link may lead to a page, and to nothing that runs. */
export const isSafe = (to: string) => /^(?:https?:\/\/|mailto:|[/#])/i.test(to);
/** After an odd number of \ a mark is a letter already, and one more \ would make it a mark again. */
export const isLetter = (before: string) => before.length % 2 === 1;
/** What a line may begin with, before its words: the marks of lists and quotes. */
export const START = String.raw`(?:[ \t>]|(?:[-*+]|\d{1,9}[.)])[ \t])*`;
/**
 * The words of a comment. TypeDoc gives its code and its {@link}s apart from them, so a \` or a < in them is only a letter.
 * What comes after the words is not known here: a ] or a \ at their end may not become a mark by it.
 */
export const letters = (text: string) =>
  text
    // `<https://a.dev>` is a link. No other < begins one, and none begins HTML.
    .replace(/(\\*)<(?!(?:https?:\/\/|mailto:)[^\s<>]*>)/g, (_, before: string) => `${isLetter(before) ? before.slice(1) : before}&lt;`)
    .replace(/(\\*)`/g, (all, before: string) => (isLetter(before) ? all : `${before}\\\``))
    // `[a](to)`, and `[a]: to` for a link that has its address somewhere else in the text.
    .replace(/(\\*)\](?=\(\s*<?([^)\s]*)|:\s*<?(\S*)|$)/g, (all, before: string, here?: string, there?: string) => (isLetter(before) || isSafe(here ?? there ?? '') ? all : `${before}\\]`))
    // An image, a footnote, a box to tick and a note in a frame (`:::note`) are no part of a comment here. They stay as they are written.
    .replace(/(\\*)(!(?=\[)|\[(?=\^|[ x]\]\s)|:(?=::))/gi, (all, before: string, mark: string) => (isLetter(before) ? all : `${before}\\${mark}`))
    // Markdown would make one fine line of the two in `--force`.
    .replace(/(?<![-\w])--(?=\w)/g, '&#45;&#45;')
    .replace(/\\+$/, (end) => (isLetter(end) ? `${end}\\` : end));
/** A bare address is a link for many readers of Markdown, and some of them take all that comes right after it along, also a piece of code. */
export const noAddress = (text: string) => text.replace(/:(?=\/\/)|(?<=www)\.|@/gi, (letter) => `&#${letter.charCodeAt(0)};`);
/** The words of a link. They have no marks at all. */
export const label = (text: string) => noAddress(text.replace(/[\\`[\]|]/g, '\\$&').replaceAll('<', '&lt;'));

const isNewLine = (said: string) => /(?:^|\n)[ \t>]*$/.test(said);
const FENCE = new RegExp(`^(${START})(\`{3,}|~{3,})`, 'gm');
const HEADING = new RegExp(`^(${START})#{1,6}([ \\t]+|(?=\\n|$))`, 'gm');
/** Stands where a heading began, until its whole line is written: a piece of code or a link in it is another part. */
export const TITLE = '\u0001';
/** The line of a heading as bold words. One without words is only its mark. */
export const bold = (said: string) =>
  said.replace(/\u0001([^\n]*?)(?:[ \t]+#+)?[ \t]*(?=\n|$)/g, (_, title: string) => (title.trim() ? `**${title.trimStart()}${isLetter(/\\*$/.exec(title)![0]) ? '\\' : ''}**` : '\\#'));
/**
 * What the words may not begin, for any reader: a heading, because the page has its own, and a block of code, because one that
 * never ends would take the rest of the page along. `said` is what stands before them, and `isLast` says that nothing comes after them.
 */
export const tame = (text: string, said: string, isLast: boolean) =>
  text
    .replace(FENCE, (all, start: string, marks: string, at: number) => (at || isNewLine(said) ? start + marks.replace(/./g, '\\$&') : all))
    // `#` right before a link is a letter.
    .replace(HEADING, (all, start: string, space: string, at: number, whole: string) => ((at || isNewLine(said)) && (space || isLast || at + all.length < whole.length) ? start + TITLE : all))
    // A line of - or = makes a heading of the words above it. With an empty line between them, --- is only a line.
    .replace(/(\n[ \t>]*)(=+|-+)([ \t]*)(?=\n|$)/g, (all, start: string, marks: string, space: string, at: number, whole: string) =>
      (at + all.length === whole.length && !isLast) || !/\S[^\n]*$/.test((said + whole).slice(0, said.length + at)) ? all : marks.startsWith('---') ? `${start.trimEnd() || '\n'}${start}${marks}${space}` : `${start}\\${marks}${space}`);
