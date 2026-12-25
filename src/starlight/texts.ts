/**
 * The last step of the build: each page with the button of CopyForAgent.astro gets its text beside it, and the site gets the
 * list of its pages, `llms.txt`. A button without its text, or a text that is not its page, stops the build.
 */
import type { AstroIntegration } from 'astro';
import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Reference } from '../reference.ts';
import { textAt } from '../text/address.ts';
import { listText, type Line, type Section } from '../text/list.ts';
import { finished, type Finished, type Group } from '../text/page.ts';
import { framed, textOf } from '../text/text.ts';

export interface TextsOptions {
  reference(): Reference;
  /** What the library is for, in a line. `llms.txt` begins with it. */
  readonly about: string;
}

/** A page with the button. `read` gives its parts, and reads them once. */
interface Page { readonly href: string; readonly file: string; readonly html: string; read(): Finished }
const LIST = 'llms.txt';
const BUTTON = /<copy-for-agent\b[^>]*>\s*<a href="([^"]*)"/;

function pagesWithButton(dir: string, base: string): Page[] {
  return globSync('**/*.html', { cwd: dir }).map((file) => file.replaceAll('\\', '/')).sort().flatMap((file) => {
    const html = readFileSync(`${dir}${file}`, 'utf8');
    if (!html.includes('<copy-for-agent')) return [];
    const [href, to] = [base + encodeURI(file.replace(/index\.html$/, '')), BUTTON.exec(html)?.[1]];
    if (to !== textAt(href, base)) throw new Error(`The button of ${href} leads to ${to}, and the text is at ${textAt(href, base)}.`);
    let read: Finished | undefined;
    return [{ href, file, html, read: () => (read ??= finished(html)) }];
  });
}

/** Tells a program where the text of this page is. */
function withLink(html: string, to: string): string {
  const parts = html.split('</head>');
  if (parts.length !== 2) throw new Error('it has no head, or more than one');
  return parts.join(`<link rel="alternate" type="text/markdown" href="${to}"></head>`);
}

/** The pages in the order of the menu, and after them the ones that the menu does not have. The reference has a list of its own. */
function sectionsOf(menu: readonly Group[], pages: readonly Page[], { api, base, whole }: Reference, about: string, readOther: (href: string) => Finished | undefined): Section[] {
  const own = new Map(pages.map((page) => [page.href, page]));
  const shown = new Set<string>();
  const line = (href: string, label?: string): Line[] => {
    const [path] = href.split('#');
    if (shown.has(path!) || path!.startsWith(api)) return [];
    shown.add(path!);
    const page = own.get(path!);
    const parts = page ? page.read() : readOther(path!);
    // A page of the menu without the button has no text, so the list leads to the page itself. Starlight gives the line of the site to a page without one.
    return [{ title: parts?.title ?? label!, href: whole(page ? textAt(page.href, base) : path!), about: parts?.description === about ? '' : parts?.description }];
  };
  return [
    ...menu.map(({ label, items }) => ({ title: label || 'Pages', lines: items.flatMap((item) => line(item.href, item.label)) })),
    { title: 'Other pages', lines: pages.flatMap(({ href }) => line(href)) },
  ];
}

/** Put it before `starlight()` in astro.config, and the button into the title of your pages. */
export function pageTexts({ reference, about }: TextsOptions): AstroIntegration {
  return {
    name: 'page-texts',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const [made, root] = [reference(), fileURLToPath(dir)];
        const { api, base, book, whole } = made;
        const [library, list] = [[book.name, book.version].filter(Boolean).join(' '), whole(`${base}${LIST}`)];
        const inDist = (href: string) => `${root}${decodeURI(href.slice(base.length))}`;
        const pages = pagesWithButton(root, base);
        if (!pages.length) throw new Error('pageTexts() found no page with the button. Put CopyForAgent.astro into the title of your pages.');
        for (const { href, file, html, read } of pages) {
          const text = textAt(href, base);
          const source = { href: whole(href), library, list };
          try {
            // The pages of the reference have their text from the code itself, and it only gets the same head and the same last line.
            const finishedText = existsSync(inDist(text)) ? framed(readFileSync(inDist(text), 'utf8'), source) : textOf(read(), source);
            writeFileSync(inDist(text), finishedText);
            writeFileSync(`${root}${file}`, withLink(html, text));
          } catch (error) {
            throw new Error(`There is no text of the page ${href}: ${(error as Error).message}.`, { cause: error });
          }
        }
        const names = `${api}${LIST}`;
        if (!existsSync(inDist(names))) throw new Error(`There is no ${names}, the list of all names. Hand it out with textList(), in a file of src/pages.`);
        if (existsSync(inDist(`${base}${LIST}`))) throw new Error(`The site has an ${LIST} already, and pageTexts() writes one.`);
        const menu = pages.map((page) => (page.href.startsWith(api) ? [] : page.read().menu)).find(({ length }) => length) ?? [];
        const readOther = (href: string) => (href.startsWith(base) && existsSync(inDist(`${href}index.html`)) ? finished(readFileSync(inDist(`${href}index.html`), 'utf8')) : undefined);
        const sections = [...sectionsOf(menu, pages, made, about, readOther), { title: 'The names of the library', lines: [{ title: 'Every name', href: whole(names), about: 'One line about each, with a link to its text.' }] }];
        writeFileSync(inDist(`${base}${LIST}`), listText({ title: library, about, sections }));
      },
    },
  };
}
