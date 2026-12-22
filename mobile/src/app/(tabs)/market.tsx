import { View } from 'react-native';
import { Card, Screen, T } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { colors } from '@/lib/theme';

// Market (escrow trades of verified waste) and Pay with your face are the
// next releases, as in the ECO App redesign. This tab says so plainly.
export default function Market() {
  const { t } = useI18n();
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <T v="title" style={{ flex: 1 }}>{t('market.title')}</T>
        <View style={{ borderWidth: 1, borderColor: colors.danger, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 }}>
          <T v="mono" style={{ fontSize: 11, color: colors.danger }}>{t('market.next')}</T>
        </View>
      </View>
      <T v="body" style={{ color: colors.muted }}>{t('market.body')}</T>
      <Card style={{ padding: 16, gap: 8 }}>
        <T v="label">{t('market.comingNext')}</T>
        <T v="caption" style={{ fontSize: 13 }}>• {t('market.item1')}</T>
        <T v="caption" style={{ fontSize: 13 }}>• {t('market.item2')}</T>
        <T v="caption" style={{ fontSize: 13 }}>• {t('market.item3')}</T>
      </Card>
    </Screen>
  );
}
