/** The pages of the reference, as pages of the docs. So the menu, the search, both themes and the phone are the ones of every other page. */
import type { Loader } from 'astro/loaders';
import { pathToFileURL } from 'node:url';
import { pagesOf } from '../pages.ts';
import type { Reference } from '../reference.ts';
import { stranger } from './guard.ts';

/** The look of the reference. Only its pages load it, from the root of the site. `src/pages/reference.css.ts` hands it out. */
export const LOOK = 'reference.css';

/** The loader of the docs, and after it the pages of the reference. */
export function withReference(docs: Loader, reference: () => Reference): Loader {
  return {
    ...docs,
    name: 'docs-with-reference',
    async load(context) {
      await docs.load(context);
      const { store, parseData, renderMarkdown, generateDigest, config } = context;
      const made = reference();
      const assets = `${made.base}${config.build.assets}/`;
      for (const { id, title, description, body } of pagesOf(made)) {
        const filePath = `src/content/docs/${id === made.path ? `${id}/index` : id}.md`;
        const head = [{ tag: 'link' as const, attrs: { rel: 'stylesheet', href: `${made.base}${LOOK}` } }];
        const data = await parseData({ id, data: { title, description, editUrl: false, head, pagefind: true } });
        const rendered = await renderMarkdown(body, { fileURL: pathToFileURL(filePath) });
        const strange = stranger(rendered.html, assets);
        if (strange) throw new Error(`The page ${id} has ${strange}, which no page of the reference may have. Look for it in the comments of the code.`);
        store.set({ id, data, body, filePath, digest: generateDigest(body + title), rendered });
      }
    },
  };
}
