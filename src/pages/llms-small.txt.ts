// /llms-small.txt: every operation in a few lines (src/lib/llms.mjs).
import type { APIRoute } from 'astro';
import { llmsSmall } from '../lib/llms.mjs';
import { docsUrlOf, EXAMPLES } from '../lib/site';

export const GET: APIRoute = (context) =>
  new Response(llmsSmall({ docsUrl: docsUrlOf(context), examples: EXAMPLES }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
