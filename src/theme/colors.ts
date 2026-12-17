import { useColorScheme } from 'react-native';

/** Emerald + gold palette, shared by light and dark mode (same idea, darker at night). */
const light = {
  bg: '#FAF7F0',
  card: '#FFFFFF',
  ink: '#1E2A26',
  mut: '#5F6B66',
  line: '#E6E0D2',
  primary: '#0F5B4A',
  onPrimary: '#FFFFFF',
  gold: '#9A6F00',
  soft: '#EEF5F1',
  danger: '#B42318',
};

const dark: typeof light = {
  bg: '#0D1513',
  card: '#15211E',
  ink: '#EEF2EF',
  mut: '#9AA8A2',
  line: '#24332F',
  primary: '#3FB28F',
  onPrimary: '#06231B',
  gold: '#D9B44A',
  soft: '#18302A',
  danger: '#F97066',
};

export type Colors = typeof light;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

/** Font family loaded at startup in src/app/_layout.tsx */
export const QURAN_FONT = 'KFGQPC-Hafs';
