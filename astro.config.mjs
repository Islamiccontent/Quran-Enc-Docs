// QuranEnc API docs - Starlight.
//
// Same layout as the HadeethEnc docs (hadeethenc-api-docs) and the Islamenc
// docs (Islamenc/api-docs): English is the default locale at the site root,
// Arabic under /ar/ with the same file names, so the language switcher maps
// page to page. The sidebar comes from src/data/nav.mjs, which the llms files
// read too, so the order is the reading order, not the alphabet.
//
// Published on GitHub Pages as a project site, under a base path. Pages link
// to each other as `/reference/...`; rehype-base-links and routeData.ts add
// the base at build. For a custom domain at its root, set SITE and BASE=/ (or
// change the defaults in src/site.mjs); nothing else needs to change.
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { sidebar } from './src/data/nav.mjs';
import rehypeBaseLinks from './src/plugins/rehype-base-links.mjs';
import { base, docsUrl, site } from './src/site.mjs';

export default defineConfig({
  site,
  base,
  markdown: {
    rehypePlugins: [[rehypeBaseLinks, { base }]],
  },
  integrations: [
    starlight({
      title: { en: 'QuranEnc API', ar: 'واجهة موسوعة القرآن الكريم البرمجية' },
      description:
        'Developer documentation for the QuranEnc API: reviewed translations of the meanings of the Noble Quran in dozens of languages, with the Arabic Uthmanic text, footnotes, sura names and per-aya audio, over a public JSON API.',
      // quranenc.com's logo (assets_2/img/nav/logo.svg) and its own white
      // version for dark backgrounds (assets_2/img/logo-white.svg). The logo
      // carries the name in both languages, so it replaces the title.
      logo: {
        light: './src/assets/logo-light.svg',
        dark: './src/assets/logo-dark.svg',
        alt: 'QuranEnc.com - موسوعة القرآن الكريم',
        replacesTitle: true,
      },
      // quranenc.com's own favicon.
      favicon: '/favicon.ico',
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
        ar: { label: 'العربية', lang: 'ar', dir: 'rtl' },
      },
      customCss: ['./src/styles/custom.css'],
      components: {
        ThemeProvider: './src/components/ThemeProvider.astro',
        // "Copy page for AI" and "View as Markdown", under the title and at the
        // end of every page.
        PageTitle: './src/components/PageTitle.astro',
        Footer: './src/components/Footer.astro',
        // The home pages' hero: lower, with a real request and its answer beside the title.
        Hero: './src/components/Hero.astro',
      },
      // Base path on the hero buttons, home-page titles, social cards and
      // JSON-LD (see src/routeData.ts and src/seo.ts).
      routeMiddleware: './src/routeData.ts',
      // "Last updated" on every page, from git: a freshness signal for search
      // engines and assistants (the deploy workflow checks out full history).
      lastUpdated: true,
      head: [
        { tag: 'meta', attrs: { name: 'theme-color', content: '#0b6fa3' } },
        // For AI assistants and agents: the docs as Markdown (src/pages/llms.txt.ts;
        // each page also links to its own Markdown copy, see src/routeData.ts),
        // and the API's machine-readable description (RFC 8631 service-desc).
        { tag: 'link', attrs: { rel: 'alternate', type: 'text/plain', title: 'llms.txt', href: docsUrl + '/llms.txt' } },
        { tag: 'link', attrs: { rel: 'service-desc', type: 'application/openapi+json', href: docsUrl + '/openapi.json' } },
        {
          tag: 'link',
          attrs: { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        },
        {
          tag: 'link',
          attrs: {
            rel: 'stylesheet',
            href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap',
          },
        },
      ],
      sidebar,
    }),
  ],
});
