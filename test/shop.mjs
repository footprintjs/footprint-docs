/** The shop, read by the real TypeDoc, and its reference. */
import { createReference } from '../src/index.ts';
import { file, read } from './typedoc.mjs';

export const json = await read('shop', [file('shop/shop.ts'), file('shop/more.ts')], file('shop/tsconfig.json'), { includeVersion: true });
export const options = {
  json, site: 'https://a.dev', base: '/shop/',
  doors: [{ door: 'shop', job: 'Sell things.', names: ['Shop', 'print'] }, { door: 'more', job: 'All shops at once.', names: ['closeAll'] }],
  owners: { main: ['Shop'], words: { shop: 'Shop' } },
  source: (name, line) => ({ title: `${name}, line ${line}`, href: `https://code.dev/${name}#L${line}` }),
  features: [{ name: 'Sell', href: '/shop/features/sell/', api: [{ call: 'shop.sell()', of: ['RetryOptions'] }, { call: 'print()' }] }],
  texts: [
    { kind: 'Guides', inWords: true, texts: [{ title: 'Open a shop', href: '/shop/guides/open/', text: 'Make a `Shop`, then `print()` a `Receipt`.' }] },
    { kind: 'Examples', most: 1, texts: ['One', 'Two'].map((title) => ({ title, href: `https://code.dev/${title}`, text: "import { print } from 'shop';\nprint();" })) },
  ],
  mark: (door) => (door === 'more' ? 'For few' : undefined),
  begin: { title: 'Quick start', href: '/shop/start/' },
  neighbours: [{ name: 'bank', job: 'Pays.', href: 'https://bank.dev/' }],
};
export const reference = createReference(options);
export const entry = (name) => reference.book.entries.find((one) => one.name === name);
