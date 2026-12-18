/**
 * Step-by-step guide screen, shared by the Hajj/Umrah guide and the prayer guide.
 * Sections are chips at the top; each section can hold an intro, a table (shown as
 * cards on a phone), numbered steps with a copyable dua, lists and a note.
 */
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Card, T } from '@/components/ui';
import guides from '@/data/guides.json';
import { arabicDigits, useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { getJSON, setJSON } from '@/lib/storage';
import { QURAN_FONT, useColors } from '@/theme/colors';

type Section = {
  id: string; title: string; intro: string;
  table?: { head: string[]; rows: string[][] };
  steps?: { t: string; d: string; say?: string }[];
  lists?: { t: string; items: string[] }[];
  notes?: string;
};
const DATA = guides as Record<'hajj' | 'salah', Section[]>;
const META: Record<'hajj' | 'salah', { title: StringKey; sub: StringKey; source: StringKey }> = {
  hajj: { title: 'guide_hajj', sub: 'guide_hajj_sub', source: 'guide_hajj_source' },
  salah: { title: 'guide_salah', sub: 'guide_salah_sub', source: 'guide_salah_source' },
};

export default function Guide() {
  const params = useLocalSearchParams<{ kind: string; section?: string }>();
  const kind: 'hajj' | 'salah' = params.kind === 'salah' ? 'salah' : 'hajj';
  const sections = DATA[kind];
  const c = useColors();
  const { t, lang } = useI18n();
  const key = `guide.${kind}.section`;
  const [cur, setCur] = useState(() => {
    const want = params.section ?? getJSON<string>(key, sections[0].id);
    return sections.some((s) => s.id === want) ? want : sections[0].id;
  });
  const [copied, setCopied] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);
  const sec = sections.find((s) => s.id === cur) ?? sections[0];

  const pick = (id: string) => {
    setCur(id);
    setJSON(key, id);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const copy = async (text: string) => {
    try {
      await Clipboard.setStringAsync(text);
      setCopied(text);
      setTimeout(() => setCopied(''), 1600);
    } catch {
      // clipboard unavailable: nothing to do
    }
  };
  const ar = { writingDirection: 'rtl' as const, textAlign: 'auto' as const };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ title: t(META[kind].title) }} />

      {/* Section chips */}
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {sections.map((s) => {
            const on = s.id === cur;
            return (
              <Pressable
                key={s.id}
                onPress={() => pick(s.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={[styles.chip, { borderColor: on ? c.primary : c.line, backgroundColor: on ? c.primary : c.card }]}
              >
                <Text style={{ fontWeight: '700', color: on ? c.onPrimary : c.ink }}>{s.title}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 14 }}>
        {lang !== 'ar' && <T variant="small">{t('guide_arabic_note')}</T>}
        <Text style={[styles.h1, { color: c.ink }, ar]}>{sec.title}</Text>
        <View style={[styles.intro, { backgroundColor: c.soft, borderColor: c.primary }]}>
          <Text style={[styles.body, { color: c.ink }, ar]}>{sec.intro}</Text>
        </View>

        {/* Table: one card per row so every column fits a phone screen */}
        {sec.table?.rows.map((row, i) => (
          <Card key={`r${i}`} style={{ gap: 4 }}>
            {row.map((cell, k) => (
              <Text key={k} style={[k === 0 ? styles.cellHead : styles.cell, { color: k === 0 ? c.primary : c.ink }, ar]}>
                {k === 0 ? cell : `${sec.table!.head[k]}: ${cell}`}
              </Text>
            ))}
          </Card>
        ))}

        {/* Numbered steps */}
        {sec.steps?.map((st, i) => (
          <View key={`s${i}`} style={styles.step}>
            <View style={[styles.num, { backgroundColor: c.primary }]}>
              <Text style={{ color: c.onPrimary, fontWeight: '800' }}>{lang === 'ar' || lang === 'ur' ? arabicDigits(i + 1) : i + 1}</Text>
            </View>
            <View style={[styles.stepBody, { backgroundColor: c.card, borderColor: c.line }]}>
              <Text style={[styles.h3, { color: c.ink }, ar]}>{st.t}</Text>
              <Text style={[styles.body, { color: c.ink }, ar]}>{st.d}</Text>
              {st.say ? (
                <View style={[styles.say, { backgroundColor: c.soft }]}>
                  <Text style={[styles.sayText, { color: c.ink, fontFamily: QURAN_FONT }, ar]}>{st.say}</Text>
                  <Pressable onPress={() => copy(st.say!)} accessibilityRole="button" hitSlop={8} style={styles.copy}>
                    <Text style={{ color: c.primary, fontWeight: '700' }}>{copied === st.say ? t('guide_copied') : t('guide_copy')}</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          </View>
        ))}

        {/* Lists */}
        {sec.lists?.map((l, i) => (
          <Card key={`l${i}`}>
            <Text style={[styles.h3, { color: c.primary }, ar]}>{l.t}</Text>
            {l.items.map((it, k) => (
              <View key={k} style={styles.li}>
                <View style={[styles.dot, { backgroundColor: c.gold }]} />
                <Text style={[styles.body, { color: c.ink, flex: 1 }, ar]}>{it}</Text>
              </View>
            ))}
          </Card>
        ))}

        {sec.notes ? (
          <View style={[styles.intro, { backgroundColor: c.card, borderColor: c.gold }]}>
            <Text style={[styles.body, { color: c.ink }, ar]}>{sec.notes}</Text>
          </View>
        ) : null}

        <T variant="small">{t(META[kind].source)}</T>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
  h1: { fontSize: 24, fontWeight: '800', lineHeight: 34 },
  h3: { fontSize: 17, fontWeight: '800', lineHeight: 26 },
  body: { fontSize: 16, lineHeight: 28 },
  intro: { borderRadius: 16, padding: 14, borderStartWidth: 4 },
  cellHead: { fontSize: 17, fontWeight: '800', lineHeight: 26 },
  cell: { fontSize: 15, lineHeight: 24 },
  step: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  num: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  stepBody: { flex: 1, borderWidth: 1, borderRadius: 16, padding: 14, gap: 6 },
  say: { borderRadius: 12, padding: 12, gap: 6 },
  sayText: { fontSize: 20, lineHeight: 38 },
  copy: { alignSelf: 'flex-end', minHeight: 32, justifyContent: 'center' },
  li: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  dot: { width: 7, height: 7, borderRadius: 4, marginTop: 11 },
});
