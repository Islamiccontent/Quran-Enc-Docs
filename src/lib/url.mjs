// Builds a request URL from a path template and parameter values, and the
// text the code samples echo from those values. On its own, with no data
// behind it, so the "Try it" form in the browser can use it too.
//
//   buildUrlFrom({ base, template: '/translation/aya/{key}/{sura}', params }, values)
//
// - A path parameter with no value drops its segment: `/list/{language}`
//   becomes `/list`.
// - `pad` zero-pads a number (the audio files: sura 2 is `002`).
// - Query parameters with no value are left out.
// - A value is encoded in full, `!'()*` too: the URL goes into the code
//   samples, inside quotes, whatever a reader typed or a shared link carried.

const empty = (v) => v === undefined || v === null || v === '';
const encode = (text) => encodeURIComponent(text).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());

/**
 * A value as a literal for the code samples: a whole number as it is, anything
 * else in quotes. `echoOf(['({key}, {sura})'], params, values)` gives
 * `("english_rwwad", 2)`. A parameter with `pad` is a number.
 */
export function echoOf(templates, params, values = {}) {
  const numeric = new Set(params.filter((p) => p.pad).map((p) => p.name));
  const literal = (name) => {
    const value = String(values[name] ?? '').trim();
    return numeric.has(name) && /^\d+$/.test(value) ? String(Number(value)) : JSON.stringify(value);
  };
  return templates.map((template) => template.replace(/\{(\w+)\}/g, (_, name) => literal(name)));
}

export function buildUrlFrom({ base, template, params }, values = {}) {
  const byName = Object.fromEntries(params.map((p) => [p.name, p]));
  const show = (name) => {
    const pad = byName[name]?.pad;
    const value = String(values[name]).trim();
    return encode(pad ? value.padStart(pad, '0') : value);
  };
  const path = template.replace(/(\/?)\{(\w+)\}/g, (_, slash, name) => (empty(values[name]) ? '' : slash + show(name)));
  const query = params
    .filter((p) => p.in === 'query' && !empty(values[p.name]))
    .map((p) => `${encode(p.name)}=${show(p.name)}`)
    .join('&');
  return base + path + (query ? '?' + query : '');
}
