/** What the site has besides its pages: the text of each page and the list of all names for an AI. A file in `src/pages` hands out each of them. */
import type { APIRoute, GetStaticPaths } from 'astro';
import { listOf, pagesOf } from '../pages.ts';
import type { Reference } from '../reference.ts';

const answer = (text: string, type: string) => new Response(text, { headers: { 'content-type': `${type}; charset=utf-8` } });

/** For `src/pages/api/[...page].md.ts`: the page of each name and of each door as plain text. */
export function textPages(reference: () => Reference): { getStaticPaths: GetStaticPaths; GET: APIRoute } {
  return {
    getStaticPaths: () => {
      const made = reference();
      return pagesOf(made).filter(({ text }) => text).map(({ id, text }) => ({ params: { page: id.slice(made.path.length + 1) }, props: { text } }));
    },
    GET: ({ props }) => answer(props.text, 'text/markdown'),
  };
}
/** For `src/pages/api/llms.txt.ts`: every name with one line about it. The name of the file is the usual one: https://llmstxt.org */
export const textList = (reference: () => Reference): APIRoute => () => answer(listOf(reference()), 'text/plain');
