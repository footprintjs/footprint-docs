/** A line of a comment, or one of our own, as HTML: its code as code, its strong words as strong ones, and everything else as the letters that they are. */
const LETTERS: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
/** `&copy;` is one letter already, also in HTML. */
const safe = (text: string) => text.replace(/[<>]|&(?!(?:#\d+|#x[\da-f]+|[a-z][a-z\d]*);)/gi, (one) => LETTERS[one]!);
/** A name, as the letters that it has: `__init__` is not bold. */
export const letters = (text: string) => text.replace(/[&<>]/g, (one) => LETTERS[one]!);
const code = (text: string) => `<code>${letters(text)}</code>`;

/** A line of Markdown, as the cards have it. A link is only its words, because the whole card leads to one page. */
export function marked(line: string): string {
  const hidden: string[] = [];
  const hide = (html: string) => `\u0000${hidden.push(html) - 1}\u0000`;
  return safe(
    line
      .replaceAll('\u0000', '')
      .replace(/\\([!-/:-@[-`{-~])|(?<!`)(`+)(?!`)(.+?)(?<!`)\2(?!`)/g, (_, letter: string | undefined, _marks, inside: string) => hide(letter ? safe(letter) : code(/^ .*\S.* $/.test(inside) ? inside.slice(1, -1) : inside)))
      .replace(/<((?:https?:\/\/|mailto:)[^\s<>]*)>/g, '$1')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1'),
  )
    .replace(/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g, '<strong>$2</strong>')
    .replace(/(?<![\w*])([*_])(?=[^\s*_])(.+?)(?<=\S)\1(?![\w*])/g, '<em>$2</em>')
    .replace(/\u0000(\d+)\u0000/g, (_, i) => hidden[i]!);
}

/** A long name may go on in the next line, before one of its words. */
export const breakable = (name: string): string => name.split(/(?<=[a-z.({])(?=[A-Z$])|(?<=\.)(?=\w)/).map(safe).join('<wbr>');
