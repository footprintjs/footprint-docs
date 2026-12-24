/**
 * The menu: which item is marked on a page that is not in the menu itself.
 *
 * @module footprint-docs/starlight/menu
 */
// The types of what Starlight tells each page.
import type {} from '@astrojs/starlight';
import { defineRouteMiddleware, type StarlightRouteData } from '@astrojs/starlight/route-data';

type Item = StarlightRouteData['sidebar'][number];
type LinkItem = Extract<Item, { type: 'link' }>;
type Middleware = ReturnType<typeof defineRouteMiddleware>;
const links = (items: readonly Item[]): LinkItem[] => items.flatMap((item) => (item.type === 'group' ? links(item.entries) : [item]));

/** The menu has the doors and not all their names. On the page of a name, its door is the marked one. */
export const onRequest: Middleware = defineRouteMiddleware(({ locals }) => {
  const { id, sidebar } = locals.starlightRoute;
  const door = /^(.+)\/(?:functions|classes|interfaces|types|enums|variables)\/[^/]+$/.exec(id)?.[1];
  const item = door && links(sidebar).find(({ href }) => href.endsWith(`/${door}/`));
  // Not `page`: the marked item holds this page, and it is another one.
  if (item) item.attrs = { ...item.attrs, 'aria-current': 'true' };
});

/** A page of the menu, and the guides that belong to it, each by its place on the site: `guides/time-travel/`. */
export interface Home {
  readonly href: string;
  readonly guides: readonly string[];
}
/** The first page that sends its readers to this guide. */
export const homeOf = (homes: readonly Home[], id: string): Home | undefined => homes.find(({ guides }) => guides.some((path) => path.replace(/\/?(?:#.*)?$/, '') === id));

/** For a menu that has features and not their guides. On the page of a guide, its feature is the marked item, and the way back to it. */
export const guidesOf = (homes: readonly Home[]): Middleware =>
  defineRouteMiddleware(({ locals }) => {
    const { id, sidebar, pagination } = locals.starlightRoute;
    const home = homeOf(homes, id);
    const item = home && links(sidebar).find(({ href }) => href === home.href);
    // A page of the menu is marked already.
    if (!item || links(sidebar).some(({ isCurrent }) => isCurrent)) return;
    item.attrs = { ...item.attrs, 'aria-current': 'true', style: `${String(item.attrs.style ?? '')};font-weight:600;color:var(--sl-color-text-accent)` };
    pagination.prev = item;
  });

/** The style of an item with a dot before it. The dot has a ring, so that it is seen on a light menu and on a dark one. It is a part of the item, so no page needs more CSS for it. */
export const dot = (inside: string, ring: string): string =>
  `background-image:radial-gradient(circle at .95rem 50%,${inside} 3px,${ring} 3.5px 4.5px,transparent 5px);padding-inline-start:1.75rem`;
