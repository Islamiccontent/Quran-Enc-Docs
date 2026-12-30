// Inline Markdown to HTML, for the short texts in src/data/operations.mjs:
// `code`, **bold** and [links](/path/). Nothing else is needed there, and the
// texts are ours, so this is a few replacements, not a Markdown parser.

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// A path in code may break before a slash on a narrow screen (custom.css
// turns these breaks off on a wide one, where the path moves whole to the next line).
const breakable = (code) => code.replace(/(?!^)\//g, '<wbr class="narrow">/');

const spans = (s) =>
  escape(s)
    .replace(/`([^`]+)`/g, (_, code) => `<code dir="ltr">${breakable(code)}</code>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

/** @param {string} md  @param {(href: string) => string} href  adds the site's base path */
export function inlineHtml(md, href = (h) => h) {
  let out = '';
  let last = 0;
  for (const m of md.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    out += spans(md.slice(last, m.index)) + `<a href="${escape(href(m[2]))}">${spans(m[1])}</a>`;
    last = m.index + m[0].length;
  }
  return out + spans(md.slice(last));
}
