// A shorter form of a documented response, for the compact reference
// ("All endpoints", /llms-small.txt). It is derived from the full example, so
// the two cannot disagree: a list of objects keeps its first item, a long
// text its first words. `...` marks every cut, as in the full examples.

const MAX_TEXT = 90;
const MAX_LINE = 100;

function shorten(value) {
  if (typeof value === 'string') {
    if (value.length <= MAX_TEXT) return value;
    return value.slice(0, value.lastIndexOf(' ', MAX_TEXT)).replace(/[ .]+$/, '') + ' ...';
  }
  if (Array.isArray(value)) {
    const first = value[0];
    const ofObjects = first !== null && typeof first === 'object';
    return ofObjects && value.length > 1 ? [shorten(first), '...'] : value.map(shorten);
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, shorten(v)]));
  }
  return value;
}

// One line when it fits, one entry per line when it does not.
function format(value, indent = '') {
  const isList = Array.isArray(value);
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  const entries = isList
    ? value.map((v) => (inner) => format(v, inner))
    : Object.entries(value).map(([key, v]) => (inner) => `${JSON.stringify(key)}: ${format(v, inner)}`);
  const [open, close] = isList ? ['[', ']'] : ['{', '}'];
  if (!entries.length) return open + close;
  const flat = entries.map((entry) => entry('')).join(', ');
  if (!flat.includes('\n') && indent.length + flat.length + 4 <= MAX_LINE) {
    return isList ? `[${flat}]` : `{ ${flat} }`;
  }
  const inner = indent + '  ';
  return `${open}\n${entries.map((entry) => inner + entry(inner)).join(',\n')}\n${indent}${close}`;
}

/** @param {string} json  a documented response  @returns {string} */
export const compactJson = (json) => format(shorten(JSON.parse(json)));
