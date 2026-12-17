/**
 * Adhkar (Hisn al-Muslim): 135 sections, 345 adhkar, bundled with the app (offline).
 * Daily counter progress is stored on the device and resets automatically each new day.
 */
import type { StringKey } from '@/i18n/strings';
import data from '@/data/azkar.json';
import { getJSON, KEYS, setJSON } from './storage';

export type Zekr = { t: string; c: number; d: string; r: string };
export type Section = { cat: string; items: Zekr[] };

export const SECTIONS = data as Section[];

/** Shortcuts to the most used sections (matched by their Arabic title). */
export const QUICK: { cat: string; label: StringKey }[] = [
  { cat: 'أذكار الصباح', label: 'q_morning' },
  { cat: 'أذكار المساء', label: 'q_evening' },
  { cat: 'أذكار النوم', label: 'q_sleep' },
  { cat: 'أذكار الاستيقاظ من النوم', label: 'q_waking' },
  { cat: 'الأذكار بعد السلام من الصلاة', label: 'q_after_prayer' },
  { cat: 'أذكار الآذان', label: 'q_adhan' },
  { cat: 'دعاء دخول المسجد', label: 'q_mosque' },
  { cat: 'الدعاء قبل الطعام', label: 'q_food' },
  { cat: 'دعاء الكرب', label: 'q_distress' },
  { cat: 'الاستغفار و التوبة', label: 'q_istighfar' },
].filter((q) => SECTIONS.some((s) => s.cat === q.cat)) as { cat: string; label: StringKey }[];

export const sectionIndex = (cat: string) => SECTIONS.findIndex((s) => s.cat === cat);

/** Morning 3:00–11:59, evening 15:00–21:59, sleep 22:00–2:59, otherwise morning. */
export function sectionForNow(d = new Date()): { cat: string; label: StringKey } {
  const h = d.getHours();
  if (h >= 15 && h < 22) return QUICK[1];
  if (h >= 22 || h < 3) return QUICK[2];
  return QUICK[0];
}

/* ---------------- Daily progress ---------------- */

type Progress = { day: string; counts: Record<string, number> };

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

function load(): Progress {
  const p = getJSON<Progress | null>(KEYS.azkar, null);
  return p && p.day === today() && p.counts && typeof p.counts === 'object' ? p : { day: today(), counts: {} };
}

export const itemKey = (section: number, item: number) => `${section}:${item}`;

export function getCounts(section: number): number[] {
  const p = load();
  return SECTIONS[section].items.map((_, i) => p.counts[itemKey(section, i)] ?? 0);
}

/** Adds one to an item, never past its required count. Returns the new count. */
export function increment(section: number, item: number): number {
  const p = load();
  const k = itemKey(section, item);
  const max = SECTIONS[section].items[item].c;
  const n = Math.min(max, (p.counts[k] ?? 0) + 1);
  p.counts[k] = n;
  setJSON(KEYS.azkar, p);
  return n;
}

export function resetSection(section: number) {
  const p = load();
  SECTIONS[section].items.forEach((_, i) => delete p.counts[itemKey(section, i)]);
  setJSON(KEYS.azkar, p);
}

/** Search across section titles (Arabic, diacritics ignored). */
const fold = (s: string) => s.replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[آأإٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
export function searchSections(q: string) {
  const v = fold(q);
  return SECTIONS.map((s, i) => ({ s, i })).filter(({ s }) => !v || fold(s.cat).includes(v));
}
