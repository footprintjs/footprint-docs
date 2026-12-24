/** All pages of a reference: for a site as Markdown with a few elements of HTML, and for an AI as plain text. */
import { letters, marked } from './cards/marked.ts';
import { bare, firstSentence } from './core/comment.ts';
import { doorPage, everything, named } from './core/door.ts';
import { lineOf, pageOf } from './core/page.ts';
import { KIND } from './core/typedoc.ts';
import { link, toMarkdown } from './core/write.ts';
import { countOf, type Reference } from './reference.ts';

export interface Page {
  /** Its place on the site: `api/my-library/functions/retry`. */
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly body: string;
  /** The same page as plain text. The overview has none, because `llms.txt` is that. */
  readonly text?: string;
}

function overview(reference: Reference): string {
  const { book, href, api, options, firstNames } = reference;
  const card = (name: string, to: string, count: string, job: string, names = '') => `<li><a class="ref-door" href="${to}"><b>${letters(name)}</b></a>${count}<p>${marked(job)}</p>${names}</li>`;
  const doors = options.doors.map(({ door: name, job }) => {
    const door = book.doors.find((one) => one.name === name)!;
    const first = named(door, [...firstNames(name)]).slice(0, 4).map(({ title, entry }) => `<a href="${href(entry.at)}"><code>${letters(title)}</code></a>`);
    return card(name, href(door.at), ` <span class="ref-note">${countOf(door)} ${countOf(door) === 1 ? 'name' : 'names'}</span>`, job, `<p class="ref-first">${first.join(' ')}</p>`);
  });
  const others = (options.neighbours ?? []).map(({ name, job, href: to }) => card(name, to, '', job));
  return `Every name that you can import, on a page of its own. The pages are made from the code, so they always say what the code says.

Looking for one name? Type it in the search at the top.${options.begin ? ` New here? Begin with the ${link(options.begin, true)}.` : ''}

<ul class="ref-doors">${[...doors, ...others].join('')}</ul>

For an AI: [every name as plain text](${api}llms.txt).
`;
}

export function pagesOf(reference: Reference): Page[] {
  const { book, path, api, inText, jobOf, firstNames } = reference;
  const asText = (at: string) => `\n<p class="ref-text"><a href="${api}${at}.md">This page as plain text, for an AI</a></p>\n`;
  return [
    { id: path, title: 'API reference', description: `Every name that you can import from ${book.name}, made from the code.`, body: overview(reference) },
    ...book.doors.map((door): Page => {
      const first = [...firstNames(door.name)];
      return {
        id: `${path}/${door.at}`, title: door.name, description: bare(jobOf(door.name) || firstSentence(door.node.comment, '', true)),
        body: doorPage(door, first, reference) + asText(door.at),
        text: `# ${door.name}\n\n${doorPage(door, first, inText)}`,
      };
    }),
    ...book.entries.map((entry): Page => ({
      id: `${path}/${entry.at}`, title: entry.title,
      description: bare(lineOf(entry, true)) || `${entry.label} from ${entry.door}.`,
      body: toMarkdown(pageOf(entry, reference), { rich: true }) + asText(entry.at),
      text: `# ${entry.title}\n\n${toMarkdown(pageOf(entry, inText), { rich: false })}`,
    })),
  ];
}

/** `llms.txt`: every name with one line about it. */
export const listOf = ({ book, jobOf, whole, api }: Reference): string => everything(book, (door) => jobOf(door.name), (at) => whole(`${api}${at}.md`));

/** The addresses that TypeDoc's own HTML had, each with the page that tells about the same thing now. For `moved` of the site. */
export function typedocAddresses({ book, href }: Reference): [old: string, now: string][] {
  const file = (door: string) => door.replaceAll('/', '_');
  // For a library with one door it wrote no module, and no name of one in front of a name.
  const isOne = book.doors.length === 1 && book.doors[0]!.node.kind !== KIND.module;
  return [
    ...book.doors.map(({ name, at }): [string, string] => [isOne ? 'modules.html' : `modules/${file(name)}.html`, href(at)]),
    ...book.entries.map(({ door, name, folder, at }): [string, string] => [`${folder}/${isOne ? '' : `${file(door)}.`}${name}.html`, href(at)]),
  ];
}
