# src

| Folder or file | One job |
|---|---|
| `core/` | From TypeDoc's JSON to Markdown. It knows no site and no library, and imports nothing from outside its folder. |
| `cards/` | What a card says about a name and its options, a type in a word or two, and a line of a comment as safe HTML. |
| `text/` | From a finished page to Markdown, held against the page. It knows Starlight's HTML, and imports nothing from outside its folder. |
| `reference.ts` | The names of one library together with what only its site knows. |
| `pages.ts` | All pages: for a site, as plain text, and as one list. |
| `starlight/` | The same on a site made with Astro and Starlight. Nothing outside this folder imports either of them. |
| `index.ts` | What `footprint-docs` hands out. |

The parts of `core/`, in the order in which they work:

| File | One job |
|---|---|
| `typedoc.ts` | The part of TypeDoc's JSON that is read. Another version of its schema stops the build. |
| `book.ts` | All names, the door of each one and its address. |
| `outline.ts` | The headings of a page and their anchors. |
| `print.ts`, `type.ts` | A type as text that knows where it may be broken. |
| `code.ts` | A piece of code in Markdown, with marks of our own, so that it ends where we say. |
| `letters.ts` | The words of a comment as Markdown that shows these letters, and makes nothing else of them. |
| `where.ts` | Is a place in a comment in a list, in a table or in a piece of code, and where must a block of code stand? |
| `comment.ts` | A comment of the code as Markdown, and its first sentences. |
| `tell.ts` | What the comments of a name say: their words, and each tag with its own name. |
| `items.ts` | What has words of its own inside a type: a field, a parameter, one of a few values. |
| `page.ts` | What the page of a name says, piece by piece. |
| `write.ts` | The pieces as Markdown: rich for a site, plain for an AI. |
| `door.ts` | The page of a door, and the list of everything. |
| `names.ts`, `uses.ts` | Which name a piece of code in a text means, and which texts use a name. |
| `exactly.ts` | A name as a part of a pattern. |

The parts of `text/`, in the order in which they work:

| File | One job |
|---|---|
| `address.ts` | Where the text of a page is. |
| `page.ts` | From the HTML of a page: its title, its description, its words, and the menu. |
| `tell.ts` | Each element as something that Markdown can say. It has a list of the elements that are told and of the ones that are left out, and anything else stops the build. |
| `code.ts` | A block of code: its letters, its language and the name of its file. |
| `parts.ts` | Starlight's own parts: a note, tabs, a card with a link, a tree of files. |
| `named.ts` | A list of names, `<dl>`. |
| `seen.ts` | A picture, a film or a frame, as the words that describe it. |
| `write.ts` | Markdown, and Markdown read back. |
| `check.ts` | Does the text say what the page says? |
| `text.ts` | The whole text, with its first and its last line. |
| `list.ts` | `llms.txt`. |
| `tree.ts` | Small questions about a tree of HTML. |

The parts of `starlight/`:

| File | One job |
|---|---|
| `loader.ts` | Gives the pages to the docs of the site. When the names are others, the finished guides are made again, because they have links to names. |
| `guard.ts` | Looks at each piece of HTML that Markdown finds on a page of the reference, and then reads the finished page as a browser does. Anything that is not ours stops the build. |
| `build.ts` | Links from every text to the names that it mentions, how loud these pages are in the search, and addresses from before. |
| `routes.ts` | The plain text and the list of all names. |
| `menu.ts` | Which item of the menu is marked. |
| `texts.ts` | At the end of the build: the text of each page that has the button, and `llms.txt`. |
| `CopyForAgent.astro`, `copy.ts` | The button, and what a click does. |
| `clipboard.ts` | A text that is still on its way, into the clipboard. |
| `Card.astro` | A card as HTML. |

## Addresses

`/api/<door>/<kind>/<name>/`. The kind is in it because `Kettle` and `kettle` can be two names, and some disks take them for one. The same address with `.md` in place of the last `/` has the page as plain text. A guide has its text at the same kind of address, and the first page of the site at `index.md`.

## A link must be sure

A name in a text becomes a link the first time that a section says it, and only when it can mean one thing. `name` and `attempts` are ordinary words, so they stay as they are. A lone `.run()` is looked for in the names of `owners.main`, and `runner.run()` means what `owners.words` says that `runner` stands for. On the page of a name, its own members and parameters are no links.
