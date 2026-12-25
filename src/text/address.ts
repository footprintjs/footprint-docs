/** The place of the text of a page: the address of the page with `.md`. The first page of a site has no name of its own, and its text is `index.md`. */
export const textAt = (page: string, base: string): string => (page === base ? `${base}index.md` : `${page.replace(/\/$/, '')}.md`);
