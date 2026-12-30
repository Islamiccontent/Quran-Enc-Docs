// The pages as plain Markdown, for readers that are not browsers: each page's
// `.md` copy, the "Copy page for AI" button and the llms files.
//
// A page's Markdown is built from its source, not from its HTML, so it reads
// as it was written: no navigation, no anchors, no wrapped tables. What the
// page draws with a component is written out from the same data the component
// uses:
//
//   <Operation id="...">  the whole operation (src/data/operations.mjs)
//   <Sample op="...">     one of its examples
//   <AllEndpoints />      every operation, compact
//   <Tasks />             the home page's common tasks (src/data/tasks.mjs)
//   <AudioKeys />         the translations that have audio
//   <SourceFile name>     a recipe's code (src/examples)
//
// Links between pages become absolute links to the Markdown copies.
import { AUDIO_KEYS, CACHE, FACTS, GROUPS, operations, opById } from '../data/operations.mjs';
import { TASKS } from '../data/tasks.mjs';
import { UI } from '../data/ui.mjs';
import { mdLink } from './paths.mjs';
import {
  baseOf,
  buildUrl,
  displayPaths,
  errorsTitle,
  errorWhen,
  exampleRequest,
  exampleResponse,
  opHref,
  paramStatus,
  responseLang,
  samples,
  taskHref,
} from './request.mjs';

const fence = (lang, code) => '```' + lang + '\n' + code + '\n```';
const requestLines = (op) => displayPaths(op).map((path) => `\`${op.method} ${baseOf(op)}${path}\``);
const sampleBlocks = (op) => samples(op).map((s) => `**${s.label}**\n\n${fence(s.lang, s.code)}`);

function paramTable(op, lang) {
  const t = UI[lang];
  const name = op.params[0].in === 'body' ? t.field : t.parameter;
  const rows = op.params.map((p) => `| \`${p.name}\` | ${paramStatus(p, lang)} | ${p.description[lang]} |`);
  return [`| ${name} | ${t.status} | ${t.description} |`, '|---|---|---|', ...rows].join('\n');
}

function errorTable(op, lang) {
  const t = UI[lang];
  const rows = op.errors.map((e) => `| \`${e.status}\` | ${errorWhen(e, lang)} | ${e.handle?.[lang] ?? ''} |`);
  return [`| ${t.code} | ${t.when} | ${t.handle} |`, '|---|---|---|', ...rows].join('\n');
}

const relatedLinks = (op, lang) =>
  op.related.map((id) => `[${opById(id).title[lang]}](${opHref(opById(id), lang)})`).join(UI[lang].sep);

/** An operation in full, as its reference page shows it. `slot` is the page's own text inside the block. */
function operationMarkdown(op, lang, slot = '') {
  const t = UI[lang];
  return [
    op.summary[lang],
    requestLines(op).join('  \n'),
    op.params.length ? paramTable(op, lang) : '',
    ...sampleBlocks(op),
    `**${t.response}**\n\n${fence(responseLang(op), op.example.response)}`,
    slot.trim(),
    op.errors.length ? `**${errorsTitle(op, lang)}**\n\n${errorTable(op, lang)}` : '',
    `**${t.related}** ${relatedLinks(op, lang)}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** An operation in a few lines: request, parameters, one example, errors. */
function compactOperation(op, lang, { details }) {
  const t = UI[lang];
  const request = exampleRequest(op);
  const params = op.params.map((p) => `- \`${p.name}\` (${paramStatus(p, lang)}): ${p.description[lang]}`);
  const errors = op.errors.map((e) => `- \`${e.status}\`: ${[errorWhen(e, lang), e.handle?.[lang]].filter(Boolean).join(' ')}`);
  return [
    `### ${op.title[lang]}`,
    requestLines(op).join('  \n'),
    op.summary[lang],
    params.join('\n'),
    `${t.example}:\n\n${fence(request.lang, request.code)}\n\n${fence(responseLang(op), exampleResponse(op))}`,
    errors.length ? `${errorsTitle(op, lang)}:\n\n${errors.join('\n')}` : '',
    details ? `[${op.write ? t.detailsOnly : t.details}](${opHref(op, lang)})` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}

/**
 * Every operation, group by group, in the compact form.
 * `details: false` leaves out the link from each operation to its section.
 */
export function allEndpointsMarkdown(lang, { details = true } = {}) {
  return GROUPS.map(({ page, title }) =>
    [`## ${title[lang]}`, ...operations.filter((op) => op.page === page).map((op) => compactOperation(op, lang, { details }))].join('\n\n'),
  ).join('\n\n');
}

/** One example of an operation: a named extra (its response only), or the main request and response. */
function sampleMarkdown(op, { name, compact }) {
  if (name) return fence('json', op.extras[name].response);
  return [...sampleBlocks(op), fence(responseLang(op), compact ? exampleResponse(op) : op.example.response)].join('\n\n');
}

function tasksMarkdown(lang) {
  return TASKS.map((task) => {
    const op = opById(task.op);
    return `- **[${task.title[lang]}](${taskHref(task, lang)})**: ${task.text[lang]}  \n  \`${op.method} ${buildUrl(op, task.values)}\``;
  }).join('\n');
}

const SOURCE_LANG = { html: 'html', mjs: 'js' };

const attrs = (text) => Object.fromEntries([...text.matchAll(/(\w+)(?:="([^"]*)")?/g)].map(([, name, value]) => [name, value ?? true]));

// Applies `change` to the text outside fenced code blocks; the code stays as written.
const outsideCode = (md, change) =>
  md
    .split(/(^```[^\n]*\n[\s\S]*?\n```[ \t]*$)/m)
    .map((part, i) => (i % 2 ? part : change(part)))
    .join('');

/**
 * A page's body as Markdown.
 * @param {string} body  the page's source, without its frontmatter
 * @param {{ lang: 'en' | 'ar', docsUrl: string, examples: Record<string, string> }} ctx
 */
export function bodyMarkdown(body, { lang, docsUrl, examples }) {
  const t = UI[lang];
  const op = (id) => {
    const found = opById(id);
    if (!found) throw new Error(`No operation "${id}" in src/data/operations.mjs`);
    return found;
  };
  const written = body
    // What the components draw, from the same data.
    .replace(/<Operation id="(\w+)"\s*(?:\/>|>([\s\S]*?)<\/Operation>)/g, (_, id, slot) => operationMarkdown(op(id), lang, slot))
    .replace(/<Sample ([^>]*?)\s*\/>/g, (_, text) => {
      const { op: id, name, compact } = attrs(text);
      return sampleMarkdown(op(id), { name, compact });
    })
    .replace(/<AllEndpoints\s*\/>/g, () => allEndpointsMarkdown(lang))
    .replace(/<Tasks\s*\/>/g, () => tasksMarkdown(lang))
    .replace(/<AudioKeys\s*\/>/g, () => AUDIO_KEYS.map((key) => `- \`${key}\``).join('\n'))
    .replace(/<SourceFile name="([^"]+)"\s*\/>/g, (_, name) => {
      if (!(name in examples)) throw new Error(`No file "${name}" in src/examples`);
      return `${fence(SOURCE_LANG[name.split('.').pop()], examples[name].trimEnd())}\n\n[${name}](/examples/${name})`;
    })
    // The request client of the OpenAPI page has no Markdown form.
    .replace(/<ScalarReference\s*\/>/g, '')
    // Asides (:::caution ... :::) as quotes.
    .replace(/^:::(note|tip|caution|danger)\n([\s\S]*?)\n:::$/gm, (_, kind, text) => `> **${t.aside[kind]}:** ${text.trim().replace(/\n/g, '\n> ')}`);

  return outsideCode(written, (text) =>
    text
      .replace(/^import .+ from .+$/gm, '')
      // Values the pages read from the shared source: {FACTS.translations}, {CACHE.cdn}.
      .replace(/\{(FACTS|CACHE)\.(\w+)\}/g, (_, table, name) => {
        const values = { FACTS, CACHE }[table];
        if (!(name in values)) throw new Error(`No ${table}.${name} in src/data/operations.mjs`);
        return values[name];
      })
      .replace(/<code[^>]*>([^<]*)<\/code>/g, '`$1`')
      // Cards: the title in bold, then the card's text.
      .replace(/<\/?CardGrid>\n?/g, '')
      .replace(/<Card title="([^"]+)"[^>]*>\s*([\s\S]*?)\s*<\/Card>/g, (_, title, inner) => `**${title}.** ${inner.replace(/^[ \t]+/gm, '')}\n`)
      .replace(/\]\((\/[^)\s]*)\)/g, (_, href) => `](${mdLink(href, docsUrl)})`),
  )
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * A whole page as Markdown: its title, where it is published, its text.
 * @param {{ slug: string, title: string, tagline?: string, body: string }} page
 */
export function pageMarkdown(page, ctx) {
  const url = `${ctx.docsUrl}/${page.slug}${page.slug ? '/' : ''}`;
  return [`# ${page.title}`, `${UI[ctx.lang].source} ${url}`, page.tagline ?? '', bodyMarkdown(page.body, ctx)].filter(Boolean).join('\n\n') + '\n';
}
