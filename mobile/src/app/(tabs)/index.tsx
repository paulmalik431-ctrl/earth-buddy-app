import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/icons';
import { QuickAction } from '@/components/QuickAction';
import { Card, Row, Screen, SectionHeader, StatusPill, T } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useEarnSession } from '@/hooks/useEarnSession';
import { ledgerLabel, useWallet } from '@/hooks/useWallet';
import { Banner } from '@/lib/ads';
import { ecoin, hms, shortDate } from '@/lib/format';
import { colors, fonts } from '@/lib/theme';

export default function Home() {
  const router = useRouter();
  const { session } = useAuth();
  const wallet = useWallet(3);
  const earn = useEarnSession();
  const name =
    (session?.user.user_metadata?.first_name as string | undefined) ??
    (session?.user.user_metadata?.full_name as string | undefined)?.split(' ')[0] ??
    'Welcome';
  const pendingTotal = wallet.pending.reduce((s, p) => s + (Number(p.ecoin_awarded) || 0), 0);

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings')} style={styles.avatar}>
          <T v="label">{name.slice(0, 1).toUpperCase()}</T>
        </Pressable>
        <T v="label" style={{ fontSize: 16, flex: 1 }}>{name}</T>
        <View style={styles.chip} accessibilityLabel={`${earn.streak}-day streak`}>
          <Icon.Flame />
          <T v="mono">{earn.streak}</T>
        </View>
      </View>

      <View style={{ gap: 4 }}>
        <T v="caption" style={{ fontSize: 13 }}>Total balance</T>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <T v="monoLarge">{ecoin(wallet.balance)}</T>
          <T v="mono" style={{ color: colors.muted, fontSize: 15 }}>ECOIN</T>
        </View>
        {wallet.pending.length > 0 && (
          <T v="caption" style={{ fontSize: 13 }}>
            <T v="mono" style={{ color: colors.warning, fontSize: 13 }}>{ecoin(pendingTotal)}</T> of this is still in review
          </T>
        )}
      </View>

      <View style={{ flexDirection: 'row' }}>
        <QuickAction primary label="Prove" icon={<Icon.Camera />} onPress={() => router.push('/prove')} />
        <QuickAction label="Earn" icon={<Icon.Clock />} onPress={() => router.push('/earn')} />
        <QuickAction label="Wallet" icon={<Icon.Send />} onPress={() => router.push('/wallet')} />
        <QuickAction label="Pay" icon={<Icon.Face />} onPress={() => router.push('/market')} />
      </View>

      <Pressable accessibilityRole="button" onPress={() => router.push('/earn')}>
        <Card style={{ padding: 16, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <T v="label" style={{ flex: 1 }}>Daily earn</T>
            <T v="mono" style={{ color: colors.muted, fontSize: 12 }}>
              {earn.running ? `${hms(earn.leftSec)} left` : earn.finished ? 'Ready to collect' : 'Not started'}
            </T>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.round(earn.progress * 100)}%` }]} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <T v="mono" style={{ color: colors.lime, fontSize: 15, flex: 1 }}>
              {earn.session ? `+${earn.earnedSoFar.toFixed(6)} ECOIN` : 'Tap to start today’s session'}
            </T>
            <View style={styles.cta}>
              <T style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.navy }}>
                {earn.running ? 'Open' : earn.finished ? 'Collect' : 'Start'}
              </T>
            </View>
          </View>
        </Card>
      </Pressable>

      {(wallet.followupsDue.length > 0 || wallet.pending.length > 0) && (
        <View>
          <SectionHeader title="To do" />
          <Card>
            {wallet.followupsDue.slice(0, 2).map((p, i, arr) => (
              <Row
                key={p.id}
                title="Follow-up photo"
                subtitle={`Tree planted ${shortDate(p.planted_at ?? p.created_at)} · due ${shortDate(p.followup_due_at!)}`}
                right={<Icon.Sprout />}
                onPress={() => router.push({ pathname: '/prove', params: { followup: p.id } })}
                last={i === arr.length - 1 && wallet.pending.length === 0}
              />
            ))}
            {wallet.pending.slice(0, 2).map((p, i, arr) => (
              <Row
                key={p.id}
                title="Tree in review"
                subtitle={shortDate(p.created_at)}
                right={<StatusPill status="Pending" />}
                onPress={() => router.push({ pathname: '/action/[id]', params: { id: p.id } })}
                last={i === arr.length - 1}
              />
            ))}
          </Card>
        </View>
      )}

      <View>
        <SectionHeader title="Recent" action="See all" onAction={() => router.push('/wallet')} />
        <Card>
          {wallet.ledger.length === 0 ? (
            <Row title="No activity yet" subtitle="Start Daily earn or prove your first action" last />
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

      <Banner />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 999,
    backgroundColor: colors.raised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: colors.raised,
  },
  track: { height: 6, borderRadius: 999, backgroundColor: colors.line },
  fill: { height: 6, borderRadius: 999, backgroundColor: colors.lime },
  cta: { backgroundColor: colors.lime, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
});
