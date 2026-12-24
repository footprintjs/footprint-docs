/** The reference of one library: its names, and what only its site knows about them. */
import { readBook, type Book, type Door } from './core/book.ts';
import { handsOut, named } from './core/door.ts';
import { nameFinder, type NameFinder, type Owners } from './core/names.ts';
import type { Link, Site } from './core/page.ts';
import type { Foreign, Project } from './core/typedoc.ts';
import { usesOf, type Text } from './core/uses.ts';

/** One name of the library that a feature shows, as a reader writes it: `retry()`, `Runner.run()`, `Policy`. */
export interface Api {
  readonly call: string;
  /** What the card says in place of the name, when the name alone does not tell where it goes. */
  readonly as?: string;
  /** The types whose fields are the options of this call. Without it, its parameters are. */
  readonly of?: readonly string[];
  /** The options that most people need, and all that nobody can leave out. The others stand behind "more options". */
  readonly first?: readonly string[];
  /** Has it a long tail of special cases? Then the page of this type tells about the others. */
  readonly rest?: string;
}
/** A page that shows a few names at work. The page of each of these names leads back to it. */
export interface Feature {
  readonly name: string;
  readonly href: string;
  readonly api: readonly Api[];
}
/** One door of the package: what it is for, and the names to look at first. */
export interface DoorInfo {
  readonly door: string;
  readonly job: string;
  readonly names: readonly string[];
}
/** Guides or examples. The page of a name leads to the ones that use it. */
export interface Texts {
  /** Their title on a page, such as `Guides`. */
  readonly kind: string;
  readonly texts: readonly Text[];
  /** Do they name things in their sentences, as a guide does? In an example only its imports count. */
  readonly inWords?: boolean;
  /** So many of them stand on the page of a name. Without it, that is 4. */
  readonly most?: number;
}

export interface Options {
  /** What TypeDoc wrote: `JSON.parse(readFileSync('api-docs.json', 'utf8'))`. */
  readonly json: Project;
  /** The address of the host, for a reader who is not on the site: `https://me.github.io`. */
  readonly site: string;
  /** Where the site begins on its host, such as `/my-library/`. Without it, that is `/`. */
  readonly base?: string;
  /** The folder of the reference on the site. Without it, that is `api`. */
  readonly path?: string;
  /** The doors of the package, in the order to show them. */
  readonly doors: readonly DoorInfo[];
  /** Where a line of the code can be read. `file` is as TypeDoc writes it. */
  source(file: string, line: number): Link;
  /** Which words of a text stand for which name of the library. */
  readonly owners?: Owners;
  readonly features?: readonly Feature[];
  readonly texts?: readonly Texts[];
  /** The address of a name of another library. */
  foreign?(name: Foreign): string | undefined;
  /** A word about a door that every page of it shows, such as `Engine internals`. The search shows such a door after the others. */
  mark?(door: string): string | undefined;
  /** Where a new reader begins. */
  readonly begin?: Link;
  /** Libraries that belong to this one and have docs of their own. */
  readonly neighbours?: readonly { readonly name: string; readonly job: string; readonly href: string }[];
}

export interface Reference extends Site {
  readonly options: Options;
  /** Where the site begins on its host: `/my-library/`. */
  readonly base: string;
  /** The folder of the reference on the site: `api`. */
  readonly path: string;
  /** The address of the reference: `/my-library/api/`. */
  readonly api: string;
  /** What does a piece of code in a text mean? */
  readonly find: NameFinder;
  /** The same reference for a reader of plain text: each link has its whole address, and a name leads to its text. */
  readonly inText: Site;
  /** An address of the site for a reader who is not there. */
  whole(href: string): string;
  jobOf(door: string): string;
  firstNames(door: string): readonly string[];
}

export const slashed = (path: string) => `/${path.split('/').filter(Boolean).map((part) => `${part}/`).join('')}`;

/** Each door has its row, and each name in a row is a name of that door. */
function checkDoors(book: Book, rows: readonly DoorInfo[]) {
  const has = (door: string) => book.doors.find(({ name }) => name === door);
  for (const { door, names } of rows) {
    const found = has(door);
    if (!found) throw new Error(`\`doors\` has "${door}", and ${book.name} has no such door. It has: ${book.doors.map(({ name }) => name).join(', ')}.`);
    for (const name of names) if (!named(found, [name]).length) throw new Error(`\`doors\` has "${name}" at "${door}", and that door does not hand it out.`);
  }
  for (const { name } of book.doors) if (!rows.some(({ door }) => door === name)) throw new Error(`\`doors\` says nothing about "${name}".`);
}

/** What a site has to say, and what each of it is. */
const NEEDED = { json: 'what TypeDoc wrote', site: 'the address of the host, such as https://me.github.io', doors: 'the doors of the package', source: 'where a line of the code can be read' } as const;
function checkOptions(options: Options) {
  for (const [name, what] of Object.entries(NEEDED)) if (!options[name as keyof typeof NEEDED]) throw new Error(`createReference() needs \`${name}\`: ${what}.`);
  if (!URL.canParse(options.site)) throw new Error(`\`site\` is "${options.site}", and it must be a whole address, such as https://me.github.io.`);
}

/** The name that a list means. There nobody writes an ordinary word, so `counter` is a name also without its brackets. */
export const listed = (find: NameFinder, call: string) => find(call) ?? find(`${call}()`);

export function createReference(options: Options): Reference {
  checkOptions(options);
  const book = readBook(options.json, options.doors.length === 1 ? options.doors[0]!.door : undefined);
  checkDoors(book, options.doors);
  const base = slashed(options.base ?? '/');
  const path = slashed(options.path ?? 'api').slice(1, -1);
  if (!path) throw new Error('`path` is the folder of the reference on the site, and it is empty.');
  const api = `${base}${path}/`;
  const whole = (href: string) => new URL(href, options.site).href;
  const find = nameFinder(book, options.owners ?? { main: [], words: {} });
  const lists = (options.texts ?? []).map(({ kind, texts, inWords, most = 4 }) => ({ kind, most, of: usesOf([...texts], book.entries, inWords ? find : undefined) }));
  const features = (options.features ?? []).map(({ name, href, api: calls }) => ({
    link: { title: name, href },
    // A method is on the page of its class, and a class can belong to many features.
    entries: new Set(calls.flatMap(({ call, of = [] }) => [call, ...of]).flatMap((one) => {
      const place = listed(find, one);
      if (!place) throw new Error(`The feature "${name}" has "${one}", and ${book.name} has no such name, or more than one.`);
      return place.anchor ? [] : [place.entry];
    })),
  }));
  const site: Site = {
    book,
    href: (at, anchor) => `${api}${at}/${anchor ? `#${anchor}` : ''}`,
    foreign: (name) => options.foreign?.(name),
    source: (file, line) => options.source(file, line),
    mark: (door) => options.mark?.(door),
    uses: (entry) => [
      { kind: 'Features', links: features.filter(({ entries }) => entries.has(entry)).map(({ link }) => link), more: 0 },
      ...lists.map(({ kind, most, of }) => ({ kind, ...of(entry, most) })),
    ],
  };
  const row = (door: string) => options.doors.find((one) => one.door === door);
  return {
    ...site, options, base, path, api, find, whole,
    inText: {
      ...site,
      plain: true,
      href: (at) => whole(`${api}${at}.md`),
      uses: (entry) => site.uses(entry).map((use) => ({ ...use, links: use.links.map((link) => ({ ...link, href: whole(link.href) })) })),
    },
    jobOf: (door) => row(door)?.job ?? '',
    firstNames: (door) => row(door)?.names ?? [],
  };
}

/** How many names a door hands out, with the ones that have their home at another door. */
export const countOf = (door: Door) => handsOut(door).length;
