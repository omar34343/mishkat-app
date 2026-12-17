/**
 * Local, on-device storage (no server, no account).
 * Backed by expo-sqlite/kv-store, a drop-in AsyncStorage replacement.
 * Every call is wrapped so a storage failure never crashes the app.
 *
 * Nothing stored here is secret: language, reading position, bookmarks and
 * cached translations. If a secret is ever added later, it must go to
 * expo-secure-store (Keychain / Keystore) instead.
 */
import Storage from 'expo-sqlite/kv-store';

export function getJSON<T>(key: string, fallback: T): T {
  try {
    const raw = Storage.getItemSync(key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function setJSON(key: string, value: unknown): void {
  try {
    Storage.setItemSync(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable: keep working without saving.
  }
}

export async function getJSONAsync<T>(key: string): Promise<T | null> {
  try {
    const raw = await Storage.getItem(key);
    return raw == null ? null : (JSON.parse(raw) as T);
  } catch {
    return null;
  }
}

export async function setJSONAsync(key: string, value: unknown): Promise<void> {
  try {
    await Storage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

/** All storage keys in one place, so nothing collides. */
export const KEYS = {
  lang: 'settings.lang',
  lastRead: 'quran.lastRead', // { surah, ayah }
  lastPage: 'quran.lastPage', // Mushaf page 1–604
  bookmarks: 'quran.bookmarks', // Array<{ surah, ayah, at }>
  prayer: 'prayer.settings', // place, method, Asr, alerts
  azkar: 'azkar.progress', // { day, counts: { 'section:item': n } } — resets each day
  translation: (edition: string, surah: number) => `tr.${edition}.${surah}`,
} as const;
