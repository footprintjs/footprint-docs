/** `llms.txt`: what the site is about, and its pages, each with a line about it. https://llmstxt.org says how such a file looks. */
import type { List, Nodes, RootContent } from 'mdast';
import { markdownOf } from './write.ts';

export interface Line { readonly title: string; readonly href: string; readonly about?: string }
export interface Section { readonly title: string; readonly lines: readonly Line[] }

const words = (value: string) => ({ type: 'text' as const, value });
const listOf = (lines: readonly Line[]): List => ({
  type: 'list', spread: false,
  children: lines.map(({ title, href, about }) => ({
    type: 'listItem', spread: false,
    children: [{ type: 'paragraph', children: [{ type: 'link', url: href, children: [words(title)] }, ...(about ? [words(`: ${about}`)] : [])] }],
  })),
});

export function listText({ title, about, sections }: { title: string; about: string; sections: readonly Section[] }): string {
  const children: RootContent[] = [
    { type: 'heading', depth: 1, children: [words(title)] },
    { type: 'blockquote', children: [{ type: 'paragraph', children: [words(about)] }] },
    ...sections.filter(({ lines }) => lines.length).flatMap((one): RootContent[] => [{ type: 'heading', depth: 2, children: [words(one.title)] }, listOf(one.lines)]),
  ];
  return markdownOf({ type: 'root', children } satisfies Nodes);
}
