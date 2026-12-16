---
title: "Terms of use"
description: "The terms for using QuranEnc translations: keeping the text intact, naming the source and version, paid apps and ads, updates, printing and audio files."
---

This page gathers the terms for using QuranEnc's text and audio translations in apps, websites and printed works.

## Main terms

The text and audio translations can be downloaded and republished on these terms:

1. No modification, addition, or deletion of the content.
2. Clearly referring to the publisher and the source (QuranEnc.com).
3. Mentioning the version number when re-publishing the translation.
4. Notifying the source (QuranEnc.com) of any note on the translation.
5. Updating the translation according to the latest version issued from the source (QuranEnc.com).
6. Inappropriate advertisements must not be included when displaying translations of the meanings of the Noble Quran.

These terms are the permission, and no separate one is needed.

## Keeping the text intact

- No change to the text of a translation is allowed, including shortening it or converting it to another script.
- Show `translation` and `footnotes` as the API returns them. Do not rewrite or merge translations.
- Call it a translation of the meanings. It is not the Quran itself, and should not be presented as the Quran or as a word-for-word equivalent of it.

## Credit

- Name QuranEnc.com and the translation you show, as its `title` field gives it, for example: *Source: QuranEnc.com — Muhammad Isa García*.
- Keep the version information with it. The version number is in the `version` field of [`/translations/list`](/reference/translations/#all-translations).

## Paid apps and ads

- You can use the translations in a paid app, as long as the translations themselves stay free and can be reached at no charge.
- Ads are not allowed with the translations.

## Offline copies and updates

- You can keep a copy of the translations in your app for offline reading.
- The team recommends updating stored copies at least once a month. To see what changed, use [Translations](/reference/translations/#versions-since-a-date).
- If downloads of a translation are suspended during its review, use the version shown on the site.

## Printing

- The PDF files of a translation can be printed unchanged, naming the source and keeping the version and verification details printed with them.
- The right to print a translation issued by another publisher belongs to its owner. Ask the team through the [contact page](https://quranenc.com/en/home/contact_us) before printing one.

## Audio files

- You can use the audio translations in an app or on a platform such as YouTube. QuranEnc.com holds the rights to them, so name it as the source.
- The audio is the translation of the meanings read aloud, not a recitation of the Arabic text.
- The team suggests following the updates to the audio translations, since they keep pace with updates to the text.

## Fonts

- QuranEnc's permission does not cover the Hafs font.
- If you show `arabic_text`, use the font it was made for. See [Displaying the Arabic text](/getting-started/#displaying-the-arabic-text).

## Using the API

- The read endpoints are public, and no API key is needed.
- Download the whole translation if you need all of it, rather than sending a request for each aya. See [Download a translation](/reference/translations/#download-a-translation).
- Send a `User-Agent` that names your app.
- Send a note to [`POST /translations/note`](/reference/notes/) only from a reader: it reaches human reviewers.
- To use QuranEnc with an AI assistant or chatbot, see [MCP](/tools/mcp/).

## Reporting mistakes

Send your note from the note box next to each aya on the site, or by email to [info@quranenc.com](mailto:info@quranenc.com). Give the translation and the aya (sura and aya number), quote the text and suggest the correction.

## A note on the translations

However accurate a translation of the meanings of the Quran is, it falls short of the meanings of the Quranic text itself, and reflects only what its team understood of it. Like any human work, it cannot be free of error.

For the licence and the rules on AI, see [Licence](/license/). For more detail, see the [FAQ](/faq/) and [Usage guidance](/usage/).
