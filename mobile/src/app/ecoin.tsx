import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Icon } from '@/components/icons';
import { Card, Screen, T } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { colors } from '@/lib/theme';

/** Plain statement of what ECOIN is today and what is planned. No price promises. */
export default function Ecoin() {
  const router = useRouter();
  const { t } = useI18n();
  const items: { label: string; live: boolean }[] = [
    { label: t('ecoin.r1'), live: true },
    { label: t('ecoin.r2'), live: true },
    { label: t('ecoin.r4'), live: false },
  ];
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={() => router.back()} hitSlop={12}>
          <Icon.Back color={colors.ink} />
        </Pressable>
        <T v="title">{t('ecoin.title')}</T>
      </View>
      <Card style={{ padding: 16, gap: 6 }}>
        <T v="label">{t('ecoin.today')}</T>
        <T v="caption" style={{ fontSize: 14 }}>{t('ecoin.todayBody')}</T>
      </Card>
      <Card style={{ padding: 16, gap: 14 }}>
        {items.map((it) => (
          <View key={it.label} style={{ gap: 2 }}>
            <T v="mono" style={{ fontSize: 12, color: it.live ? colors.lime : colors.warning }}>
              {it.live ? t('ecoin.live') : t('ecoin.planned')}
            </T>
            <T v="body">{it.label}</T>
          </View>
        ))}
      </Card>
      <T v="caption" style={{ fontSize: 13 }}>{t('ecoin.promise')}</T>
    </Screen>
  );
}
