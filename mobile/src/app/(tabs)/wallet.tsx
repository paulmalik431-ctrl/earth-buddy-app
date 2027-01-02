import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Icon } from '@/components/icons';
import { LedgerRow } from '@/components/LedgerRow';
import { Card, Row, Screen, SectionHeader, Skeleton, T } from '@/components/ui';
import { useWallet } from '@/hooks/useWallet';
import { Banner } from '@/lib/ads';
import { ecoin } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { colors, fonts } from '@/lib/theme';

export default function Wallet() {
  const router = useRouter();
  const { t, cur } = useI18n();
  const wallet = useWallet(40);
  const inReview = wallet.pending.reduce((s, p) => s + (Number(p.ecoin_awarded) || 0), 0);

  return (
    <Screen>
      <T v="title">{t('wallet.title')}</T>

      <Card tone="forest" style={{ padding: 22, gap: 4 }}>
        <T v="caption">{t('wallet.balance')}</T>
        {wallet.loading ? (
          <Skeleton width={190} height={50} style={{ backgroundColor: colors.forestLine }} />
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <T v="numLarge">{ecoin(wallet.balance)}</T>
            <T style={{ fontFamily: fonts.displaySemi, fontSize: 15, color: colors.muted }}>{cur}</T>
          </View>
        )}
        {wallet.today > 0 ? <T v="num" style={{ color: colors.lime, fontSize: 13 }}>{t('home.today', { amount: ecoin(wallet.today) })}</T> : null}
        {inReview > 0 ? <T v="caption" style={{ color: colors.warning }}>{t('wallet.inReview', { amount: ecoin(inReview) })}</T> : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/ecoin')}
          hitSlop={8}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 }}
        >
          <Icon.Info size={16} />
          <T v="caption" style={{ flex: 1 }}>{t('wallet.what', { cur })}</T>
          <Icon.Chevron size={16} />
        </Pressable>
      </Card>

      <View>
        <SectionHeader title={t('wallet.activity')} />
        <Card>
          {wallet.loading ? (
            <Row title={t('common.loading')} last />
          ) : wallet.ledger.length === 0 ? (
            <Row icon={<Icon.Leaf size={18} />} title={t('recent.none')} subtitle={t('recent.noneSub')} last />
          ) : (
            wallet.ledger.map((e, i) => (
              <LedgerRow key={e.id} entry={e} last={i === wallet.ledger.length - 1} />
            ))
          )}
        </Card>
      </View>
      <Banner />
    </Screen>
  );
}
