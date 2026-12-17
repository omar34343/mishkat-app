/**
 * Adhkar index: the section for the current time, quick shortcuts, and all 135 sections with search.
 */
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '@/components/Icon';
import { Card, Screen, T } from '@/components/ui';
import { useI18n } from '@/i18n';
import { QUICK, searchSections, sectionForNow, sectionIndex, SECTIONS } from '@/lib/azkar';
import { useColors } from '@/theme/colors';

const open = (i: number) => router.push({ pathname: '/azkar/[id]', params: { id: String(i) } });

export default function Azkar() {
  const c = useColors();
  const { t, lang } = useI18n();
  const [q, setQ] = useState('');
  const now = sectionForNow();
  const list = useMemo(() => searchSections(q), [q]);

  return (
    <Screen>
      <T variant="mut">{t('azkar_source')}</T>
      {lang !== 'ar' && <T variant="small">{t('azkar_arabic_note')}</T>}

      {/* Section for the current time of day */}
      <Pressable onPress={() => open(sectionIndex(now.cat))} accessibilityRole="button" style={[styles.now, { backgroundColor: c.primary }]}>
        <View style={{ flex: 1 }}>
          <T style={{ color: c.onPrimary, opacity: 0.9 }}>{t('azkar_for_now')}</T>
          <T style={{ color: c.onPrimary, fontSize: 22, fontWeight: '800' }}>{t(now.label)}</T>
        </View>
        <Icon name="azkar" color={c.onPrimary} size={40} />
      </Pressable>

      {/* Quick shortcuts */}
      <T variant="h2">{t('azkar_quick')}</T>
      <View style={styles.chips}>
        {QUICK.map((qk) => (
          <Pressable
            key={qk.cat}
            onPress={() => open(sectionIndex(qk.cat))}
            accessibilityRole="button"
            style={({ pressed }) => [styles.chip, { borderColor: c.line, backgroundColor: pressed ? c.soft : c.card }]}
          >
            <T style={{ fontWeight: '600' }}>{t(qk.label)}</T>
          </Pressable>
        ))}
      </View>

      {/* All sections */}
      <T variant="h2">{t('azkar_all')} ({SECTIONS.length})</T>
      <TextInput
        value={q}
        onChangeText={(v) => setQ(v.slice(0, 40))}
        placeholder={t('azkar_search')}
        placeholderTextColor={c.mut}
        style={[styles.input, { color: c.ink, backgroundColor: c.card, borderColor: c.line }]}
        accessibilityLabel={t('azkar_search')}
      />
      <Card style={{ padding: 4, gap: 0 }}>
        {list.map(({ s, i }, k) => (
          <Pressable
            key={i}
            onPress={() => open(i)}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.row,
              k > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line },
              pressed && { backgroundColor: c.soft },
            ]}
          >
            {/* Section titles are Arabic (from the book) in every interface language */}
            <T style={[styles.arabic, { flex: 1 }]}>{s.cat}</T>
            <T variant="small">{s.items.length}</T>
          </Pressable>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  now: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, padding: 20, minHeight: 92 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
  input: { minHeight: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  arabic: { writingDirection: 'rtl', textAlign: 'auto' },
});
