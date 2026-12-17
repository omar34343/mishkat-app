/**
 * Prayer time settings: location (GPS or city), calculation method, Asr calculation.
 * Every change re-schedules the adhan alerts.
 */
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Card, Screen, T } from '@/components/ui';
import { CITIES } from '@/data/cities';
import { useI18n } from '@/i18n';
import { METHOD_LABELS } from '@/i18n/strings-prayer';
import {
  fromCity, getPrayerSettings, locateMe, METHOD_CODES, placeName, rescheduleAlerts, savePrayerSettings,
  type AlertKey, type PrayerSettings,
} from '@/lib/prayer';
import { useColors } from '@/theme/colors';

const fold = (v: string) => v.toLowerCase().replace(/[\u064B-\u065F]/g, '').replace(/[آأإ]/g, 'ا').replace(/ة/g, 'ه').trim();

export default function PrayerSettingsScreen() {
  const c = useColors();
  const { t, lang } = useI18n();
  const [s, setS] = useState<PrayerSettings>(getPrayerSettings);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState('');
  const arabicUI = lang === 'ar' || lang === 'ur';

  const apply = (next: PrayerSettings) => {
    setS(next);
    savePrayerSettings(next);
    const place = placeName(next, lang, t('loc_gps_name'));
    rescheduleAlerts(next, (k: AlertKey) => t(`prayer_${k}`), (p) => t('adhan_body', { p, c: place }));
  };

  const onLocate = async () => {
    setBusy(true);
    setMsg('');
    const r = await locateMe(s);
    setBusy(false);
    if (r.ok) apply(r.settings);
    else setMsg(r.reason === 'denied' ? t('loc_denied') : t('loc_failed'));
  };

  const cities = useMemo(() => {
    const v = fold(q);
    return v ? CITIES.filter((ct) => fold(ct[0]).includes(v) || fold(ct[1]).includes(v) || fold(ct[2]).includes(v)) : CITIES;
  }, [q]);

  const Radio = ({ on }: { on: boolean }) => (
    <View style={[styles.radio, { borderColor: on ? c.primary : c.line }]}>{on && <View style={[styles.dot, { backgroundColor: c.primary }]} />}</View>
  );

  return (
    <Screen>
      {/* Location */}
      <T variant="h2">{t('loc_title')}</T>
      <Card>
        <View style={styles.current}>
          <Icon name="pin" color={c.primary} size={22} />
          <T style={{ flex: 1, fontWeight: '700' }}>{placeName(s, lang, t('loc_gps_name'))}</T>
        </View>
        <Pressable
          onPress={onLocate}
          disabled={busy}
          accessibilityRole="button"
          style={({ pressed }) => [styles.gps, { backgroundColor: c.primary, opacity: pressed || busy ? 0.85 : 1 }]}
        >
          {busy ? <ActivityIndicator color={c.onPrimary} /> : <Icon name="compass" color={c.onPrimary} size={22} />}
          <T style={{ color: c.onPrimary, fontWeight: '700' }}>{t('loc_use_gps')}</T>
        </Pressable>
        {msg ? <T style={{ color: c.danger }}>{msg}</T> : null}
        <T variant="small">{t('loc_privacy')}</T>
      </Card>

      {/* Calculation method */}
      <T variant="h2">{t('method')}</T>
      <Card style={{ padding: 4, gap: 0 }}>
        {METHOD_CODES.map((m, i) => (
          <Pressable
            key={m}
            onPress={() => apply({ ...s, method: m })}
            accessibilityRole="radio"
            accessibilityState={{ checked: s.method === m }}
            style={[styles.opt, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }]}
          >
            <T style={{ flex: 1 }}>{arabicUI ? METHOD_LABELS[m].ar : METHOD_LABELS[m].en}</T>
            <Radio on={s.method === m} />
          </Pressable>
        ))}
      </Card>

      {/* Asr */}
      <T variant="h2">{t('asr_method')}</T>
      <View style={styles.seg}>
        {[false, true].map((h) => (
          <Pressable
            key={String(h)}
            onPress={() => apply({ ...s, hanafi: h })}
            accessibilityRole="radio"
            accessibilityState={{ checked: s.hanafi === h }}
            style={[styles.segBtn, { borderColor: c.primary, backgroundColor: s.hanafi === h ? c.primary : c.card }]}
          >
            <T style={{ fontWeight: '700', color: s.hanafi === h ? c.onPrimary : c.primary }}>{h ? t('asr_hanafi') : t('asr_standard')}</T>
          </Pressable>
        ))}
      </View>

      {/* Cities */}
      <T variant="h2">{t('loc_choose_city')}</T>
      <TextInput
        value={q}
        onChangeText={(v) => setQ(v.slice(0, 40))}
        placeholder={t('loc_search')}
        placeholderTextColor={c.mut}
        style={[styles.input, { color: c.ink, backgroundColor: c.card, borderColor: c.line }]}
        autoCorrect={false}
        accessibilityLabel={t('loc_search')}
      />
      <Card style={{ padding: 4, gap: 0 }}>
        {cities.map((ct, i) => {
          const on = s.mode === 'city' && s.lat === ct[3] && s.lng === ct[4];
          return (
            <Pressable
              key={`${ct[1]}-${i}`}
              onPress={() => apply(fromCity(ct, s.alerts))}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={[styles.opt, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }]}
            >
              <View style={{ flex: 1 }}>
                <T style={{ fontWeight: on ? '700' : '500' }}>{arabicUI ? ct[0] : ct[1]}</T>
                {arabicUI ? <T variant="small">{ct[2]}</T> : null}
              </View>
              {on && <Icon name="check" color={c.primary} size={22} />}
            </Pressable>
          );
        })}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  current: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  gps: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 50, borderRadius: 14 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 12, paddingVertical: 6 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6 },
  seg: { flexDirection: 'row', gap: 10 },
  segBtn: { flex: 1, minHeight: 48, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 16 },
});
