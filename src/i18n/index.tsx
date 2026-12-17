/**
 * Language + direction (RTL/LTR).
 * - First launch: use the device language if supported, otherwise English.
 * - Arabic and Urdu are right-to-left. React Native can only flip the whole
 *   layout direction at startup, so switching between an RTL and an LTR
 *   language restarts the app once (expo-updates reloadAsync).
 */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Alert, I18nManager } from 'react-native';
import { getLocales } from 'expo-localization';
import * as Updates from 'expo-updates';
import { getJSON, KEYS, setJSON } from '@/lib/storage';
import { LANGS, STRINGS, type Lang, type StringKey } from './strings';

const isLang = (v: unknown): v is Lang => LANGS.some((l) => l.code === v);
export const isRTL = (lang: Lang) => LANGS.find((l) => l.code === lang)?.rtl ?? false;

function initialLang(): Lang {
  const saved = getJSON<string | null>(KEYS.lang, null);
  if (isLang(saved)) return saved;
  const device = getLocales()[0]?.languageCode;
  return isLang(device) ? device : 'en';
}

/** Make the native layout direction match the language. Returns true if a restart is needed. */
function applyDirection(lang: Lang): boolean {
  const rtl = isRTL(lang);
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  return I18nManager.isRTL !== rtl;
}

type Ctx = {
  lang: Lang;
  rtl: boolean;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
  setLang: (lang: Lang) => void;
};

const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const l = initialLang();
    // On first launch the device direction may differ (e.g. Arabic phone, English chosen).
    if (applyDirection(l)) Updates.reloadAsync().catch(() => {});
    return l;
  });

  const t = useCallback<Ctx['t']>(
    (key, vars) => {
      let s: string = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
      return s;
    },
    [lang],
  );

  const setLang = useCallback((next: Lang) => {
    setJSON(KEYS.lang, next);
    setLangState(next);
    if (applyDirection(next)) {
      const strings = STRINGS[next];
      Alert.alert(strings.settings_language, strings.settings_restart, [
        {
          text: 'OK',
          onPress: () =>
            // reloadAsync is unavailable in Expo Go / some dev builds: ask for a manual restart.
            Updates.reloadAsync().catch(() => Alert.alert(strings.settings_language, strings.settings_restart_manual)),
        },
      ]);
    }
  }, []);

  const value = useMemo(() => ({ lang, rtl: isRTL(lang), t, setLang }), [lang, t, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): Ctx {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}

/** Western digits -> Arabic-Indic digits (for verse numbers in Arabic text). */
export const arabicDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
