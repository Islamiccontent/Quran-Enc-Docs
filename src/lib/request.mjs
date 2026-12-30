// What an operation looks like on a page: its URL, its code samples, the
// words for a parameter's status and for an error. Shared by the page
// components and by the Markdown the site publishes, so both say the same.
import { API_BASE, AUDIO_BASE, opById } from '../data/operations.mjs';
import { UI } from '../data/ui.mjs';
import { compactJson } from './json.mjs';
import { buildUrlFrom } from './url.mjs';

/** Audio files live on another host than the JSON API. */
export const baseOf = (op) => (op.kind === 'audio' ? AUDIO_BASE : API_BASE);

/** The paths as the docs show them: `display` puts a required query parameter in view. */
export const displayPaths = (op) => (op.display ? [op.display] : op.paths);

/** What the "Try it" form needs to build a request: the same template and rules as `buildUrl`. */
export const requestOf = (op) => ({
  base: baseOf(op),
  template: op.paths[op.paths.length - 1],
  params: op.params.map(({ name, in: where, pad }) => ({ name, in: where, pad })),
});

/** The full URL of a request. With no values, the documented example. */
export const buildUrl = (op, values = op.example.values) => buildUrlFrom(requestOf(op), values);

/**
 * What the "Try it" form needs besides: the example's values, which the code
 * samples show, and the text in them that follows the form or belongs to the
 * example alone (`echo` and `ofExample` in src/data/operations.mjs).
 */
export const formOf = (op) => ({ ...requestOf(op), example: op.example.values, echo: op.echo ?? [], ofExample: op.ofExample ?? [] });

/** "required, path" / "اختياري، في رابط الطلب". Body fields have no place to name. */
export function paramStatus(param, lang) {
  const t = UI[lang];
  const need = param.required ? t.required : t.optional;
  return param.in === 'body' ? need : need + t.sep + t.in[param.in];
}

/** Code samples: the operation's own, or curl, JavaScript and Python for its example. */
export function samples(op) {
  if (op.samples) return op.samples;
  const url = buildUrl(op);
  const js = [`const res = await fetch("${url}");`, 'if (!res.ok) throw new Error(`HTTP ${res.status}`);', 'const data = await res.json();', op.use.js];
  const python = ['import requests', '', `r = requests.get("${url}")`, 'r.raise_for_status()', 'data = r.json()', op.use.python];
  return [
    { label: 'curl', lang: 'bash', code: `curl "${url}"` },
    { label: 'JavaScript', lang: 'js', code: js.join('\n') },
    { label: 'Python', lang: 'python', code: python.join('\n') },
  ];
}

/** The language of the example's response: JSON, or the headers of a file. */
export const responseLang = (op) => op.example.responseLang ?? 'json';

/** The request of an operation's example in one block: a `GET` line, or the write endpoint's first code sample. */
export const exampleRequest = (op) => (op.write ? op.samples[0] : { lang: 'http', code: `GET ${buildUrl(op)}` });

/** The example's response in its short form. */
export const exampleResponse = (op) => (op.example.responseLang ? op.example.response : compactJson(op.example.response));

/** When an error happens, with the body it answers (a 404's is `""`, which its operation explains). */
export function errorWhen(error, lang) {
  const body = error.body ? ` ${UI[lang].body} \`${error.body}\`` : '';
  return error.when[lang] + body;
}

/** The write endpoint lists its success too, so its table is "Responses". */
export const errorsTitle = (op, lang) => (op.write ? UI[lang].responses : UI[lang].errors);

/** Where an operation is documented: `/reference/ayat/#a-single-aya`, `/ar/...`. */
export function opHref(op, lang) {
  const anchor = op.anchor[lang];
  return `${lang === 'ar' ? '/ar' : ''}/${op.page}/${anchor ? '#' + anchor : ''}`;
}

/** The same place with the operation's "Try it" form open (src/scripts/actions.ts reads `?try=`). */
export const tryHref = (op, lang) => opHref(op, lang).replace(/#|$/, (hash) => `?try=${op.id}${hash}`);

/** Where a task's link goes: its own `href`, or its operation's section. */
export const taskHref = (task, lang) => task.href?.[lang] ?? opHref(opById(task.op), lang);
