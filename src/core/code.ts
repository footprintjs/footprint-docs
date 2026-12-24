/** A piece of code in Markdown. Its marks are always our own, because it must end where we say, and not where a letter in it looks like an end. */

const mostTicks = (text: string) => Math.max(0, ...[...text.matchAll(/`+/g)].map(([ticks]) => ticks.length));

/** In a line. A new line in it could begin a list in the middle of it, so it is a space here. */
export function inTicks(text: string): string {
  const code = text.replace(/\s*\n\s*/g, ' ');
  const most = mostTicks(code);
  const marks = '`'.repeat(most + 1);
  return most ? `${marks} ${code} ${marks}` : code && `${marks}${code}${marks}`;
}

/** With lines of its own. `before` stands before each of them, such as the indent of a list. */
export function fenced(code: string, language = '', before = ''): string {
  const marks = '`'.repeat(Math.max(3, mostTicks(code) + 1));
  return [`${marks}${language}`, ...(code ? code.split('\n') : []), `${before}${marks}`].join('\n');
}

/** A piece of code of a comment, as TypeDoc gives it: with the marks at its start, and with the ones at its end if there are any. `language` is there when it has lines of its own. */
export function codeOf(text: string): { code: string; language?: string } {
  const [marks = ''] = /^`+/.exec(text) ?? [];
  const inner = marks ? text.slice(marks.length).replace(new RegExp(`(?<!\`)${marks}$`), '') : text;
  const lines = marks.length > 2 ? /^([^\n]*)\n(.*)$/s.exec(inner) : null;
  if (lines) return { code: lines[2]!, language: lines[1]!.replaceAll('`', '').trim() };
  // `` ` `` has a space on each side, and they are no part of it.
  return { code: /^ .*\S.* $/s.test(inner) ? inner.slice(1, -1) : inner };
}

/** The later lines of a piece of Markdown that belongs to an item of a list. */
export const indented = (text: string) => text.replace(/\n(?!\n)/g, '\n  ');
