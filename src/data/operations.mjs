// The shared source for everything the docs say about a request.
//
// One record per documented operation. From these records the site builds:
//   - the operation block on each reference page (src/components/Operation.astro):
//     URL with a copy button, parameters, the "Try it" form, code samples,
//     the example response, errors and related operations;
//   - the "All endpoints" page (src/components/AllEndpoints.astro);
//   - /llms.txt, /llms-small.txt and each page's .md copy (src/lib/markdown.mjs).
//
// Two checks keep the records honest (npm run check):
//   - scripts/check-api.mjs compares them with QuranEnc's OpenAPI document
//     and calls every example and every documented error on the live API;
//   - scripts/check-site.mjs checks what the build made of them.
//
// Texts are in English and Arabic. Links are written as the pages write them
// (`/reference/...`, `/ar/reference/...`); the base path is added on output.

export const API_BASE = 'https://quranenc.com/api/v1';
export const AUDIO_BASE = 'https://d.quranenc.com/data/audio';

// The translations that have audio: `audio_path` is not null in /translations/list.
export const AUDIO_KEYS = [
  'english_rwwad',
  'french_rashid',
  'portuguese_nasr',
  'dutch_center',
  'azeri_musayev',
  'tagalog_rwwad',
  'chinese_suliman',
  'vietnamese_rwwad',
  'persian_ih',
  'assamese_rafeeq',
  'tamil_omar_brief',
  'sinhalese_mahir',
  'somali_yacob',
];

// Numbers the pages state. Pages take them from here (`{FACTS.languages}` in
// MDX, and the summaries below), so a number changes in one place.
// scripts/check-api.mjs compares them with the live API, and
// scripts/check-site.mjs looks for a number written by hand that no longer
// matches (frontmatter and the social cards cannot read this file).
export const FACTS = {
  translations: 79,
  languages: 59,
  locales: 41,
  isoLanguages: 84,
  suraNameLanguages: 82,
  audioTranslations: AUDIO_KEYS.length,
  withXml: 78,
  withExcel: 78,
  withEpub: 40,
  withPdf: 31,
};

// The `Cache-Control` header each group of requests answers with, as measured
// on the live API. The "Limits and caching" page explains them, and
// scripts/check-api.mjs fails when the API stops sending them.
export const CACHE = {
  // Lists and versions: a browser keeps them 5 minutes, a CDN an hour.
  cdn: 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400, stale-if-error=604800',
  // Suras and ayat: never cached on the way.
  none: 'private, no-store, no-cache, must-revalidate',
  // Audio files: 30 days.
  audio: 'public, max-age=2592000',
};

const KEY = {
  en: 'A `key` from [`/translations/list`](/reference/translations/#all-translations).',
  ar: 'قيمة `key` من [`/translations/list`](/ar/reference/translations/#قائمة-الترجمات).',
};
const SURA = { en: '1 to 114.', ar: 'من 1 إلى 114.' };
// What a 404 answers with is not nothing: the two bytes `""`, shown beside
// the error like every body. This says what to make of them.
const EMPTY_404 = {
  en: 'That body is an empty JSON string (two bytes), not an object: check the status before you read it.',
  ar: 'هذه الاستجابة نص JSON فارغ (بايتان)، وليست كائنًا. تحقق من الرمز قبل قراءة الحقول.',
};

/**
 * @typedef {{ en: string, ar: string }} Text
 * @typedef {object} Param
 * @property {string} name
 * @property {'path' | 'query' | 'body'} in
 * @property {boolean} required
 * @property {Text} description
 * @property {string | number} [example]   value the "Try it" form starts with
 * @property {number} [pad]                zero-pad to this many digits (audio)
 * @property {string[]} [options]          fixed choices
 * @property {'keys' | 'languages' | 'locales' | 'sowar_locales'} [suggest]  list to offer, fetched from the API
 *
 * An operation's `example` is its main request with a trimmed real response.
 * `extras` are further real responses the pages show with <Sample>: `values`
 * is the request, `pick` the part of the answer shown (a key of the answer,
 * then the `key` of one item in that list).
 *
 * The code samples follow the "Try it" form: the request's URL in them
 * changes with the fields. Two optional lists name what else in the samples
 * belongs to the example's values:
 *   `echo`       text built from the values, such as the arguments of a call:
 *                `{name}` is the value as a literal (`"english_rwwad"`, `2`);
 *   `ofExample`  text that is true of the example's answer only (a result in
 *                a comment): left out while the form asks for something else.
 * Operation.astro stops the build when a sample no longer has that text.
 */

export const operations = [
  {
    id: 'listTranslations',
    // operationIds in QuranEnc's OpenAPI document that this record covers.
    covers: ['listTranslations', 'listTranslationsByLanguage'],
    page: 'reference/translations',
    anchor: { en: 'all-translations', ar: 'قائمة-الترجمات' },
    title: { en: 'All translations', ar: 'قائمة الترجمات' },
    summary: {
      en: 'The translations, all of them or those of one language, each with its key, version and download links.',
      ar: 'الترجمات كلها أو ترجمات لغة واحدة، ولكل ترجمة معرّفها وإصدارها وروابط تنزيلها.',
    },
    method: 'GET',
    cache: 'cdn',
    paths: ['/translations/list', '/translations/list/{language}'],
    params: [
      {
        name: 'language',
        in: 'path',
        required: false,
        suggest: 'languages',
        description: {
          en: 'ISO code (`fr`): only the translations in that language. Codes from [`/translations/languages`](/reference/translations/#languages-with-a-translation).',
          ar: 'رمز ISO (`fr`): الترجمات بهذه اللغة فقط. الرموز من [`/translations/languages`](/ar/reference/translations/#اللغات-التي-لها-ترجمة).',
        },
      },
      {
        name: 'localization',
        in: 'query',
        required: false,
        suggest: 'locales',
        description: {
          en: 'Locale of `title` and `description`. Default `en`. Codes from [`/translations/locales`](/reference/translations/#locales).',
          ar: 'لغة `title` و`description`. القيمة الافتراضية `en`. الرموز من [`/translations/locales`](/ar/reference/translations/#لغات-العناوين).',
        },
      },
    ],
    example: {
      values: { language: 'fr' },
      response: `{
  "translations": [
    {
      "key": "french_rashid",
      "direction": "ltr",
      "language_iso_code": "fr",
      "version": "1.0.6",
      "title": "French Translation - Rachid Maach",
      "...": "..."
    },
    {
      "key": "french_montada",
      "direction": "ltr",
      "language_iso_code": "fr",
      "version": "1.0.0",
      "title": "French translation - Noor International Center",
      "...": "..."
    }
  ]
}`,
    },
    extras: {
      item: {
        values: { language: 'en' },
        pick: ['translations', 'english_saheeh'],
        response: `{
  "key": "english_saheeh",
  "direction": "ltr",
  "language_iso_code": "en",
  "version": "1.1.2",
  "last_update": 1750772247,
  "title": "English Translation - Noor International Center",
  "description": "Issued by Noor International Center.",
  "file": "english_saheeh",
  "database_url": "https://quranenc.com/downloads/sqlite/english_saheeh.zip",
  "database_uncompressed_url": "https://quranenc.com/downloads/sqlite/english_saheeh.sqlite",
  "pdf_url": null,
  "pdf_size": null,
  "pdf_cover": null,
  "pdf_pure_url": null,
  "pdf_pure_size": null,
  "pdf_pure_cover": null,
  "pdf_mobile_url": null,
  "pdf_mobile_size": null,
  "pdf_mobile_cover": null,
  "epub_url": null,
  "epub_size": null,
  "csv_url": "https://quranenc.com/downloads/csv/english_saheeh_v1.1.2-csv.1.csv",
  "csv_size": 1146154,
  "xml_url": null,
  "xml_size": null,
  "excel_url": null,
  "excel_size": null,
  "audio_path": null
}`,
      },
    },
    use: {
      js: 'console.log(data.translations.map((t) => t.key));',
      python: 'print([t["key"] for t in data["translations"]])',
    },
    returns: '`{"translations":[{key, direction, language_iso_code, version, last_update, title, description, database_url, csv_url, audio_path, ...}]}`',
    errors: [
      {
        status: 200,
        body: '{"translations":[]}',
        try: { language: 'zz' },
        when: {
          en: 'A language with no translation. Not an error: the list is empty. Codes are lowercase (`fr`, not `FR`).',
          ar: 'لغة ليس لها ترجمة. ليست خطأ: تأتي القائمة فارغة. تُكتب الرموز بأحرف صغيرة (`fr` لا `FR`).',
        },
        handle: {
          en: 'Take the code from `/translations/languages`.',
          ar: 'خذ الرمز من `/translations/languages`.',
        },
      },
      {
        status: 200,
        try: { language: 'fr', localization: 'zz' },
        sameAs: { language: 'fr' },
        when: {
          en: 'An unknown `localization`. It is ignored: titles come back in English.',
          ar: 'قيمة `localization` غير معروفة. تتجاهلها الواجهة، وتأتي العناوين بالإنجليزية.',
        },
        handle: {
          en: 'Take the locale from `/translations/locales`.',
          ar: 'خذ القيمة من `/translations/locales`.',
        },
      },
    ],
    related: ['listTranslationLanguages', 'listLocales', 'getTranslationUpdate', 'getSuraTranslation'],
  },
  {
    id: 'listTranslationLanguages',
    covers: ['listTranslationLanguages'],
    page: 'reference/translations',
    anchor: { en: 'languages-with-a-translation', ar: 'اللغات-التي-لها-ترجمة' },
    title: { en: 'Languages with a translation', ar: 'اللغات التي لها ترجمة' },
    summary: {
      en: `The ISO codes of the ${FACTS.languages} languages that have at least one translation.`,
      ar: `رموز ISO للغات التي لها ترجمة واحدة على الأقل، وعددها ${FACTS.languages} لغة.`,
    },
    method: 'GET',
    cache: 'cdn',
    paths: ['/translations/languages'],
    params: [],
    example: {
      values: {},
      response: `{ "languages": ["en", "fr", "es", "ca", "pt", "de", "ro", "nl", "sv", "tr", "..."] }`,
    },
    use: { js: 'console.log(data.languages);', python: 'print(data["languages"])' },
    returns: '`{"languages":["en","fr",...]}`',
    errors: [],
    related: ['listTranslations', 'listIsoCodes'],
  },
  {
    id: 'listIsoCodes',
    covers: ['listIsoCodes'],
    page: 'reference/translations',
    anchor: { en: 'iso-codes', ar: 'رموز-iso' },
    title: { en: 'ISO codes', ar: 'رموز ISO' },
    summary: {
      en: `The language names QuranEnc uses, mapped to ISO codes and back, for ${FACTS.isoLanguages} languages.`,
      ar: `أسماء اللغات المستخدمة في QuranEnc، وما يقابلها من رموز ISO في الاتجاهين، لـ${FACTS.isoLanguages} لغة.`,
    },
    method: 'GET',
    cache: 'cdn',
    paths: ['/translations/isocodes'],
    params: [],
    example: {
      values: {},
      response: `{
  "languages_isocodes": { "arabic": "ar", "english": "en", "french": "fr", "indonesian": "id", "...": "..." },
  "isocodes_languages": { "ar": "arabic", "en": "english", "fr": "french", "id": "indonesian", "...": "..." }
}`,
    },
    use: {
      js: 'console.log(data.languages_isocodes.french); // "fr"',
      python: 'print(data["languages_isocodes"]["french"])  # fr',
    },
    returns: '`{"languages_isocodes":{"english":"en",...},"isocodes_languages":{"en":"english",...}}`',
    errors: [],
    related: ['listTranslationLanguages', 'listSuraNameLocales'],
  },
  {
    id: 'listLocales',
    covers: ['listLocales'],
    page: 'reference/translations',
    anchor: { en: 'locales', ar: 'لغات-العناوين' },
    title: { en: 'Locales', ar: 'لغات العناوين' },
    summary: {
      en: `The ${FACTS.locales} locales the \`localization\` parameter accepts.`,
      ar: `اللغات التي يقبلها المعامل \`localization\`، وعددها ${FACTS.locales} لغة.`,
    },
    method: 'GET',
    cache: 'cdn',
    paths: ['/translations/locales'],
    params: [],
    example: {
      values: {},
      response: `{ "locales": ["ar", "en", "fr", "id", "bs", "es", "ru", "tr", "de", "fa", "..."] }`,
    },
    use: { js: 'console.log(data.locales);', python: 'print(data["locales"])' },
    returns: '`{"locales":["ar","en",...]}`',
    errors: [],
    related: ['listTranslations'],
  },
  {
    id: 'getTranslationUpdate',
    covers: ['getTranslationUpdate'],
    page: 'reference/translations',
    anchor: { en: 'one-translations-version', ar: 'إصدار-ترجمة-واحدة' },
    title: { en: "One translation's version", ar: 'إصدار ترجمة واحدة' },
    summary: {
      en: 'The current version of one translation, with its database links.',
      ar: 'الإصدار الحالي لترجمة واحدة، مع روابط قاعدة بياناتها.',
    },
    method: 'GET',
    cache: 'cdn',
    paths: ['/translations/updates'],
    // How the docs show the path: the required query parameter is part of it.
    display: '/translations/updates?key={translation_key}',
    params: [
      {
        name: 'key',
        in: 'query',
        required: true,
        example: 'english_saheeh',
        suggest: 'keys',
        description: { en: 'The translation key.', ar: 'معرّف الترجمة.' },
      },
    ],
    example: {
      values: { key: 'english_saheeh' },
      response: `{
  "key": "english_saheeh",
  "direction": "ltr",
  "version": "1.1.2",
  "last_update": 1750772247,
  "database_url": "https://quranenc.com/downloads/sqlite/english_saheeh.zip",
  "database_uncompressed_url": "https://quranenc.com/downloads/sqlite/english_saheeh.sqlite"
}`,
    },
    use: {
      js: 'console.log(data.version, data.last_update);',
      python: 'print(data["version"], data["last_update"])',
    },
    returns: '`{key, direction, version, last_update, database_url, database_uncompressed_url}`',
    errors: [
      {
        status: 400,
        body: '{"error":"Invalid translation id"}',
        try: { key: 'no_such_key' },
        when: { en: 'An unknown or missing `key`.', ar: '`key` غير موجود، أو لم يُرسل.' },
        handle: { en: 'Take the key from `/translations/list`.', ar: 'خذ المعرّف من `/translations/list`.' },
      },
    ],
    related: ['listTranslationVersions', 'listTranslations'],
  },
  {
    id: 'listTranslationVersions',
    covers: ['listTranslationVersions'],
    page: 'reference/translations',
    anchor: { en: 'versions-since-a-date', ar: 'الإصدارات-منذ-تاريخ-محدد' },
    title: { en: 'Versions since a date', ar: 'الإصدارات منذ تاريخ محدد' },
    summary: {
      en: 'The translations updated after a date, each with its current version.',
      ar: 'الترجمات التي حُدّثت بعد تاريخ محدد، مع الإصدار الحالي لكل منها.',
    },
    method: 'GET',
    cache: 'cdn',
    paths: ['/translations/versions/{from}'],
    params: [
      {
        name: 'from',
        in: 'path',
        required: true,
        example: 1790000000,
        description: {
          en: 'A Unix timestamp in seconds. `0` for every translation.',
          ar: 'وقت بتوقيت Unix بالثواني. استخدم `0` لكل الترجمات.',
        },
      },
    ],
    example: {
      values: { from: 1790000000 },
      response: `[
  { "key": "english_rwwad", "version": "1.0.22", "last_update": 1796818402 },
  { "key": "english_hilali_khan", "version": "1.1.3", "last_update": 1793779302 },
  "..."
]`,
    },
    use: {
      js: 'for (const t of data) console.log(t.key, t.version);',
      python: 'for t in data:\n    print(t["key"], t["version"])',
    },
    returns: 'a bare array, `[{key, version, last_update}]`',
    errors: [
      {
        status: 200,
        body: '[]',
        try: { from: 9999999999 },
        when: {
          en: 'No translation changed after `from`. Not an error: the array is empty.',
          ar: 'لم تُحدَّث أي ترجمة بعد `from`. ليست خطأ: تأتي المصفوفة فارغة.',
        },
        handle: { en: 'Nothing to download.', ar: 'لا شيء يحتاج إلى تنزيل.' },
      },
      {
        status: 200,
        try: { from: 'abc' },
        sameAs: { from: 0 },
        when: {
          en: 'A `from` that is not a number. It is read as `0`: every translation comes back.',
          ar: 'قيمة `from` ليست رقمًا. تقرؤها الواجهة `0`، فتأتي كل الترجمات.',
        },
        handle: { en: 'Send whole seconds, not milliseconds or a date string.', ar: 'أرسل الوقت بالثواني، لا بالمللي ثانية ولا تاريخًا نصيًّا.' },
      },
    ],
    related: ['getTranslationUpdate', 'listTranslations'],
  },
  {
    id: 'getSuraTranslation',
    covers: ['getSuraTranslation'],
    page: 'reference/ayat',
    anchor: { en: 'a-whole-sura', ar: 'سورة-كاملة' },
    title: { en: 'A whole sura', ar: 'سورة كاملة' },
    summary: {
      en: 'Every aya of a sura in one translation, with the Arabic text and the footnotes.',
      ar: 'آيات سورة كاملة بترجمة محددة، مع النص العربي والحواشي.',
    },
    method: 'GET',
    cache: 'none',
    paths: ['/translation/sura/{translation_key}/{sura_number}'],
    params: [
      { name: 'translation_key', in: 'path', required: true, example: 'english_saheeh', suggest: 'keys', description: KEY },
      { name: 'sura_number', in: 'path', required: true, example: 112, description: SURA },
    ],
    example: {
      values: { translation_key: 'english_saheeh', sura_number: 112 },
      response: `{
  "result": [
    {
      "id": "6222",
      "sura": "112",
      "aya": "1",
      "arabic_text": "قُلۡ هُوَ ٱللَّهُ أَحَدٌ",
      "translation": "Say, \\"He is Allāh, [who is] One,[2011]",
      "footnotes": "[2011] Alone, without another, indivisible with absolute and permanent unity and distinct from all else. The one and only true deity, unique in His essence, attributes and deeds."
    },
    {
      "id": "6223",
      "sura": "112",
      "aya": "2",
      "arabic_text": "ٱللَّهُ ٱلصَّمَدُ",
      "translation": "Allāh, the Eternal Refuge.[2012]",
      "footnotes": "[2012] He who is absolute, perfect, complete, essential, self-sufficient and sufficient to meet the needs of all creation; the one eternally and constantly required and sought, depended upon by all existence and to whom all matters will ultimately return."
    },
    {
      "id": "6224",
      "sura": "112",
      "aya": "3",
      "arabic_text": "لَمۡ يَلِدۡ وَلَمۡ يُولَدۡ",
      "translation": "He neither begets nor is born,",
      "footnotes": ""
    },
    {
      "id": "6225",
      "sura": "112",
      "aya": "4",
      "arabic_text": "وَلَمۡ يَكُن لَّهُۥ كُفُوًا أَحَدُۢ",
      "translation": "Nor is there to Him any equivalent.\\"",
      "footnotes": ""
    }
  ]
}`,
    },
    use: {
      js: 'for (const aya of data.result) console.log(aya.aya, aya.translation);',
      python: 'for aya in data["result"]:\n    print(aya["aya"], aya["translation"])',
    },
    returns: '`{"result":[Aya, ...]}`, the ayat in order',
    errors: [
      {
        status: 404,
        body: '""',
        try: { translation_key: 'english_saheeh', sura_number: 115 },
        when: {
          en: 'An unknown translation key, or a sura outside 1 to 114.',
          ar: 'معرّف ترجمة غير موجود، أو رقم سورة خارج النطاق من 1 إلى 114.',
        },
        handle: {
          en: 'Take the key from `/translations/list`, and keep the sura between 1 and 114. ' + EMPTY_404.en,
          ar: 'خذ المعرّف من `/translations/list`، واجعل رقم السورة بين 1 و114. ' + EMPTY_404.ar,
        },
      },
    ],
    related: ['getAyaTranslation', 'getSuraNames', 'audio'],
  },
  {
    id: 'getAyaTranslation',
    covers: ['getAyaTranslation'],
    page: 'reference/ayat',
    anchor: { en: 'a-single-aya', ar: 'آية-واحدة' },
    title: { en: 'A single aya', ar: 'آية واحدة' },
    summary: {
      en: 'One aya in one translation, with the Arabic text and the footnotes.',
      ar: 'آية واحدة بترجمة محددة، مع نصها العربي وحواشيها.',
    },
    method: 'GET',
    cache: 'none',
    paths: ['/translation/aya/{translation_key}/{sura_number}/{aya_number}'],
    params: [
      { name: 'translation_key', in: 'path', required: true, example: 'english_saheeh', suggest: 'keys', description: KEY },
      { name: 'sura_number', in: 'path', required: true, example: 1, description: SURA },
      {
        name: 'aya_number',
        in: 'path',
        required: true,
        example: 1,
        description: { en: 'From 1 to the number of ayat in the sura.', ar: 'من 1 إلى عدد آيات السورة.' },
      },
      {
        name: 'without_footnotes_symbols',
        in: 'query',
        required: false,
        options: ['', '1'],
        description: {
          en: '`1`: remove footnote markers such as `[1]` from `translation`. `footnotes` is unchanged.',
          ar: '`1`: احذف علامات الحواشي مثل `[1]` من `translation`. لا يتغير `footnotes`.',
        },
      },
    ],
    example: {
      values: { translation_key: 'english_saheeh', sura_number: 1, aya_number: 1 },
      response: `{
  "result": {
    "id": "1",
    "sura": "1",
    "aya": "1",
    "arabic_text": "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ",
    "translation": "In the name of Allāh,[2] the Entirely Merciful, the Especially Merciful.[3]",
    "footnotes": "[2] Allāh is a proper name belonging only to the one Almighty God, Creator and Sustainer of the heavens and the earth and all that is within them, the Eternal and Absolute, to whom alone all worship is due.\\n[3] Ar-Raḥmān and ar-Raḥeem are two names of Allāh derived from the word \\"raḥmah\\" (mercy) . ..."
  }
}`,
    },
    extras: {
      clean: {
        values: { translation_key: 'english_saheeh', sura_number: 1, aya_number: 1, without_footnotes_symbols: '1' },
        response: `{
  "result": {
    "id": "1",
    "sura": "1",
    "aya": "1",
    "arabic_text": "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ",
    "translation": "In the name of Allāh, the Entirely Merciful, the Especially Merciful.",
    "footnotes": "[2] Allāh is a proper name ...\\n[3] Ar-Raḥmān and ar-Raḥeem are two names of Allāh ..."
  }
}`,
      },
    },
    use: {
      js: 'console.log(data.result.translation);',
      python: 'print(data["result"]["translation"])',
    },
    returns: '`{"result":Aya}`, a single object',
    errors: [
      {
        status: 404,
        body: '""',
        try: { translation_key: 'english_saheeh', sura_number: 1, aya_number: 8 },
        when: {
          en: 'An unknown translation key, a sura outside 1 to 114, or an aya past the end of the sura (`/1/8`: Al-Fatihah has 7).',
          ar: 'معرّف ترجمة غير موجود، أو رقم سورة خارج النطاق من 1 إلى 114، أو رقم آية بعد آخر آية في السورة (`/1/8`، والفاتحة سبع آيات).',
        },
        handle: {
          en: 'Check the key and the sura, and compare the aya with the length of the sura (the sura endpoint returns all its ayat). ' + EMPTY_404.en,
          ar: 'تحقق من المعرّف ورقم السورة، وقارن رقم الآية بعدد آيات السورة (يُرجع مسار السورة آياتها كلها). ' + EMPTY_404.ar,
        },
      },
    ],
    related: ['getSuraTranslation', 'audio', 'submitNote'],
  },
  {
    id: 'listSuraNameLocales',
    covers: ['listSuraNameLocales'],
    page: 'reference/sura-names',
    anchor: { en: 'languages-with-sura-names', ar: 'اللغات-المتاحة-لأسماء-السور' },
    title: { en: 'Languages with sura names', ar: 'اللغات المتاحة لأسماء السور' },
    summary: {
      en: `The ISO codes of the ${FACTS.suraNameLanguages} languages that have sura names.`,
      ar: `رموز ISO للغات المتاحة لها أسماء السور، وعددها ${FACTS.suraNameLanguages} لغة.`,
    },
    method: 'GET',
    cache: 'cdn',
    paths: ['/translations/sowar_locales'],
    params: [],
    example: {
      values: {},
      response: `{ "locales": ["aa", "sq", "am", "nqo", "ar", "ak", "as", "az", "be", "bn", "..."] }`,
    },
    use: { js: 'console.log(data.locales);', python: 'print(data["locales"])' },
    returns: '`{"locales":["aa","sq",...]}`',
    errors: [],
    related: ['getSuraNames'],
  },
  {
    id: 'getSuraNames',
    covers: ['getSuraNames'],
    page: 'reference/sura-names',
    anchor: { en: 'the-names-in-one-language', ar: 'أسماء-السور-بلغة-محددة' },
    title: { en: 'The names in one language', ar: 'أسماء السور بلغة محددة' },
    summary: {
      en: 'The names of the 114 suras in one language.',
      ar: 'أسماء السور (114 سورة) بلغة محددة.',
    },
    method: 'GET',
    cache: 'cdn',
    paths: ['/translations/sowar_names'],
    display: '/translations/sowar_names?iso_code={language}',
    params: [
      {
        name: 'iso_code',
        in: 'query',
        required: false,
        example: 'fr',
        suggest: 'sowar_locales',
        description: {
          en: 'A code from [`/translations/sowar_locales`](/reference/sura-names/#languages-with-sura-names). Default `en`.',
          ar: 'رمز من [`/translations/sowar_locales`](/ar/reference/sura-names/#اللغات-المتاحة-لأسماء-السور). القيمة الافتراضية `en`.',
        },
      },
    ],
    example: {
      values: { iso_code: 'fr' },
      response: `{
  "1": "Al Fâtiha",
  "2": "Al Baqarah",
  "...": "...",
  "112": "Al Ikhlâs",
  "113": "Al Falaq",
  "114": "An Nâs"
}`,
    },
    use: {
      js: 'console.log(data["112"]); // "Al Ikhlâs"',
      python: 'print(data["112"])  # Al Ikhlâs',
    },
    ofExample: [' // "Al Ikhlâs"', '  # Al Ikhlâs'],
    returns: 'an object keyed `"1"` to `"114"`, `{"1":"Al-Fātihah",...}`',
    errors: [
      {
        status: 400,
        body: '{"error":"Invalid locale"}',
        try: { iso_code: 'zz' },
        when: { en: 'A code that has no sura names.', ar: 'رمز لغة ليس لها أسماء سور.' },
        handle: {
          en: 'Take the code from `/translations/sowar_locales`, or leave it out for English.',
          ar: 'خذ الرمز من `/translations/sowar_locales`، أو احذف المعامل لتأتي الأسماء بالإنجليزية.',
        },
      },
    ],
    related: ['listSuraNameLocales', 'getSuraTranslation'],
  },
  {
    id: 'audio',
    // Static files on another host: not in QuranEnc's OpenAPI document.
    covers: [],
    kind: 'audio',
    page: 'reference/audio',
    anchor: { en: '', ar: '' },
    title: { en: 'The audio of an aya', ar: 'الملف الصوتي للآية' },
    summary: {
      en: 'An MP3 of the translation of one aya, read aloud. A static file, not JSON.',
      ar: 'ملف MP3 لقراءة ترجمة آية واحدة. ملف ثابت، وليس استجابة JSON.',
    },
    method: 'GET',
    cache: 'audio',
    paths: ['/{translation_key}/{sura}{aya}.mp3'],
    params: [
      {
        name: 'translation_key',
        in: 'path',
        required: true,
        example: 'english_rwwad',
        options: AUDIO_KEYS,
        description: {
          en: 'One of the [translations with audio](/reference/audio/#translations-with-audio).',
          ar: 'معرّف إحدى [الترجمات التي لها ملفات صوتية](/ar/reference/audio/#الترجمات-التي-لها-ملفات-صوتية).',
        },
      },
      {
        name: 'sura',
        in: 'path',
        required: true,
        example: 2,
        pad: 3,
        description: { en: 'The sura number on three digits: `001` to `114`.', ar: 'رقم السورة بثلاث خانات: من `001` إلى `114`.' },
      },
      {
        name: 'aya',
        in: 'path',
        required: true,
        example: 255,
        pad: 3,
        description: { en: 'The aya number on three digits: `001`, `255`.', ar: 'رقم الآية بثلاث خانات: `001`، `255`.' },
      },
    ],
    example: {
      values: { translation_key: 'english_rwwad', sura: 2, aya: 255 },
      responseLang: 'http',
      response: `HTTP/1.1 200 OK
Content-Type: audio/mpeg
Accept-Ranges: bytes
Cache-Control: public, max-age=2592000`,
    },
    echo: ['({translation_key}, {sura}, {aya})'],
    samples: [
      {
        label: 'JavaScript',
        lang: 'js',
        code: `function audioUrl(translationKey, sura, aya) {
  const s = String(sura).padStart(3, "0");
  const a = String(aya).padStart(3, "0");
  return \`https://d.quranenc.com/data/audio/\${translationKey}/\${s}\${a}.mp3\`;
}

audioUrl("english_rwwad", 2, 255);
// "https://d.quranenc.com/data/audio/english_rwwad/002255.mp3"`,
      },
      {
        label: 'HTML',
        lang: 'html',
        code: `<audio controls src="https://d.quranenc.com/data/audio/english_rwwad/002255.mp3"></audio>`,
      },
      {
        label: 'Python',
        lang: 'python',
        code: `def audio_url(translation_key, sura, aya):
    return f"https://d.quranenc.com/data/audio/{translation_key}/{sura:03d}{aya:03d}.mp3"

audio_url("english_rwwad", 2, 255)
# "https://d.quranenc.com/data/audio/english_rwwad/002255.mp3"`,
      },
      {
        label: 'curl',
        lang: 'bash',
        code: `curl -sI "https://d.quranenc.com/data/audio/english_rwwad/002255.mp3"`,
      },
    ],
    returns: 'an MP3 file (`audio/mpeg`)',
    errors: [
      {
        status: 301,
        try: { translation_key: 'english_saheeh', sura: 2, aya: 255 },
        when: {
          en: 'No such file: a translation without audio, or an aya out of range. The server redirects to an HTML error page on islamhouse.com, which answers `404`.',
          ar: 'الملف غير موجود: ترجمة ليس لها تسجيل، أو آية خارج النطاق. يحوّلك الخادم إلى صفحة خطأ HTML على islamhouse.com، وهي التي تُرجع `404`.',
        },
        handle: {
          en: 'Check `Content-Type` (`audio/mpeg` when the file exists), not only the status. In a browser, listen for the `error` event of `<audio>`.',
          ar: 'اعتمد على `Content-Type` (يكون `audio/mpeg` عند وجود الملف)، لا على الرمز وحده. وفي المتصفح، تابع الحدث `error` لعنصر `<audio>`.',
        },
      },
    ],
    related: ['listTranslations', 'getAyaTranslation'],
  },
  {
    id: 'submitNote',
    covers: ['submitNote'],
    // A note reaches human reviewers: no "Try it" form, and the checks never call it.
    write: true,
    page: 'reference/notes',
    anchor: { en: '', ar: '' },
    title: { en: 'Send a note', ar: 'إرسال ملاحظة' },
    summary: {
      en: "Send a reader's note on the translation of one aya, a correction or a suggestion, to the people who review that translation. Send one only when a reader wrote it and asked to send it.",
      ar: 'أرسل ملاحظة القارئ على ترجمة آية، تصحيحًا أو اقتراحًا، إلى مراجعي الترجمة. لا ترسلها إلا إذا كتبها القارئ وطلب إرسالها.',
    },
    method: 'POST',
    paths: ['/translations/note'],
    params: [
      { name: 'translation_key', in: 'body', required: true, description: { en: 'The translation the note is about.', ar: 'الترجمة التي تخصها الملاحظة.' } },
      { name: 'sura', in: 'body', required: true, description: SURA },
      { name: 'aya', in: 'body', required: true, description: { en: 'The aya number in the sura.', ar: 'رقم الآية في السورة.' } },
      { name: 'note', in: 'body', required: true, description: { en: "The reader's note.", ar: 'نص ملاحظة القارئ.' } },
      {
        name: 'version',
        in: 'body',
        required: false,
        description: {
          en: 'The version of the translation the reader saw (`version` from the list). Helps reviewers when the text has changed since.',
          ar: 'إصدار الترجمة الذي رآه القارئ (`version` من القائمة). يفيد المراجعين إذا تغيّر النص بعد ذلك.',
        },
      },
      { name: 'suggested_translation', in: 'body', required: false, description: { en: "The reader's proposed wording.", ar: 'الصياغة التي يقترحها القارئ.' } },
      { name: 'name', in: 'body', required: false, description: { en: "The reader's name.", ar: 'اسم القارئ.' } },
      { name: 'email', in: 'body', required: false, description: { en: "The reader's email, if they want an answer.", ar: 'بريد القارئ، إذا أراد ردًا.' } },
      { name: 'source', in: 'body', required: false, description: { en: "Your app's name or domain.", ar: 'اسم تطبيقك أو نطاقه.' } },
    ],
    example: {
      values: {},
      response: `{ "status": 1 }`,
    },
    samples: [
      {
        label: 'curl',
        lang: 'bash',
        code: `curl -X POST "https://quranenc.com/api/v1/translations/note" \\
  -H "Content-Type: application/json" \\
  -d '{"translation_key":"english_saheeh","sura":1,"aya":7,"version":"1.1.2","note":"...","source":"MyQuranApp"}'`,
      },
      {
        label: 'JavaScript',
        lang: 'js',
        code: `const res = await fetch("https://quranenc.com/api/v1/translations/note", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    translation_key: "english_saheeh",
    sura: 1,
    aya: 7,
    version: "1.1.2",
    note: readerNote, // what the reader wrote
    source: "MyQuranApp",
  }),
});
const { status } = await res.json(); // 1 when the note was saved`,
      },
      {
        label: 'Python',
        lang: 'python',
        code: `import requests

r = requests.post(
    "https://quranenc.com/api/v1/translations/note",
    json={
        "translation_key": "english_saheeh",
        "sura": 1,
        "aya": 7,
        "version": "1.1.2",
        "note": reader_note,  # what the reader wrote
        "source": "MyQuranApp",
    },
)
print(r.status_code, r.json())  # 201 {'status': 1}`,
      },
    ],
    returns: '`201 {"status":1}`',
    errors: [
      {
        status: 201,
        body: '{"status":1}',
        when: { en: 'The note was saved.', ar: 'حُفظت الملاحظة.' },
      },
      {
        status: 400,
        body: '{"status":0,"error":"Missing required parameters"}',
        when: { en: 'A required field is missing.', ar: 'ينقص حقل مطلوب.' },
        handle: {
          en: 'Send `translation_key`, `sura`, `aya` and `note`.',
          ar: 'أرسل `translation_key` و`sura` و`aya` و`note`.',
        },
      },
      {
        status: 500,
        body: '{"status":0,"error":"Failed to save note"}',
        when: { en: 'The note could not be saved.', ar: 'تعذّر حفظ الملاحظة.' },
        handle: { en: 'Keep the note and try again later.', ar: 'احتفظ بالملاحظة، وأعد المحاولة لاحقًا.' },
      },
    ],
    related: ['getAyaTranslation', 'listTranslations'],
  },
];

export const opById = (id) => operations.find((op) => op.id === id);

// The reference pages in reading order, for the "All endpoints" page and the llms files.
export const GROUPS = [
  { page: 'reference/translations', title: { en: 'Translations', ar: 'الترجمات' } },
  { page: 'reference/ayat', title: { en: 'Ayat', ar: 'الآيات' } },
  { page: 'reference/sura-names', title: { en: 'Sura names', ar: 'أسماء السور' } },
  { page: 'reference/audio', title: { en: 'Audio', ar: 'الملفات الصوتية' } },
  { page: 'reference/notes', title: { en: 'Notes', ar: 'الملاحظات' } },
];
