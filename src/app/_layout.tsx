/**
 * Root layout: loads the Quran font, opens the bundled database, and provides
 * language/direction to every screen.
 */
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SQLiteProvider } from 'expo-sqlite';
import { ActivityIndicator, View } from 'react-native';
import { I18nProvider, useI18n } from '@/i18n';
import { QURAN_FONT, useColors } from '@/theme/colors';

// When quran.db changes in a future version, bump this name so devices get the new copy.
const DB_NAME = 'quran-v1.db';

function Navigator() {
  const c = useColors();
  const { t } = useI18n();
  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.bg },
          headerTintColor: c.primary,
          headerTitleStyle: { color: c.ink, fontWeight: '700' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: c.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="surah/[id]" options={{ title: '' }} />
        <Stack.Screen name="settings" options={{ title: t('more_settings') }} />
        <Stack.Screen name="privacy" options={{ title: t('more_privacy') }} />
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
