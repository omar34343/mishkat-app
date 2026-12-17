/**
 * Qibla compass.
 * - Bearing to the Kaaba: great-circle calculation (adhan library), always shown as a number.
 * - Live compass: Location.watchHeadingAsync. True north when location permission is on,
 *   otherwise magnetic north with a note. If the phone has no compass, only the number is shown.
 */
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { Card, Screen, T } from '@/components/ui';
import { useI18n } from '@/i18n';
import { distanceToKaabaKm, getPrayerSettings, qiblaBearing } from '@/lib/prayer';
import { useColors } from '@/theme/colors';

type Heading = { deg: number; accuracy: number; magnetic: boolean };

export default function QiblaScreen() {
  const c = useColors();
  const { t } = useI18n();
  const [s] = useState(getPrayerSettings);
  const bearing = qiblaBearing(s);
  const [heading, setHeading] = useState<Heading | null>(null);
  const [noCompass, setNoCompass] = useState(false);
  const wasFacing = useRef(false);

  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let alive = true;
    (async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        sub = await Location.watchHeadingAsync(
          (h) => {
            const useTrue = perm.granted && h.trueHeading >= 0;
            setHeading({ deg: useTrue ? h.trueHeading : h.magHeading, accuracy: h.accuracy, magnetic: !useTrue });
          },
          () => alive && setNoCompass(true),
        );
        if (!alive) sub.remove();
      } catch {
        if (alive) setNoCompass(true);
      }
    })();
    return () => {
      alive = false;
      sub?.remove();
    };
  }, []);

  // Angle between where the phone points and the qibla, in -180..180
  const diff = heading ? ((bearing - heading.deg + 540) % 360) - 180 : null;
  const facing = diff !== null && Math.abs(diff) < 5;

  useEffect(() => {
    if (facing && !wasFacing.current) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    wasFacing.current = facing;
  }, [facing]);

  const rotation = heading ? -heading.deg : 0;
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);

  return (
    <Screen>
      <Card style={{ alignItems: 'center' }}>
        <T variant="h2" style={{ textAlign: 'center' }}>{t('qibla_bearing', { d: Math.round(bearing) })}</T>
        <T variant="mut" style={{ textAlign: 'center' }}>{t('qibla_distance', { k: distanceToKaabaKm(s).toLocaleString() })}</T>
      </Card>

      <View style={styles.dialWrap} accessible accessibilityLabel={facing ? t('qibla_facing') : t('qibla_hint')}>
        <Svg width="100%" height="100%" viewBox="0 0 300 300">
          {/* Fixed marker: where the top of the phone points */}
          <Path d="M150 4 L142 20 L158 20 Z" fill={facing ? c.primary : c.mut} />
          <G rotation={rotation} origin="150, 150">
            <Circle cx={150} cy={150} r={128} fill={c.card} stroke={facing ? c.primary : c.line} strokeWidth={facing ? 4 : 2} />
            {ticks.map((a) => (
              <Line key={a} x1={150} y1={a % 30 === 0 ? 26 : 30} x2={150} y2={38} stroke={c.mut} strokeWidth={a % 30 === 0 ? 2 : 1} rotation={a} origin="150, 150" />
            ))}
            <SvgText x={150} y={62} fontSize={20} fontWeight="700" fill={c.danger} textAnchor="middle">N</SvgText>
            <SvgText x={246} y={157} fontSize={16} fill={c.mut} textAnchor="middle">E</SvgText>
            <SvgText x={150} y={250} fontSize={16} fill={c.mut} textAnchor="middle">S</SvgText>
            <SvgText x={54} y={157} fontSize={16} fill={c.mut} textAnchor="middle">W</SvgText>
            {/* Qibla needle with a small Kaaba at its tip */}
            <G rotation={bearing} origin="150, 150">
              <Line x1={150} y1={150} x2={150} y2={70} stroke={c.primary} strokeWidth={6} strokeLinecap="round" />
              <Rect x={136} y={44} width={28} height={28} rx={3} fill="#1B1B1B" stroke={c.gold} strokeWidth={2} />
              <Line x1={136} y1={53} x2={164} y2={53} stroke={c.gold} strokeWidth={3} />
            </G>
            <Circle cx={150} cy={150} r={7} fill={c.primary} />
          </G>
        </Svg>
      </View>

      <T style={{ textAlign: 'center', fontWeight: '700', color: facing ? c.primary : c.ink }}>
        {noCompass ? t('qibla_no_compass') : facing ? t('qibla_facing') : t('qibla_hint')}
      </T>
      {heading && heading.accuracy > 0 && heading.accuracy < 2 ? <T variant="small" style={{ textAlign: 'center' }}>{t('qibla_calibrate')}</T> : null}
      {heading?.magnetic ? <T variant="small" style={{ textAlign: 'center' }}>{t('qibla_magnetic')}</T> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  dialWrap: { width: '100%', maxWidth: 340, aspectRatio: 1, alignSelf: 'center' },
});
