/**
 * Mushaf page view: 604 pages laid out line by line like the printed Madinah Mushaf.
 * - One font size per page, from the page's widest line (measured at build time), so every
 *   line fits and all lines on a page match, as in the printed Mushaf.
 * - Swipe right for the next page, left for the previous (as in an Arabic book).
 * - Tap a word: the whole verse is highlighted and a sheet shows its tafsir,
 *   translation (non-Arabic interface) and a bookmark button.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, I18nManager, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Icon } from '@/components/Icon';
import { SurahFrame } from '@/components/SurahFrame';
import { T } from '@/components/ui';
import { arabicDigits, useI18n } from '@/i18n';
import { clampPage, getPage, PAGES, setLastPage, UPM, type MPage } from '@/lib/mushaf';
import { getBookmarks, getTranslation, setLastRead, toggleBookmark, TRANSLATION_EDITION } from '@/lib/quran';
import { QURAN_FONT, useColors } from '@/theme/colors';

const BASMALA = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';
// Quran lines always run right-to-left, whatever the interface direction
const RTL_ROW = I18nManager.isRTL ? 'row' : 'row-reverse';

type Sel = { surah: number; ayah: number };
type Detail = { text: string; tafsir: string; name: string; translation?: string };

export default function MushafPage() {
  const params = useLocalSearchParams<{ page?: string; s?: string; a?: string }>();
  const db = useSQLiteContext();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { t, lang } = useI18n();
  const num = (n: number) => (lang === 'ar' || lang === 'ur' ? arabicDigits(n) : String(n));

  const [pageNo, setPageNo] = useState(() => clampPage(parseInt(params.page ?? '1', 10)));
  const [page, setPage] = useState<MPage | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [sel, setSel] = useState<Sel | null>(() =>
    params.s && params.a ? { surah: parseInt(params.s, 10), ayah: parseInt(params.a, 10) } : null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [marked, setMarked] = useState(false);
  const dx = useRef(new Animated.Value(0)).current;

  // Load the page whenever it changes; keep the old one on screen until the new one is ready
  useEffect(() => {
    let alive = true;
    getPage(db, pageNo, (_n, ar, en) => (lang === 'ar' || lang === 'ur' ? ar : en)).then((p) => {
      if (!alive) return;
      setPage(p);
      setLastPage(p.page);
      const first = p.lines.find((l) => l.kind === 'text');
      if (first && first.kind === 'text' && first.words[0]) setLastRead(first.words[0].surah, first.words[0].ayah);
    }).catch(() => {});
    return () => { alive = false; };
  }, [db, pageNo, lang]);

  // Load the selected verse's details for the sheet
  useEffect(() => {
    if (!sel) { setDetail(null); return; }
    let alive = true;
    (async () => {
      const row = await db.getFirstAsync<{ uthmani: string; muyassar: string; name_ar: string; name_en: string }>(
        `SELECT a.uthmani, t.muyassar, s.name_ar, s.name_en FROM ayah a
           JOIN tafsir t ON t.surah = a.surah AND t.ayah = a.ayah JOIN surah s ON s.n = a.surah
          WHERE a.surah = ? AND a.ayah = ?`, [sel.surah, sel.ayah]);
      if (!row || !alive) return;
      const d: Detail = { text: row.uthmani, tafsir: row.muyassar, name: lang === 'ar' || lang === 'ur' ? row.name_ar : row.name_en };
      setDetail(d);
      setMarked(getBookmarks().some((m) => m.surah === sel.surah && m.ayah === sel.ayah));
      const ed = TRANSLATION_EDITION[lang];
      if (ed) {
        getTranslation(ed.id, sel.surah).then((v) => alive && setDetail({ ...d, translation: v[sel.ayah - 1] })).catch(() => {});
      }
    })().catch(() => {});
    return () => { alive = false; };
  }, [db, sel, lang]);

  const go = useCallback((to: number) => {
    const p = clampPage(to);
    setSel(null);
    setPageNo(p);
    router.setParams({ page: String(p), s: '', a: '' });
  }, []);

  // Horizontal swipe to turn pages; small movements are left to word taps
  const pageRef = useRef(pageNo);
  pageRef.current = pageNo;
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderMove: (_e, g) => dx.setValue(g.dx * 0.35),
      onPanResponderRelease: (_e, g) => {
        Animated.spring(dx, { toValue: 0, useNativeDriver: true }).start();
        if (g.dx > 60 && pageRef.current < PAGES) go(pageRef.current + 1);
        else if (g.dx < -60 && pageRef.current > 1) go(pageRef.current - 1);
      },
      onPanResponderTerminate: () => Animated.spring(dx, { toValue: 0, useNativeDriver: true }).start(),
    }),
  ).current;

  const onMark = () => {
    if (!sel) return;
    setMarked(toggleBookmark(sel.surah, sel.ayah));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  // Font size: the page's widest line fills the width; 15 lines must fit the height
  const lineCount = page && page.page > 2 ? 15 : 8;
  const lineH = box.h / (page && page.page > 2 ? 15 : 11);
  const maxUnits = Math.max(1, ...(page?.lines ?? []).map((l) => (l.kind === 'text' ? l.units : 0)));
  const baseFs = Math.min((box.w * 0.98) / (maxUnits / UPM), lineH / 1.55);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen
        options={{
          title: page?.surah ?? '',
          headerRight: () => (
            <Pressable
              onPress={() => {
                const first = page?.lines.find((l) => l.kind === 'text');
                const w = first && first.kind === 'text' ? first.words[0] : null;
                router.push({ pathname: '/surah/[id]', params: { id: String(w?.surah ?? 1), ayah: String(w?.ayah ?? 1) } });
              }}
              accessibilityRole="button"
              accessibilityLabel={t('mushaf_list_view')}
              hitSlop={8}
              style={{ padding: 6 }}
            >
              <Icon name="quran" color={c.primary} size={24} />
            </Pressable>
          ),
        }}
      />

      <Animated.View
        {...pan.panHandlers}
        style={[styles.page, { borderColor: c.line, backgroundColor: c.card, transform: [{ translateX: dx }] }]}
      >
        <View style={styles.area} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
          {!page || !box.w ? (
            <ActivityIndicator color={c.primary} style={{ marginTop: 40 }} />
          ) : (
            <View style={{ flex: 1, justifyContent: page.page > 2 ? 'space-between' : 'center' }}>
              {page.lines.map((l) => {
                if (l.kind === 'header') {
                  return <SurahFrame key={l.line} name={l.name} width={box.w} height={lineH} />;
                }
                if (l.kind === 'basmala') {
                  return (
                    <View key={l.line} style={[styles.line, { height: lineH, justifyContent: 'center' }]}>
                      <Text style={{ fontFamily: QURAN_FONT, fontSize: baseFs, color: c.ink }}>{BASMALA}</Text>
                    </View>
                  );
                }
                // Lines are justified to the full width; very short lines are centred, not stretched
                const fs = baseFs;
                const short = l.centered === 1 || l.units < maxUnits * 0.6;
                return (
                  <View
                    key={l.line}
                    style={[styles.line, { height: lineH, flexDirection: RTL_ROW, justifyContent: short ? 'center' : 'space-between', columnGap: short ? fs * 0.25 : 0 }]}
                  >
                    {l.words.map((w) => {
                      const on = sel?.surah === w.surah && sel?.ayah === w.ayah;
                      return (
                        <Text
                          key={w.idx}
                          onPress={() => setSel(on ? null : { surah: w.surah, ayah: w.ayah })}
                          suppressHighlighting
                          style={{
                            fontFamily: QURAN_FONT,
                            fontSize: fs,
                            color: w.is_end ? c.gold : c.ink,
                            backgroundColor: on ? c.soft : 'transparent',
                            borderRadius: 4,
                          }}
                        >
                          {w.text}
                        </Text>
                      );
                    })}
                  </View>
                );
              })}
              {lineCount < 15 && <View style={{ height: lineH }} />}
            </View>
          )}
        </View>
        <View style={styles.footer}>
          <Text style={{ color: c.mut, fontSize: 13 }}>{t('mushaf_juz_n', { n: num(page?.juz ?? 1) })}</Text>
          <Text style={{ color: c.ink, fontSize: 15, fontWeight: '700' }}>{num(pageNo)}</Text>
          <Text style={{ color: c.mut, fontSize: 13 }}>{page?.surah ?? ''}</Text>
        </View>
      </Animated.View>

      {/* Verse sheet */}
      {sel && detail && (
        <View style={[styles.sheet, { backgroundColor: c.card, borderColor: c.line, paddingBottom: 16 + insets.bottom }]}>
          <View style={styles.sheetHead}>
            <T style={{ flex: 1, fontWeight: '800', color: c.primary }}>{t('surah_ayah', { s: detail.name, a: sel.ayah })}</T>
            <Pressable onPress={onMark} accessibilityRole="button" accessibilityLabel={marked ? t('mushaf_remove_mark') : t('mushaf_save_mark')} hitSlop={8} style={styles.iconBtn}>
              <Icon name={marked ? 'bookmarkFill' : 'bookmark'} color={c.gold} size={24} />
            </Pressable>
            <Pressable onPress={() => setSel(null)} accessibilityRole="button" accessibilityLabel={t('mushaf_close')} hitSlop={8} style={styles.iconBtn}>
              <Text style={{ color: c.mut, fontSize: 22, fontWeight: '700' }}>×</Text>
            </Pressable>
          </View>
          <ScrollView style={{ maxHeight: box.h * 0.45 }} contentContainerStyle={{ gap: 10 }}>
            {detail.translation ? <T>{detail.translation}</T> : null}
            <Text style={[styles.tafsirLabel, { color: c.primary }]}>{t('tafsir')}</Text>
            <Text style={[styles.tafsir, { color: c.ink }]}>{detail.tafsir}</Text>
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, margin: 6, borderWidth: 1, borderRadius: 16, paddingHorizontal: 6, paddingTop: 8 },
  area: { flex: 1 },
  line: { width: '100%', alignItems: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderWidth: 1, padding: 16, gap: 8 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  tafsirLabel: { fontSize: 13, fontWeight: '700', writingDirection: 'rtl', textAlign: 'auto' },
  tafsir: { fontSize: 16, lineHeight: 28, writingDirection: 'rtl', textAlign: 'auto' },
});
