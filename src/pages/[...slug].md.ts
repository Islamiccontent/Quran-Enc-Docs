// Every page as plain Markdown, beside its HTML: /reference/ayat.md,
// /ar/reference/ayat.md, /index.md. The "Copy page for AI" button copies this
// file, and /llms.txt links to it.
import type { APIRoute, GetStaticPaths, InferGetStaticPropsType } from 'astro';
import { pageMarkdown } from '../lib/markdown.mjs';
import { mdName } from '../lib/paths.mjs';
import { docsUrlOf, EXAMPLES, loadPages } from '../lib/site';

export const getStaticPaths = (async () =>
  (await loadPages()).map((page) => ({ params: { slug: mdName(page.slug) }, props: { page } }))) satisfies GetStaticPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;

export const GET: APIRoute<Props> = (context) => {
  const { page } = context.props;
  const markdown = pageMarkdown(page, { lang: page.lang, docsUrl: docsUrlOf(context), examples: EXAMPLES });
  return new Response(markdown, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
