// /llms.txt: the quick reference and the list of pages (src/lib/llms.mjs).
import type { APIRoute } from 'astro';
import { llmsTxt } from '../lib/llms.mjs';
import { docsUrlOf } from '../lib/site';

export const GET: APIRoute = (context) =>
  new Response(llmsTxt({ docsUrl: docsUrlOf(context) }), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
