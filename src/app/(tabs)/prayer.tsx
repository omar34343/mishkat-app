/**
 * Prayer: next prayer with live countdown, today's times with a bell per prayer,
 * Gregorian + Hijri date, and shortcuts to the qibla and prayer settings.
 */
import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Icon } from '@/components/Icon';
import { Card, Row, Screen, T } from '@/components/ui';
import { useI18n } from '@/i18n';
import {
  computeTimes, countdown, ensureNotificationPermission, formatDates, formatTime, getPrayerSettings, nextPrayer,
  placeName, PRAYERS, rescheduleAlerts, savePrayerSettings, type AlertKey, type PrayerSettings,
} from '@/lib/prayer';
import { useColors } from '@/theme/colors';

export default function Prayer() {
  const c = useColors();
  const { t, lang } = useI18n();
  const [s, setS] = useState<PrayerSettings>(getPrayerSettings);
  const [now, setNow] = useState(() => new Date());
  const [denied, setDenied] = useState(false);

  // Reload settings when returning from the settings screen
  useFocusEffect(useCallback(() => setS(getPrayerSettings()), []));

  // Tick every second for the countdown
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const place = placeName(s, lang, t('loc_gps_name'));
  const times = computeTimes(s, now);
  const next = nextPrayer(s, now);
  const { greg, hijri } = formatDates(s.tz, lang, now);
  const label = (k: AlertKey) => t(`prayer_${k}`);

  const toggleAlert = async (k: AlertKey) => {
    const turningOn = !s.alerts[k];
    if (turningOn && !(await ensureNotificationPermission())) {
      setDenied(true);
      return;
    }
    setDenied(false);
    const updated = { ...s, alerts: { ...s.alerts, [k]: turningOn } };
    setS(updated);
    savePrayerSettings(updated);
    rescheduleAlerts(updated, label, (p) => t('adhan_body', { p, c: place }));
  };

  return (
    <Screen>
      {/* Next prayer */}
      <View style={[styles.hero, { backgroundColor: c.primary }]}>
        <Text style={[styles.heroSmall, { color: c.onPrimary }]}>{t('prayer_next')}</Text>
        <Text style={[styles.heroName, { color: c.onPrimary }]}>
          {label(next.key)} · {formatTime(next.at, s.tz, lang)}
        </Text>
        <Text style={[styles.count, { color: c.onPrimary }]} accessibilityLiveRegion="polite">
          {countdown(next.at.getTime() - now.getTime())}
        </Text>
        <View style={styles.placeRow}>
          <Icon name="pin" color={c.onPrimary} size={18} />
          <Text style={[styles.heroSmall, { color: c.onPrimary }]}>{place}</Text>
        </View>
      </View>

      <View>
        <T style={{ fontWeight: '700' }}>{greg}</T>
        {hijri ? <T variant="mut">{hijri}</T> : null}
      </View>

      {/* Today's times */}
      <T variant="h2">{t('prayer_today')}</T>
      <Card style={{ padding: 4, gap: 0 }}>
        {PRAYERS.map((k, i) => {
          const isNext = k === next.key && times[k].getTime() === next.at.getTime();
          const alertKey = k === 'sunrise' ? null : (k as AlertKey);
          const on = alertKey ? s.alerts[alertKey] : false;
          return (
            <View
              key={k}
              style={[
                styles.row,
                i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line },
                isNext && { backgroundColor: c.soft, borderRadius: 14 },
              ]}
            >
              <T style={{ flex: 1, fontWeight: isNext ? '800' : '500', color: isNext ? c.primary : c.ink }}>{t(`prayer_${k}`)}</T>
              <T style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>{formatTime(times[k], s.tz, lang)}</T>
              {alertKey ? (
                <Pressable
                  onPress={() => toggleAlert(alertKey)}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${t('alerts_title')}: ${t(`prayer_${k}`)}`}
                  hitSlop={6}
                  style={styles.bell}
                >
                  <Icon name={on ? 'bell' : 'bellOff'} color={on ? c.primary : c.mut} size={22} />
                </Pressable>
              ) : (
                <View style={styles.bell} />
              )}
            </View>
          );
        })}
      </Card>
      <T variant="small">{t('alerts_hint')}</T>

      {denied && (
        <Card style={{ borderColor: c.danger }}>
          <T>{t('alerts_denied')}</T>
          <Pressable onPress={() => Linking.openSettings()} accessibilityRole="button" hitSlop={8}>
            <T style={{ color: c.primary, fontWeight: '700' }}>{t('open_settings')}</T>
          </Pressable>
        </Card>
      )}

      {/* Shortcuts */}
      <View style={styles.actions}>
        <Pressable onPress={() => router.push('/qibla')} accessibilityRole="button" style={[styles.action, { backgroundColor: c.card, borderColor: c.line }]}>
          <Icon name="compass" color={c.primary} size={28} />
          <T style={{ fontWeight: '700' }}>{t('qibla')}</T>
        </Pressable>
        <Pressable onPress={() => router.push('/prayer-settings')} accessibilityRole="button" style={[styles.action, { backgroundColor: c.card, borderColor: c.line }]}>
          <Icon name="sliders" color={c.primary} size={28} />
          <T style={{ fontWeight: '700' }}>{t('prayer_settings')}</T>
        </Pressable>
      </View>
      <Row icon="info" label={t('guide_salah')} detail={t('guide_salah_sub')} onPress={() => router.push({ pathname: '/guide/[kind]', params: { kind: 'salah' } })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 22, padding: 20, gap: 4, alignItems: 'center' },
  heroSmall: { fontSize: 15, fontWeight: '600', opacity: 0.92 },
  heroName: { fontSize: 24, fontWeight: '800' },
  count: { fontSize: 44, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: 1 },
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 12 },
  bell: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: 12 },
  action: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 18, borderRadius: 18, borderWidth: 1 },
});
