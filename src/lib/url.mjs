// Builds a request URL from a path template and parameter values. On its own,
// with no data behind it, so the "Try it" form in the browser can use it too.
//
//   buildUrlFrom({ base, template: '/translation/aya/{key}/{sura}', params }, values)
//
// - A path parameter with no value drops its segment: `/list/{language}`
//   becomes `/list`.
// - `pad` zero-pads a number (the audio files: sura 2 is `002`).
// - Query parameters with no value are left out.

const empty = (v) => v === undefined || v === null || v === '';

export function buildUrlFrom({ base, template, params }, values = {}) {
  const byName = Object.fromEntries(params.map((p) => [p.name, p]));
  const show = (name) => {
    const pad = byName[name]?.pad;
    const value = String(values[name]).trim();
    return encodeURIComponent(pad ? value.padStart(pad, '0') : value);
  };
  const path = template.replace(/(\/?)\{(\w+)\}/g, (_, slash, name) => (empty(values[name]) ? '' : slash + show(name)));
  const query = params
    .filter((p) => p.in === 'query' && !empty(values[p.name]))
    .map((p) => `${encodeURIComponent(p.name)}=${show(p.name)}`)
    .join('&');
  return base + path + (query ? '?' + query : '');
}
