/// <reference types="@astrojs/starlight/locals" />
// Per-page additions to what Starlight renders, for search engines (SEO) and
// AI assistants (GEO). The site's own facts live in seo.ts.
//
// - Hero buttons: their frontmatter links get the base path (as
//   rehype-base-links does for links in the pages).
// - <title>: a descriptive title on the home pages instead of the site title
//   twice, and on the other pages what the page is about (seo.ts `titles`);
//   the heading on the page keeps its short form.
// - The page's Markdown copy, as <link rel="alternate" type="text/markdown">.
// - Social card: og:image / twitter:image per language, og:locale in full.
// - JSON-LD: the publisher and the site on every page, the API on the home
//   pages, an article with its breadcrumb trail on the others (APIReference
//   for the reference, with the recipe's code on the recipes), and FAQPage on
//   the FAQ, built from its "###" questions.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { englishSlug, mdPath } from './lib/paths.mjs';
import { withBase } from './plugins/rehype-base-links.mjs';
import { SEO } from './seo';

// The file each recipe page shows (src/examples), for its JSON-LD.
const RECIPE_FILES: Record<string, { file: string; language: string }> = {
  'recipes/mushaf-reader': { file: 'mushaf-reader.html', language: 'HTML' },
  'recipes/audio-player': { file: 'audio-player.html', language: 'HTML' },
  'recipes/sync-translations': { file: 'sync-translations.mjs', language: 'JavaScript' },
};

type Lang = 'en' | 'ar';
const LOCALE: Record<Lang, string> = { en: 'en_US', ar: 'ar_SA' };

// Markdown to plain text, for FAQ answers.
const plain = (md: string) =>
  md
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_]{1,2}([^*_]+)[*_]{1,2}/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*(?:[-*]|\d+\.)\s+/gm, '')
    .replace(/^:::\w*\s*$/gm, '')
    .replace(/\s*\n\s*/g, ' ')
    .trim();

// "### Question" headings and the text under them, up to the next heading.
function faqEntries(body: string) {
  const out: { q: string; a: string }[] = [];
  const parts = body.split(/^###\s+/m).slice(1);
  for (const part of parts) {
    const [q, ...rest] = part.split('\n');
    const a = plain(rest.join('\n').split(/^##\s/m)[0]);
    if (q.trim() && a) out.push({ q: q.trim(), a });
  }
  return out;
}

export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  const { entry, head } = route;
  const lang: Lang = route.lang === 'ar' ? 'ar' : 'en';
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const origin = (context.site ?? new URL(context.url.origin)).origin;
  const pageUrl = new URL(context.url.pathname, origin).href;
  const homeUrl = `${origin}${base}${lang === 'ar' ? '/ar/' : '/'}`;
  const siteId = `${origin}${base}/#website`;
  const orgId = `${origin}${base}/#publisher`;

  // Hero buttons.
  const actions = entry.data.hero?.actions;
  if (actions) for (const action of actions) action.link = withBase(base, action.link);

  // <title>, and the title of the social card.
  const isHome = route.id === '' || route.id === 'ar' || Boolean(entry.data.hero);
  const slug = englishSlug(route.id);
  const longTitle = isHome ? SEO.homeTitle[lang] : SEO.titles[slug]?.[lang];
  if (longTitle) {
    const titleTag = head.find((h) => h.tag === 'title');
    if (titleTag) titleTag.content = isHome ? longTitle : `${longTitle} | ${SEO.siteName[lang]}`;
    for (const h of head) {
      if (h.tag === 'meta' && (h.attrs?.property === 'og:title' || h.attrs?.name === 'twitter:title')) h.attrs.content = longTitle;
    }
  }

  // The page as Markdown (src/pages/[...slug].md.ts), for assistants and agents.
  const isPage = route.id !== '404' && route.id !== 'ar/404';
  if (isPage) {
    head.push({
      tag: 'link',
      attrs: { rel: 'alternate', type: 'text/markdown', title: 'Markdown', href: `${origin}${base}/${mdPath(route.id)}` },
    });
  }

  // Social card and full locale.
  const card = SEO.ogImage[lang];
  const image = `${origin}${base}/${card.file}`;
  const locale = head.find((h) => h.tag === 'meta' && h.attrs?.property === 'og:locale');
  if (locale?.attrs) locale.attrs.content = LOCALE[lang];
  head.push(
    { tag: 'meta', attrs: { property: 'og:locale:alternate', content: LOCALE[lang === 'ar' ? 'en' : 'ar'] } },
    { tag: 'meta', attrs: { property: 'og:image', content: image } },
    { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
    { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
    { tag: 'meta', attrs: { property: 'og:image:alt', content: card.alt } },
    { tag: 'meta', attrs: { name: 'twitter:image', content: image } },
    { tag: 'meta', attrs: { name: 'twitter:image:alt', content: card.alt } },
  );

  // JSON-LD.
  const publisher = {
    '@type': 'Organization',
    '@id': orgId,
    name: SEO.publisher.name[lang],
    alternateName: SEO.publisher.name[lang === 'ar' ? 'en' : 'ar'],
    url: SEO.publisher.url,
    sameAs: SEO.publisher.sameAs,
  };
  const website = {
    '@type': 'WebSite',
    '@id': siteId,
    name: SEO.siteName[lang],
    url: homeUrl,
    inLanguage: ['en', 'ar'],
    publisher: { '@id': orgId },
  };
  const graph: Record<string, unknown>[] = [publisher, website];
  const title = entry.data.title;
  const description = entry.data.description;
  const modified = route.lastUpdated instanceof Date ? route.lastUpdated.toISOString() : undefined;

  if (isHome) {
    graph.push({
      '@type': 'WebAPI',
      '@id': `${SEO.api.url}#api`,
      name: SEO.api.name,
      description: SEO.api.description[lang],
      url: SEO.api.url,
      documentation: homeUrl,
      provider: { '@id': orgId },
      isAccessibleForFree: true,
      termsOfService: `${homeUrl}license/`,
      keywords: SEO.api.keywords.join(', '),
      sameAs: SEO.api.source.url,
    });
  } else {
    const crumbs: { name: string; url?: string }[] = [{ name: SEO.siteName[lang], url: homeUrl }];
    const parts = route.id.replace(/^ar\/?/, '').split('/');
    const section = parts.length > 1 ? SEO.sections[parts[0]] : undefined;
    if (section) crumbs.push({ name: section[lang] });
    crumbs.push({ name: title, url: pageUrl });
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((c, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: c.name,
        ...(c.url ? { item: c.url } : {}),
      })),
    });

    const isFaq = route.id === 'faq' || route.id === 'ar/faq';
    const faq = isFaq && typeof entry.body === 'string' ? faqEntries(entry.body) : [];
    const isReference = slug.startsWith('reference/');
    const recipe = RECIPE_FILES[slug];
    graph.push({
      '@type': faq.length ? 'FAQPage' : isReference ? 'APIReference' : 'TechArticle',
      '@id': `${pageUrl}#page`,
      headline: longTitle ?? title,
      name: title,
      description,
      url: pageUrl,
      inLanguage: lang,
      isPartOf: { '@id': siteId },
      publisher: { '@id': orgId },
      about: { '@id': `${SEO.api.url}#api`, '@type': 'WebAPI', name: SEO.api.name, url: SEO.api.url },
      image,
      ...(isPage ? { encoding: { '@type': 'MediaObject', encodingFormat: 'text/markdown', contentUrl: `${origin}${base}/${mdPath(route.id)}` } } : {}),
      ...(recipe
        ? {
            hasPart: {
              '@type': 'SoftwareSourceCode',
              name: recipe.file,
              programmingLanguage: recipe.language,
              codeRepository: SEO.repository,
              url: `${origin}${base}/examples/${recipe.file}`,
            },
          }
        : {}),
      ...(modified ? { dateModified: modified } : {}),
      ...(faq.length
        ? {
            mainEntity: faq.map(({ q, a }) => ({
              '@type': 'Question',
              name: q,
              acceptedAnswer: { '@type': 'Answer', text: a },
            })),
          }
        : {}),
    });
  }

  head.push({
    tag: 'script',
    attrs: { type: 'application/ld+json' },
    content: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }),
  });
});
