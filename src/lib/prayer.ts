/**
 * Prayer times, adhan alerts and qibla — all computed ON THE DEVICE.
 * - Times: the open-source `adhan` library (12 calculation methods, Hanafi/standard Asr).
 * - Location: either a city from the built-in list (no permission needed) or the
 *   phone's approximate location (~1 km). Coordinates never leave the device.
 * - Alerts: local notifications scheduled for the next 7 days and rebuilt every time
 *   the app opens or a setting changes. No server, no push token.
 */
import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PrayerTimes, Qibla } from 'adhan';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { getCalendars } from 'expo-localization';
import { Platform } from 'react-native';
import { CITIES, HANAFI_DEFAULT, type CityRow } from '@/data/cities';
import type { Lang } from '@/i18n/strings';
import { getJSON, KEYS, setJSON } from './storage';

export const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type PrayerKey = (typeof PRAYERS)[number];
export type AlertKey = Exclude<PrayerKey, 'sunrise'>;
export const ALERT_KEYS: AlertKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export type PrayerSettings = {
  mode: 'city' | 'gps';
  nameAr: string;
  nameLatin: string;
  lat: number;
  lng: number;
  tz: string; // IANA time zone of the place
  method: string; // UQ, MWL, EG, ...
  hanafi: boolean;
  alerts: Record<AlertKey, boolean>;
};

const NO_ALERTS: Record<AlertKey, boolean> = { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false };

const deviceTz = () => getCalendars()[0]?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';

export function fromCity(c: CityRow, alerts = NO_ALERTS): PrayerSettings {
  return { mode: 'city', nameAr: c[0], nameLatin: c[1], lat: c[3], lng: c[4], tz: c[5], method: c[6], hanafi: HANAFI_DEFAULT.includes(c[2]), alerts };
}

/** First launch: a city in the phone's own time zone, otherwise Makkah. */
function defaultSettings(): PrayerSettings {
  const tz = deviceTz();
  return fromCity(CITIES.find((c) => c[5] === tz) ?? CITIES[0]);
}

const isValid = (s: PrayerSettings | null): s is PrayerSettings =>
  !!s && Number.isFinite(s.lat) && Math.abs(s.lat) <= 90 && Number.isFinite(s.lng) && Math.abs(s.lng) <= 180 && typeof s.tz === 'string';

export function getPrayerSettings(): PrayerSettings {
  const s = getJSON<PrayerSettings | null>(KEYS.prayer, null);
  return isValid(s) ? { ...s, alerts: { ...NO_ALERTS, ...s.alerts } } : defaultSettings();
}
export const savePrayerSettings = (s: PrayerSettings) => setJSON(KEYS.prayer, s);

export function placeName(s: PrayerSettings, lang: Lang, gpsLabel: string) {
  if (s.mode === 'gps') return gpsLabel;
  return lang === 'ar' || lang === 'ur' ? s.nameAr : s.nameLatin;
}

/* ---------------- Calculation ---------------- */

const METHODS: Record<string, () => ReturnType<typeof CalculationMethod.MuslimWorldLeague>> = {
  UQ: CalculationMethod.UmmAlQura, EG: CalculationMethod.Egyptian, MWL: CalculationMethod.MuslimWorldLeague,
  KA: CalculationMethod.Karachi, NA: CalculationMethod.NorthAmerica, DU: CalculationMethod.Dubai,
  KW: CalculationMethod.Kuwait, QA: CalculationMethod.Qatar, SG: CalculationMethod.Singapore,
  TR: CalculationMethod.Turkey, TH: CalculationMethod.Tehran, MC: CalculationMethod.MoonsightingCommittee,
};
export const METHOD_CODES = Object.keys(METHODS);

/** Calendar date (Y, M, D) at the place, which may differ from the phone's own date. */
function localDate(at: Date, tz: string): Date {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at);
    const g = (k: string) => Number(parts.find((p) => p.type === k)?.value);
    const d = new Date(g('year'), g('month') - 1, g('day'));
    if (!Number.isNaN(d.getTime())) return d;
  } catch {
    // Intl without time zone support: fall back to the phone's date
  }
  return new Date(at.getFullYear(), at.getMonth(), at.getDate());
}

export function computeTimes(s: PrayerSettings, at = new Date()): Record<PrayerKey, Date> {
  const coords = new Coordinates(s.lat, s.lng);
  const params = (METHODS[s.method] ?? CalculationMethod.MuslimWorldLeague)();
  params.madhab = s.hanafi ? Madhab.Hanafi : Madhab.Shafi;
  if (Math.abs(s.lat) > 48) params.highLatitudeRule = HighLatitudeRule.recommended(coords);
  const pt = new PrayerTimes(coords, localDate(at, s.tz), params);
  return { fajr: pt.fajr, sunrise: pt.sunrise, dhuhr: pt.dhuhr, asr: pt.asr, maghrib: pt.maghrib, isha: pt.isha };
}

/** The next prayer (sunrise is shown but is not a prayer), looking into tomorrow if needed. */
export function nextPrayer(s: PrayerSettings, now = new Date()): { key: AlertKey; at: Date } {
  const today = computeTimes(s, now);
  for (const k of ALERT_KEYS) if (today[k] > now) return { key: k, at: today[k] };
  return { key: 'fajr', at: computeTimes(s, new Date(now.getTime() + 86_400_000)).fajr };
}

/* ---------------- Formatting ---------------- */

const LOCALE: Record<Lang, string> = { ar: 'ar-SA-u-nu-arab', en: 'en-US', ur: 'ur-PK', id: 'id-ID', tr: 'tr-TR', fr: 'fr-FR' };

export function formatTime(d: Date, tz: string, lang: Lang) {
  try {
    return new Intl.DateTimeFormat(LOCALE[lang], { hour: 'numeric', minute: '2-digit', timeZone: tz }).format(d);
  } catch {
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
}

/** Gregorian and Hijri (Umm al-Qura) date lines; Hijri is skipped if the phone can't format it. */
export function formatDates(tz: string, lang: Lang, now = new Date()) {
  const opts: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: tz };
  let greg = '';
  let hijri = '';
  try { greg = new Intl.DateTimeFormat(LOCALE[lang], opts).format(now); } catch { greg = now.toDateString(); }
  try {
    hijri = new Intl.DateTimeFormat(`${LOCALE[lang].split('-u-')[0]}-u-ca-islamic-umalqura${lang === 'ar' ? '-nu-arab' : ''}`, {
      day: 'numeric', month: 'long', year: 'numeric', timeZone: tz,
    }).format(now);
  } catch { hijri = ''; }
  return { greg, hijri };
}

export const countdown = (ms: number) => {
  const t = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60].map((v) => String(v).padStart(2, '0')).join(':');
};

/* ---------------- Location ---------------- */

export type LocateResult = { ok: true; settings: PrayerSettings } | { ok: false; reason: 'denied' | 'failed' };

/** Asks for "while in use" location once, uses ~1 km accuracy (enough for prayer times). */
export async function locateMe(current: PrayerSettings): Promise<LocateResult> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) return { ok: false, reason: 'denied' };
    const pos =
      (await Location.getLastKnownPositionAsync({ maxAge: 30 * 60_000 })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
    const { latitude: lat, longitude: lng } = pos.coords;
    // Borrow the calculation method and Asr default from the nearest known city
    let best = CITIES[0];
    let bd = Infinity;
    for (const c of CITIES) {
      const d = (c[3] - lat) ** 2 + (c[4] - lng) ** 2;
      if (d < bd) { bd = d; best = c; }
    }
    // Round to ~1 km: enough precision, less sensitive data kept on the phone
    const round = (v: number) => Math.round(v * 100) / 100;
    return {
      ok: true,
      settings: { ...fromCity(best, current.alerts), mode: 'gps', lat: round(lat), lng: round(lng), tz: deviceTz() },
    };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}

/* ---------------- Qibla ---------------- */

const KAABA = { lat: 21.4225, lng: 39.8262 };
export const qiblaBearing = (s: PrayerSettings) => Qibla(new Coordinates(s.lat, s.lng));
export function distanceToKaabaKm(s: PrayerSettings) {
  const R = 6371;
  const r = Math.PI / 180;
  const dLat = (KAABA.lat - s.lat) * r;
  const dLng = (KAABA.lng - s.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(s.lat * r) * Math.cos(KAABA.lat * r) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

/* ---------------- Adhan alerts (local notifications) ---------------- */

// Show the alert as a banner with sound even when the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});

const CHANNEL = 'adhan';
const DAYS_AHEAD = 7; // 5 prayers x 7 days = 35, well under the iOS pending limit

export async function ensureNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/**
 * Cancels every scheduled alert and schedules the enabled ones again.
 * Called on app start, when the prayer screen opens, and after any settings change.
 */
export async function rescheduleAlerts(s: PrayerSettings, text: (key: AlertKey) => string, body: (prayer: string) => string) {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const enabled = ALERT_KEYS.filter((k) => s.alerts[k]);
    if (!enabled.length) return;
    if (!(await Notifications.getPermissionsAsync()).granted) return;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Adhan',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
      });
    }

    const now = Date.now();
    for (let day = 0; day < DAYS_AHEAD; day++) {
      const times = computeTimes(s, new Date(now + day * 86_400_000));
      for (const k of enabled) {
        if (times[k].getTime() <= now + 5_000) continue;
        await Notifications.scheduleNotificationAsync({
          content: { title: text(k), body: body(text(k)), sound: 'default' },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: times[k], channelId: CHANNEL },
        });
      }
    }
  } catch {
    // Scheduling is best-effort; the times on screen stay correct regardless.
  }
}
