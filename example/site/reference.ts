/** What only this site knows about its library. */
import { createReference, type DoorInfo, type Feature, type Reference } from 'footprint-docs';
import { readFileSync } from 'node:fs';

export const DOORS: DoorInfo[] = [
  { door: 'tea', job: 'Make tea.', names: ['brew'] },
  { door: 'tea/kettle', job: 'Make water hot.', names: ['Kettle'] },
];
export const MAKE_A_CUP: Feature = {
  name: 'Make a cup',
  href: '/tea/features/make-a-cup/',
  api: [{ call: 'brew()', of: ['BrewOptions'], first: ['leaves', 'minutes'] }, { call: 'kettle.boil()' }],
};

let made: Reference | undefined;
/** Read once. */
export const reference = (): Reference =>
  (made ??= createReference({
    json: JSON.parse(readFileSync('api-docs.json', 'utf8')),
    site: 'https://tea.example',
    base: '/tea/',
    doors: DOORS,
    owners: { main: ['Kettle'], words: { kettle: 'Kettle' } },
    features: [MAKE_A_CUP],
    texts: [{ kind: 'Guides', inWords: true, texts: [{ title: 'A good cup', href: '/tea/guides/a-good-cup/', text: readFileSync('site/content/docs/guides/a-good-cup.md', 'utf8') }] }],
    source: (file, line) => ({ title: `${file}, line ${line}`, href: `https://code.example/tea/${file}#L${line}` }),
  }));
