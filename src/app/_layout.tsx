/**
 * Root layout: loads the Quran font, opens the bundled database, and provides
 * language/direction to every screen.
 */
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SQLiteProvider } from 'expo-sqlite';
import { ActivityIndicator, View } from 'react-native';
import { I18nProvider, useI18n } from '@/i18n';
import { getPrayerSettings, placeName, rescheduleAlerts, type AlertKey } from '@/lib/prayer';
import { QURAN_FONT, useColors } from '@/theme/colors';

// When quran.db changes in a future version, bump this name so devices get the new copy.
const DB_NAME = 'quran-v2.db';

function Navigator() {
  const c = useColors();
  const { t, lang } = useI18n();

  // Adhan alerts are scheduled 7 days ahead: refresh them every time the app starts.
  useEffect(() => {
    const s = getPrayerSettings();
    const place = placeName(s, lang, t('loc_gps_name'));
    rescheduleAlerts(s, (k: AlertKey) => t(`prayer_${k}`), (p) => t('adhan_body', { p, c: place }));
  }, [lang, t]);

  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.bg },
          headerTintColor: c.primary,
          headerTitleStyle: { color: c.ink, fontWeight: '700' },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal', // arrow only (no "(tabs)" label)
          contentStyle: { backgroundColor: c.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="mushaf/[page]" options={{ title: '' }} />
        <Stack.Screen name="surah/[id]" options={{ title: '' }} />
        <Stack.Screen name="azkar/[id]" options={{ title: '' }} />
        <Stack.Screen name="guide/[kind]" options={{ title: '' }} />
        <Stack.Screen name="settings" options={{ title: t('more_settings') }} />
        <Stack.Screen name="privacy" options={{ title: t('more_privacy') }} />
        <Stack.Screen name="qibla" options={{ title: t('qibla') }} />
        <Stack.Screen name="prayer-settings" options={{ title: t('prayer_settings') }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const c = useColors();
  const [fontsLoaded] = useFonts({ [QURAN_FONT]: require('../../assets/fonts/KFGQPC-Hafs.otf') });

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}>
        <ActivityIndicator color={c.primary} />
      </View>
    );
  }

  return (
    <SQLiteProvider databaseName={DB_NAME} assetSource={{ assetId: require('../../assets/db/quran.db') }}>
      <I18nProvider>
        <Navigator />
      </I18nProvider>
    </SQLiteProvider>
  );
}
