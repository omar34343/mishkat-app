/**
 * Surah title band for the Mushaf page. Original Mishkat Al-Huda design:
 * a rounded band with a double gold rule and an eight-pointed star at each end.
 */
import { Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { QURAN_FONT, useColors } from '@/theme/colors';

/** Eight-pointed star (two overlapping squares) centred on (cx, cy). */
const star = (cx: number, cy: number, r: number) => {
  const p = (a: number) => `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  const sq = (o: number) => `M${p(o)} L${p(o + Math.PI / 2)} L${p(o + Math.PI)} L${p(o + (3 * Math.PI) / 2)} Z`;
  return sq(0) + sq(Math.PI / 4);
};

export function SurahFrame({ name, width, height }: { name: string; width: number; height: number }) {
  const c = useColors();
  const h = Math.max(28, height * 0.86);
  const w = width;
  const r = h / 2;
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={w} height={h} style={{ position: 'absolute' }}>
        <Rect x={1} y={1} width={w - 2} height={h - 2} rx={r} fill={c.soft} stroke={c.gold} strokeWidth={1.6} />
        <Rect x={h * 0.16} y={h * 0.16} width={w - h * 0.32} height={h - h * 0.32} rx={r * 0.7} fill="none" stroke={c.gold} strokeWidth={0.8} />
        <Path d={star(r, h / 2, h * 0.24)} fill={c.gold} opacity={0.85} />
        <Path d={star(w - r, h / 2, h * 0.24)} fill={c.gold} opacity={0.85} />
      </Svg>
      <Text style={{ fontFamily: QURAN_FONT, fontSize: h * 0.5, color: c.primary, writingDirection: 'rtl' }}>سورة {name}</Text>
    </View>
  );
}
