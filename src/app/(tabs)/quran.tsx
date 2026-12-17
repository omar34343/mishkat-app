/**
 * Surah index with search by name (Arabic or English) or number.
 */
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Icon } from '@/components/Icon';
import { T } from '@/components/ui';
import { arabicDigits, useI18n } from '@/i18n';
import { getSurahs, type Surah } from '@/lib/quran';
import { QURAN_FONT, useColors } from '@/theme/colors';

/** Lower-case, strip Arabic diacritics and unify alef forms so "الفاتحة" finds "الْفَاتِحَةِ". */
const fold = (s: string) =>
  s.toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[آأإٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/[-'\s]/g, '');

export default function QuranIndex() {
  const db = useSQLiteContext();
  const c = useColors();
  const { t, lang } = useI18n();
  const [all, setAll] = useState<Surah[]>([]);
  const [q, setQ] = useState('');

  useEffect(() => {
    getSurahs(db).then(setAll).catch(() => {});
  }, [db]);

  const list = useMemo(() => {
    const v = fold(q.trim());
    if (!v) return all;
    return all.filter((s) => String(s.n) === v || fold(s.name_ar).includes(v) || fold(s.name_en).includes(v) || fold(s.meaning_en).includes(v));
  }, [q, all]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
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
            onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(s.n) } })}
            accessibilityRole="button"
            accessibilityLabel={`${s.n} ${s.name_ar} ${s.name_en}`}
            style={({ pressed }) => [styles.row, { borderBottomColor: c.line, backgroundColor: pressed ? c.soft : 'transparent' }]}
          >
            <View style={[styles.num, { borderColor: c.gold }]}>
              <Text style={{ color: c.ink, fontWeight: '700', transform: [{ rotate: '-45deg' }] }}>{lang === 'ar' || lang === 'ur' ? arabicDigits(s.n) : s.n}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <T style={{ fontWeight: '700' }}>{lang === 'ar' ? `سورة ${s.name_ar}` : s.name_en}</T>
              <T variant="small">
                {s.type === 'm' ? t('meccan') : t('medinan')} · {s.ayahs} {t('ayahs')} · {t('page')} {s.page}
              </T>
            </View>
            {lang !== 'ar' && <Text style={[styles.arName, { color: c.primary, fontFamily: QURAN_FONT }]}>{s.name_ar}</Text>}
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, margin: 16, marginBottom: 8, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, minHeight: 48 },
  input: { flex: 1, fontSize: 16, paddingVertical: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 64, borderBottomWidth: StyleSheet.hairlineWidth },
  num: { width: 40, height: 40, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '45deg' }] },
  arName: { fontSize: 22 },
});
