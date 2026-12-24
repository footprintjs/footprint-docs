/**
 * From the JSON that TypeDoc writes to the pages of a site: a page for every name, and a card for each name that a feature
 * shows. This door knows no framework.
 *
 * @module footprint-docs
 */
export { createReference } from './reference.ts';
export type { Api, DoorInfo, Feature, Options, Reference, Texts } from './reference.ts';
export { listOf, pagesOf, typedocAddresses } from './pages.ts';
export type { Page } from './pages.ts';
export { cardOf } from './cards/cards.ts';
export type { Card } from './cards/cards.ts';
export { MOST } from './cards/options.ts';
export type { Option } from './cards/options.ts';
export { breakable, marked } from './cards/marked.ts';
export { named } from './core/door.ts';
export type { Again, Book, Door, Entry, Label, Place } from './core/book.ts';
export type { NameFinder, Owners } from './core/names.ts';
export type { Link, Site } from './core/page.ts';
export type { Foreign, Node, Project } from './core/typedoc.ts';
export type { Text } from './core/uses.ts';
