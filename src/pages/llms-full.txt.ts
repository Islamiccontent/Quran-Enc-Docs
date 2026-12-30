// /llms-full.txt: every English page in one file (src/lib/llms.mjs).
import type { APIRoute } from 'astro';
import { llmsFull } from '../lib/llms.mjs';
import { docsUrlOf, EXAMPLES, loadPages } from '../lib/site';

export const GET: APIRoute = async (context) => {
  const pages = (await loadPages()).filter((page) => page.lang === 'en');
  return new Response(llmsFull({ docsUrl: docsUrlOf(context), examples: EXAMPLES, pages }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
