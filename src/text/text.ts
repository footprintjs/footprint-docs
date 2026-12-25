/** The text of a page: its head, its words as Markdown, and its last line. */
import { check } from './check.ts';
import type { Finished } from './page.ts';
import { tell } from './tell.ts';
import { lineOf } from './tree.ts';
import { markdownOf, written } from './write.ts';

/** What the head and the last line of a text name. */
export interface Source {
  /** The whole address of the page. */
  readonly href: string;
  /** The library with its version: `tea 1.0.0`. */
  readonly library: string;
  /** The whole address of the list of all pages. */
  readonly list: string;
}

/** `text` begins with its title. The line below says where it is from, and the last one where the others are. */
export function framed(text: string, { href, library, list }: Source): string {
  const [title, ...rest] = text.trimEnd().split('\n');
  if (!/^# \S/.test(title!)) throw new Error('its text does not begin with a title');
  return `${title}\n\nFrom the docs of ${library}: ${href}\n\n${rest.join('\n').trim()}\n\nAll pages of these docs: ${list}\n`;
}

/** The text of a finished page. Something that the text cannot tell, or that it has lost, is an error. */
export function textOf(page: Finished, source: Source): string {
  const words = tell(page.words, (href) => new URL(href, source.href).href);
  if (!lineOf(words)) throw new Error('it has no words');
  const body = written(words);
  check(words, body);
  return framed(`${markdownOf({ type: 'root', children: [{ type: 'heading', depth: 1, children: [{ type: 'text', value: page.title }] }] })}\n${body}`, source);
}
