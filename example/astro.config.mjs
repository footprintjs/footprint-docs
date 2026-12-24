import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import { typedocAddresses } from 'footprint-docs';
import { referencePages } from 'footprint-docs/starlight';
import { dot } from 'footprint-docs/starlight/menu';
import { DOORS, reference } from './site/reference.ts';

export default defineConfig({
  srcDir: 'site',
  site: 'https://tea.example',
  base: '/tea',
  integrations: [
    // `moved` is only for a site that had TypeDoc's own pages before.
    referencePages({ reference, moved: typedocAddresses }),
    starlight({
      title: 'tea',
      routeMiddleware: ['footprint-docs/starlight/menu', './site/guides.ts'],
      // The reference has many pages. So a long page and a word in a title do not count for more by themselves.
      pagefind: { ranking: { pageLength: 0.3, metaWeights: { title: 0 } } },
      sidebar: [
        { label: 'Features', items: [{ label: 'Make a cup', link: '/features/make-a-cup/', attrs: { style: dot('#ffd27a', '#8a5a00') } }] },
        { label: 'All names', collapsed: true, items: [{ label: 'A to Z', slug: 'api' }, ...DOORS.map(({ door }) => ({ label: door, slug: `api/${door}` }))] },
      ],
    }),
  ],
});
