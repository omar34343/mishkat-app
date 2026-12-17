/**
 * Custom line icons (24×24, stroke = color). No emoji anywhere in the interface.
 */
import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'home' | 'quran' | 'prayer' | 'azkar' | 'more' | 'chevron' | 'search'
  | 'bookmark' | 'bookmarkFill' | 'kaaba' | 'donate' | 'language' | 'privacy' | 'info'
  | 'bell' | 'bellOff' | 'compass' | 'pin' | 'sliders' | 'check';

const P = (d: string) => <Path d={d} />;

const SHAPES: Record<IconName, React.ReactNode> = {
  // Mosque dome with crescent finial
  home: <>{P('M4 20h16M6 20v-7M18 20v-7M5 13h14')}{P('M12 4.5c-3 2.2-6 3.8-6 8.5h12c0-4.7-3-6.3-6-8.5z')}{P('M12 2.2v2.3')}</>,
  // Open mushaf on a stand
  quran: <>{P('M4 5.5a1.5 1.5 0 0 1 1.5-1.5H11v14H5.5A1.5 1.5 0 0 0 4 19.5z')}{P('M20 5.5A1.5 1.5 0 0 0 18.5 4H13v14h5.5a1.5 1.5 0 0 1 1.5 1.5z')}{P('M7 21l5-3 5 3')}</>,
  // Clock face
  prayer: <><Circle cx={12} cy={12} r={9} />{P('M12 7v5l3.2 2')}</>,
  // Prayer beads (tasbih)
  azkar: (
    <>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
        const r = (deg * Math.PI) / 180;
        return <Circle key={deg} cx={12 + 6.5 * Math.cos(r)} cy={10 + 6.5 * Math.sin(r)} r={1.5} />;
      })}
      {P('M12 16.5v3.5M10.5 22h3')}
    </>
  ),
  more: <><Rect x={4} y={4} width={7} height={7} rx={2} /><Rect x={13} y={4} width={7} height={7} rx={2} /><Rect x={4} y={13} width={7} height={7} rx={2} /><Rect x={13} y={13} width={7} height={7} rx={2} /></>,
  // Points "forward" in reading direction; the caller flips it for RTL
  chevron: P('M9 5l7 7-7 7'),
  search: <><Circle cx={11} cy={11} r={6.5} />{P('M16 16l4.5 4.5')}</>,
  bookmark: P('M6 4h12v17l-6-4-6 4z'),
  bookmarkFill: <Path d="M6 4h12v17l-6-4-6 4z" fill="currentColor" />,
  kaaba: <>{P('M4 8l8-4 8 4v9l-8 4-8-4z')}{P('M4 8l8 4 8-4M12 12v9')}{P('M4 11l8 4 8-4')}</>,
  // Open hand giving
  donate: <>{P('M3 15h3l4 2h4a1.5 1.5 0 0 0 0-3h-3')}{P('M6 20h7l7-4a1.6 1.6 0 0 0-1.6-2.7L14 15.5')}{P('M15 4.5c1.2-1.3 3.5-.6 3.5 1.3 0 1.8-2.4 3.3-3.5 4.2-1.1-.9-3.5-2.4-3.5-4.2 0-1.9 2.3-2.6 3.5-1.3z')}</>,
  language: <><Circle cx={12} cy={12} r={9} />{P('M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z')}</>,
  privacy: <>{P('M12 3l7 3v6c0 4.4-3 7.8-7 9-4-1.2-7-4.6-7-9V6z')}{P('M9 12l2 2 4-4')}</>,
  info: <><Circle cx={12} cy={12} r={9} />{P('M12 11v5M12 7.5v.5')}</>,
  bell: <>{P('M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z')}{P('M10 20.5a2.2 2.2 0 0 0 4 0')}</>,
  bellOff: <>{P('M6 16V11a6 6 0 0 1 9.6-4.8M18 11v5l1.5 2H8')}{P('M10 20.5a2.2 2.2 0 0 0 4 0')}{P('M4 4l16 16')}</>,
  compass: <><Circle cx={12} cy={12} r={9} />{P('M15.5 8.5l-2 5-5 2 2-5z')}</>,
  pin: <>{P('M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z')}<Circle cx={12} cy={10} r={2.3} /></>,
  sliders: <>{P('M5 7h9M18 7h1M5 17h1M10 17h9')}<Circle cx={16} cy={7} r={2} /><Circle cx={8} cy={17} r={2} /></>,
  check: P('M5 12.5l4.5 4.5L19 7'),
};

export function Icon({ name, size = 24, color, flip = false }: { name: IconName; size?: number; color: ColorValue; flip?: boolean }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      color={color}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={flip ? { transform: [{ scaleX: -1 }] } : undefined}
    >
      {SHAPES[name]}
    </Svg>
  );
}
