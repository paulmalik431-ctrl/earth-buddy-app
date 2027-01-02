import { useRouter } from 'expo-router';
import { Platform, View } from 'react-native';
import { Icon } from '@/components/icons';
import { QuickAction } from '@/components/QuickAction';
import { Card, Row, Screen, SectionHeader, T } from '@/components/ui';
import { ledgerKey, useWallet } from '@/hooks/useWallet';
import { ecoin, shortDate } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { Banner } from '@/lib/ads';
import { colors } from '@/lib/theme';

export default function Wallet() {
  const router = useRouter();
  const { t, cur } = useI18n();
  const wallet = useWallet(30);
  const inReview = wallet.pending.reduce((s, p) => s + (Number(p.ecoin_awarded) || 0), 0);

  return (
    <Screen>
      <T v="title">{t('wallet.title')}</T>

      <Card style={{ padding: 20, gap: 10, borderRadius: 24 }}>
        <T v="eyebrow">{t('wallet.available')}</T>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <T v="monoLarge">{ecoin(wallet.balance)}</T>
          <T v="mono" style={{ color: colors.muted, fontSize: 15 }}>{cur}</T>
        </View>
        <T v="caption" style={{ fontSize: 13, color: colors.warning }}>{t('wallet.inReview', { amount: ecoin(inReview) })}</T>
      </Card>

      <View style={{ flexDirection: 'row' }}>
        <QuickAction primary label={t('qa.prove')} icon={<Icon.Camera />} onPress={() => router.push('/prove')} />
        <QuickAction label={t('qa.earn')} icon={<Icon.Clock />} onPress={() => router.push('/earn')} />
        {Platform.OS !== 'ios' ? <QuickAction label={t('qa.pay')} icon={<Icon.Face />} onPress={() => router.push('/market')} /> : null}
        <QuickAction label={t('qa.invite')} icon={<Icon.Community color={colors.lime} />} onPress={() => router.push('/community')} />
      </View>

      <View>
        <SectionHeader title={t('wallet.activity')} />
        <Card>
          {wallet.ledger.length === 0 ? (
            <Row title={t('recent.none')} last />
          ) : (
            wallet.ledger.map((e, i) => (
              <Row
                key={e.id}
                title={t(ledgerKey(e))}
                subtitle={shortDate(e.created_at)}
                right={
                  <T v="mono" style={{ color: e.amount >= 0 ? colors.lime : colors.ink }}>
                    {e.amount >= 0 ? '+' : ''}
                    {ecoin(e.amount)}
                  </T>
                }
                last={i === wallet.ledger.length - 1}
              />
            ))
          )}
        </Card>
      </View>

      <View>
        <SectionHeader title={t('wallet.trees')} />
        <Card>
          {wallet.plantings.length === 0 ? (
            <Row title={t('wallet.noTrees')} subtitle={t('wallet.noTreesSub')} last />
          ) : (
            wallet.plantings.slice(0, 10).map((p, i, arr) => (
              <Row
                key={p.id}
                title={t('wallet.tree', { status: t(p.status === 'verified' ? 'status.verified' : p.status === 'rejected' ? 'status.rejected' : 'status.pending') })}
                subtitle={shortDate(p.created_at)}
                onPress={() => router.push({ pathname: '/action/[id]', params: { id: p.id } })}
                right={<Icon.Back color={colors.muted} size={16} />}
                last={i === arr.length - 1}
              />
            ))
          )}
        </Card>
      </View>
      <Banner />
    </Screen>
  );
}
