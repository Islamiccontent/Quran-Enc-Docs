// Keeps a folder of QuranEnc translations up to date (Node.js 18 or later).
//
//   node sync-translations.mjs english_saheeh french_rashid   start following these translations
//   node sync-translations.mjs                                download what changed since last time
//   node sync-translations.mjs --dry-run                      only say what would be downloaded
//
// Each translation is saved as translations/<key>.zip, a zipped SQLite
// database. translations/state.json remembers the version of every copy.
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";

const API = "https://quranenc.com/api/v1";
const DIR = "translations";
const STATE = `${DIR}/state.json`;
// Name your app, so QuranEnc can tell where the requests come from.
const HEADERS = { "User-Agent": "my-quran-app/1.0 (sync-translations)" };

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");

async function get(path) {
  const res = await fetch(API + path, { headers: HEADERS });
  if (!res.ok) throw new Error(`${path} answered ${res.status}`);
  return res.json();
}

// What we hold: { "<key>": { "version": "1.1.2", "last_update": 1750772247 } }
const held = await readFile(STATE, "utf8").then(JSON.parse, () => ({}));
// A key named for the first time starts with no copy at all.
for (const key of args.filter((arg) => !arg.startsWith("--"))) held[key] ??= { version: null, last_update: 0 };

if (!Object.keys(held).length) {
  console.error("Name at least one translation key, for example: node sync-translations.mjs english_saheeh");
  process.exit(1);
}

// One request lists every translation updated after our oldest copy.
const oldest = Math.min(...Object.values(held).map((copy) => copy.last_update));
const updated = await get(`/translations/versions/${oldest}`);

// A new key that the list does not name is not a translation.
const known = new Set(updated.map((t) => t.key));
for (const [key, copy] of Object.entries(held)) {
  if (copy.version === null && !known.has(key)) {
    console.warn(`${key}: no such translation, left out`);
    delete held[key];
  }
}

const stale = updated.filter((t) => t.key in held && t.version !== held[t.key].version);
if (!stale.length) console.log(`Up to date: ${Object.keys(held).length} translation(s).`);

for (const { key, version, last_update } of stale) {
  console.log(`${key}: ${held[key].version ?? "none"} -> ${version}`);
  if (dryRun) continue;

  // The address of the database comes from the API, not from a pattern.
  const { database_url } = await get(`/translations/updates?key=${key}`);
  const res = await fetch(database_url, { headers: HEADERS });
  if (!res.ok) throw new Error(`${database_url} answered ${res.status}`);

  // Written beside the old copy, then swapped in: a failed download leaves the old one whole.
  await mkdir(DIR, { recursive: true });
  await writeFile(`${DIR}/${key}.zip.part`, Buffer.from(await res.arrayBuffer()));
  await rename(`${DIR}/${key}.zip.part`, `${DIR}/${key}.zip`);

  // Saved after every file, so an interrupted run resumes where it stopped.
  held[key] = { version, last_update };
  await writeFile(STATE, JSON.stringify(held, null, 2) + "\n");
}
