// The common tasks the home page opens with: what a developer came to do, and
// the one request that does it. Each task names an operation and the values
// of its request, so the URL shown is built the same way as everywhere else,
// and scripts/check-api.mjs calls every one of them.
//
// `href` replaces the link to the operation when another section says more.

export const TASKS = [
  {
    op: 'listTranslations',
    values: { language: 'fr' },
    title: { en: 'Find a translation', ar: 'ابحث عن ترجمة' },
    text: {
      en: 'The translations in one language. Each has the `key` the other requests take.',
      ar: 'ترجمات لغة محددة، ولكل ترجمة قيمة `key` التي تستخدمها الطلبات الأخرى.',
    },
  },
  {
    op: 'getAyaTranslation',
    values: { translation_key: 'english_saheeh', sura_number: 2, aya_number: 255 },
    title: { en: 'Fetch an aya', ar: 'استرجع آية' },
    text: {
      en: 'One aya: its translation, its Arabic text and its footnotes.',
      ar: 'آية واحدة: ترجمتها ونصها العربي وحواشيها.',
    },
  },
  {
    op: 'getSuraTranslation',
    values: { translation_key: 'english_saheeh', sura_number: 112 },
    title: { en: 'Fetch a whole sura', ar: 'استرجع سورة كاملة' },
    text: {
      en: 'Every aya of the sura in one answer.',
      ar: 'آيات السورة كلها في استجابة واحدة.',
    },
  },
  {
    op: 'listTranslations',
    values: { language: 'en' },
    title: { en: 'Download a translation', ar: 'نزّل ترجمة كاملة' },
    text: {
      en: 'Each item links to the whole translation: `database_url` (SQLite), `csv_url` and more.',
      ar: 'في كل عنصر روابط تنزيل الترجمة كاملة: `database_url` (SQLite) و`csv_url` وغيرهما.',
    },
    href: { en: '/reference/translations/#download-a-translation', ar: '/ar/reference/translations/#تنزيل-الترجمة' },
  },
  {
    op: 'audio',
    values: { translation_key: 'english_rwwad', sura: 2, aya: 255 },
    title: { en: "Play an aya's audio", ar: 'شغّل الملف الصوتي لآية' },
    text: {
      en: 'An MP3 of the translation read aloud. The sura and the aya are on three digits each.',
      ar: 'ملف MP3 لقراءة الترجمة. يُكتب رقم السورة ورقم الآية بثلاث خانات لكل منهما.',
    },
  },
  {
    op: 'getTranslationUpdate',
    values: { key: 'english_saheeh' },
    title: { en: 'Check for a new version', ar: 'تحقق من وجود إصدار جديد' },
    text: {
      en: 'Compare `version` with the copy you have before you download again.',
      ar: 'قارن `version` بالنسخة التي لديك قبل إعادة التنزيل.',
    },
  },
];
