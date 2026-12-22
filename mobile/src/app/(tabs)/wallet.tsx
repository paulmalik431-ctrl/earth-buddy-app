import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { Icon } from '@/components/icons';
import { QuickAction } from '@/components/QuickAction';
import { Card, Row, Screen, SectionHeader, T } from '@/components/ui';
import { ledgerLabel, useWallet } from '@/hooks/useWallet';
import { ecoin, shortDate } from '@/lib/format';
import { colors } from '@/lib/theme';

export default function Wallet() {
  const router = useRouter();
  const wallet = useWallet(30);
  const inReview = wallet.pending.reduce((s, p) => s + (Number(p.ecoin_awarded) || 0), 0);

  return (
    <Screen>
      <T v="title">Wallet</T>

      <Card style={{ padding: 20, gap: 10, borderRadius: 24 }}>
        <T v="eyebrow">AVAILABLE</T>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <T v="monoLarge">{ecoin(wallet.balance)}</T>
          <T v="mono" style={{ color: colors.muted, fontSize: 15 }}>ECOIN</T>
        </View>
        <T v="caption" style={{ fontSize: 13 }}>
          In review <T v="mono" style={{ color: colors.warning, fontSize: 13 }}>{ecoin(inReview)}</T>
        </T>
      </Card>

      <View style={{ flexDirection: 'row' }}>
        <QuickAction primary label="Prove" icon={<Icon.Camera />} onPress={() => router.push('/prove')} />
        <QuickAction label="Earn" icon={<Icon.Clock />} onPress={() => router.push('/earn')} />
        <QuickAction label="Pay" icon={<Icon.Face />} onPress={() => router.push('/market')} />
        <QuickAction label="Invite" icon={<Icon.Community color={colors.lime} />} onPress={() => router.push('/community')} />
      </View>

      <View>
        <SectionHeader title="Activity" />
        <Card>
          {wallet.ledger.length === 0 ? (
            <Row title="No activity yet" last />
          ) : (
            wallet.ledger.map((e, i) => (
              <Row
                key={e.id}
                title={ledgerLabel(e)}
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
        <SectionHeader title="Your trees" />
        <Card>
          {wallet.plantings.length === 0 ? (
            <Row title="No trees yet" subtitle="Tap the camera to prove your first tree" last />
          ) : (
            wallet.plantings.slice(0, 10).map((p, i, arr) => (
              <Row
                key={p.id}
                title={`Tree · ${p.status.replace(/^\w/, (c) => c.toUpperCase())}`}
                subtitle={shortDate(p.created_at)}
                onPress={() => router.push({ pathname: '/action/[id]', params: { id: p.id } })}
                right={<Icon.Back color={colors.muted} size={16} />}
                last={i === arr.length - 1}
              />
            ))
          )}
        </Card>
      </View>
    </Screen>
  );
}
