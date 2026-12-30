import { defineCollection } from 'astro:content';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
  // The interface's own words where Starlight has none in Arabic
  // (src/content/i18n/ar.json): the search dialog and the heading links.
  i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() }),
};
