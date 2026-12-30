# QuranEnc API docs

Developer documentation for the public QuranEnc API (`https://quranenc.com/api/v1`), built with [Starlight](https://starlight.astro.build/) (Astro) in English and Arabic.

It follows the layout of the HadeethEnc docs (`hadeethenc-api-docs`) and the Islamenc docs (`Islamenc/api-docs`). The source is QuranEnc's own API page, https://quranenc.com/en/home/api, with its `openapi.json` and `llms.txt`; every example here was fetched from the live API, and `npm run check:api` fetches them again.

```
quranenc-api-docs/
  astro.config.mjs          site config: address and base path, locales, component overrides
  src/site.mjs              where the docs are published (SITE and BASE, or the defaults in it)
  src/data/operations.mjs   THE SHARED SOURCE: every operation (paths, parameters, example, errors, related),
                            the counts the pages state (FACTS) and the cache headers (CACHE)
  src/data/nav.mjs          the pages in reading order: the sidebar and /llms.txt both read it
  src/data/tasks.mjs        the home page's common tasks
  src/data/ui.mjs           the words of the operation blocks and buttons, in both languages
  src/content/docs/         the pages (English, the default locale, at the root)
  src/content/docs/ar/      the same pages in Arabic, same file names
  src/content/i18n/ar.json  the interface's words Starlight has none of in Arabic (the search dialog)
  src/examples/             the recipes' code: shown on their pages and served at /examples/<file>
  src/components/           Operation, TryIt, UrlBar, Sample, AllEndpoints, Tasks, AudioKeys, SourceFile,
                            Hero (the home pages), PageActions (in PageTitle and Footer),
                            ScalarReference (the OpenAPI page's client)
  src/scripts/actions.ts    the browser side: copy buttons, "Copy page for AI", and the Try it forms
                            (sending, marking a previous answer, the samples that follow the fields, links)
  src/lib/                  request.mjs and url.mjs (one URL builder for the server and the browser),
                            markdown.mjs (a page as Markdown), llms.mjs (the llms files), paths.mjs, json.mjs
  src/pages/                [...slug].md.ts (every page as Markdown), llms*.txt.ts, examples/[file].ts, robots.txt.ts
  src/routeData.ts          base path on the hero buttons, page titles, Markdown link, social cards, JSON-LD
  src/seo.ts                the facts routeData.ts uses (names, descriptive titles, API, publisher)
  src/styles/custom.css     the blue of quranenc.com's logo, the request line, the Try it form
  src/plugins/rehype-base-links.mjs  adds the base path to links in the pages
  scripts/public-openapi.mjs  fetches QuranEnc's openapi.json -> public/openapi.json and public/openapi-readonly.json
  scripts/check-site.mjs    checks the build (no network)
  scripts/check-api.mjs     checks the docs against the live API
  scripts/og-cards.mjs      renders public/og.png and og-ar.png
  .github/workflows/deploy.yml  builds, checks and publishes to GitHub Pages on push to main
  .github/workflows/check.yml   runs check-api.mjs every week
  dist/                     the build output (not committed)
```

## Write

```bash
npm install
npm run openapi        # public/openapi.json and public/openapi-readonly.json from quranenc.com
npm run dev            # http://localhost:4321/Quran-Enc-Docs/, reloads on save
```

Every page exists twice, `src/content/docs/<page>` and `src/content/docs/ar/<page>`; the language switcher maps one to the other by file name. Sidebar labels live in `src/data/nav.mjs`, not in the pages. Pages have a `title` and a `description` in the frontmatter; a page that uses a component is `.mdx`.

### One source for an operation

Everything the docs say about a request is one record in `src/data/operations.mjs`. A reference page writes the heading and what only it says; the component draws the rest, in this order: summary, request line with a copy button, parameters, the **Try it** form, code samples (curl, JavaScript, Python), the example response, the page's own text, errors and what to do about them, related operations.

```mdx
## A single aya

<Operation id="getAyaTranslation">

Text that only this page says.

</Operation>
```

The code samples follow the **Try it** form: they show the request its fields build, and go back to the example with a button. A sample that says more of the example than its URL names that text in the record (`echo` for what repeats the values, `ofExample` for what is true of the example's answer alone), and the build stops if a sample no longer has it. A form's link (`?try=<operation>&<parameter>=<value>`) reopens it with its values and sends nothing.

The same record gives the **All endpoints** page, the page's Markdown copy, `/llms.txt` and `/llms-small.txt`, so they cannot disagree. Other pieces: `<Sample op="..." compact />` (an example outside the reference), `<Tasks />`, `<AudioKeys />`, `<SourceFile name="..." />`, and `{FACTS.languages}` / `{CACHE.cdn}` for a count or a header.

Keep examples real: fetch them from the API and trim (`"..."` ends a trimmed string or array, a `"...": "..."` field marks an object shown in part), rather than invent fields. Quranic text and translations are quoted exactly as the API returns them: paste the Arabic from the answer and do not retype it, because the order of its marks matters and the check compares it character for character.

## Checks

```bash
npm run check          # build, then the two checks
npm run check:site     # the build in dist/, no network
npm run check:api      # the docs against the live API
```

- **`check:site`**: every internal link, `#anchor` and `?try=` form in both languages; the English and Arabic pages side by side (same pages, operations, tables, code blocks), and the Arabic ones with their search dialog and copy buttons in Arabic; every operation on its page with what its **Try it** form needs, and on All endpoints, whose index lists every form of every request with its method and its copy button; a Markdown copy for every page with nothing left of its components; `/llms.txt` at most 8 KB and `/llms-small.txt` between 10 and 15 KB, each naming every request; the two OpenAPI files; a count written by hand (frontmatter, the social cards) against `FACTS`. The deploy workflow runs it: a build that fails is not published.
- **`check:api`**: QuranEnc's OpenAPI document against the records (operations, paths, parameters, required, status codes); every example against the live answer, field for field; every documented error and edge case; `FACTS`, the translations with audio and the `Cache-Control` headers; every QuranEnc address in the pages and the recipes. It only reads: the note endpoint is never called, and files are asked for with `HEAD`. `.github/workflows/check.yml` runs it every Monday. A "note" in its output is an example that fell behind a newer version of a translation.

## The OpenAPI documents

QuranEnc publishes its own spec at `https://quranenc.com/openapi.json`. `npm run build` copies it twice, and neither copy is committed:

- `public/openapi.json`: the whole document.
- `public/openapi-readonly.json`: without `POST /translations/note`, for the OpenAPI page's client. A note reaches human reviewers, so the docs offer no button to send one.

Both copies get one field that QuranEnc's document does not have: `externalDocs`, the address of these docs (`src/site.mjs`), so a tool that reads a copy finds them. If QuranEnc's document comes to name its own, the script keeps that one.

## What the build produces

```bash
npm run build          # -> dist/
```

- The pages, with a search index (Pagefind) and a sitemap.
- Every page as Markdown beside it: `/reference/ayat.md`, `/ar/reference/ayat.md`, `/index.md`.
- `/llms.txt` (a quick reference that stands on its own, then the links), `/llms-small.txt` (every operation in short) and `/llms-full.txt` (every page), in English.
- `/openapi.json`, `/openapi-readonly.json`, `/examples/<file>` and `/robots.txt`.

## Search engines and AI assistants (SEO / GEO)

What each page carries, beyond what Starlight gives (canonical URL, `hreflang` between English and Arabic, sitemap, Open Graph description):

- **Titles**: the heading on the page stays short ("Ayat"); its `<title>` and social-card title say what it is about, from `titles` in `src/seo.ts`. Keep page descriptions under about 160 characters.
- **Social cards**: `public/og.png` and `public/og-ar.png` (1200x630), set as `og:image` / `twitter:image` per language. Regenerate them with `node scripts/og-cards.mjs . scripts/og-cards.json` when their wording changes (it needs a font with Arabic, such as Segoe UI on Windows).
- **JSON-LD** (`src/routeData.ts`, facts in `src/seo.ts`): the publisher (Organization) and the site (WebSite) on every page; the API (WebAPI) on the home pages; on the others a TechArticle with its breadcrumb trail, an APIReference on the reference pages, the recipe's code (SoftwareSourceCode) on the recipes; and on the FAQ, a FAQPage built from its `###` questions, so a new question there is picked up by itself.
- **Freshness**: `lastUpdated` shows each page's last change from git; the deploy workflow checks out the full history for it.
- **For assistants**: `/llms.txt`, linked from every page; each page's Markdown copy as `<link rel="alternate" type="text/markdown">`, with the **Copy page for AI** and **View as Markdown** buttons; `rel="service-desc"` to `/openapi.json`.
- **robots.txt** allows every crawler, AI crawlers included. It only takes effect at a domain's root, so on GitHub Pages it waits for a custom domain; the sitemap is linked from every page meanwhile.

After a change, check the JSON-LD with Google's [Rich Results Test](https://search.google.com/test/rich-results) on a live page.

## Publish

The site is published on GitHub Pages; `.github/workflows/deploy.yml` builds, checks and deploys it on every push to `main`. The repository's Pages source must be set to **GitHub Actions** (Settings > Pages > Build and deployment > Source), not *Deploy from a branch*.

Because it is a project site, everything lives under the repository's name (`base` in `astro.config.mjs`). Write links in the pages as `/reference/ayat/` anyway: `src/plugins/rehype-base-links.mjs` adds the base to links in the pages, the components to theirs, and `src/routeData.ts` to the hero buttons.

### Moving to a custom domain

To serve the docs from `docs.quranenc.com`, nothing in the code changes:

1. **DNS**, at the domain's registrar: a `CNAME` record, `docs` -> `islamiccontent.github.io`.
2. **GitHub**, Settings > Pages > Custom domain: `docs.quranenc.com`, then **Enforce HTTPS** once the certificate is issued.
3. **GitHub**, Settings > Secrets and variables > Actions > Variables: `SITE` = `https://docs.quranenc.com` and `BASE` = `/`.
4. Run the deploy workflow again. Canonical links, the sitemap, `robots.txt`, the llms files, the OpenAPI files and every Markdown link then carry the new address.
5. The social cards print the site's address: change `url` in `scripts/og-cards.json`, run `node scripts/og-cards.mjs . scripts/og-cards.json` and commit the two images.

GitHub Pages redirects the old `islamiccontent.github.io/Quran-Enc-Docs/...` addresses to the domain by itself. To try the build locally: `SITE=https://docs.quranenc.com BASE=/ npm run build`. On Windows use PowerShell, `$env:SITE='https://docs.quranenc.com'; $env:BASE='/'; npm run build`, because Git Bash turns `BASE=/` into a folder path.

## When the API changes

`npm run check:api` (or its weekly run) says what changed. Then:

1. Change the operation's record in `src/data/operations.mjs`: its page, All endpoints and the llms files follow. A count goes in `FACTS`.
2. Change what a page says by hand, in both languages.
3. Add a dated entry to `changelog.md` in both languages.
4. `npm run check`, then push: the build picks up QuranEnc's current `openapi.json` by itself.
