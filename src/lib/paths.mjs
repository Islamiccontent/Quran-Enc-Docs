// Where a page and its Markdown copy live.
//
// A page's slug is its path without slashes at the ends: `reference/ayat`,
// `ar/reference/ayat`, and for the two home pages `` and `ar`. Every page is
// also published as Markdown at `<slug>.md`; the home pages at `index.md` and
// `ar/index.md`.

/** A content entry's id (`index`, `ar/index`, `reference/ayat`) as a slug. */
export const slugOfId = (id) => id.replace(/(^|\/)index$/, '');

/** `ar` for the Arabic pages, `en` for the others. */
export const langOf = (slug) => (slug === 'ar' || slug.startsWith('ar/') ? 'ar' : 'en');

/** The same page in English: `ar/reference/ayat` -> `reference/ayat`. */
export const englishSlug = (slug) => slug.replace(/^ar(\/|$)/, '');

/** A page's Markdown copy without its extension: the two home pages are `index` and `ar/index`. */
export const mdName = (slug) => (slug === '' ? 'index' : slug === 'ar' ? 'ar/index' : slug);

/** The path of a page's Markdown copy, without a leading slash. */
export const mdPath = (slug) => mdName(slug) + '.md';

/**
 * A link as the pages write it (`/reference/ayat/#a-single-aya`, `/llms.txt`)
 * as an absolute URL for a Markdown reader: pages point to their Markdown
 * copy, files keep their path. Other links (`#anchor`, `https://...`) are
 * returned as they are.
 */
export function mdLink(href, docsUrl) {
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  const [path, hash] = href.split('#');
  if (/\.[a-z0-9]+$/i.test(path)) return docsUrl + href;
  return `${docsUrl}/${mdPath(path.replace(/^\/|\/$/g, ''))}${hash ? '#' + hash : ''}`;
}
