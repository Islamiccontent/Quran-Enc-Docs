// Writes the two OpenAPI files the site publishes, from QuranEnc's own
// document:
//
//   public/openapi.json           the document as QuranEnc publishes it, every endpoint
//   public/openapi-readonly.json  the same without POST /translations/note,
//                                 for the OpenAPI page's request client
//
//   node scripts/public-openapi.mjs [https://quranenc.com/openapi.json]
//
// QuranEnc publishes the spec itself, so nothing of the API is written by hand
// here: `npm run build` fetches the live document first, and neither file is
// committed. Both get one field the document does not have: `externalDocs`,
// the address of these docs (src/site.mjs).
//
// The note endpoint sends a note to the translation's human reviewers, so a
// "Send" button on a docs page is the wrong place for it; the Notes page
// documents it instead.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { docsUrl } from '../src/site.mjs';

const source = process.argv[2] || 'https://quranenc.com/openapi.json';
const out = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public');

// A named User-Agent, so QuranEnc's logs can tell these builds apart.
const res = await fetch(source, { headers: { 'User-Agent': 'quranenc-api-docs/1.0' } });
if (!res.ok) throw new Error(`${source} answered ${res.status}`);
const spec = await res.json();
// The one addition: where these docs are, for the tools and the readers that
// follow `externalDocs`. If QuranEnc's document comes to name its own, it stays.
spec.externalDocs ??= { description: 'QuranEnc API documentation', url: docsUrl + '/' };

const readonly = structuredClone(spec);
readonly.paths = {};
for (const [path, methods] of Object.entries(spec.paths)) {
  const kept = Object.fromEntries(Object.entries(methods).filter(([method]) => method !== 'post'));
  if (Object.keys(kept).length) readonly.paths[path] = kept;
}
// Drop the tags and the schema that only the note endpoint used.
const used = new Set(Object.values(readonly.paths).flatMap((methods) => Object.values(methods).flatMap((op) => op.tags || [])));
if (readonly.tags) readonly.tags = readonly.tags.filter((tag) => used.has(tag.name));
delete readonly.components?.schemas?.NoteRequest;

await mkdir(out, { recursive: true });
for (const [name, document] of Object.entries({ 'openapi.json': spec, 'openapi-readonly.json': readonly })) {
  await writeFile(resolve(out, name), JSON.stringify(document, null, 2) + '\n', 'utf8');
  console.log(`${Object.keys(document.paths).length} paths -> public/${name}`);
}
