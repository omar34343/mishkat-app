/**
 * Surah reader.
 * - Arabic Uthmani text in the King Fahd Complex Hafs font.
 * - Interface languages other than Arabic show the translation of meanings under each verse.
 * - "Tafsir" toggle shows Al-Muyassar under each verse (offline).
 * - Long-press a verse to bookmark it. The reading position is saved automatically.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import * as Haptics from 'expo-haptics';
import { Icon } from '@/components/Icon';
import { T } from '@/components/ui';
import { arabicDigits, useI18n } from '@/i18n';
import { getAyahs, getBookmarks, getSurah, getTranslation, setLastRead, toggleBookmark, TRANSLATION_EDITION, type Ayah, type Surah } from '@/lib/quran';
import { QURAN_FONT, useColors } from '@/theme/colors';

const BASMALA = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';

export default function SurahReader() {
  const params = useLocalSearchParams<{ id: string; ayah?: string }>();
  // Validate route params: surah 1–114, verse >= 1
  const n = Math.min(114, Math.max(1, parseInt(params.id ?? '1', 10) || 1));
  const startAyah = Math.max(1, parseInt(params.ayah ?? '1', 10) || 1);

  const db = useSQLiteContext();
  const c = useColors();
  const { t, lang } = useI18n();
  const edition = TRANSLATION_EDITION[lang];

  const [surah, setSurah] = useState<Surah | null>(null);
  const [ayahs, setAyahs] = useState<Ayah[]>([]);
  const [showTafsir, setShowTafsir] = useState(lang === 'ar');
  const [trans, setTrans] = useState<string[] | null>(null);
  const [transState, setTransState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [marks, setMarks] = useState(() => new Set(getBookmarks().filter((m) => m.surah === n).map((m) => m.ayah)));
  const [toast, setToast] = useState('');
  const listRef = useRef<FlatList<Ayah>>(null);

  useEffect(() => {
    getSurah(db, n).then(setSurah).catch(() => {});
    getAyahs(db, n).then(setAyahs).catch(() => {});
  }, [db, n]);

  const loadTranslation = useCallback(() => {
    if (!edition) return;
    setTransState('loading');
    getTranslation(edition.id, n)
      .then((v) => { setTrans(v); setTransState('idle'); })
      .catch(() => setTransState('error'));
  }, [edition, n]);

  useEffect(loadTranslation, [loadTranslation]);

  // Jump to the requested verse once the list is ready
  useEffect(() => {
    if (ayahs.length && startAyah > 1) {
      const i = Math.min(startAyah, ayahs.length) - 1;
      setTimeout(() => listRef.current?.scrollToIndex({ index: i, animated: false }), 50);
    }
  }, [ayahs.length, startAyah]);

  // Save the first fully visible verse as the reading position
  const onViewable = useRef(({ viewableItems }: { viewableItems: { item: Ayah }[] }) => {
    const first = viewableItems[0]?.item;
    if (first) setLastRead(first.surah, first.ayah);
  }).current;

  const onLongPress = (a: Ayah) => {
    const added = toggleBookmark(a.surah, a.ayah);
    setMarks((prev) => {
      const next = new Set(prev);
      if (added) next.add(a.ayah);
      else next.delete(a.ayah);
      return next;
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setToast(added ? t('bookmark_added') : t('bookmark_removed'));
    setTimeout(() => setToast(''), 1800);
  };

  const title = surah ? (lang === 'ar' ? `سورة ${surah.name_ar}` : surah.name_en) : '';

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen
        options={{
          title,
          headerRight: () => (
            <Pressable
              onPress={() => setShowTafsir((v) => !v)}
              accessibilityRole="switch"
              accessibilityState={{ checked: showTafsir }}
              style={[styles.pill, { borderColor: c.primary, backgroundColor: showTafsir ? c.primary : 'transparent' }]}
            >
              <Text style={{ color: showTafsir ? c.onPrimary : c.primary, fontWeight: '700' }}>{t('tafsir_show')}</Text>
            </Pressable>
          ),
        }}
      />

      {!ayahs.length ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={c.primary} />
      ) : (
        <FlatList
          ref={listRef}
          data={ayahs}
          keyExtractor={(a) => String(a.ayah)}
          contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 12 }}
          initialNumToRender={12}
          windowSize={11}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          onScrollToIndexFailed={({ index }) => setTimeout(() => listRef.current?.scrollToIndex({ index, animated: false }), 200)}
          ListHeaderComponent={
            surah ? (
              <View style={[styles.header, { borderColor: c.gold }]}>
                <Text style={[styles.headerName, { color: c.primary, fontFamily: QURAN_FONT }]}>سورة {surah.name_ar}</Text>
                <T variant="small" style={{ textAlign: 'center' }}>
                  {surah.type === 'm' ? t('meccan') : t('medinan')} · {surah.ayahs} {t('ayahs')} · {t('juz')} {surah.juz}
                </T>
                {n !== 1 && n !== 9 && <Text style={[styles.basmala, { color: c.ink, fontFamily: QURAN_FONT }]}>{BASMALA}</Text>}
                {edition && transState === 'loading' && <T variant="small" style={{ textAlign: 'center' }}>{t('translation_loading')}</T>}
                {edition && transState === 'error' && (
                  <Pressable onPress={loadTranslation} accessibilityRole="button" style={{ alignItems: 'center', gap: 4 }}>
                    <T variant="small" style={{ textAlign: 'center' }}>{t('translation_offline')}</T>
                    <T variant="small" style={{ color: c.primary, fontWeight: '700' }}>{t('retry')}</T>
                  </Pressable>
                )}
              </View>
            ) : undefined
          }
          renderItem={({ item: a }) => {
            const marked = marks.has(a.ayah);
            return (
              <Pressable
                onLongPress={() => onLongPress(a)}
                delayLongPress={350}
                accessibilityHint={t('no_bookmarks')}
                style={[styles.ayah, { backgroundColor: c.card, borderColor: marked ? c.gold : c.line }]}
              >
                {marked && (
                  <View style={styles.markIcon}>
                    <Icon name="bookmarkFill" color={c.gold} size={18} />
                  </View>
                )}
                <Text style={[styles.arabic, { color: c.ink, fontFamily: QURAN_FONT }]}>
                  {a.uthmani} <Text style={{ color: c.gold }}>﴿{arabicDigits(a.ayah)}﴾</Text>
                </Text>
                {edition && trans?.[a.ayah - 1] ? <T variant="mut">{a.ayah}. {trans[a.ayah - 1]}</T> : null}
                {showTafsir && (
                  <View style={[styles.tafsir, { backgroundColor: c.soft }]}>
                    <Text style={[styles.tafsirLabel, { color: c.primary }]}>{t('tafsir')}</Text>
                    <Text style={[styles.tafsirText, { color: c.ink }]}>{a.muyassar}</Text>
                  </View>
                )}
              </Pressable>
            );
          }}
        />
      )}

      {toast ? (
        <View pointerEvents="none" style={[styles.toast, { backgroundColor: c.ink }]}>
          <Text style={{ color: c.bg, fontWeight: '700' }}>{toast}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 14, minHeight: 36, justifyContent: 'center' },
  header: { alignItems: 'center', gap: 6, borderWidth: 1.5, borderRadius: 20, padding: 16, marginBottom: 4 },
  headerName: { fontSize: 30, lineHeight: 52 },
  basmala: { fontSize: 24, lineHeight: 46, textAlign: 'center' },
  ayah: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 10 },
  markIcon: { position: 'absolute', top: 10, end: 10 },
  // Arabic text: always right-to-left, natural alignment (see components/ui.tsx note)
  arabic: { fontSize: 26, lineHeight: 52, writingDirection: 'rtl', textAlign: 'auto' },
  tafsir: { borderRadius: 12, padding: 12, gap: 4 },
  tafsirLabel: { fontSize: 13, fontWeight: '700', writingDirection: 'rtl', textAlign: 'auto' },
  tafsirText: { fontSize: 16, lineHeight: 28, writingDirection: 'rtl', textAlign: 'auto' },
  toast: { position: 'absolute', bottom: 32, alignSelf: 'center', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999 },
});
