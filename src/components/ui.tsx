/**
 * Small reusable building blocks shared by every screen.
 */
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type TextProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '@/i18n';
import { useColors } from '@/theme/colors';
import { Icon, type IconName } from './Icon';

/** Scrollable page with safe-area padding and the app background. */
export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const pad: ViewStyle = { padding: 16, paddingBottom: 32 + insets.bottom, gap: 14 };
  return scroll ? (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={pad}>
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1, backgroundColor: c.bg }, pad]}>{children}</View>
  );
}

/** Text that follows the theme and the language direction. */
export function T({ style, variant = 'body', ...rest }: TextProps & { variant?: 'title' | 'h2' | 'body' | 'mut' | 'small' }) {
  const c = useColors();
  const { rtl } = useI18n();
  const v = {
    title: { fontSize: 28, fontWeight: '800' as const, color: c.ink },
    h2: { fontSize: 20, fontWeight: '700' as const, color: c.ink },
    body: { fontSize: 16, color: c.ink, lineHeight: 24 },
    mut: { fontSize: 15, color: c.mut, lineHeight: 22 },
    small: { fontSize: 13, color: c.mut },
  }[variant];
  // Alignment follows the layout direction (start edge). Never hard-code left/right:
  // React Native mirrors them differently on iOS and Android in RTL mode.
  return <Text {...rest} style={[v, { writingDirection: rtl ? 'rtl' : 'ltr' }, style]} />;
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const c = useColors();
  return <View style={[styles.card, { backgroundColor: c.card, borderColor: c.line }, style]}>{children}</View>;
}

/** A tappable list row: icon, label, optional detail, chevron. 48px+ tall for easy tapping. */
export function Row({ icon, label, detail, onPress }: { icon?: IconName; label: string; detail?: string; onPress?: () => void }) {
  const c = useColors();
  const { rtl } = useI18n();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? c.soft : c.card, borderColor: c.line }]}
    >
      {icon && (
        <View style={[styles.iconBox, { backgroundColor: c.soft }]}>
          <Icon name={icon} color={c.primary} size={22} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <T style={{ fontWeight: '600' }}>{label}</T>
        {detail ? <T variant="small">{detail}</T> : null}
      </View>
      <Icon name="chevron" color={c.mut} size={20} flip={rtl} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, borderWidth: 1 },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
