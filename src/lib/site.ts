// What the Markdown and llms endpoints share: the site's address, its pages
// and the recipe files.
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { langOf, slugOfId } from './paths.mjs';

/** The docs' address without a trailing slash: https://islamiccontent.github.io/Quran-Enc-Docs */
export const docsUrlOf = (context: APIContext) => new URL(import.meta.env.BASE_URL, context.site).href.replace(/\/$/, '');

/**
 * The recipe files in src/examples, by name. One copy serves the recipe page
 * (shown as code), /examples/<name> (the file itself) and the page's Markdown.
 */
export const EXAMPLES: Record<string, string> = Object.fromEntries(
  Object.entries(import.meta.glob<string>('../examples/*', { query: '?raw', import: 'default', eager: true })).map(
    ([path, code]) => [path.split('/').pop()!, code],
  ),
);

/** Every page, as the Markdown builders take it. */
export async function loadPages() {
  const entries = await getCollection('docs');
  return entries.map((entry) => {
    const slug = slugOfId(entry.id);
    return { slug, lang: langOf(slug), title: entry.data.title, tagline: entry.data.hero?.tagline, body: entry.body ?? '' };
  });
}
