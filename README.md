# footprint-docs

API docs that look like the rest of your site.

[TypeDoc](https://typedoc.org) reads the code and writes what it found to a JSON file. footprint-docs makes the pages from it:

- **A page for every name** that a reader can import: what it is for, its type with links, its parameters, its members, and the guides and examples that use it.
- **A card for a call**, with what each of its options means. The first options stand on the card, and the others behind "more options". Put the cards on the pages of your features.
- **The same as plain text**, for an AI: one file for each page, and `llms.txt` with every name.

All words come from the comments and the types of your code.

footprint-docs has two parts. The first one makes Markdown and data, and knows no framework. The second one puts the pages into a site made with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build), so they have the menu, the search, the themes and the phone layout of your other pages.

## Install

```sh
npm install footprint-docs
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

### Release

A pull request sets the new version in `package.json` and the lock file, and says in [`CHANGELOG.md`](CHANGELOG.md) what changed. After it is merged, a GitHub release with the tag `v` and that version starts [`publish.yml`](.github/workflows/publish.yml). It packs the files once, runs all checks on Node 24 and the example with that archive, and publishes the same archive on npm. No npm password or token is stored: npm trusts this workflow.

- A pre-release does not go to npm. Changing it into a full release later does not start the workflow: delete the release and make a new one.
- If only the job `Publish` failed, repair the cause and choose "Re-run failed jobs" within 7 days. If the tag or a file was wrong, delete the release and its tag, and make them again.

MIT, by [Sanjay Krishna Anbalagan](https://www.linkedin.com/in/sanjay-krishna-anbalagan/)
