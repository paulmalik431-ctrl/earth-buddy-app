import { View } from 'react-native';
import { Icon } from '@/components/icons';
import { Card, Header, Screen, T } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { colors } from '@/lib/theme';

/** Plain statement of what ECOIN is today and what is planned. No price promises. */
export default function Ecoin() {
  const { t } = useI18n();
  const items: { label: string; live: boolean }[] = [
    { label: t('ecoin.r1'), live: true },
    { label: t('ecoin.r2'), live: true },
    { label: t('ecoin.r3'), live: false },
    { label: t('ecoin.r5'), live: false },
    { label: t('ecoin.r4'), live: false },
  ];
  return (
    <Screen>
      <Header title={t('ecoin.title')} />
      <Card style={{ padding: 16, gap: 6 }}>
        <T v="label">{t('ecoin.today')}</T>
        <T v="body" style={{ color: colors.muted }}>{t('ecoin.todayBody')}</T>
      </Card>
      <Card style={{ padding: 16, gap: 16 }}>
        {items.map((it) => (
          <View key={it.label} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 999,
                marginTop: 1,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: it.live ? colors.lime : 'transparent',
                borderWidth: it.live ? 0 : 1.5,
                borderColor: colors.lineStrong,
              }}
            >
              {it.live ? <Icon.Check size={14} color={colors.navy} /> : null}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T v="body">{it.label}</T>
              <T v="caption" style={{ fontSize: 12, color: it.live ? colors.success : colors.faint }}>
                {it.live ? t('ecoin.live') : t('ecoin.planned')}
              </T>
            </View>
          </View>
        ))}
      </Card>
      <T v="caption" style={{ fontSize: 13 }}>{t('ecoin.promise')}</T>
    </Screen>
  );
}
