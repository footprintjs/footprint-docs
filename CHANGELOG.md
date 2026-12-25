# Changelog

## Unreleased

- `footprint-docs/starlight/CopyForAgent.astro`: a button that copies the page as Markdown, for an AI agent.
- `pageTexts()` in `footprint-docs/starlight`: writes that text for every page with the button, and an `llms.txt` for the whole site. A guide whose text would not say the same as its page stops the build.
- With `pageTexts()`, the text of a page of the reference begins with its title and its address, and ends with the address of `llms.txt`.

## 0.1.0

The first version. It was a part of the footprintjs website before.

- `footprint-docs`: `createReference()`, `pagesOf()`, `listOf()` and `cardOf()`, for any framework.
- `footprint-docs/starlight`: the pages on a site made with Astro and Starlight, with links from every text to the names that it mentions.
- `footprint-docs/starlight/menu`: which item of the menu is marked.
- `footprint-docs/starlight/Card.astro` and `footprint-docs/reference.css`.
