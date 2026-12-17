/**
 * Bottom tab bar: Home · Quran · Prayer · Adhkar · More
 */
import { Tabs } from 'expo-router';
import { Icon, type IconName } from '@/components/Icon';
import { useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { useColors } from '@/theme/colors';

const TABS: { name: string; title: StringKey; icon: IconName }[] = [
  { name: 'index', title: 'tab_home', icon: 'home' },
  { name: 'quran', title: 'tab_quran', icon: 'quran' },
  { name: 'prayer', title: 'tab_prayer', icon: 'prayer' },
  { name: 'azkar', title: 'tab_azkar', icon: 'azkar' },
  { name: 'more', title: 'tab_more', icon: 'more' },
];

export default function TabsLayout() {
  const c = useColors();
  const { t } = useI18n();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.mut,
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        headerStyle: { backgroundColor: c.bg },
        headerTitleStyle: { color: c.ink, fontWeight: '800' },
        headerShadowVisible: false,
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.title),
            headerTitle: tab.name === 'index' ? t('app_name') : t(tab.title),
            tabBarIcon: ({ color }) => <Icon name={tab.icon} color={color} size={26} />,
          }}
        />
      ))}
    </Tabs>
  );
}
