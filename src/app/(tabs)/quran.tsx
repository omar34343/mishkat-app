/**
 * Quran index: Surahs (search by name or number) and Juz. Both open the Mushaf page view.
 */
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Icon } from '@/components/Icon';
import { T } from '@/components/ui';
import { arabicDigits, useI18n } from '@/i18n';
import { getJuzPages } from '@/lib/mushaf';
import { getSurahs, type Surah } from '@/lib/quran';
import { QURAN_FONT, useColors } from '@/theme/colors';

/** Lower-case, strip Arabic diacritics and unify alef forms so "الفاتحة" finds "الْفَاتِحَةِ". */
const fold = (s: string) =>
  s.toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[آأإٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/[-'\s]/g, '');

const openPage = (page: number) => router.push({ pathname: '/mushaf/[page]', params: { page: String(page) } });

export default function QuranIndex() {
  const db = useSQLiteContext();
  const c = useColors();
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<'surah' | 'juz'>('surah');
  const [all, setAll] = useState<Surah[]>([]);
  const [juz, setJuz] = useState<{ juz: number; page: number }[]>([]);
  const [q, setQ] = useState('');
  const num = (n: number) => (lang === 'ar' || lang === 'ur' ? arabicDigits(n) : String(n));

  useEffect(() => {
    getSurahs(db).then(setAll).catch(() => {});
    getJuzPages(db).then(setJuz).catch(() => {});
  }, [db]);

  const list = useMemo(() => {
    const v = fold(q.trim());
    if (!v) return all;
    return all.filter((s) => String(s.n) === v || fold(s.name_ar).includes(v) || fold(s.name_en).includes(v) || fold(s.meaning_en).includes(v));
  }, [q, all]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {/* Surahs | Juz */}
      <View style={[styles.seg, { borderColor: c.line, backgroundColor: c.card }]}>
        {(['surah', 'juz'] as const).map((k) => (
          <Pressable
            key={k}
            onPress={() => setTab(k)}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === k }}
            style={[styles.segBtn, tab === k && { backgroundColor: c.primary }]}
          >
            <Text style={{ fontWeight: '700', color: tab === k ? c.onPrimary : c.ink }}>{k === 'surah' ? t('mushaf_surahs') : t('mushaf_juzs')}</Text>
          </Pressable>
        ))}
      </View>

      {tab === 'surah' ? (
        <>
          <View style={[styles.search, { backgroundColor: c.card, borderColor: c.line }]}>
            <Icon name="search" color={c.mut} size={20} />
            <TextInput
              value={q}
              onChangeText={(s) => setQ(s.slice(0, 40))}
              placeholder={t('quran_search')}
              placeholderTextColor={c.mut}
              style={[styles.input, { color: c.ink }]}
              autoCorrect={false}
              clearButtonMode="while-editing"
              accessibilityLabel={t('quran_search')}
            />
          </View>
          <FlatList
            data={list}
            keyExtractor={(s) => String(s.n)}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={20}
            renderItem={({ item: s }) => (
              <Pressable
                onPress={() => openPage(s.page)}
                accessibilityRole="button"
                accessibilityLabel={`${s.n} ${s.name_ar} ${s.name_en}`}
                style={({ pressed }) => [styles.row, { borderBottomColor: c.line, backgroundColor: pressed ? c.soft : 'transparent' }]}
              >
                <View style={[styles.num, { borderColor: c.gold }]}>
                  <Text style={{ color: c.ink, fontWeight: '700', transform: [{ rotate: '-45deg' }] }}>{num(s.n)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <T style={{ fontWeight: '700' }}>{lang === 'ar' ? `سورة ${s.name_ar}` : s.name_en}</T>
                  <T variant="small">
                    {s.type === 'm' ? t('meccan') : t('medinan')} · {s.ayahs} {t('ayahs')} · {t('page')} {num(s.page)}
                  </T>
                </View>
                {lang !== 'ar' && <Text style={[styles.arName, { color: c.primary, fontFamily: QURAN_FONT }]}>{s.name_ar}</Text>}
              </Pressable>
            )}
          />
        </>
      ) : (
        <FlatList
          data={juz}
          keyExtractor={(j) => String(j.juz)}
          numColumns={2}
          columnWrapperStyle={{ gap: 10 }}
          contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}
          renderItem={({ item: j }) => (
            <Pressable
              onPress={() => openPage(j.page)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.juz, { borderColor: c.line, backgroundColor: pressed ? c.soft : c.card }]}
            >
              <T style={{ fontWeight: '800', fontSize: 18 }}>{t('mushaf_juz_n', { n: num(j.juz) })}</T>
              <T variant="small">{t('mushaf_page', { p: num(j.page) })}</T>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  seg: { flexDirection: 'row', margin: 16, marginBottom: 4, borderRadius: 14, borderWidth: 1, padding: 4, gap: 4 },
  segBtn: { flex: 1, minHeight: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, margin: 16, marginBottom: 8, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, minHeight: 48 },
  input: { flex: 1, fontSize: 16, paddingVertical: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 64, borderBottomWidth: StyleSheet.hairlineWidth },
  num: { width: 40, height: 40, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '45deg' }] },
  arName: { fontSize: 22 },
  juz: { flex: 1, borderWidth: 1, borderRadius: 16, padding: 14, gap: 2, minHeight: 72, justifyContent: 'center' },
});
