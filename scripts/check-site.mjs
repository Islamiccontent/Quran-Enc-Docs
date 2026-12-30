// Checks what the build made of the docs, without the network:
//
//   npm run build && node scripts/check-site.mjs      (or: npm run check:site)
//
// - every internal link leads to a page or a file that exists, its #anchor to
//   a heading on that page and its ?try= to a "Try it" form there, in both
//   languages;
// - the English and the Arabic pages are the same set, with the same
//   operations, tables and code blocks on each, and an Arabic page has the
//   words of its search dialog and copy buttons in Arabic;
// - every operation of src/data/operations.mjs is on its page and on "All
//   endpoints", and each "Try it" form has what keeps the page true to its
//   fields (the mark of a previous answer, the samples' note, the link);
// - every page has a Markdown copy with nothing left of its components;
// - /llms.txt and /llms-small.txt stay within their sizes and name every request;
// - the two OpenAPI files and the recipe files are what they should be;
// - a number written by hand ("59 languages") still matches the shared source.
//
// Exits 1 when a check fails. The site's address comes from src/site.mjs
// (SITE and BASE, or its defaults), as it does for astro.config.mjs.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const load = (file) => import(pathToFileURL(join(root, file)).href);

const { AUDIO_BASE, FACTS, operations } = await load('src/data/operations.mjs');
const { PAGES } = await load('src/data/nav.mjs');
const { UI } = await load('src/data/ui.mjs');
const { baseOf, displayPaths } = await load('src/lib/request.mjs');
const { mdPath } = await load('src/lib/paths.mjs');

const { base, docsUrl } = await load('src/site.mjs');
const BASE = base.replace(/\/$/, '');

// Sizes the machine files must keep (bytes). /llms.txt has to answer in one
// small request; /llms-small.txt is the concise form of the whole reference.
const LLMS_TXT_MAX = 8 * 1024;
const LLMS_SMALL = [10 * 1024, 15 * 1024];

if (!existsSync(join(dist, 'index.html'))) {
  console.error('No build in dist/. Run "npm run build" first.');
  process.exit(1);
}

// --- Reporting -------------------------------------------------------------

const failures = [];
let section = '';
const sections = [];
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

// --- Reading the build -----------------------------------------------------

const read = (file) => readFileSync(file, 'utf8');
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]));
const isFile = (file) => existsSync(file) && statSync(file).isFile();
const entities = (text) =>
  text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#(?:x27|39);/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
const decode = (text) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};
const all = (text, pattern) => [...text.matchAll(pattern)];
const count = (text, pattern) => all(text, pattern).length;
// Markdown without its code blocks, for checks that must not read code.
const outsideCode = (md) => md.replace(/^```[^\n]*\n[\s\S]*?\n```[ \t]*$/gm, '');

// The pages: dist/<slug>/index.html, by slug ('' and 'ar' are the home pages).
const pages = new Map();
for (const file of walk(dist)) {
  const path = relative(dist, file).split(sep).join('/');
  if (!path.endsWith('index.html') || /^(pagefind|_astro|examples)\//.test(path)) continue;
  const slug = path.replace(/\/?index\.html$/, '');
  const html = read(file);
  pages.set(slug, {
    slug,
    html,
    lang: slug === 'ar' || slug.startsWith('ar/') ? 'ar' : 'en',
    ids: new Set(all(html, /\sid="([^"]+)"/g).map((m) => entities(m[1]))),
    links: all(html, /<a\s[^>]*?href="([^"]*)"/g).map((m) => entities(m[1])),
  });
}
const englishOf = (slug) => slug.replace(/^ar(\/|$)/, '');
const arabicOf = (slug) => (slug ? `ar/${slug}` : 'ar');

// --- 1. Links and anchors --------------------------------------------------

start('Links');
// Where a root-relative address lands in dist: a page, a file, or nothing.
function target(path) {
  const clean = decode(path).replace(/^\//, '');
  if (clean === '' || clean.endsWith('/')) return pages.get(clean.replace(/\/$/, ''));
  if (isFile(join(dist, clean))) return 'file';
  return pages.get(clean);
}
for (const page of pages.values()) {
  const here = `${BASE}/${page.slug}${page.slug ? '/' : ''}`;
  for (const href of new Set(page.links)) {
    if (/^(https?:|mailto:|tel:|\/\/)/.test(href) || href === '') continue;
    const [address, rawHash] = href.split('#');
    const [rawPath, query] = address.split('?');
    const hash = rawHash === undefined ? undefined : decode(rawHash);
    let found = page;
    if (rawPath) {
      const absolute = rawPath.startsWith('/') ? rawPath : posix.resolve(here, rawPath) + (rawPath.endsWith('/') ? '/' : '');
      if (BASE && !(absolute === BASE || absolute.startsWith(BASE + '/'))) {
        fail(`/${page.slug}: "${href}" is missing the base path ${BASE}`);
        continue;
      }
      found = target(absolute.slice(BASE.length));
      if (!check(Boolean(found), `/${page.slug}: "${href}" leads nowhere`)) continue;
    }
    if (hash && found !== 'file') check(found.ids.has(hash), `/${page.slug}: "${href}" has no such heading on /${found.slug}`);
    // "?try=<operation>" opens that operation's form (src/scripts/actions.ts): the page must have it.
    const form = new URLSearchParams(query ?? '').get('try');
    if (form !== null) check(found !== 'file' && found.ids.has(`try-${form}`), `/${page.slug}: "${href}" opens a Try it form that ${found === 'file' ? 'a file' : '/' + found.slug} does not have`);
  }
}

// --- 2. English and Arabic side by side ------------------------------------

start('Languages');
const SHAPE = {
  'sections (h2)': /<h2[\s>]/g,
  'subsections (h3)': /<h3[\s>]/g,
  tables: /<table[\s>]/g,
  'code blocks': /<pre[\s>]/g,
  'Try it forms': /class="tryit/g,
};
for (const page of pages.values()) {
  if (page.slug === '404' || page.slug === 'ar/404') continue;
  if (page.lang === 'ar') {
    check(pages.has(englishOf(page.slug)), `/${page.slug} has no English page`);
    continue;
  }
  const arabic = pages.get(arabicOf(page.slug));
  if (!check(Boolean(arabic), `/${page.slug} has no Arabic page`)) continue;
  for (const [what, pattern] of Object.entries(SHAPE)) {
    const [en, ar] = [count(page.html, pattern), count(arabic.html, pattern)];
    check(en === ar, `/${page.slug}: ${en} ${what} in English, ${ar} in Arabic`);
  }
  const forms = (p) => [...p.ids].filter((id) => id.startsWith('try-')).sort().join(' ');
  check(forms(page) === forms(arabic), `/${page.slug}: the Try it forms differ between the languages`);
  // The interface's own words on an Arabic page. A code block drawn by a
  // component takes its language from the component (locale={lang}), and the
  // search dialog its sentences from src/content/i18n/ar.json: without them
  // both fall back to English.
  const english = arabic.html.match(/title="Copy to clipboard"|data-copied="Copied!"/)?.[0];
  check(!english, `/${arabic.slug}: a code block's copy button is in English (${english}): its <Code> needs locale={lang}`);
  const search = entities(arabic.html.match(/data-translations="([^"]*)"/)?.[1] ?? '');
  for (const key of ['many_results', 'one_result', 'zero_results', 'clear_search', 'load_more']) {
    check(search.includes(`"${key}":`), `/${arabic.slug}: the search dialog has no Arabic "${key}" (src/content/i18n/ar.json)`);
  }
}
// Each "Try it" form has the place where a previous answer is named and the
// button that copies its link, and the samples beside it the note that they
// follow the form.
for (const page of pages.values()) {
  const forms = count(page.html, /class="tryit/g);
  if (!forms) continue;
  for (const [what, pattern] of Object.entries({ 'marks of a previous answer': /data-previous/g, 'link buttons': /data-copy-link/g, 'notes under the samples': /data-follow/g })) {
    check(count(page.html, pattern) === forms, `/${page.slug}: ${forms} Try it forms, ${count(page.html, pattern)} ${what}`);
  }
}
// Every page of the sidebar exists, and every page is in the sidebar.
const inNav = new Set(PAGES.map((p) => p.slug));
for (const slug of inNav) check(pages.has(slug), `the sidebar names /${slug}, which was not built`);
for (const page of pages.values()) {
  const slug = englishOf(page.slug);
  if (slug && slug !== '404') check(inNav.has(slug), `/${page.slug} is not in the sidebar (src/data/nav.mjs)`);
}

// --- 3. Operations ---------------------------------------------------------

start('Operations');
for (const lang of ['en', 'ar']) {
  const prefix = lang === 'ar' ? 'ar/' : '';
  const everything = pages.get(`${prefix}reference/all`);
  // The index at the top of "All endpoints": every form of every request, each
  // with the button that copies its address and a badge of its method.
  const index = entities(everything?.html.match(/<table class="all-index"[\s\S]*?<\/table>/)?.[0] ?? '');
  // The index puts each request above what it returns where it has little room.
  // It measures the element around it, so without that element it never does.
  check(/<div class="all-index-wrap"[^>]*>\s*<table class="all-index"/.test(everything?.html ?? ''), `/${prefix}reference/all: the index is not inside .all-index-wrap, so it cannot stack on a narrow screen`);
  for (const method of new Set(operations.map((op) => op.method))) {
    const requests = operations.filter((op) => op.method === method).flatMap(displayPaths).length;
    const badges = count(index, new RegExp(`class="method ${method.toLowerCase()}"`, 'g'));
    check(badges === requests, `/${prefix}reference/all: the index marks ${badges} requests as ${method}, there are ${requests}`);
  }
  // The listing counts for less in the search than the pages it sums up, so a
  // search for an operation finds its own page first.
  check(/<div data-pagefind-weight="0?\.\d+">\s*<p>/.test(everything?.html ?? ''), `/${prefix}reference/all: the listing has lost its lower search weight (data-pagefind-weight)`);
  // The home page's hero shows one request with a link that opens its form.
  check(Boolean(pages.get(prefix.replace(/\/$/, ''))?.links.some((href) => href.includes('?try='))), `/${prefix}: the hero has no request with a link to its Try it form`);
  for (const op of operations) {
    const page = pages.get(prefix + op.page);
    if (!check(Boolean(page), `${op.id}: its page /${prefix}${op.page} was not built`)) continue;
    if (op.anchor[lang]) check(page.ids.has(op.anchor[lang]), `${op.id}: /${prefix}${op.page} has no heading #${op.anchor[lang]}`);
    if (!op.write) {
      check(page.ids.has(`try-${op.id}`), `${op.id}: no Try it form on /${prefix}${op.page}`);
      // The form's link leads to its section, and the form knows the example its samples show.
      const form = entities(page.html.match(new RegExp(`<div class="tryit[^>]*\\sid="try-${op.id}"[^>]*>`))?.[0] ?? '');
      check(form.includes(`data-anchor="${op.anchor[lang] ?? ''}"`) || (!op.anchor[lang] && !form.includes('data-anchor=')), `${op.id}: the Try it form on /${prefix}${op.page} does not name its section (data-anchor)`);
      check(form.includes('"example":{'), `${op.id}: the Try it form on /${prefix}${op.page} does not know its example (data-request)`);
    } else check(!page.html.includes('class="tryit'), `${op.id}: the write endpoint must not have a Try it form`);
    for (const path of displayPaths(op)) check(page.html.includes(entities(path)) || page.html.includes(path), `${op.id}: /${prefix}${op.page} does not show ${path}`);
    check(Boolean(everything?.ids.has(op.id)), `${op.id}: missing from /${prefix}reference/all`);
    // Its link there promises "Try it" only where the section has the form.
    const section = everything?.html.match(new RegExp(`<section class="compact-op" id="${op.id}"[\\s\\S]*?</section>`))?.[0] ?? '';
    const label = entities(all(section, /<a\s[^>]*>([^<]*)<\/a>/g).at(-1)?.[1] ?? '').trim();
    const expected = op.write ? UI[lang].detailsOnly : UI[lang].details;
    check(label === expected, `${op.id}: its link on /${prefix}reference/all says "${label}", expected "${expected}"`);
    for (const path of displayPaths(op)) {
      check(index.includes(`data-copy="${baseOf(op)}${path}"`), `${op.id}: the index of /${prefix}reference/all does not list ${op.method} ${path}`);
    }
  }
}

// --- 4. What each page tells search engines and assistants -----------------

start('Head');
const titles = new Map();
for (const page of pages.values()) {
  if (page.slug === '404' || page.slug === 'ar/404') continue;
  const where = `/${page.slug}`;
  const title = entities(page.html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  if (check(Boolean(title), `${where}: no <title>`)) {
    check(!titles.has(title), `${where}: same <title> as /${titles.get(title)}: "${title}"`);
    titles.set(title, page.slug);
  }
  check(/<meta name="description" content="[^"]+"/.test(page.html), `${where}: no description`);
  check(/<link rel="canonical" href="[^"]+"/.test(page.html), `${where}: no canonical link`);
  const markdown = page.html.match(/<link rel="alternate" type="text\/markdown"[^>]*href="([^"]+)"/)?.[1];
  check(markdown === `${docsUrl}/${mdPath(page.slug)}`, `${where}: its Markdown link is "${markdown}", expected ${docsUrl}/${mdPath(page.slug)}`);
  for (const [, json] of all(page.html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const types = JSON.parse(json)['@graph'].map((node) => node['@type']);
      const want = page.slug === '' || page.slug === 'ar' ? 'WebAPI' : englishOf(page.slug).startsWith('reference/') ? 'APIReference' : englishOf(page.slug) === 'faq' ? 'FAQPage' : 'TechArticle';
      check(types.includes(want), `${where}: its JSON-LD has no ${want} (has ${types.join(', ')})`);
    } catch (error) {
      fail(`${where}: its JSON-LD does not parse (${error.message})`);
    }
  }
  check(page.html.includes('application/ld+json'), `${where}: no JSON-LD`);
  check(page.html.includes(`data-copy-page="${BASE}/${mdPath(page.slug)}"`), `${where}: no "Copy page for AI" button for ${mdPath(page.slug)}`);
}

// --- 5. Markdown copies ----------------------------------------------------

start('Markdown');
// A link to these docs must lead to a file of the build.
function checkDocsLinks(text, where) {
  for (const [, url] of all(text, /\]\((https?:\/\/[^)\s]+)\)/g)) {
    if (!url.startsWith(docsUrl + '/')) continue;
    const [path, hash] = url.slice(docsUrl.length + 1).split('#');
    if (!check(isFile(join(dist, decode(path))), `${where}: links to ${url}, which was not built`)) continue;
    if (!hash || !path.endsWith('.md')) continue;
    const slug = path.replace(/\.md$/, '').replace(/(^|\/)index$/, '').replace(/\/$/, '');
    check(Boolean(pages.get(slug)?.ids.has(decode(hash))), `${where}: links to ${url}, but /${slug} has no such heading`);
  }
}
for (const page of pages.values()) {
  if (page.slug === '404' || page.slug === 'ar/404') continue;
  const name = mdPath(page.slug);
  const file = join(dist, name);
  if (!check(isFile(file), `/${page.slug} has no Markdown copy (${name})`)) continue;
  const md = read(file);
  const prose = outsideCode(md);
  check(md.startsWith('# '), `${name} does not start with its title`);
  check(md.length > 200, `${name} is nearly empty (${md.length} characters)`);
  check(!/^import .+ from /m.test(prose), `${name} still has an import line`);
  check(!/<\/?[A-Z][A-Za-z]*[\s/>]/.test(prose), `${name} still has a component tag: ${prose.match(/<\/?[A-Z][A-Za-z]*[^>]*>/)?.[0]}`);
  check(!/\{(FACTS|CACHE)\./.test(prose), `${name} still has an unfilled value`);
  check(!/\]\(\/[^)]*\)/.test(prose), `${name} still has a link without the site's address: ${prose.match(/\]\(\/[^)]*\)/)?.[0]}`);
  checkDocsLinks(prose, name);
}

// --- 6. The llms files -----------------------------------------------------

start('llms files');
const bytes = (text) => Buffer.byteLength(text, 'utf8');
const llms = Object.fromEntries(['llms.txt', 'llms-small.txt', 'llms-full.txt'].map((name) => [name, isFile(join(dist, name)) ? read(join(dist, name)) : '']));
for (const [name, text] of Object.entries(llms)) check(text.length > 0, `${name} was not built`);
check(bytes(llms['llms.txt']) <= LLMS_TXT_MAX, `llms.txt is ${bytes(llms['llms.txt'])} bytes, over ${LLMS_TXT_MAX}`);
check(
  bytes(llms['llms-small.txt']) >= LLMS_SMALL[0] && bytes(llms['llms-small.txt']) <= LLMS_SMALL[1],
  `llms-small.txt is ${bytes(llms['llms-small.txt'])} bytes, outside ${LLMS_SMALL[0]} to ${LLMS_SMALL[1]}`,
);
check(bytes(llms['llms-small.txt']) < bytes(llms['llms-full.txt']) / 3, 'llms-small.txt is not much smaller than llms-full.txt');
for (const name of ['llms.txt', 'llms-small.txt', 'llms-full.txt']) {
  for (const op of operations) {
    // The quick reference writes paths without the base URL; the audio pattern in full.
    for (const path of displayPaths(op)) {
      const text = op.kind === 'audio' ? baseOf(op) + path : path;
      check(llms[name].includes(text), `${name} does not name ${op.method} ${text}`);
    }
  }
  check(llms[name].includes(AUDIO_BASE), `${name} does not give the audio address`);
  check(!/\]\(\/[^)]*\)/.test(outsideCode(llms[name])), `${name} has a link without the site's address`);
  checkDocsLinks(outsideCode(llms[name]), name);
}
// /llms.txt links every page that has something to say (src/data/nav.mjs).
for (const page of PAGES) {
  if (page.llms === 'none') continue;
  check(llms['llms.txt'].includes(`${docsUrl}/${mdPath(page.slug)}`), `llms.txt does not link ${mdPath(page.slug)}`);
}
for (const file of ['llms-small.txt', 'llms-full.txt', 'openapi.json', 'openapi-readonly.json']) {
  check(llms['llms.txt'].includes(`${docsUrl}/${file}`), `llms.txt does not link ${file}`);
}

// --- 7. OpenAPI files and recipe files -------------------------------------

start('Files');
const json = (name) => (isFile(join(dist, name)) ? JSON.parse(read(join(dist, name))) : undefined);
const [full, readonly] = [json('openapi.json'), json('openapi-readonly.json')];
if (check(Boolean(full && readonly), 'openapi.json or openapi-readonly.json was not built')) {
  const methods = (spec) => Object.entries(spec.paths).flatMap(([path, item]) => Object.keys(item).map((method) => `${method.toUpperCase()} ${path}`));
  check(methods(full).some((m) => m.startsWith('POST ')), 'openapi.json has lost the note endpoint: it must be the whole document');
  check(!methods(readonly).some((m) => !m.startsWith('GET ')), `openapi-readonly.json has a request that writes: ${methods(readonly).filter((m) => !m.startsWith('GET '))}`);
  const reads = methods(full).filter((m) => m.startsWith('GET ')).sort().join('\n');
  check(reads === methods(readonly).sort().join('\n'), 'openapi-readonly.json does not have the same GET requests as openapi.json');
  // Each names its documentation: these docs, which scripts/public-openapi.mjs
  // adds, or the address QuranEnc's own document comes to give.
  for (const [name, spec] of Object.entries({ 'openapi.json': full, 'openapi-readonly.json': readonly })) {
    const docs = spec.externalDocs?.url ?? '';
    if (!check(docs !== '', `${name} names no documentation (externalDocs)`)) continue;
    if (docs.startsWith(docsUrl + '/')) check(Boolean(target(docs.slice(docsUrl.length))), `${name}: its externalDocs, ${docs}, is not a page of this build`);
  }
}
for (const name of readdirSync(join(root, 'src/examples'))) {
  const built = join(dist, 'examples', name);
  check(isFile(built) && read(built) === read(join(root, 'src/examples', name)), `examples/${name} was not built as it is in src/examples`);
}
const robots = isFile(join(dist, 'robots.txt')) ? read(join(dist, 'robots.txt')) : '';
check(robots.includes(`Sitemap: ${docsUrl}/sitemap-index.xml`), `robots.txt does not name the sitemap at ${docsUrl}/sitemap-index.xml`);
check(isFile(join(dist, 'sitemap-index.xml')), 'no sitemap');

// --- 8. Numbers written by hand --------------------------------------------

start('Numbers');
// Frontmatter and the social cards cannot read src/data/operations.mjs, so a
// count there is written by hand. It must be one of the shared source's.
const known = new Set(Object.values(FACTS).map(Number));
const COUNTED = [/(\d+)\s+(?:reviewed\s+)?(?:translations?|languages?|locales?)\b/gi, /(\d+)\s+(?:ترجمة|ترجمات|لغة|لغات)/g];
const sources = [
  ...walk(join(root, 'src/content/docs')).filter((file) => !/changelog\.mdx?$/.test(file)), // the changelog keeps the numbers of its dates
  join(root, 'scripts/og-cards.json'),
  join(root, 'astro.config.mjs'),
];
for (const file of sources) {
  const text = read(file);
  for (const pattern of COUNTED) {
    for (const match of text.matchAll(pattern)) {
      check(known.has(Number(match[1])), `${relative(root, file).split(sep).join('/')}: "${match[0]}" is not a number of src/data/operations.mjs (FACTS)`);
    }
  }
}

// --- Report ----------------------------------------------------------------

for (const { name, failed, checked } of sections) console.log(`${failed ? 'FAIL' : 'ok  '}  ${name.padEnd(12)} ${checked} checks${failed ? `, ${failed} failed` : ''}`);
console.log(`\n${pages.size} pages, llms.txt ${bytes(llms['llms.txt'])} B, llms-small.txt ${bytes(llms['llms-small.txt'])} B, llms-full.txt ${bytes(llms['llms-full.txt'])} B`);
if (failures.length) {
  console.error(`\n${failures.length} problem(s):\n` + failures.map((f) => `  - ${f}`).join('\n'));
  process.exit(1);
}
console.log('\nThe build is consistent.');
