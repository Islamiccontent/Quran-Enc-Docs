// Compares what the docs say with QuranEnc's own OpenAPI document and with
// the live API:
//
//   node scripts/check-api.mjs      (or: npm run check:api)
//
// - every operation of the OpenAPI document is documented, with the same
//   path, parameters and status codes (src/data/operations.mjs);
// - every example response is what the API answers today, field for field;
// - every documented error and edge case still behaves as written;
// - the counts the pages state (FACTS), the translations with audio and the
//   Cache-Control headers (CACHE) are the live ones;
// - every request of the home page's tasks works;
// - every QuranEnc address in the pages and the recipes answers, and a JSON
//   block that follows a curl line is what that request returns.
//
// It only reads: the note endpoint is never called, and files are asked for
// with HEAD, never downloaded. Exits 1 when the docs and the API disagree.
// "note" lines are examples that fell behind (a newer version of a
// translation): worth refreshing, not wrong.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const load = (file) => import(pathToFileURL(join(root, file)).href);

const { API_BASE, AUDIO_BASE, AUDIO_KEYS, CACHE, FACTS, operations } = await load('src/data/operations.mjs');
const { TASKS } = await load('src/data/tasks.mjs');
const { buildUrl } = await load('src/lib/request.mjs');

const OPENAPI = 'https://quranenc.com/openapi.json';
// A named User-Agent, so QuranEnc's logs can tell these checks apart.
const HEADERS = { 'User-Agent': 'quranenc-api-docs/1.0 (docs check)' };

// --- Reporting -------------------------------------------------------------

const failures = [];
const notes = [];
const sections = [];
let section = '';
function start(name) {
  section = name;
  sections.push({ name, failed: 0, checked: 0 });
}
const current = () => sections[sections.length - 1];
function fail(message) {
  current().failed++;
  failures.push(`${section}: ${message}`);
}
function check(ok, message) {
  current().checked++;
  if (!ok) fail(message);
  return ok;
}
const note = (message) => notes.push(`${section}: ${message}`);

// --- The network -----------------------------------------------------------

// A few requests at a time, each address asked once.
const waiting = [];
let running = 0;
function limited(task) {
  return new Promise((done, failed) => {
    const run = () => {
      running++;
      task()
        .then(done, failed)
        .finally(() => {
          running--;
          waiting.shift()?.();
        });
    };
    if (running < 6) run();
    else waiting.push(run);
  });
}
const asked = new Map();
/** One answer: `{ status, type, cache, location, text }`. Never throws; a network failure is status 0. */
function ask(url, { method = 'GET', redirect = 'follow' } = {}) {
  const id = `${method} ${redirect} ${url}`;
  if (!asked.has(id)) {
    asked.set(
      id,
      limited(async () => {
        try {
          const res = await fetch(url, { method, redirect, headers: HEADERS, signal: AbortSignal.timeout(45000) });
          return {
            status: res.status,
            type: res.headers.get('content-type') ?? '',
            cache: res.headers.get('cache-control') ?? '',
            location: res.headers.get('location') ?? '',
            text: method === 'HEAD' ? '' : await res.text(),
          };
        } catch (error) {
          return { status: 0, type: '', cache: '', location: '', text: '', error: error.message };
        }
      }),
    );
  }
  return asked.get(id);
}
const parse = (text) => {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
};
// Files are never downloaded: their address is asked for with HEAD.
const isFileUrl = (url) => /\.(zip|sqlite|csv|xml|xlsx?|epub|pdf|mp3|ttf|woff2?)(\?|$)/i.test(url);
const reach = (url, options) => ask(url, { method: isFileUrl(url) ? 'HEAD' : 'GET', ...options });

// --- Comparing an example with a live answer -------------------------------

// Fields that change with every new edition of a translation: compared by
// kind, and a difference is a note, not a failure.
const VOLATILE = /^(version|last_update|\w+_size|\w+_url|\w+_cover)$/;
// The published words: they change when a translation is revised.
const WORDS = /^(translation|footnotes|title|description)$/;
const kind = (value) => (value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value);

/**
 * Says where a documented example differs from the live answer. The example
 * may be trimmed: a string ending in "..." is a beginning, an array ending in
 * "..." is the first items, and an object with a "..." key is some of the
 * fields. An object without it is whole: a field the API has and the example
 * lacks is then a new field the docs do not show.
 */
function compare(doc, live, where, key = '') {
  const soft = VOLATILE.test(key) || WORDS.test(key);
  if (kind(doc) !== kind(live)) {
    // A link or a size that was null and now exists (or the reverse) is an example that fell behind.
    if (VOLATILE.test(key) && (doc === null || live === null)) return note(`${where}: the example has ${JSON.stringify(doc)}, the API now ${JSON.stringify(live)}`);
    return fail(`${where}: the example has a ${kind(doc)}, the API a ${kind(live)}`);
  }
  if (kind(doc) === 'array') {
    const trimmed = doc.at(-1) === '...';
    const items = trimmed ? doc.slice(0, -1) : doc;
    if (trimmed ? live.length < items.length : live.length !== items.length) {
      return fail(`${where}: the example lists ${items.length} item(s)${trimmed ? ' or more' : ''}, the API ${live.length}`);
    }
    items.forEach((item, i) => compare(item, live[i], `${where}[${i}]`));
    return;
  }
  if (kind(doc) === 'object') {
    const trimmed = '...' in doc;
    for (const [name, value] of Object.entries(doc)) {
      if (name === '...') continue;
      if (!(name in live)) fail(`${where}: the API has no field "${name}"`);
      else compare(value, live[name], `${where}.${name}`, name);
    }
    if (!trimmed) for (const name of Object.keys(live)) if (!(name in doc)) fail(`${where}: the API has a field "${name}" the example does not show`);
    return;
  }
  if (typeof doc === 'string' ? matchesCut(doc, live) : doc === live) return;
  // The same letters with their marks in another order: canonically equal, but
  // not the bytes the API sends. The Quranic text is quoted exactly.
  if (typeof doc === 'string' && doc.normalize('NFC') === live.normalize('NFC')) {
    return fail(`${where}: the example is not character for character what the API sends (the order of the Arabic marks differs): copy it from the answer, do not retype it`);
  }
  const message = `${where}: the example has ${JSON.stringify(doc)}, the API ${JSON.stringify(typeof live === 'string' && live.length > 80 ? live.slice(0, 80) + '…' : live)}`;
  if (soft) note(message);
  else fail(message);
}

/** A documented string against the live one: "..." in it stands for any text left out. */
function matchesCut(doc, live) {
  if (!doc.includes('...')) return doc === live;
  const pieces = doc.split(/\s?\.\.\./);
  let at = 0;
  for (const [i, piece] of pieces.entries()) {
    const found = live.indexOf(piece, at);
    if (found < 0 || (i === 0 && found !== 0)) return false;
    at = found + piece.length;
  }
  return pieces.at(-1) === '' || live.endsWith(pieces.at(-1));
}

/** Compares a documented JSON text with the live answer of a request. */
async function compareWith(url, documented, where, pick) {
  const answer = await ask(url);
  if (!check(answer.status === 200, `${where}: ${url} answered ${answer.status || answer.error}`)) return;
  const live = parse(answer.text);
  const doc = parse(documented);
  if (!check(doc.ok, `${where}: the documented example is not JSON`)) return;
  if (!check(live.ok, `${where}: ${url} did not answer JSON`)) return;
  let value = live.value;
  if (pick) {
    value = value[pick[0]]?.find((item) => item.key === pick[1]);
    if (!check(value !== undefined, `${where}: no "${pick[1]}" in "${pick[0]}" of ${url}`)) return;
  }
  current().checked++;
  compare(doc.value, value, where);
}

// --- 1. The OpenAPI document -----------------------------------------------

start('OpenAPI');
const specAnswer = await ask(OPENAPI);
const spec = parse(specAnswer.text);
if (check(specAnswer.status === 200 && spec.ok, `${OPENAPI} answered ${specAnswer.status || specAnswer.error}`)) {
  const deref = (node) => (node?.$ref ? node.$ref.replace('#/', '').split('/').reduce((at, part) => at[part], spec.value) : node);
  // operationId -> { method, path, params, statuses, body }
  const described = new Map();
  for (const [path, item] of Object.entries(spec.value.paths)) {
    for (const [method, op] of Object.entries(item)) {
      described.set(op.operationId, {
        method: method.toUpperCase(),
        path,
        params: (op.parameters ?? []).map(deref),
        statuses: Object.keys(op.responses ?? {}).map(Number),
        body: deref(Object.values(op.requestBody?.content ?? {})[0]?.schema),
      });
    }
  }
  check(spec.value.servers?.[0]?.url === API_BASE, `the document's server is ${spec.value.servers?.[0]?.url}, the docs say ${API_BASE}`);

  const covered = new Set(operations.flatMap((op) => op.covers));
  for (const id of described.keys()) check(covered.has(id), `the API describes "${id}", which the docs do not document`);

  for (const op of operations) {
    const theirs = op.covers.map((id) => described.get(id));
    if (theirs.some((d) => !d)) {
      fail(`${op.id}: the OpenAPI document has no operation ${op.covers.filter((id) => !described.has(id)).join(', ')}`);
      continue;
    }
    if (!theirs.length) continue; // the audio files are not part of the JSON API
    check(theirs.every((d) => d.method === op.method), `${op.id}: the docs say ${op.method}, the API ${theirs.map((d) => d.method)}`);
    check(
      [...op.paths].sort().join(' ') === theirs.map((d) => d.path).sort().join(' '),
      `${op.id}: the docs give ${op.paths.join(' and ')}, the API ${theirs.map((d) => d.path).join(' and ')}`,
    );

    // Parameters: the same names in the same places, required alike.
    const mine = new Map(op.params.map((p) => [p.name, p]));
    if (theirs[0].body) {
      const { properties = {}, required = [] } = theirs[0].body;
      for (const name of Object.keys(properties)) check(mine.has(name), `${op.id}: the API takes a field "${name}" the docs do not list`);
      for (const p of op.params) {
        if (!check(Object.hasOwn(properties, p.name), `${op.id}: the docs list a field "${p.name}" the API does not take`)) continue;
        check(p.in === 'body', `${op.id}: "${p.name}" is a body field`);
        check(p.required === required.includes(p.name), `${op.id}: "${p.name}" is ${required.includes(p.name) ? 'required' : 'optional'} in the API`);
      }
    } else {
      const names = new Set(theirs.flatMap((d) => d.params.map((p) => p.name)));
      for (const name of names) check(mine.has(name), `${op.id}: the API takes a parameter "${name}" the docs do not list`);
      for (const p of op.params) {
        const found = theirs.map((d) => d.params.find((q) => q.name === p.name));
        if (!check(found.some(Boolean), `${op.id}: the docs list a parameter "${p.name}" the API does not take`)) continue;
        check(found.filter(Boolean).every((q) => q.in === p.in), `${op.id}: "${p.name}" is in the ${found.find(Boolean).in} in the API, the docs say ${p.in}`);
        // A path parameter is required where its path is used; the docs call it
        // optional when a path without it exists too (/list and /list/{language}).
        const required = found.every((q) => q?.required === true);
        check(p.required === required, `${op.id}: "${p.name}" is ${required ? 'required' : 'optional'} in the API, the docs say ${p.required ? 'required' : 'optional'}`);
      }
    }

    // Every status the API describes is in the docs.
    const documented = new Set([200, ...op.errors.map((e) => e.status)]);
    for (const status of new Set(theirs.flatMap((d) => d.statuses))) check(documented.has(status), `${op.id}: the API describes status ${status}, the docs do not`);
  }
}

// --- 2. Examples -----------------------------------------------------------

start('Examples');
const reads = operations.filter((op) => !op.write);
await Promise.all(
  reads.map(async (op) => {
    const url = buildUrl(op);
    if (op.kind === 'audio') {
      const answer = await ask(url, { method: 'HEAD' });
      check(answer.status === 200 && answer.type.startsWith('audio/mpeg'), `${op.id}: ${url} answered ${answer.status || answer.error} ${answer.type}`);
      return;
    }
    await compareWith(url, op.example.response, op.id);
    for (const [name, extra] of Object.entries(op.extras ?? {})) {
      await compareWith(buildUrl(op, extra.values), extra.response, `${op.id} (${name})`, extra.pick);
    }
  }),
);

// --- 3. Errors and edge cases ----------------------------------------------

start('Errors');
await Promise.all(
  reads.flatMap((op) =>
    op.errors
      .filter((error) => error.try)
      .map(async (error) => {
        const url = buildUrl(op, error.try);
        const where = `${op.id}: ${url}`;
        if (op.kind === 'audio') {
          // A missing file is a redirect to an HTML page, not a 404.
          const answer = await ask(url, { method: 'HEAD', redirect: 'manual' });
          check(answer.status === error.status, `${where} answered ${answer.status || answer.error}, the docs say ${error.status}`);
          return;
        }
        const answer = await ask(url);
        if (!check(answer.status === error.status, `${where} answered ${answer.status || answer.error}, the docs say ${error.status}`)) return;
        if (error.body !== undefined) {
          const [live, doc] = [parse(answer.text), parse(error.body)];
          const same = live.ok && doc.ok ? JSON.stringify(live.value) === JSON.stringify(doc.value) : answer.text.trim() === error.body;
          check(same, `${where} answered ${answer.text.trim().slice(0, 120) || '(nothing)'}, the docs say ${error.body}`);
          // The docs give the 404's body to the byte: `""`, two bytes.
          if (error.body === '""') check(answer.text === '""', `${where} answered ${JSON.stringify(answer.text)} (${Buffer.byteLength(answer.text)} bytes), the docs say the two bytes ""`);
        }
        if (error.sameAs) {
          const other = await ask(buildUrl(op, error.sameAs));
          check(other.text === answer.text, `${where} no longer answers the same as ${buildUrl(op, error.sameAs)}`);
        }
      }),
  ),
);

// --- 4. Counts, audio, caching ---------------------------------------------

start('Facts');
const get = async (path) => {
  const answer = await ask(API_BASE + path);
  const body = parse(answer.text);
  if (!check(answer.status === 200 && body.ok, `${API_BASE}${path} answered ${answer.status || answer.error}`)) return undefined;
  return body.value;
};
const [list, languages, locales, isoCodes, suraLocales] = await Promise.all([
  get('/translations/list'),
  get('/translations/languages'),
  get('/translations/locales'),
  get('/translations/isocodes'),
  get('/translations/sowar_locales'),
]);
const translations = list?.translations ?? [];
const having = (field) => translations.filter((t) => t[field]).length;
const live = {
  translations: translations.length,
  languages: languages?.languages.length,
  locales: locales?.locales.length,
  isoLanguages: isoCodes && Object.keys(isoCodes.isocodes_languages).length,
  suraNameLanguages: suraLocales?.locales.length,
  audioTranslations: having('audio_path'),
  withXml: having('xml_url'),
  withExcel: having('excel_url'),
  withEpub: having('epub_url'),
  withPdf: having('pdf_url'),
};
for (const [name, value] of Object.entries(FACTS)) {
  if (check(name in live, `FACTS.${name} is not compared with the API: add it to scripts/check-api.mjs`)) {
    check(value === live[name], `FACTS.${name} is ${value}, the API now has ${live[name]}`);
  }
}
const withAudio = translations.filter((t) => t.audio_path).map((t) => t.key);
check(
  [...withAudio].sort().join(' ') === [...AUDIO_KEYS].sort().join(' '),
  `AUDIO_KEYS differs from the translations with audio_path: missing ${withAudio.filter((k) => !AUDIO_KEYS.includes(k))}, gone ${AUDIO_KEYS.filter((k) => !withAudio.includes(k))}`,
);
for (const t of translations.filter((t) => t.audio_path)) {
  check(t.audio_path === `${AUDIO_BASE}/${t.key}/`, `${t.key}: audio_path is ${t.audio_path}, the docs build ${AUDIO_BASE}/${t.key}/`);
}
// Every key the docs use in an example is a real translation.
const keys = new Set(translations.map((t) => t.key));
for (const op of reads) {
  for (const values of [op.example.values, ...Object.values(op.extras ?? {}).map((e) => e.values)]) {
    const key = values.translation_key ?? values.key;
    if (key) check(keys.has(key), `${op.id}: its example uses "${key}", which is not in /translations/list`);
  }
}

start('Caching');
await Promise.all(
  reads.map(async (op) => {
    const url = buildUrl(op);
    const answer = await ask(url, op.kind === 'audio' ? { method: 'HEAD' } : undefined);
    check(answer.cache === CACHE[op.cache], `${op.id}: Cache-Control is "${answer.cache}", the docs say "${CACHE[op.cache]}" (CACHE.${op.cache})`);
  }),
);

// --- 5. The home page's tasks ----------------------------------------------

start('Tasks');
await Promise.all(
  TASKS.map(async (task) => {
    const op = operations.find((o) => o.id === task.op);
    if (!check(Boolean(op), `"${task.title.en}" names an operation "${task.op}" that does not exist`)) return;
    const url = buildUrl(op, task.values);
    const answer = await reach(url);
    check(answer.status === 200, `"${task.title.en}": ${url} answered ${answer.status || answer.error}`);
    if (op.kind !== 'audio') check(parse(answer.text).ok, `"${task.title.en}": ${url} did not answer JSON`);
  }),
);

// --- 6. Addresses and JSON in the pages and the recipes --------------------

start('Pages');
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]));
const sources = [...walk(join(root, 'src/content/docs')), ...walk(join(root, 'src/examples')), join(root, 'src/lib/llms.mjs'), join(root, 'src/data/operations.mjs')];
const name = (file) => relative(root, file).split(sep).join('/');
// A QuranEnc address written out in full. One with a placeholder ({key}, <key>,
// ${key}, ...) is a pattern, not a request.
const ADDRESS = /https:\/\/(?:d\.)?quranenc\.com[^\s"'`<>)\]\\|،]*/g;
const isPattern = (url) => /[{}$*]|\.\.\./.test(url);
// A translation's audio folder (`audio_path`) is the beginning of an address, not a file.
const isAudioFolder = (url) => url.startsWith(AUDIO_BASE + '/') && url.endsWith('/');
const found = new Map(); // url -> files
for (const file of sources) {
  for (const [raw] of readFileSync(file, 'utf8').matchAll(ADDRESS)) {
    const url = raw.replace(/[.,;:]+$/, '');
    if (isPattern(url) || isAudioFolder(url) || url === API_BASE || url === AUDIO_BASE) continue;
    found.set(url, [...(found.get(url) ?? []), name(file)]);
  }
}
// Addresses the pages show because they fail: checked as errors above.
const shownFailing = new Set(reads.flatMap((op) => op.errors.filter((e) => e.try && e.status >= 300).map((e) => buildUrl(op, e.try))));
// The write endpoint is never called, not even to see that its address answers.
const writes = new Set(operations.filter((op) => op.write).map((op) => buildUrl(op)));
await Promise.all(
  [...found].map(async ([url, files]) => {
    if (shownFailing.has(url) || writes.has(url)) return;
    const answer = await reach(url);
    check(answer.status === 200, `${url} answered ${answer.status || answer.error} (in ${[...new Set(files)].join(', ')})`);
  }),
);
// A JSON block right after a shell block with one API request is that request's answer.
const FOLLOWED = /```(?:bash|sh)\n([^`]*?)\n```\s*\n+```json\n([\s\S]*?)\n```/g;
await Promise.all(
  sources.flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(FOLLOWED)].map(async ([, shell, documented]) => {
      const urls = [...shell.matchAll(ADDRESS)].map((m) => m[0]).filter((url) => url.startsWith(API_BASE + '/'));
      if (urls.length !== 1) return;
      await compareWith(urls[0], documented, `${name(file)}: the JSON after ${urls[0].slice(API_BASE.length)}`);
    }),
  ),
);

// --- Report ----------------------------------------------------------------

for (const { name: title, failed, checked } of sections) console.log(`${failed ? 'FAIL' : 'ok  '}  ${title.padEnd(9)} ${checked} checks${failed ? `, ${failed} failed` : ''}`);
console.log(`\n${asked.size} requests to quranenc.com.`);
if (notes.length) console.log(`\n${notes.length} note(s), examples that fell behind the API:\n` + notes.map((n) => `  - ${n}`).join('\n'));
if (failures.length) {
  console.error(`\n${failures.length} disagreement(s) between the docs and the API:\n` + failures.map((f) => `  - ${f}`).join('\n'));
  process.exit(1);
}
console.log('\nThe docs agree with the live API.');
