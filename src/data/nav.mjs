// The site's pages in reading order. The sidebar (astro.config.mjs) and the
// llms files (src/lib/llms.mjs) both read this list, so they cannot drift
// apart: a page added here appears in both.
//
// `about` is the page in a few words, for its link in /llms.txt.
// `llms` says where that link goes: "docs" (the default), "optional" (the
// section an assistant may skip when it is short of room) or "none".

export const NAV = [
  { slug: 'getting-started', en: 'Getting started', ar: 'ابدأ من هنا', about: 'base URL, flow, identifiers, errors, Arabic font' },
  { slug: 'concepts', en: 'Concepts', ar: 'المفاهيم', about: 'translations, suras, ayat, footnotes' },
  {
    en: 'Recipes',
    ar: 'أمثلة تطبيقية',
    items: [
      { slug: 'recipes/mushaf-reader', en: 'A translated mushaf', ar: 'مصحف مترجم', about: 'a reader in one HTML file' },
      { slug: 'recipes/audio-player', en: 'An audio player', ar: 'مشغّل صوتي', about: 'a sura, aya by aya' },
      { slug: 'recipes/sync-translations', en: 'Keeping translations in sync', ar: 'مزامنة الترجمات', about: 'download only what changed' },
    ],
  },
  {
    en: 'Reference',
    ar: 'المرجع',
    items: [
      { slug: 'reference/all', en: 'All endpoints', ar: 'كل المسارات', about: 'every operation, compact' },
      { slug: 'reference/translations', en: 'Translations', ar: 'الترجمات', about: 'list, languages, locales, versions, downloads' },
      { slug: 'reference/ayat', en: 'Ayat', ar: 'الآيات', about: 'a sura or an aya, footnote markers' },
      { slug: 'reference/sura-names', en: 'Sura names', ar: 'أسماء السور', about: 'the 114 names in a language' },
      { slug: 'reference/audio', en: 'Audio', ar: 'الملفات الصوتية', about: 'the MP3 of an aya, missing files' },
      { slug: 'reference/notes', en: 'Notes', ar: 'الملاحظات', about: 'the write endpoint' },
      // The request client: its Markdown is two links, which /llms.txt gives itself.
      { slug: 'reference/openapi', en: 'OpenAPI', ar: 'OpenAPI', llms: 'none' },
    ],
  },
  {
    en: 'Developer tools',
    ar: 'أدوات المطورين',
    items: [
      { slug: 'tools/platform', en: 'Unified platform', ar: 'المنصة الموحدة', about: "all the Association's encyclopedias" },
      { slug: 'tools/sdk', en: 'SDK', ar: 'حزمة SDK' },
      { slug: 'tools/mcp', en: 'MCP', ar: 'MCP' },
    ],
  },
  { slug: 'reliability', en: 'Limits and caching', ar: 'الحدود والتخزين المؤقت', about: 'rate limits, cache headers, versions' },
  { slug: 'faq', en: 'FAQ', ar: 'الأسئلة الشائعة', llms: 'optional' },
  { slug: 'terms', en: 'Terms of use', ar: 'شروط الاستخدام', llms: 'optional', about: 'credit, versions, ads, updates' },
  { slug: 'license', en: 'Licence', ar: 'الترخيص', llms: 'optional', about: 'what AI systems may do: everything except changing the text' },
  { slug: 'usage', en: 'Usage guidance', ar: 'إرشادات الاستخدام', llms: 'optional', about: 'showing translations faithfully' },
  { slug: 'changelog', en: 'Changelog', ar: 'سجل التغييرات', llms: 'optional' },
];

const item = ({ slug, en, ar }) => ({ label: en, translations: { ar }, slug });

/** The sidebar in the shape Starlight takes. */
export const sidebar = NAV.map((entry) =>
  entry.items ? { label: entry.en, translations: { ar: entry.ar }, items: entry.items.map(item) } : item(entry),
);

/** Every page below the home page, flat, in order, each with the group it sits in. */
export const PAGES = NAV.flatMap((entry) =>
  entry.items ? entry.items.map((page) => ({ ...page, group: entry.en })) : [{ ...entry, group: undefined }],
);
