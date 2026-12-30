// What search engines and AI assistants should know about this site, used by
// routeData.ts for the social card, the page titles and the JSON-LD. The
// numbers come from src/data/operations.mjs, which scripts/check-api.mjs
// compares with the live API.
import { FACTS } from './data/operations.mjs';

export const SEO = {
  // <title> of the two home pages, instead of "site title | site title".
  homeTitle: {
    en: `QuranEnc API: free Quran translation API in ${FACTS.languages} languages`,
    ar: 'واجهة برمجية مجانية لترجمات معاني القرآن الكريم | QuranEnc',
  },
  siteName: { en: 'QuranEnc API', ar: 'واجهة موسوعة القرآن الكريم البرمجية' },
  ogImage: {
    en: { file: 'og.png', alt: `QuranEnc API: reviewed translations of the meanings of the Quran in ${FACTS.languages} languages, over a free JSON API, SDK and MCP server` },
    ar: { file: 'og-ar.png', alt: `واجهة موسوعة القرآن الكريم البرمجية: ترجمات مراجعة لمعاني القرآن الكريم بـ${FACTS.languages} لغة` },
  },
  // The API these pages document (schema.org WebAPI).
  api: {
    name: 'QuranEnc API',
    url: 'https://quranenc.com/api/v1',
    description: {
      en: `Free, public JSON API over QuranEnc.com: ${FACTS.translations} reviewed translations of the meanings of the Noble Quran in ${FACTS.languages} languages, each aya with the Arabic Uthmanic text and the translators' footnotes, plus sura names in ${FACTS.suraNameLanguages} languages and per-aya audio. No key needed.`,
      ar: `واجهة JSON عامة ومجانية لموسوعة القرآن الكريم QuranEnc.com: ${FACTS.translations} ترجمة مراجعة لمعاني القرآن الكريم بـ${FACTS.languages} لغة، وكل آية مع نصها العربي بالرسم العثماني وحواشي المترجم، مع أسماء السور بـ${FACTS.suraNameLanguages} لغة والملفات الصوتية للآيات. لا تحتاج إلى مفتاح.`,
    },
    keywords: ['Quran API', 'Quran translation API', 'Quran JSON', 'QuranEnc', 'Islamic API', 'MCP'],
    source: { name: 'QuranEnc.com', url: 'https://quranenc.com' },
  },
  // Section names for the breadcrumb trail, by the first path segment.
  sections: {
    recipes: { en: 'Recipes', ar: 'أمثلة تطبيقية' },
    reference: { en: 'Reference', ar: 'المرجع' },
    tools: { en: 'Developer tools', ar: 'أدوات المطورين' },
  } as Record<string, { en: string; ar: string }>,
  // What a page is about, for its <title> and its social card: the heading on
  // the page stays short ("Ayat"), and a search result says more ("Ayat
  // endpoints: a sura or an aya with its footnotes"). By the page's English path.
  titles: {
    'getting-started': { en: 'Getting started with the Quran translation API', ar: 'ابدأ باستخدام واجهة ترجمات معاني القرآن الكريم' },
    concepts: { en: 'Concepts: translations, suras, ayat and footnotes', ar: 'المفاهيم: الترجمات والسور والآيات والحواشي' },
    'recipes/mushaf-reader': { en: 'Example: a translated mushaf reader in one HTML file', ar: 'مثال: مصحف مترجم في ملف HTML واحد' },
    'recipes/audio-player': { en: 'Example: an audio player for Quran translations', ar: 'مثال: مشغّل صوتي لترجمات معاني القرآن الكريم' },
    'recipes/sync-translations': { en: 'Example: keep Quran translations in sync with Node.js', ar: 'مثال: مزامنة ترجمات معاني القرآن الكريم ببرنامج Node.js' },
    'reference/all': { en: 'All endpoints of the Quran translation API', ar: 'كل مسارات واجهة ترجمات معاني القرآن الكريم' },
    'reference/translations': { en: 'Translations endpoints: list, languages and versions', ar: 'مسارات الترجمات: القائمة واللغات والإصدارات' },
    'reference/ayat': { en: 'Ayat endpoints: a sura or an aya with its footnotes', ar: 'مسارات الآيات: سورة كاملة أو آية واحدة مع الحواشي' },
    'reference/sura-names': { en: `Sura names endpoints: the 114 names in ${FACTS.suraNameLanguages} languages`, ar: `مسارات أسماء السور: 114 اسمًا بـ${FACTS.suraNameLanguages} لغة` },
    'reference/audio': { en: 'Audio files: the MP3 address of each translated aya', ar: 'الملفات الصوتية: رابط ملف MP3 لترجمة كل آية' },
    'reference/notes': { en: "Notes endpoint: send a reader's note on a translation", ar: 'مسار الملاحظات: إرسال ملاحظة القارئ على الترجمة' },
    'reference/openapi': { en: 'OpenAPI 3.1 document and request client', ar: 'ملف OpenAPI 3.1 وأداة تجربة الطلبات' },
    'tools/platform': { en: 'Unified platform for Islamic content APIs', ar: 'المنصة الموحدة لواجهات المحتوى الإسلامي' },
    'tools/sdk': { en: 'SDK for Node.js and Python: islamic-content-sdk', ar: 'حزمة SDK لـNode.js وPython: islamic-content-sdk' },
    'tools/mcp': { en: 'MCP server for the Quran, hadiths and IslamHouse', ar: 'خادم MCP للقرآن الكريم والأحاديث ومكتبة إسلام هاوس' },
    reliability: { en: 'Rate limits, caching, versions and service status', ar: 'حدود الطلبات والتخزين المؤقت والإصدارات وحالة الخدمة' },
    faq: { en: 'FAQ: using QuranEnc translations in apps and websites', ar: 'الأسئلة الشائعة عن استخدام ترجمات QuranEnc' },
    terms: { en: 'Terms of use for QuranEnc translations', ar: 'شروط استخدام ترجمات QuranEnc' },
    license: { en: 'Licence for QuranEnc content: CC BY-NC-ND 4.0', ar: 'ترخيص محتوى QuranEnc: CC BY-NC-ND 4.0' },
    usage: { en: 'Usage guidance: showing the translations faithfully', ar: 'إرشادات الاستخدام: عرض الترجمات بأمانة' },
    changelog: { en: 'Changelog of the QuranEnc API docs', ar: 'سجل تغييرات توثيق واجهة QuranEnc' },
  } as Record<string, { en: string; ar: string }>,
  publisher: {
    name: { en: 'The Association for Multi-lingual Islamic Content', ar: 'جمعية خدمة المحتوى الإسلامي باللغات' },
    url: 'https://islamiccontent.sa',
    sameAs: ['https://dev.islamiccontent.org', 'https://quranenc.com', 'https://hadeethenc.com'],
  },
  repository: 'https://github.com/Islamiccontent/Quran-Enc-Docs',
};
