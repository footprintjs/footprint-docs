/** The pages of the reference, as pages of the docs. So the menu, the search, both themes and the phone are the ones of every other page. */
import type { AstroConfig } from 'astro';
import type { Loader } from 'astro/loaders';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pagesOf } from '../pages.ts';
import type { Reference } from '../reference.ts';
import { stepsOf } from './build.ts';
import { NAME, stranger, type Assets } from './guard.ts';

/** The look of the reference. Only its pages load it, from the root of the site. `src/pages/reference.css.ts` hands it out. */
export const LOOK = 'reference.css';
/** The names that the finished guides have their links from. */
const NAMES = 'reference-names';

/** Where the build of this site puts its scripts and styles. */
function assetsOf({ build: { assets, assetsPrefix } }: AstroConfig, base: string): Assets {
  const at = (kind: 'js' | 'css') => `${(typeof assetsPrefix === 'object' ? (assetsPrefix[kind] ?? assetsPrefix.fallback) : assetsPrefix) ?? base}`.replace(/\/*$/, `/${assets}/`);
  return { js: at('js'), css: at('css') };
}

/** The loader of the docs, and after it the pages of the reference. */
export function withReference(docs: Loader, reference: () => Reference): Loader {
  return {
    ...docs,
    name: 'docs-with-reference',
    async load(context) {
      const { store, meta, parseData, renderMarkdown, generateDigest, config } = context;
      if (!stepsOf(config).mdastPlugins.some((one) => (one as { name?: string }).name === NAME)) throw new Error('withReference() needs referencePages() in the integrations of astro.config.');
      const made = reference();
      // Astro keeps each finished guide until its file changes. The links in it are to names, so they are old when the names are others.
      const now = generateDigest(JSON.stringify([made.options.json, made.options.owners, made.api]));
      if (meta.get(NAMES) !== now) store.clear();
      await docs.load(context);
      meta.set(NAMES, now);
      const assets = assetsOf(config, made.base);
      for (const { id, title, description, body } of pagesOf(made)) {
        const file = new URL(`content/docs/${id === made.path ? `${id}/index` : id}.md`, config.srcDir);
        const filePath = relative(fileURLToPath(config.root), fileURLToPath(file)).replaceAll('\\', '/');
        const head = [{ tag: 'link' as const, attrs: { rel: 'stylesheet', href: `${made.base}${LOOK}` } }];
        const data = await parseData({ id, data: { title, description, editUrl: false, head, pagefind: true } });
        const rendered = await renderMarkdown(body, { fileURL: file });
        const strange = stranger(rendered.html, assets);
        if (strange) throw new Error(`The page ${id} has ${strange}, which no page of the reference may have. It is from a comment of the code, or from a setting of the site: a plugin for Markdown, or Expressive Code with \`emitExternalStylesheet: false\`.`);
        store.set({ id, data, body, filePath, digest: generateDigest(body + title), rendered });
      }
    },
  };
}
