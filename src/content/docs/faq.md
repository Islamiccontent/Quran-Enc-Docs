---
title: "FAQ"
description: "Answers to what developers ask QuranEnc most: using the translations, paid apps and ads, credit, versions, downloads, audio, the Hafs font and mistakes."
---

The questions developers and publishers ask QuranEnc most often, from the messages the team has received since 2019, most common first. The answers follow QuranEnc's published terms and the team's replies.

## Using the translations

### Can I use QuranEnc translations in my app or website?

Yes. The text and audio translations can be downloaded and republished on the terms QuranEnc publishes on its site:

1. No modification, addition, or deletion of the content.
2. Clearly referring to the publisher and the source (QuranEnc.com).
3. Mentioning the version number when re-publishing the translation.
4. Notifying the source (QuranEnc.com) of any note on the translation.
5. Updating the translation according to the latest version issued from the source (QuranEnc.com).
6. Inappropriate advertisements must not be included when displaying translations of the meanings of the Noble Quran.

### Do I need to ask for permission first?

No separate permission is needed: the published terms above are the permission. QuranEnc's content may be republished and used on the terms and conditions listed.

### Which translation do you recommend?

The translation listed first is the recommended one, in every language.

### Can I shorten, edit or transliterate a translation?

No change to the text of a translation is allowed.

## Paid apps and ads

### Can I use the translations in a paid app?

Yes, as long as the translations themselves stay free and can be reached at no charge.

### Can I show ads in my app?

Ads are not allowed with the translations.

## Credit and versions

### How do I credit QuranEnc?

Name QuranEnc.com and the translation you show, as its `title` field gives it, for example: *Source: QuranEnc.com — Muhammad Isa García*. Keep the version information with it.

### Where do I find the version number?

For the available translations, in the `version` (version number) and `last_update` (date of the last update) fields of [`/translations/list`](/reference/translations/#all-translations) or [`/translations/updates`](/reference/translations/#one-translations-version). The download file names carry it too: `english_saheeh_v1.1.2-csv.1.csv` is version `1.1.2`. In a downloaded translation file, the details are in the first field of the file. Translations that are not available show no version number until they are released.

### Can I keep a copy of the translations in my app for offline reading?

Yes. The translations are corrected and improved continuously, so the team recommends updating stored copies at least once a month. To follow the updates, see [Translations](/reference/translations/#versions-since-a-date).

### Why can't I download some translations?

The QuranEnc.com team wants the copies it offers to be accurate, so downloads of some translations are suspended until their review and improvement are finished, and they are then published again with a new version number. Until then, the team suggests using the version shown on the site.

## Data, audio and fonts

### Is there an API? Do I need a key?

Yes, and you do not need an API key: every read endpoint is public. Start with [Getting started](/getting-started/).

### Can I download a whole translation?

Yes. Every translation is available as SQLite and CSV, and most also as XML, Excel, EPUB or PDF. The links are in [`/translations/list`](/reference/translations/#download-a-translation). Use them rather than sending the API a request for each of the 6236 ayat.

### Can I print a translation?

The PDF files of a translation can be printed unchanged, naming the source and keeping the version and verification details printed with them. The right to print a translation issued by another publisher belongs to its owner: ask the team through the [contact page](https://quranenc.com/en/home/contact_us) before printing one.

### Can I use the audio translations, for example in an app or on YouTube?

Yes. QuranEnc.com holds the rights to these audio files, so please name QuranEnc.com as the source. The team offers the recordings per aya or per sura, with or without the Arabic recitation; the API documents the [per-aya files](/reference/audio/).

The audio files are documented with each version, to keep pace with updates to the text. The team therefore suggests following the updates to the audio translations as well.

### Do you have recitations of the Arabic Quran?

QuranEnc's audio is the translation of the meanings read aloud, not a recitation of the Arabic text. For recitations in Arabic, the team points to dedicated platforms such as [mp3quran.net](https://mp3quran.net).

### Can I use the Hafs font from Hafs_20.zip in my app?

QuranEnc's permission for its content does not cover the Hafs font. For its source, see [Displaying the Arabic text](/getting-started/#displaying-the-arabic-text).

## Mistakes and AI

### How do I report a mistake in a translation?

From the site, with the note box next to each aya, or from your app, with [`POST /translations/note`](/reference/notes/) when a reader wants to send a note. Give the translation and the aya (sura and aya number), quote the text and suggest the correction. Reporting notes to the source is one of the terms. You can also send notes by email to [info@quranenc.com](mailto:info@quranenc.com).

### Can I use QuranEnc with an AI assistant or chatbot?

Yes, through the operator's unified MCP server, which gives AI assistants the Quran with its translations, hadiths and the IslamHouse library together. See [MCP](/tools/mcp/).
