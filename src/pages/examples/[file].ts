// The recipe files themselves, so a reader can open a working example or
// take the script: /examples/mushaf-reader.html, /examples/sync-translations.mjs.
// Served from src/examples, the same copy the recipe pages show.
import type { APIRoute, GetStaticPaths } from 'astro';
import { EXAMPLES } from '../../lib/site';

const TYPES: Record<string, string> = { html: 'text/html', mjs: 'text/javascript' };

export const getStaticPaths = (() => Object.keys(EXAMPLES).map((file) => ({ params: { file } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => {
  const file = params.file!;
  return new Response(EXAMPLES[file], { headers: { 'Content-Type': `${TYPES[file.split('.').pop()!]}; charset=utf-8` } });
};
