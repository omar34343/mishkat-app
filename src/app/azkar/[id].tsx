/**
 * One adhkar section with a tap counter per dhikr.
 * Tapping the card counts one; at the required count it turns "done" with a haptic.
 * Progress is saved for today only and resets automatically tomorrow.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Icon } from '@/components/Icon';
import { Card, Screen, T } from '@/components/ui';
import { arabicDigits, useI18n } from '@/i18n';
import { getCounts, increment, resetSection, SECTIONS } from '@/lib/azkar';
import { useColors } from '@/theme/colors';

export default function AzkarSection() {
  const params = useLocalSearchParams<{ id: string }>();
  // Validate the route param against the data
  const idx = Math.min(SECTIONS.length - 1, Math.max(0, parseInt(params.id ?? '0', 10) || 0));
  const section = SECTIONS[idx];

  const c = useColors();
  const { t, lang } = useI18n();
  const [counts, setCounts] = useState(() => getCounts(idx));
  const num = (n: number) => (lang === 'ar' || lang === 'ur' ? arabicDigits(n) : String(n));

  const done = section.items.filter((it, i) => counts[i] >= it.c).length;
  const allDone = done === section.items.length;

  const tap = (i: number) => {
    if (counts[i] >= section.items[i].c) return;
    const n = increment(idx, i);
    setCounts((prev) => prev.map((v, k) => (k === i ? n : v)));
    const finished = n >= section.items[i].c;
    Haptics.impactAsync(finished ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  const reset = () => {
    resetSection(idx);
    setCounts(getCounts(idx));
  };

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: section.cat,
          headerRight: () => (
            <Pressable onPress={reset} accessibilityRole="button" accessibilityLabel={t('azkar_reset')} hitSlop={8} style={{ padding: 6 }}>
              <T style={{ color: c.primary, fontWeight: '700' }}>{t('azkar_reset')}</T>
            </Pressable>
          ),
        }}
      />

      {/* Section progress */}
      <View style={{ gap: 6 }}>
        <T variant="small">{t('azkar_progress', { d: num(done), n: num(section.items.length) })}</T>
        <View style={[styles.bar, { backgroundColor: c.line }]}>
          <View style={[styles.fill, { backgroundColor: c.primary, width: `${(done / section.items.length) * 100}%` }]} />
        </View>
      </View>

      {allDone && (
        <Card style={{ borderColor: c.primary, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="check" color={c.primary} size={24} />
          <T style={{ flex: 1, fontWeight: '700', color: c.primary }}>{t('azkar_done')}</T>
        </Card>
      )}

      {section.items.map((it, i) => {
        const n = counts[i];
        const complete = n >= it.c;
        return (
          <Pressable
            key={i}
            onPress={() => tap(i)}
            disabled={complete}
            accessibilityRole="button"
            accessibilityHint={t('azkar_tap')}
            accessibilityState={{ disabled: complete }}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: complete ? c.soft : c.card, borderColor: complete ? c.primary : c.line, opacity: pressed ? 0.9 : 1 },
            ]}
          >
            <Text style={[styles.text, { color: c.ink }]}>{it.t}</Text>
            {it.d ? (
              <Text style={[styles.meta, { color: c.mut }]}>
                <Text style={{ fontWeight: '700', color: c.gold }}>{t('azkar_virtue')}: </Text>
                {it.d}
              </Text>
            ) : null}
            {it.r ? <Text style={[styles.meta, { color: c.mut }]}>{it.r}</Text> : null}

            <View style={styles.footer}>
              <T variant="small">
                {t('azkar_times')}: {num(it.c)}
              </T>
              <View style={[styles.counter, { backgroundColor: complete ? c.primary : c.bg, borderColor: c.primary }]}>
                {complete ? (
                  <Icon name="check" color={c.onPrimary} size={22} />
                ) : (
                  <Text style={[styles.count, { color: c.primary }]}>
                    {num(n)}/{num(it.c)}
                  </Text>
                )}
              </View>
            </View>
          </Pressable>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  card: { borderWidth: 1.5, borderRadius: 20, padding: 16, gap: 10 },
  // The adhkar are Arabic: always right-to-left
  text: { fontSize: 21, lineHeight: 38, writingDirection: 'rtl', textAlign: 'auto' },
  meta: { fontSize: 14, lineHeight: 22, writingDirection: 'rtl', textAlign: 'auto' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  counter: { minWidth: 64, height: 48, borderRadius: 24, borderWidth: 2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  count: { fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
