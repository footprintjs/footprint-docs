# footprint-docs

API docs that look like the rest of your site.

[TypeDoc](https://typedoc.org) reads the code and writes what it found to a JSON file. footprint-docs makes the pages from it:

- **A page for every name** that a reader can import: what it is for, its type with links, its parameters, its members, and the guides and examples that use it.
- **A card for a call**, with what each of its options means. The first options stand on the card, and the others behind "more options". Put the cards on the pages of your features.
- **The same as plain text**, for an AI: one file for each page, and `llms.txt` with every name.
- **A button on every page of your docs**, "Copy for your agent". It copies the page as Markdown, and a reader pastes it to an AI agent.

All words of the reference come from the comments and the types of your code. The text of a guide is the finished guide.

footprint-docs has two parts. The first one makes Markdown and data, and knows no framework. The second one puts the pages into a site made with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build), so they have the menu, the search, the themes and the phone layout of your other pages.

## Install

It is not on npm yet. Install the archive of a release:

```sh
npm install https://github.com/footprintjs/footprint-docs/releases/download/v0.1.0/footprint-docs-0.1.0.tgz
npm install --save-dev typedoc
```

It reads the JSON that TypeDoc 0.28 writes. The first part needs Node 22.12 or later. The part for sites is tested with Astro 7 and Starlight 0.42, and Astro 7 itself needs Node 22.23.4 or later.

## Begin

[`example/`](example/) is a whole site for a library with two doors, and each file in it is short. In your own site you need these:

| File | What it does |
|---|---|
| [`typedoc.json`](example/typedoc.json) | Tells TypeDoc which files are the doors of your package, and to write `api-docs.json`. |
| [`site/reference.ts`](example/site/reference.ts) | Tells footprint-docs what only you know: what each door is for, where your code is, which guides and features there are. |
| [`astro.config.mjs`](example/astro.config.mjs) | Adds `referencePages()` before `starlight()`, and the doors to the menu. |
| [`site/content.config.ts`](example/site/content.config.ts) | Adds the pages to your docs with `withReference()`. |
| [`site/pages/api/`](example/site/pages/api/) | Two small files for the plain text. |
| [`site/components/PageTitle.astro`](example/site/components/PageTitle.astro) | The button "Copy for your agent", below the title of each page. |
| [`site/pages/reference.css.ts`](example/site/pages/reference.css.ts) | The look of the pages. It uses the colours of your Starlight theme. |

Then, each time:

```sh
npx typedoc      # reads the code
npx astro build  # makes the site
```

Give each door its name with `@module` in the comment at the top of its file: `@module tea/kettle`. A reader imports it by that name. When your package has only one door, TypeDoc does not write that name, and the one in `doors` counts.

Your site needs three things, and the build says so when one of them is missing:

- The same `base` in `astro.config.mjs` and in `createReference()`.
- The Markdown processor that Astro 7 has by itself. A remark or a rehype plugin puts another one in its place.
- `build.format: 'directory'`, which Astro has by itself.

The pages are at `/api/`. For another place give `path` to `createReference()`, and move the two files of `site/pages/api/` to the same folder.

## A card

```astro
---
import { cardOf } from 'footprint-docs';
import Card from 'footprint-docs/starlight/Card.astro';
import { reference } from '../reference.ts';

const brew = cardOf({ call: 'brew()', of: ['BrewOptions'], first: ['leaves', 'minutes'] }, reference());
---
<Card card={brew} />
```

- `call` is the name as a reader writes it: `brew()`, `kettle.boil()`, `new Kettle()`, `BrewOptions`.
- `of` names the types whose fields are options of this call.
- `first` names the options that most people need. An option that nobody can leave out must be one of them.
- `rest` names a type with a long tail of special cases. The card then has a link to its page in place of "more options".

A card says the sentences that the comment begins with, up to 170 letters. The first sentence is always there, also when it is longer. When a card is hard to read, change the comment.

`Card.astro` has no look of its own, because a card should look like your site. `cardOf()` gives the same card as data, for any other framework.

## Copy for your agent

Two steps put the button on your pages:

```js
// astro.config.mjs
integrations: [
  referencePages({ reference }),
  pageTexts({ reference, about: 'Makes tea: hot water, leaves and time.' }),
  starlight({ components: { PageTitle: './site/components/PageTitle.astro' } }),
],
```

```astro
---
// site/components/PageTitle.astro
import Default from '@astrojs/starlight/components/PageTitle.astro';
import CopyForAgent from 'footprint-docs/starlight/CopyForAgent.astro';
---
<Default />
<CopyForAgent />
```

You choose the pages: a page with the button gets its text, and a page without it gets none. At the end of the build `pageTexts()` writes:

- `<page>.md` beside each page with the button. It has the title, one line with the address of the page and the version of the library, the words and the code of the page, and at the end the address of `llms.txt`. It says nothing else, and gives the agent no orders.
- `llms.txt` at the root of the site, as [llmstxt.org](https://llmstxt.org) describes it: every page in the order of your menu, with its description.
- `<link rel="alternate" type="text/markdown">` in the head of these pages, so that a program finds the text by itself.

The text of a guide is made from the finished page, so it also has what your own components show. It is what somebody hears who has the page read out: a picture is its description in one line, and whatever is hidden from such a reader (`aria-hidden`) is left out, as buttons are. Links have their whole address.

**The text of a guide is held against its page.** It is read back as Markdown, and every block of code, heading, row of a table, link and picture, and then every letter, must be the one of the page. Another one stops the build. So does an element that the text has no form for, such as `<select>` or `<iframe>` without a title.

The button is a link to the text until its script runs. It stays one in a browser without a clipboard, which is any browser on a page that is not `https` or `localhost`. Its words are props: `label`, `copied`, `failed` and `link`. `class` gives it a look of your own.

What it does not do:

- `astro dev` has the texts of the reference, and not the ones of your guides.
- Words that only your CSS keeps apart stand together in the text. Put a space between them.
- Tabs all stand one after the other, each with its name. An open or a closed `<details>` is the same in the text.
- The alignment of a table, marks on lines of code and colours are not in the text. A link inside of a piece of code stops the build, and inside of a block of code only its words stay.
- Expressive Code, which shows the code in Starlight, turns a tab at the beginning of a line into two spaces. The text has what the page shows.

## What you can count on

- **A link is sure.** `brew()` in a guide becomes a link when it can mean only one thing. An ordinary word such as `name` stays a word.
- **A mistake stops the build.** So does a name in your list that the library no longer has, an option that is gone, and a door that you forgot.
- **Nothing gets lost.** What TypeDoc keeps of a comment is on a page. A tag that has no place of its own is shown with its own name, and a type that footprint-docs does not know stops the build. Only `@category` and `@group` are not shown, because they sort names and say nothing about them.
- **A comment is only words.** Its HTML is shown as text, and its links lead only to `http`, `https`, `mailto` or your own site. Each piece of HTML on a page of the reference must be one that footprint-docs writes, and anything else stops the build. The finished page is then read once more as a browser reads it.

## What it does not do

- It does not write what the code does not say. A name without a comment has a page with its type and its uses, and no description.
- It knows only what TypeDoc writes.
- It has no page for a namespace, for `export * as name`, or for a default export, and each of them stops the build. So do two names of one kind that differ only in their capitals, such as the functions `Pour()` and `pour()`, because some disks take them for one.
- An image, a footnote, a box to tick (`[ ]`) or a frame such as `:::note` in a comment is shown as it is written.
- In a finished page, an end without its beginning (a lone `</div>`) and a bold word that never ends are not found.

## Work on it

```sh
npm install
npm run check    # types, tests, build
npm run example  # packs it, installs it into the example, builds that site and looks at its pages
```

The tests read two real libraries from npm, [footprintjs](https://github.com/footprintjs/footPrint) and [foottrace](https://github.com/footprintjs/foottrace), and hold every page against what TypeDoc read. [`src/README.md`](src/README.md) says which file does what.

MIT, by [Sanjay Krishna Anbalagan](https://www.linkedin.com/in/sanjay-krishna-anbalagan/)
