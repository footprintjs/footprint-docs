import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import { typedocAddresses } from 'footprint-docs';
import { pageTexts, referencePages } from 'footprint-docs/starlight';
import { dot } from 'footprint-docs/starlight/menu';
import { DOORS, reference } from './site/reference.ts';

const about = 'Makes tea: hot water, leaves and time.';

export default defineConfig({
  srcDir: 'site',
  site: 'https://tea.example',
  base: '/tea',
  integrations: [
    // `moved` is only for a site that had TypeDoc's own pages before.
    referencePages({ reference, moved: typedocAddresses }),
    // The text of each page, for an AI agent. The button is in PageTitle.astro.
    pageTexts({ reference, about }),
    starlight({
      title: 'tea',
      description: about,
      components: { PageTitle: './site/components/PageTitle.astro' },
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
