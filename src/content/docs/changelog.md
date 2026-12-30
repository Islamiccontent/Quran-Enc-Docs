---
title: "Changelog"
description: "Changes to the public API since these docs were written, newest first."
---

Changes to the public API since these docs were written, newest first.

## 2026-12-30

The docs were checked against the live API, request by request. What differs from the first edition:

- **79 translations in 59 languages** (77 in 57 before). Sura names stay at 82 languages.
- **A new field, `audio_path`,** on every item of `/translations/list`: the address of the translation's audio files, `null` when it has none. The 13 translations with audio are the ones that have it. See [Audio](/reference/audio/#translations-with-audio).
- **Caching.** The lists carry `Cache-Control: public, max-age=300, s-maxage=3600`, not `no-store` as these docs said; the sura and aya answers do carry `no-store`. See [Limits and caching](/reliability/#caching).
- No endpoint and no field was removed.

In the docs themselves:

- Each operation now has its request with a copy button, a **Try it** form, its errors and its related operations, and [All endpoints](/reference/all/) shows them all on one page.
- Three complete examples: [a translated mushaf](/recipes/mushaf-reader/), [an audio player](/recipes/audio-player/) and [a script that keeps translations in sync](/recipes/sync-translations/).
- [Limits and caching](/reliability/): limits, cache headers, versions and service status.
- For assistants: [/llms.txt](/llms.txt) is now a quick reference that stands on its own, [/llms-small.txt](/llms-small.txt) is about 12 KB (62 KB before), every page has a `.md` copy and a **Copy page for AI** button.
- [/openapi.json](/openapi.json) is now QuranEnc's whole document. The copy without the note endpoint, which the [OpenAPI page](/reference/openapi/) renders, moved to [/openapi-readonly.json](/openapi-readonly.json). Both now link to these docs in `externalDocs`.
- A **Try it** form now marks an answer its fields no longer ask for as the previous request's, the code samples beside it follow its fields, and **Copy link to this form** copies a link that reopens the form with its values.
- The `404` of the sura and aya endpoints is described as it is: the two bytes `""`, an empty JSON string, where these docs said the body was empty. See [Errors](/getting-started/#errors).

## 2026-11-27

These docs were written. They describe the API as it is on this date:

- Version 1 of the API under `https://quranenc.com/api/v1`: 77 translations in 57 languages, with their versions and download files; a whole sura or a single aya in a translation, with the Arabic text and footnotes; sura names in 82 languages.
- Per-aya audio for 13 translations on `d.quranenc.com`.
- `POST /translations/note` for readers' notes.
- QuranEnc's OpenAPI document at `https://quranenc.com/openapi.json`, rendered on the [OpenAPI page](/reference/openapi/) without the note endpoint, and these pages as Markdown at [/llms.txt](/llms.txt).
