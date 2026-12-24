/**
 * Three steps of the build. In every text of the docs, the name of a thing leads to its page. The search shows the guides
 * before the reference. And addresses that the site had before still work.
 */
import type { AstroIntegration } from 'astro';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Reference } from '../reference.ts';

type Node = { type: string; tagName?: string };
type Context = { fileURL?: URL; textContent(node: Node): string; parent(node: Node): Node | undefined; wrapNode(node: Node, parent: object): void };

/** Here a link would be inside another one, or it would change a heading or a block of code. */
const CLOSED = ['a', 'pre', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'summary', 'button'];

/** A name is a link the first time that a section says it. */
export const linkedNames = ({ book, find, href, api, path }: Reference) => {
  const homes = new Map(book.entries.map((entry) => [href(entry.at), entry]));
  let said = new Set<string>();
  const page = ({ fileURL }: Context) => fileURL && `${api}${decodeURIComponent(fileURL.pathname).split(`/content/docs/${path}/`)[1]?.replace(/\.mdx?$/, '')}/`;
  return {
    name: 'linked-names',
    before() { said = new Set(); },
    element: {
      filter: ['h2', 'code'],
      visit(node: Node, context: Context) {
        if (node.tagName === 'h2') { said = new Set(); return; }
        for (let up = context.parent(node); up; up = context.parent(up)) if (CLOSED.includes(up.tagName ?? '')) return;
        const here = page(context);
        const place = find(context.textContent(node), homes.get(here ?? ''));
        if (!place) return;
        const to = href(place.entry.at, place.anchor);
        if (said.has(to) || to === here) return;
        said.add(to);
        context.wrapNode(node, { type: 'element', tagName: 'a', properties: { href: to }, children: [] });
      },
    },
  };
};

/**
 * How loud a page of the reference is in the search. It has many more pages than the guides, so its titles count, for someone
 * who types a name, and its texts nearly not, for someone who types a word. A door with a mark counts less than the rest.
 * The other half is `pagefind` in astro.config. Pagefind has these attributes, and Starlight has no setting for them.
 */
export function quiet(html: string, isMarked: boolean): string {
  const [main, title] = ['<main data-pagefind-body', '<h1 id="_top"'];
  if (html.split(main).length !== 2 || html.split(title).length !== 2) throw new Error('A page of the reference has no main part or no title that the search can weigh.');
  return html.replace(main, `${main} data-pagefind-weight="0.1"`).replace(title, `${title} data-pagefind-weight="${isMarked ? 5 : 10}"`);
}

/** The place on the page goes along, because the anchors have the same names. */
const movedTo = (to: string, whole: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>This page has moved</title><link rel="canonical" href="${whole}"><meta name="robots" content="noindex"><script>location.replace(${JSON.stringify(to)}+location.hash)</script><meta http-equiv="refresh" content="0;url=${to}"></head><body><a href="${to}">This page has moved.</a></body></html>\n`;

export interface PagesOptions {
  reference(): Reference;
  /** Addresses inside the folder of the reference that were used before, each with the address that has the same thing now. */
  moved?(reference: Reference): readonly (readonly [old: string, now: string])[];
}

/** Put it before `starlight()` in astro.config. */
export function referencePages({ reference, moved }: PagesOptions): AstroIntegration {
  return {
    name: 'reference-pages',
    hooks: {
      'astro:config:setup': ({ config }) => {
        (config.markdown.processor as unknown as { options: { hastPlugins: object[] } }).options.hastPlugins.push(linkedNames(reference()));
      },
      'astro:build:done': ({ dir }) => {
        if (existsSync(new URL('pagefind', dir))) throw new Error('The search has read the pages already. In astro.config, referencePages() must come before starlight().');
        const made = reference();
        for (const { at, door } of [...made.book.entries, ...made.book.doors.map(({ at, name }) => ({ at, door: name }))]) {
          const file = fileURLToPath(new URL(`${made.path}/${at}/index.html`, dir));
          writeFileSync(file, quiet(readFileSync(file, 'utf8'), !!made.mark(door)));
        }
        for (const [old, now] of moved?.(made) ?? []) {
          const file = fileURLToPath(new URL(`${made.path}/${old}`, dir));
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file, movedTo(now, made.whole(now)));
        }
      },
    },
  };
}
