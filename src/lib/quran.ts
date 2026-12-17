/**
 * Quran data access.
 * - Arabic text, tafsir, pages and juz come from the bundled read-only SQLite
 *   database (works fully offline).
 * - Translations of meanings are downloaded once per surah over HTTPS and
 *   cached on the device.
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import type { Lang } from '@/i18n/strings';
import { getJSON, getJSONAsync, KEYS, setJSON, setJSONAsync } from './storage';

export type Surah = {
  n: number; name_ar: string; name_en: string; meaning_en: string;
  type: 'm' | 'd'; ayahs: number; page: number; juz: number;
};
export type Ayah = { surah: number; ayah: number; uthmani: string; page: number; juz: number; muyassar: string };

export const getSurahs = (db: SQLiteDatabase) =>
  db.getAllAsync<Surah>('SELECT * FROM surah ORDER BY n');

export const getSurah = (db: SQLiteDatabase, n: number) =>
  db.getFirstAsync<Surah>('SELECT * FROM surah WHERE n = ?', [n]);

export const getAyahs = (db: SQLiteDatabase, surah: number) =>
  db.getAllAsync<Ayah>(
    `SELECT a.surah, a.ayah, a.uthmani, a.page, a.juz, t.muyassar
       FROM ayah a JOIN tafsir t ON t.surah = a.surah AND t.ayah = a.ayah
      WHERE a.surah = ? ORDER BY a.ayah`,
    [surah],
  );

/** Same verse for everyone on a given day (day-of-year index into the 6236 verses). */
export async function getAyahOfDay(db: SQLiteDatabase) {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const day = Math.floor((now.getTime() - start.getTime()) / 86_400_000);
  const offset = (day * 37) % 6236; // step through the Quran instead of reading it in order
  return db.getFirstAsync<Ayah & { name_ar: string; name_en: string }>(
    `SELECT a.surah, a.ayah, a.uthmani, a.page, a.juz, '' AS muyassar, s.name_ar, s.name_en
       FROM ayah a JOIN surah s ON s.n = a.surah ORDER BY a.surah, a.ayah LIMIT 1 OFFSET ?`,
    [offset],
  );
}

/* ---------------- Translations of meanings ---------------- */

/** One well-known translation per interface language (Arabic readers get the Muyassar tafsir). */
export const TRANSLATION_EDITION: Partial<Record<Lang, { id: string; by: string }>> = {
  en: { id: 'eng-ummmuhammad', by: 'Saheeh International' },
  ur: { id: 'urd-muhammadjunagar', by: 'Muhammad Junagarhi' },
  id: { id: 'ind-kingfahdcomplex', by: 'King Fahd Complex' },
  tr: { id: 'tur-diyanetisleri', by: 'Diyanet İşleri' },
  fr: { id: 'fra-muhammadhamidul', by: 'Muhammad Hamidullah' },
};

const TRANSLATION_BASE = 'https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/'; // HTTPS only

/** Returns verse texts (index 0 = verse 1). Cache first, then network with a 15 s timeout. */
export async function getTranslation(edition: string, surah: number): Promise<string[]> {
  const key = KEYS.translation(edition, surah);
  const cached = await getJSONAsync<string[]>(key);
  if (cached?.length) return cached;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15_000);
  try {
    let res = await fetch(`${TRANSLATION_BASE}${edition}/${surah}.min.json`, { signal: ctrl.signal });
    if (!res.ok) res = await fetch(`${TRANSLATION_BASE}${edition}/${surah}.json`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const verses = parseChapter(await res.json());
    if (!verses.length) throw new Error('empty');
    await setJSONAsync(key, verses);
    return verses;
  } finally {
    clearTimeout(timer);
  }
}

/** The API returns { chapter: [{ verse, text }, ...] }; read it defensively and validate types. */
function parseChapter(json: unknown): string[] {
  const list = json && typeof json === 'object' ? Object.values(json as Record<string, unknown>).find(Array.isArray) : null;
  if (!Array.isArray(list)) return [];
  return list
    .filter((v): v is { verse: number; text: string } => !!v && typeof v.text === 'string' && typeof v.verse === 'number')
    .sort((a, b) => a.verse - b.verse)
    .map((v) => v.text.slice(0, 5000));
}

/* ---------------- Reading position & bookmarks (device only) ---------------- */

export type Mark = { surah: number; ayah: number; at: number };

export const getLastRead = () => getJSON<{ surah: number; ayah: number } | null>(KEYS.lastRead, null);
export const setLastRead = (surah: number, ayah: number) => setJSON(KEYS.lastRead, { surah, ayah });

export const getBookmarks = () => getJSON<Mark[]>(KEYS.bookmarks, []);

/** Adds or removes a bookmark. Returns true if it is now bookmarked. */
export function toggleBookmark(surah: number, ayah: number): boolean {
  const list = getBookmarks();
  const i = list.findIndex((m) => m.surah === surah && m.ayah === ayah);
  if (i >= 0) list.splice(i, 1);
  else list.unshift({ surah, ayah, at: Date.now() });
  setJSON(KEYS.bookmarks, list.slice(0, 500));
  return i < 0;
}
