// Where the docs are published. astro.config.mjs builds the site for this
// address, scripts/public-openapi.mjs writes it into the OpenAPI files and
// scripts/check-site.mjs checks the build against it.
//
// By default a project site on GitHub Pages, under the repository's name. For
// a custom domain at its root, set SITE and BASE=/ where the site is built
// (README, "Moving to a custom domain"), or change the two defaults here.
export const site = process.env.SITE || 'https://islamiccontent.github.io';
export const base = process.env.BASE || '/Quran-Enc-Docs';

/** The address of the home page, without its closing slash. */
export const docsUrl = site + base.replace(/\/$/, '');
