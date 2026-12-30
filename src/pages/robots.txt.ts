// /robots.txt. Everything is public: search engines and AI crawlers are
// welcome. The sitemap's address follows the site's own (SITE and BASE in
// astro.config.mjs), so it stays right on a custom domain.
//
// Crawlers read robots.txt only at a domain's root: under a base path
// (GitHub Pages project site) this file waits for the custom domain, and the
// sitemap is linked from every page meanwhile.
import type { APIRoute } from 'astro';
import { docsUrlOf } from '../lib/site';

export const GET: APIRoute = (context) =>
  new Response(
    `# QuranEnc API docs. Everything is public: search engines and AI crawlers
# are welcome.
# AI systems may search, answer from and train on the content, without changing it:
# see /license/ in these docs.
User-agent: *
User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ClaudeBot
User-agent: Claude-SearchBot
User-agent: PerplexityBot
User-agent: Google-Extended
Content-Signal: search=yes, ai-input=yes, ai-train=yes
Allow: /

Sitemap: ${docsUrlOf(context)}/sitemap-index.xml
`,
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
