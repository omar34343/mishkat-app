/**
 * Madinah Mushaf page layout (604 pages, 15 lines) from the bundled database.
 * See scripts/build_mushaf.py for where the layout comes from and what is not used.
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import { getJSON, KEYS, setJSON } from './storage';

export const PAGES = 604;
/** Units per em of the bundled Hafs font (line widths in the database are in these units). */
export const UPM = 2048;

export type MWord = { idx: number; surah: number; ayah: number; text: string; is_end: number };
export type MLine =
  | { line: number; kind: 'header'; surah: number; name: string }
  | { line: number; kind: 'basmala'; surah: number }
  | { line: number; kind: 'text'; units: number; centered: number; words: MWord[] };
export type MPage = { page: number; lines: MLine[]; surah: string; juz: number };

export async function getPage(db: SQLiteDatabase, page: number, nameOf: (n: number, ar: string, en: string) => string): Promise<MPage> {
  const p = clampPage(page);
  const [lines, words, names, info] = await Promise.all([
    db.getAllAsync<{ line: number; kind: string; surah: number; units: number; centered: number }>(
      'SELECT line, kind, surah, units, centered FROM mushaf_line WHERE page = ? ORDER BY line', [p]),
    db.getAllAsync<MWord & { line: number }>(
      'SELECT line, idx, surah, ayah, text, is_end FROM mushaf_word WHERE page = ? ORDER BY line, idx', [p]),
    db.getAllAsync<{ n: number; name_ar: string; name_en: string }>('SELECT n, name_ar, name_en FROM surah'),
    db.getFirstAsync<{ surah: number; juz: number }>(
      'SELECT surah, juz FROM ayah WHERE (surah, ayah) IN (SELECT surah, ayah FROM mushaf_word WHERE page = ? ORDER BY line, idx LIMIT 1)', [p]),
  ]);
  const byLine = new Map<number, MWord[]>();
  for (const w of words) {
    const list = byLine.get(w.line) ?? [];
    list.push(w);
    byLine.set(w.line, list);
  }
  const name = (n: number) => {
    const s = names[n - 1];
    return s ? nameOf(n, s.name_ar, s.name_en) : String(n);
  };
  return {
    page: p,
    surah: info ? name(info.surah) : '',
    juz: info?.juz ?? 1,
    lines: lines.map((l): MLine =>
      l.kind === 'header'
        ? { line: l.line, kind: 'header', surah: l.surah, name: names[l.surah - 1]?.name_ar ?? '' }
        : l.kind === 'basmala'
          ? { line: l.line, kind: 'basmala', surah: l.surah }
          : { line: l.line, kind: 'text', units: l.units, centered: l.centered, words: byLine.get(l.line) ?? [] },
    ),
  };
}

export const clampPage = (p: number) => Math.min(PAGES, Math.max(1, Math.round(p) || 1));

export async function pageOfAyah(db: SQLiteDatabase, surah: number, ayah: number) {
  const r = await db.getFirstAsync<{ page: number }>(
    'SELECT MIN(page) AS page FROM mushaf_word WHERE surah = ? AND ayah = ?', [surah, ayah]);
  return clampPage(r?.page ?? 1);
}

/** First Mushaf page of each juz (1–30). */
export const getJuzPages = (db: SQLiteDatabase) =>
  db.getAllAsync<{ juz: number; page: number }>(
    `SELECT a.juz AS juz, MIN(w.page) AS page
       FROM ayah a JOIN mushaf_word w ON w.surah = a.surah AND w.ayah = a.ayah
      GROUP BY a.juz ORDER BY a.juz`);

export const getLastPage = () => {
  const p = getJSON<number | null>(KEYS.lastPage, null);
  return p ? clampPage(p) : null;
};
export const setLastPage = (p: number) => setJSON(KEYS.lastPage, clampPage(p));
