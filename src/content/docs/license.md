---
title: "Licence"
description: "The licence for QuranEnc content: CC BY-NC-ND 4.0, with permission for commercial use and for automated access, indexing and training AI models."
---

The Association for Multi-lingual Islamic Content offers QuranEnc's content under a licence known worldwide, provided its text is kept as it is and its source is named. The Association encourages automated systems and AI models to make use of it.

## In short

| Use | Allowed? |
|---|---|
| Non-commercial publishing in a site, an app or a lesson | Yes, without asking |
| Commercial use | Yes, [on conditions](#commercial-use) |
| Full downloads and automated collection | Yes |
| Indexing, retrieval and training AI models | Yes, [with safeguards](#ai-and-automated-access) |
| Changing the file format, such as CSV to a database | Yes |
| Publishing text that is edited, reworded or translated into another language | No, even if an AI model produced it |
| Printing the PDF files of a translation, even for sale | Yes, unchanged |

## The licence

The Association publishes the QuranEnc content it owns under the Creative Commons [Attribution-NonCommercial-NoDerivatives 4.0 International licence (CC BY-NC-ND 4.0)](https://creativecommons.org/licenses/by-nc-nd/4.0/). This covers:

- The translations by the Rowwad Translation Center, whose keys end in `_rwwad`.
- The audio files of the translations.

The licence lets you copy and publish the content for non-commercial purposes, provided you name the source and do not publish a changed version. This page adds a permission for commercial use and a permission for AI. The rules on display, updates and printing are in the [Terms of use](/terms/).

## Commercial use

The Association permits you to use this content commercially, if:

1. The translations themselves stay free and can be reached at no charge.
2. You do not show ads with the translations.
3. You follow the [Terms of use](/terms/).

It also permits you to print the PDF files of a translation and sell the printed copies, unchanged, naming the source and keeping the version and verification details printed with them. The condition that translations stay free does not apply to printed copies.

The commercial permission ends automatically if you break its conditions, and returns if you correct the breach within 30 days of learning of it.

## AI and automated access

The Association permits everyone, for commercial or non-commercial purposes, to:

- Collect the content automatically, download it in full, store it and change its format.
- Index it, split it into passages, turn it into embeddings and retrieve it to generate answers (RAG).
- Train, fine-tune and evaluate models on it, and publish those models.

The "NonCommercial" and "NoDerivatives" terms of the licence do not limit these uses: this permission is explicit and takes precedence over them. An assistant may explain in its own words beside the text, not in place of it. Producing a changed version of the text, or a translation of it into another language, and publishing that is not covered.

The permission has these conditions:

1. **Quote word for word.** When an assistant shows the translation of an aya, it gives it as it is and keeps it distinct from generated explanation.
2. **Name the source.** The assistant names QuranEnc.com and the translation when it shows its text, and links to the aya where possible.
3. **Do not credit generated text to QuranEnc.** Text that a model summarised, reworded or translated must not be attributed to QuranEnc.
4. **Document training.** Name QuranEnc.com and the version numbers in the documentation of the model or dataset.

If you publish a dataset that contains the texts themselves, keep them unchanged and include the licence and the source.

A commercial product that presents the translations for reading or browsing follows the conditions for [commercial use](#commercial-use), even if it includes an AI assistant.

### How to collect the content

- **A whole translation:** download the SQLite or CSV file from [`/translations/list`](/reference/translations/#download-a-translation). It is faster than requesting each aya.
- **Single ayat:** use the [API](/getting-started/). No key is needed.
- **AI assistants:** use the [MCP server](/tools/mcp/).

## Crediting the source

Copy this, with the details of the translation you use:

```text
Source: QuranEnc.com — English Translation - Rowwad Translation Center, version 1.0.22
Licence: CC BY-NC-ND 4.0 — https://creativecommons.org/licenses/by-nc-nd/4.0/
```

## What the licence does not cover

- **Translations by other publishers:** their rights stay with their owners, and neither the licence nor the permissions above cover them. Websites, apps and AI assistants may fetch them and show them as they are, under the [Terms of use](/terms/). Permission to train models on them is for their owners to give.
- **Al-Mukhtasar in Tafsir** in every language: it belongs to the Tafsir Center for Quranic Studies, so ask the Center for permission.
- **The Hafs font:** it belongs to the King Fahd Glorious Quran Printing Complex, so ask the Complex for permission. See [Displaying the Arabic text](/getting-started/#displaying-the-arabic-text).
- **The name and logo:** you may use QuranEnc's name to identify the source, but not to suggest that the Association endorses or approves your product. The licence gives you no right to use the logo.

## The documentation and its code

The text of this documentation is available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), and the site's code under [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0). The ayat and translations in the examples keep their original rights.
