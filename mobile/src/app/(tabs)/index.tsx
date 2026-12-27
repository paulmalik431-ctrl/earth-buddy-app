import { useRouter } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/icons';
import { QuickAction } from '@/components/QuickAction';
import { Button, Card, Row, Screen, SectionHeader, StatusPill, T } from '@/components/ui';
import { useEarnSession } from '@/hooks/useEarnSession';
import { useProfile } from '@/hooks/useProfile';
import { ledgerKey, useWallet } from '@/hooks/useWallet';
import { Banner, showInterstitialAtBreak } from '@/lib/ads';
import { ecoin, hms, shortDate } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { colors } from '@/lib/theme';

export default function Home() {
  const router = useRouter();
  const { t, cur } = useI18n();
  const { profile } = useProfile();
  const wallet = useWallet(3);
  const earn = useEarnSession();
  const name = profile?.first_name || t('home.welcome');
  const pendingTotal = wallet.pending.reduce((s, p) => s + (Number(p.ecoin_awarded) || 0), 0);

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('home.settings')} onPress={() => router.push('/settings')} style={styles.avatar}>
          <T v="label">{name.slice(0, 1).toUpperCase()}</T>
        </Pressable>
        <T v="label" style={{ fontSize: 16, flex: 1 }}>{name}</T>
        <View style={styles.chip} accessibilityLabel={t('home.streak', { n: earn.streak })}>
          <Icon.Flame active={earn.streak > 0} />
          <T v="mono">{earn.streak}</T>
        </View>
      </View>

      <View style={{ gap: 4 }}>
        <T v="caption" style={{ fontSize: 13 }}>{t('home.totalBalance')}</T>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <T v="monoLarge">{ecoin(wallet.balance)}</T>
          <T v="mono" style={{ color: colors.muted, fontSize: 15 }}>{cur}</T>
        </View>
        {wallet.pending.length > 0 && (
          <T v="caption" style={{ fontSize: 13, color: colors.warning }}>
            {t('home.inReview', { amount: ecoin(pendingTotal) })}
          </T>
        )}
      </View>

      <View style={{ flexDirection: 'row' }}>
        <QuickAction primary label={t('qa.prove')} icon={<Icon.Camera />} onPress={() => router.push('/prove')} />
        <QuickAction label={t('qa.earn')} icon={<Icon.Clock />} onPress={() => router.push('/earn')} />
        <QuickAction label={t('qa.wallet')} icon={<Icon.Send />} onPress={() => router.push('/wallet')} />
        {Platform.OS !== 'ios' ? <QuickAction label={t('qa.pay')} icon={<Icon.Face />} onPress={() => router.push('/market')} /> : null}
      </View>

      <Card style={{ padding: 16, gap: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('earn.title')} onPress={() => router.push('/earn')} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <T v="label" style={{ flex: 1 }}>{t('earn.title')}</T>
            <T v="mono" style={{ color: colors.muted, fontSize: 12 }}>
              {earn.running ? t('earn.left', { time: hms(earn.leftSec) }) : earn.finished ? t('earn.ready') : t('earn.twoSessions')}
            </T>
          </View>
          {earn.session ? (
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${Math.round((1 - earn.progress) * 100)}%` }]} />
            </View>
          ) : null}
          {earn.running && earn.ratePerHour > 0 ? (
            <T v="mono" style={{ color: colors.lime, fontSize: 15 }}>{`+${earn.earnedSoFar.toFixed(6)} ${cur}`}</T>
          ) : null}
        </Pressable>
        {earn.error ? <T v="caption" style={{ color: colors.danger }}>{earn.error}</T> : null}
        {earn.finished ? (
          <Button testID="earn-collect-next" label={t('earn.collectAndNext')} onPress={() => earn.collectAndStart().then((ok) => ok && showInterstitialAtBreak())} loading={earn.busy} />
        ) : earn.running ? null : (
          <Button testID="earn-start" label={t('earn.startEarning')} onPress={earn.start} loading={earn.busy} />
        )}
      </Card>

      <Card style={{ padding: 16, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon.Sprout />
          <T v="label" style={{ flex: 1 }}>{t('impact.week')}</T>
        </View>
        <T v="caption" style={{ fontSize: 13 }}>{t('impact.weekBody')}</T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Button label={t('impact.prove')} onPress={() => router.push('/prove')} />
          </View>
          <View style={{ flex: 1 }}>
            <Button kind="outline" label={t('impact.open')} onPress={() => router.push('/impact')} />
          </View>
        </View>
      </Card>

      {(wallet.followupsDue.length > 0 || wallet.pending.length > 0) && (
        <View>
          <SectionHeader title={t('todo.title')} />
          <Card>
            {wallet.followupsDue.slice(0, 2).map((p, i, arr) => (
              <Row
                key={p.id}
                title={t('todo.followup')}
                subtitle={t('todo.followupSub', { planted: shortDate(p.planted_at ?? p.created_at), due: shortDate(p.followup_due_at!) })}
                right={<Icon.Sprout />}
                onPress={() => router.push({ pathname: '/prove', params: { followup: p.id } })}
                last={i === arr.length - 1 && wallet.pending.length === 0}
              />
            ))}
            {wallet.pending.slice(0, 2).map((p, i, arr) => (
              <Row
                key={p.id}
                title={t('todo.inReview')}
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
        <SectionHeader title={t('recent.title')} action={t('common.seeAll')} onAction={() => router.push('/wallet')} />
        <Card>
          {wallet.ledger.length === 0 ? (
            <Row title={t('recent.none')} subtitle={t('recent.noneSub')} last />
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
});
