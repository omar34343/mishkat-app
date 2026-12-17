/** Settings: app language (6 languages). */
import { Pressable, StyleSheet, View } from 'react-native';
import { Card, Screen, T } from '@/components/ui';
import { useI18n } from '@/i18n';
import { LANGS } from '@/i18n/strings';
import { useColors } from '@/theme/colors';

export default function Settings() {
  const c = useColors();
  const { t, lang, setLang } = useI18n();
  return (
    <Screen>
      <T variant="h2">{t('settings_language')}</T>
      <Card style={{ padding: 6, gap: 0 }}>
        {LANGS.map((l, i) => {
          const on = l.code === lang;
          return (
            <Pressable
              key={l.code}
              onPress={() => !on && setLang(l.code)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={[styles.opt, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }]}
            >
              <T style={{ flex: 1, fontWeight: on ? '700' : '400' }}>{l.name}</T>
              <View style={[styles.radio, { borderColor: on ? c.primary : c.line }]}>
                {on && <View style={[styles.dot, { backgroundColor: c.primary }]} />}
              </View>
            </Pressable>
          );
        })}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  opt: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 12 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6 },
});
