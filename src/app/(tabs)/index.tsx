/**
 * Home: greeting, continue reading, verse of the day, saved bookmarks.
 */
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Icon } from '@/components/Icon';
import { Card, Row, Screen, T } from '@/components/ui';
import { arabicDigits, useI18n } from '@/i18n';
import { sectionForNow, sectionIndex } from '@/lib/azkar';
import { formatTime, getPrayerSettings, nextPrayer, placeName } from '@/lib/prayer';
import { getLastPage, pageOfAyah } from '@/lib/mushaf';
import { getAyahOfDay, getBookmarks, getLastRead, getSurahs, type Ayah, type Mark, type Surah } from '@/lib/quran';
import { QURAN_FONT, useColors } from '@/theme/colors';

export default function Home() {
  const db = useSQLiteContext();
  const c = useColors();
  const { t, lang } = useI18n();
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [verse, setVerse] = useState<(Ayah & { name_ar: string; name_en: string }) | null>(null);
  const [last, setLast] = useState(getLastRead());
  const [marks, setMarks] = useState<Mark[]>([]);
  const [prayer, setPrayer] = useState(getPrayerSettings);
  const [now, setNow] = useState(() => new Date());

  // Update the next-prayer card every 30 seconds
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    getSurahs(db).then(setSurahs).catch(() => {});
    getAyahOfDay(db).then(setVerse).catch(() => {});
  }, [db]);

  // Refresh every time the tab comes back into view (after reading or bookmarking).
  useFocusEffect(
    useCallback(() => {
      setLast(getLastRead());
      setMarks(getBookmarks().slice(0, 5));
      setPrayer(getPrayerSettings());
      setNow(new Date());
    }, []),
  );

  const name = (n: number) => {
    const s = surahs[n - 1];
    return s ? (lang === 'ar' ? s.name_ar : s.name_en) : String(n);
  };
  // Open the Mushaf at the page of a verse, with that verse highlighted
  const open = async (surah: number, ayah = 1) => {
    const page = await pageOfAyah(db, surah, ayah).catch(() => 1);
    router.push({ pathname: '/mushaf/[page]', params: { page: String(page), s: String(surah), a: String(ayah) } });
  };
  const continueReading = () => {
    const p = getLastPage();
    if (p) router.push({ pathname: '/mushaf/[page]', params: { page: String(p) } });
    else open(1, 1);
  };

  return (
    <Screen>
      <T variant="h2" style={{ color: c.primary }}>{t('home_greeting')}</T>

      {/* Next prayer */}
      {(() => {
        const nx = nextPrayer(prayer, now);
        const mins = Math.max(0, Math.round((nx.at.getTime() - now.getTime()) / 60_000));
        return (
          <Pressable onPress={() => router.push('/prayer')} accessibilityRole="button">
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Icon name="prayer" color={c.primary} size={32} />
              <View style={{ flex: 1 }}>
                <T variant="small">{t('prayer_next')} · {placeName(prayer, lang, t('loc_gps_name'))}</T>
                <T style={{ fontSize: 20, fontWeight: '800' }}>
                  {t(`prayer_${nx.key}`)} · {formatTime(nx.at, prayer.tz, lang)}
                </T>
              </View>
              <T style={{ fontWeight: '700', color: c.primary, fontVariant: ['tabular-nums'] }}>
                {Math.floor(mins / 60)}:{String(mins % 60).padStart(2, '0')}
              </T>
            </Card>
          </Pressable>
        );
      })()}

      {/* Continue reading */}
      <Pressable
        onPress={continueReading}
        accessibilityRole="button"
        style={({ pressed }) => [styles.hero, { backgroundColor: c.primary, opacity: pressed ? 0.9 : 1 }]}
      >
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.heroLabel, { color: c.onPrimary }]}>{last ? t('home_continue') : t('home_start')}</Text>
          {last && <Text style={[styles.heroSub, { color: c.onPrimary }]}>{t('surah_ayah', { s: name(last.surah), a: last.ayah })}</Text>}
        </View>
        <Icon name="quran" color={c.onPrimary} size={40} />
      </Pressable>

      {/* Adhkar for the current time of day */}
      {(() => {
        const z = sectionForNow(now);
        return (
          <Row
            icon="azkar"
            label={`${t('azkar_for_now')}: ${t(z.label)}`}
            onPress={() => router.push({ pathname: '/azkar/[id]', params: { id: String(sectionIndex(z.cat)) } })}
          />
        );
      })()}

      {/* Verse of the day */}
      {verse && (
        <Card>
          <T variant="small" style={{ color: c.gold, fontWeight: '700' }}>{t('home_ayah_today')}</T>
          <Text style={[styles.quran, { color: c.ink, fontFamily: QURAN_FONT }]}>
            {verse.uthmani} ﴿{arabicDigits(verse.ayah)}﴾
          </Text>
          <Pressable onPress={() => open(verse.surah, verse.ayah)} accessibilityRole="link" hitSlop={8}>
            <T variant="mut" style={{ color: c.primary, fontWeight: '600' }}>
              {t('surah_ayah', { s: lang === 'ar' ? verse.name_ar : verse.name_en, a: verse.ayah })}
            </T>
          </Pressable>
        </Card>
      )}

      {/* Bookmarks */}
      <T variant="h2">{t('home_bookmarks')}</T>
      {marks.length === 0 ? (
        <T variant="mut">{t('no_bookmarks')}</T>
      ) : (
        marks.map((m) => (
          <Row key={`${m.surah}:${m.ayah}`} icon="bookmark" label={t('surah_ayah', { s: name(m.surah), a: m.ayah })} onPress={() => open(m.surah, m.ayah)} />
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, padding: 20, minHeight: 96 },
  heroLabel: { fontSize: 20, fontWeight: '800' },
  heroSub: { fontSize: 15, opacity: 0.9 },
  // Quran text is always Arabic, right-to-left, whatever the interface language
  quran: { fontSize: 24, lineHeight: 46, writingDirection: 'rtl', textAlign: 'auto' },
});
