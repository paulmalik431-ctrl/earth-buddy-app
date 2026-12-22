import { Redirect, Tabs, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/icons';
import { isProfileComplete, useProfile } from '@/hooks/useProfile';
import { useI18n } from '@/lib/i18n';
import { colors, fonts } from '@/lib/theme';

const TABS = [
  { name: 'index', label: 'tabs.home', icon: Icon.Home },
  { name: 'market', label: 'tabs.market', icon: Icon.Market },
  { name: 'wallet', label: 'tabs.wallet', icon: Icon.Wallet },
  { name: 'community', label: 'tabs.community', icon: Icon.Community },
] as const;

export default function TabsLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t: tr } = useI18n();
  const { profile, loaded } = useProfile();

  // New accounts add their name and country before using the app.
  if (loaded && !isProfileComplete(profile)) return <Redirect href="/setup" />;

  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.navy } }}
      tabBar={({ state, navigateToTab }) => {
        const current = state.routes[state.index]?.name;
        const tab = (t: (typeof TABS)[number]) => {
          const active = current === t.name;
          const color = active ? colors.lime : colors.muted;
          const I = t.icon;
          return (
            <Pressable
              key={t.name}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tr(t.label)}
              onPress={() => {
                const route = state.routes.find((r) => r.name === t.name);
                if (route) navigateToTab(route.key);
              }}
              style={styles.tab}
            >
              <I color={color} />
              <Text style={[styles.label, { color, fontFamily: active ? fonts.bodyBold : fonts.bodySemi }]}>{tr(t.label)}</Text>
            </Pressable>
          );
        };
        return (
          <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
            {tab(TABS[0])}
            {tab(TABS[1])}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('tabs.prove')}
              onPress={() => router.push('/prove')}
              style={styles.prove}
            >
              <Icon.Camera size={24} color={colors.navy} />
            </Pressable>
            {tab(TABS[2])}
            {tab(TABS[3])}
          </View>
        );
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-start',
    backgroundColor: colors.raised,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 8,
  },
  tab: { width: 68, alignItems: 'center', gap: 4, paddingTop: 6, minHeight: 48 },
  label: { fontSize: 11 },
  prove: {
    width: 60,
    height: 60,
    marginTop: -24,
    borderRadius: 999,
    backgroundColor: colors.lime,
    borderWidth: 4,
    borderColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
