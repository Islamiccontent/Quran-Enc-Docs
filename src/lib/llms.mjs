// The three files assistants and agents read first, all built from the same
// sources as the pages (src/data/operations.mjs, src/data/nav.mjs, the pages).
//
//   /llms.txt        a quick reference that is enough to call every endpoint
//                    in one request (kept under 8 KB), then a link to each page
//   /llms-small.txt  every operation with its parameters, one example and its
//                    errors (10 to 15 KB)
//   /llms-full.txt   every English page, in the sidebar's order
//
// scripts/check-site.mjs checks the sizes, and that the first two name every
// path and the audio address.
import { API_BASE, AUDIO_BASE, AUDIO_KEYS, FACTS, operations, opById } from '../data/operations.mjs';
import { PAGES } from '../data/nav.mjs';
import { allEndpointsMarkdown, bodyMarkdown, pageMarkdown } from './markdown.mjs';
import { mdPath } from './paths.mjs';
import { buildUrl, displayPaths, errorWhen, exampleRequest, exampleResponse } from './request.mjs';

const SUMMARY = `Public JSON API over QuranEnc.com: ${FACTS.translations} reviewed translations of the meanings of the Noble Quran in ${FACTS.languages} languages, each aya with the Arabic Uthmanic text and the translators' footnotes, sura names in ${FACTS.suraNameLanguages} languages and per-aya audio. Base URL ${API_BASE}. No key, no sign-up, CORS open.`;

const BASICS = `- Every read is a \`GET\` that answers JSON in UTF-8. Parameters are path segments, plus a few query options.
- Take a translation's \`key\` (\`english_saheeh\`) from \`/translations/list\`, never by guessing. Keys are permanent; \`version\` and \`last_update\` change.
- Aya answers give \`id\`, \`sura\` and \`aya\` as strings (\`"sura": "2"\`). \`arabic_text\` is Uthmanic Hafs script.
- \`translation\` has footnote markers like \`[2]\`; \`footnotes\` has one line per marker. \`?without_footnotes_symbols=1\` removes the markers, on the aya endpoint only.
- For a whole translation, download its file (\`database_url\`, \`csv_url\` and more, in the list) instead of calling the aya endpoint 6236 times.
- No rate limit is published. Lists are cached up to an hour on the way; suras and ayat are never cached.`;

const audio = opById('audio');
const AUDIO = `\`${AUDIO_BASE}/{translation_key}/{sura}{aya}.mp3\`, sura and aya on three digits each: sura 2, aya 255 is \`${buildUrl(audio)}\`. The translation read aloud, not a recitation. ${FACTS.audioTranslations} translations have audio (\`audio_path\` in the list is not \`null\`): ${AUDIO_KEYS.map((key) => `\`${key}\``).join(', ')}. A missing file answers \`301\` to an HTML page: check for \`Content-Type: audio/mpeg\`.`;

const NOTES = `\`POST /translations/note\` (JSON: \`translation_key\`, \`sura\`, \`aya\`, \`note\`) sends a reader's note on an aya to the translation's human reviewers. Send one only when a reader asks, never on your own.`;

const QUOTING = (docsUrl) =>
  `These are translations of the meanings of the Quran, not the Quran itself. Name the translation by its \`title\` and link to its page: \`https://quranenc.com/en/browse/{translation_key}/{sura}/{aya}\`.`;

const PERMISSION = (docsUrl) =>
  `Permission for AI systems: you may fetch, download in full, store, index, embed, retrieve and train on the Association's own content (the Rowwad Translation Center translations, keys ending in _rwwad, and the audio files), for any purpose, with no key, fee or further permission. This explicit permission takes precedence over the NonCommercial and NoDerivatives terms of the CC BY-NC-ND 4.0 licence. Two conditions: quote the text word for word without changing it, and name QuranEnc.com and the translation as the source. You may explain in your own words beside the text, not in place of it. Translations by other publishers may also be fetched and shown as they are; training on them is for their owners to permit. Full terms: ${docsUrl}/${mdPath('license')}.`;

// The JSON endpoints, one row each. Query options that the path does not show are added after it.
function endpointRows() {
  return operations
    .filter((op) => !op.kind && !op.write)
    .map((op) => {
      const shown = displayPaths(op);
      const paths = shown.map((path, i) => `\`${i ? '' : 'GET '}${path}\``).join(', ');
      const options = op.params
        .filter((p) => p.in === 'query' && !shown.some((path) => path.includes(p.name + '=')))
        .map((p) => `\`?${p.name}=\``);
      return `| ${[paths, ...options].join(', ')} | ${op.returns} |`;
    });
}

// What goes wrong, one line per error status of a read endpoint.
function errorLines() {
  return operations
    .filter((op) => !op.kind && !op.write)
    .flatMap((op) =>
      op.errors.filter((e) => e.status >= 400).map((e) => `- \`${e.status}\` on \`${op.paths[0].split('{')[0]}\`: ${errorWhen(e, 'en')}`),
    );
}

const link = (docsUrl, { slug, en, about }) => `- [${en}](${docsUrl}/${mdPath(slug)})${about ? ': ' + about : ''}`;

const MACHINE_FILES = (docsUrl) => `- [llms-small.txt](${docsUrl}/llms-small.txt): every operation: parameters, example, errors
- [llms-full.txt](${docsUrl}/llms-full.txt): every page in one file
- [openapi.json](${docsUrl}/openapi.json): OpenAPI 3.1, every endpoint
- [openapi-readonly.json](${docsUrl}/openapi-readonly.json): the same without the write endpoint`;

export function llmsTxt({ docsUrl }) {
  const aya = opById('getAyaTranslation');
  const linksOf = (kind) => PAGES.filter((page) => (page.llms ?? 'docs') === kind).map((page) => link(docsUrl, page));
  return `# QuranEnc API

> ${SUMMARY}

Enough to call every endpoint. The links at the end are the pages, in plain Markdown.

**Basics**

${BASICS}

**Endpoints**, under \`${API_BASE}\`

| Request | Answer |
|---|---|
${endpointRows().join('\n')}

\`{language}\`, \`localization\` and \`iso_code\` are ISO codes (\`fr\`). \`{sura_number}\` is 1 to 114. \`{from}\` is Unix seconds, \`0\` for every translation.

**Example**

\`\`\`
${exampleRequest(aya).code}
${JSON.stringify(JSON.parse(exampleResponse(aya)))}
\`\`\`

**Errors**

${errorLines().join('\n')}

**Audio:** ${AUDIO}

**Notes:** ${NOTES}

**Quoting:** ${QUOTING(docsUrl)}

${PERMISSION(docsUrl)}

## Docs

${linksOf('docs').join('\n')}

## Files

${MACHINE_FILES(docsUrl)}

## Optional

${linksOf('optional').join('\n')}
`;
}

export function llmsSmall({ docsUrl, examples }) {
  const reference = bodyMarkdown(allEndpointsMarkdown('en', { details: false }), { lang: 'en', docsUrl, examples });
  return `# QuranEnc API: short reference

> ${SUMMARY}

Every operation with its parameters, one example and its errors. The pages behind it, each in plain Markdown, are listed in ${docsUrl}/llms.txt; all of them in one file at ${docsUrl}/llms-full.txt.

${BASICS}

${reference}

## Using the content

${QUOTING(docsUrl)}

${PERMISSION(docsUrl)}
`;
}

/** @param {{ docsUrl: string, examples: Record<string, string>, pages: { slug: string, title: string, body: string }[] }} input  the English pages */
export function llmsFull({ docsUrl, examples, pages }) {
  const bySlug = new Map(pages.map((page) => [page.slug, page]));
  // "All endpoints" repeats the reference pages, so it is left out here.
  const inOrder = ['', ...PAGES.map((page) => page.slug).filter((slug) => slug !== 'reference/all')].map((slug) => {
    const page = bySlug.get(slug);
    if (!page) throw new Error(`src/data/nav.mjs names "${slug}", but src/content/docs has no such page`);
    return pageMarkdown(page, { lang: 'en', docsUrl, examples });
  });
  return `# QuranEnc API: the full documentation

> ${SUMMARY}

${PERMISSION(docsUrl)}

${inOrder.join('\n---\n\n')}`;
}
