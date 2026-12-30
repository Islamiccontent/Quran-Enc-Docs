// What the buttons on the pages do: copy, open a "Try it" form, send its
// request. The components only write markup (data-copy, data-try, .tryit);
// this file listens once for the whole page.
//
// A "Try it" form also keeps what is around it true to its fields: an answer
// they no longer ask for is marked as the previous request's, the code
// samples of its operation show the request the fields build, and a link can
// carry the fields to another reader.
import { UI } from '../data/ui.mjs';
import { buildUrlFrom, echoOf } from '../lib/url.mjs';

const t = UI[document.documentElement.lang === 'ar' ? 'ar' : 'en'];

// Longer answers are shown in part (a whole sura with its footnotes is long);
// "Copy response" still copies all of it.
const SHOWN = 100_000;

/** The last answer of each "Try it" form, in full, for its copy button. */
const answers = new WeakMap<HTMLElement, string>();
/** The request that answer came from, or the file in the player: the fields may ask for another by now. */
const answered = new WeakMap<HTMLElement, string>();
/** How many requests each form has sent: only the answer to the last one is shown. */
const sent = new WeakMap<HTMLElement, number>();

const requestOf = (panel: HTMLElement) => JSON.parse(panel.dataset.request!);
const part = <T extends HTMLElement>(panel: HTMLElement, name: string) => panel.querySelector<T>(`[data-${name}]`)!;
const valuesOf = (panel: HTMLElement) => Object.fromEntries(new FormData(panel.querySelector('form')!));
const urlOf = (panel: HTMLElement) => buildUrlFrom(requestOf(panel), valuesOf(panel));

async function textOf(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.text();
}

// A page's Markdown, fetched once. It is asked for as soon as the pointer or
// the keyboard reaches the button, so the click itself finds it ready: a
// browser lets a page write to the clipboard only while the click is fresh.
const pages = new Map<string, Promise<string>>();
const loaded = new Map<string, string>();
function pageText(url: string) {
  if (!pages.has(url)) {
    const text = textOf(url);
    pages.set(url, text);
    text.then(
      (value) => loaded.set(url, value),
      () => pages.delete(url), // the next try fetches again
    );
  }
  return pages.get(url)!;
}

// The older way to copy, for the browsers and in-app web views that refuse
// the Clipboard API.
function copyBySelection(text: string) {
  const focused = document.activeElement as HTMLElement | null;
  const area = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.append(area);
  area.select();
  const copied = document.execCommand('copy');
  area.remove();
  focused?.focus();
  if (!copied) throw new Error('The browser refused to copy');
}

async function copy(text: string | Promise<string>) {
  try {
    if (typeof text !== 'string' && typeof ClipboardItem !== 'undefined') {
      // Safari takes text that still has to be fetched only as a promise, handed over inside the click.
      const blob = text.then((value) => new Blob([value], { type: 'text/plain' }));
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
    } else {
      await navigator.clipboard.writeText(await text);
    }
  } catch {
    copyBySelection(await text);
  }
}

// Says what happened on the button itself, then puts its label back.
function flash(button: HTMLElement, message: string) {
  const label = (button.dataset.label ??= button.textContent ?? '');
  button.textContent = message;
  setTimeout(() => (button.textContent = label), 1500);
}

function toggle(button: HTMLElement) {
  const panel = document.getElementById(button.dataset.try!)!;
  panel.hidden = !panel.hidden;
  button.setAttribute('aria-expanded', String(!panel.hidden));
  if (!panel.hidden) panel.querySelector<HTMLElement>('input, select')?.focus();
}

const bytes = (n: number) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`);

function say(panel: HTMLElement, message: string) {
  const note = part(panel, 'note');
  note.textContent = message;
  note.hidden = !message;
}

// An answer stays on the page after the fields change, so it is marked as the
// previous request's, with that request, until the fields ask for it again
// or the new request is sent.
function mark(panel: HTMLElement) {
  const answer = answered.get(panel);
  const was = answer !== undefined && answer !== urlOf(panel) ? answer : '';
  const previous = part(panel, 'previous');
  panel.toggleAttribute('data-stale', was !== '');
  if ((previous.dataset.of ?? '') === was) return; // said already: a live region reads every change
  previous.dataset.of = was;
  previous.hidden = was === '';
  if (was === '') return previous.replaceChildren();
  const request = Object.assign(document.createElement('code'), { dir: 'ltr', textContent: was.slice(requestOf(panel).base.length) });
  previous.replaceChildren(panel.dataset.kind === 'audio' ? t.previousFile : t.previousResult, ' ', request);
}

async function send(panel: HTMLElement) {
  const result = part(panel, 'result');
  const status = part(panel, 'status');
  const url = urlOf(panel);
  const turn = (sent.get(panel) ?? 0) + 1;
  sent.set(panel, turn);
  say(panel, '');
  result.hidden = false;
  result.setAttribute('aria-busy', 'true');
  const started = performance.now();
  try {
    const res = await fetch(url);
    const raw = await res.text();
    if (sent.get(panel) !== turn) return; // a later request is on its way
    let shown = raw;
    try {
      shown = JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      // Not JSON: shown as it came.
    }
    answers.set(panel, shown);
    answered.set(panel, url);
    status.textContent = String(res.status);
    status.dataset.ok = String(res.ok);
    part(panel, 'meta').textContent = `${Math.round(performance.now() - started)} ms · ${bytes(new Blob([raw]).size)}`;
    part(panel, 'body').textContent = shown.slice(0, SHOWN);
    if (shown.length > SHOWN) say(panel, t.truncated);
  } catch {
    if (sent.get(panel) !== turn) return;
    result.hidden = true;
    answered.delete(panel);
    say(panel, t.requestFailed);
  }
  result.removeAttribute('aria-busy');
  mark(panel); // the fields may have changed while the request was out
}

function play(panel: HTMLElement) {
  const player = part<HTMLAudioElement>(panel, 'player');
  const url = urlOf(panel);
  say(panel, '');
  // A missing file is an HTML page, which the player cannot play.
  player.onerror = () => say(panel, t.audioFailed);
  player.hidden = false;
  player.src = url;
  answered.set(panel, url);
  mark(panel);
  player.play().catch(() => {});
}

// --- The code samples follow the form ---------------------------------------

/** A code sample as the build wrote it: its lines, and the text its copy button holds. */
type Sample = { code: Element; lines: Node[]; button: HTMLElement | null; text: string };
const samplesOf = new WeakMap<Element, Sample[]>();

/** Replaces `from` in the text of a line of code, whatever spans its colours cut the text into. */
function replaceIn(line: Element, from: string, to: string) {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (let at = 0; ; ) {
    const start = nodes.map((node) => node.data).join('').indexOf(from, at);
    if (start < 0) return;
    const end = start + from.length;
    let offset = 0;
    let put = false;
    for (const node of nodes) {
      const length = node.data.length;
      const [a, b] = [Math.max(start, offset), Math.min(end, offset + length)];
      if (a < b) {
        node.replaceData(a - offset, b - a, put ? '' : to);
        put = true;
      }
      offset += length;
    }
    at = start + to.length;
  }
}

// The samples of an operation show its example. While the form asks for
// something else they show that: the request's URL, what the samples echo of
// the values (`echo`), and nothing of what is true of the example's answer
// alone (`ofExample`). Each change starts again from what the build wrote.
function follow(panel: HTMLElement) {
  const box = panel.closest('.op')?.querySelector<HTMLElement>(':scope > [data-samples]');
  if (!box) return;
  const request = requestOf(panel);
  const values = valuesOf(panel);
  const [echoed, echo] = [echoOf(request.echo, request.params, request.example), echoOf(request.echo, request.params, values)];
  const changes: [string, string][] = [[buildUrlFrom(request, request.example), buildUrlFrom(request, values)], ...echoed.map((text, i): [string, string] => [text, echo[i]])];
  const asBuilt = changes.every(([from, to]) => from === to);
  if (!asBuilt) for (const text of request.ofExample) changes.push([text, '']);
  if (asBuilt && !samplesOf.has(box)) return; // as the build wrote them, and never changed

  if (!samplesOf.has(box)) {
    samplesOf.set(
      box,
      [...box.querySelectorAll('.expressive-code')].flatMap((block) => {
        const code = block.querySelector('pre > code');
        const button = block.querySelector<HTMLElement>('.copy button[data-code]');
        return code ? [{ code, lines: [...code.childNodes].map((node) => node.cloneNode(true)), button, text: button?.dataset.code ?? '' }] : [];
      }),
    );
  }
  for (const sample of samplesOf.get(box)!) {
    sample.code.replaceChildren(...sample.lines.map((line) => line.cloneNode(true)));
    let text = sample.text;
    for (const [from, to] of asBuilt ? [] : changes) {
      if (from === to) continue;
      for (const line of sample.code.querySelectorAll('.ec-line')) replaceIn(line, from, to);
      text = text.split(from).join(to);
    }
    if (sample.button) sample.button.dataset.code = text;
  }
  part(box, 'follow').hidden = asBuilt;
}

/** Everything that depends on a form's fields. */
function refresh(panel: HTMLElement) {
  part(panel, 'url').textContent = urlOf(panel);
  mark(panel);
  follow(panel);
}

// --- A link to a form with its values ---------------------------------------

// ?try=<operation>&<parameter>=<value>...#<its section>: the page of the form,
// the form, and every field, the empty ones too (an emptied field is a choice).
function linkOf(panel: HTMLElement) {
  const query = new URLSearchParams({ try: panel.id.replace(/^try-/, ''), ...valuesOf(panel) } as Record<string, string>);
  const anchor = panel.dataset.anchor ? '#' + encodeURIComponent(panel.dataset.anchor) : '';
  return `${location.origin}${location.pathname}?${query}${anchor}`;
}

// A page opened from such a link shows the form with those values. Sending
// stays the reader's to do: a link does not make a browser send requests.
function openShared() {
  const query = new URLSearchParams(location.search);
  const panel = document.getElementById(`try-${query.get('try')}`);
  if (!panel?.classList.contains('tryit')) return;
  for (const field of panel.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[name]')) {
    const value = query.get(field.name);
    if (value === null) continue;
    // A list takes one of its own values only.
    if (field instanceof HTMLSelectElement && ![...field.options].some((option) => option.value === value)) continue;
    field.value = value;
  }
  panel.hidden = false;
  document.querySelector(`[data-try="${panel.id}"]`)?.setAttribute('aria-expanded', 'true');
  refresh(panel);
  // The browser goes to the section first; the form may still be below the screen.
  const show = () => panel.scrollIntoView({ block: 'nearest' });
  if (document.readyState === 'complete') show();
  else addEventListener('load', show, { once: true });
}

// Values to offer in a field, fetched from the API the first time the field is used.
const SUGGESTIONS: Record<string, [path: string, values: (data: any) => string[]]> = {
  keys: ['/translations/list', (data) => data.translations.map((translation: { key: string }) => translation.key)],
  languages: ['/translations/languages', (data) => data.languages],
  locales: ['/translations/locales', (data) => data.locales],
  sowar_locales: ['/translations/sowar_locales', (data) => data.locales],
};

async function suggest(input: HTMLInputElement) {
  const id = input.getAttribute('list')!;
  if (document.getElementById(id)) return;
  const list = Object.assign(document.createElement('datalist'), { id });
  document.body.append(list);
  const [path, values] = SUGGESTIONS[input.dataset.suggest!];
  try {
    const data = JSON.parse(await textOf(requestOf(input.closest<HTMLElement>('.tryit')!).base + path));
    list.append(...values(data).map((value) => new Option(value, value)));
  } catch {
    // Without the list the field still takes any value; the next focus tries again.
    list.remove();
  }
}

const panelOf = (target: EventTarget | null) => (target as Element).closest<HTMLElement>('.tryit');

document.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLElement>(
    '[data-try], [data-copy], [data-copy-page], [data-copy-url], [data-copy-link], [data-copy-response], [data-restore]',
  );
  if (!button) return;
  const { dataset } = button;
  if (dataset.try) return toggle(button);
  if ('restore' in dataset) {
    // Back to the documented example: the form's own values.
    const panel = button.closest('.op')!.querySelector<HTMLElement>(':scope > .tryit')!;
    panel.querySelector('form')!.reset();
    return refresh(panel);
  }
  const panel = panelOf(button);
  const text =
    dataset.copy ??
    (dataset.copyPage
      ? (loaded.get(dataset.copyPage) ?? pageText(dataset.copyPage))
      : 'copyUrl' in dataset
        ? urlOf(panel!)
        : 'copyLink' in dataset
          ? linkOf(panel!)
          : (answers.get(panel!) ?? ''));
  copy(text).then(
    () => flash(button, t.copied),
    () => flash(button, t.failed),
  );
});

document.addEventListener('input', (event) => {
  const panel = panelOf(event.target);
  if (panel) refresh(panel);
});

// A browser may put back what a reader had typed when they return to a page.
addEventListener('pageshow', () => document.querySelectorAll<HTMLElement>('.tryit').forEach(refresh));
openShared();

document.addEventListener('submit', (event) => {
  const panel = panelOf(event.target);
  if (!panel) return;
  event.preventDefault();
  if (panel.dataset.kind === 'audio') play(panel);
  else send(panel);
});

document.addEventListener('focusin', (event) => {
  const input = (event.target as Element).closest<HTMLInputElement>('[data-suggest]');
  if (input) suggest(input);
  warm(event);
});
document.addEventListener('pointerover', warm);

// Fetches a page's Markdown before its "Copy page" button is pressed.
function warm(event: Event) {
  const url = (event.target as Element).closest<HTMLElement>('[data-copy-page]')?.dataset.copyPage;
  if (url) pageText(url).catch(() => {});
}
