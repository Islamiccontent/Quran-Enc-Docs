// What the buttons on the pages do: copy, open a "Try it" form, send its
// request. The components only write markup (data-copy, data-try, .tryit);
// this file listens once for the whole page.
import { UI } from '../data/ui.mjs';
import { buildUrlFrom } from '../lib/url.mjs';

const t = UI[document.documentElement.lang === 'ar' ? 'ar' : 'en'];

// Longer answers are shown in part (a whole sura with its footnotes is long);
// "Copy response" still copies all of it.
const SHOWN = 100_000;

/** The last answer of each "Try it" form, in full, for its copy button. */
const answers = new WeakMap<HTMLElement, string>();

const requestOf = (panel: HTMLElement) => JSON.parse(panel.dataset.request!);
const part = <T extends HTMLElement>(panel: HTMLElement, name: string) => panel.querySelector<T>(`[data-${name}]`)!;

function urlOf(panel: HTMLElement) {
  const values = Object.fromEntries(new FormData(panel.querySelector('form')!));
  return buildUrlFrom(requestOf(panel), values);
}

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

async function send(panel: HTMLElement) {
  const result = part(panel, 'result');
  const status = part(panel, 'status');
  const url = urlOf(panel);
  say(panel, '');
  result.hidden = false;
  result.setAttribute('aria-busy', 'true');
  const started = performance.now();
  try {
    const res = await fetch(url);
    const raw = await res.text();
    let shown = raw;
    try {
      shown = JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      // Not JSON: shown as it came.
    }
    answers.set(panel, shown);
    status.textContent = String(res.status);
    status.dataset.ok = String(res.ok);
    part(panel, 'meta').textContent = `${Math.round(performance.now() - started)} ms · ${bytes(new Blob([raw]).size)}`;
    part(panel, 'body').textContent = shown.slice(0, SHOWN);
    if (shown.length > SHOWN) say(panel, t.truncated);
  } catch {
    result.hidden = true;
    say(panel, t.requestFailed);
  }
  result.removeAttribute('aria-busy');
}

function play(panel: HTMLElement) {
  const player = part<HTMLAudioElement>(panel, 'player');
  say(panel, '');
  // A missing file is an HTML page, which the player cannot play.
  player.onerror = () => say(panel, t.audioFailed);
  player.hidden = false;
  player.src = urlOf(panel);
  player.play().catch(() => {});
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
  const button = (event.target as Element).closest<HTMLElement>('[data-try], [data-copy], [data-copy-page], [data-copy-url], [data-copy-response]');
  if (!button) return;
  const { dataset } = button;
  if (dataset.try) return toggle(button);
  const panel = panelOf(button);
  const text =
    dataset.copy ??
    (dataset.copyPage ? (loaded.get(dataset.copyPage) ?? pageText(dataset.copyPage)) : 'copyUrl' in dataset ? urlOf(panel!) : (answers.get(panel!) ?? ''));
  copy(text).then(
    () => flash(button, t.copied),
    () => flash(button, t.failed),
  );
});

document.addEventListener('input', (event) => {
  const panel = panelOf(event.target);
  if (panel) part(panel, 'url').textContent = urlOf(panel);
});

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
