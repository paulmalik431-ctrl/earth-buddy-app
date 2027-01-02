import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { EarnPanel } from '@/components/EarnPanel';
import { Icon } from '@/components/icons';
import { LedgerRow } from '@/components/LedgerRow';
import { StreakWeek } from '@/components/StreakWeek';
import { Avatar, Card, Row, Screen, SectionHeader, Skeleton, T } from '@/components/ui';
import { useProfile } from '@/hooks/useProfile';
import { useWallet } from '@/hooks/useWallet';
import { Banner } from '@/lib/ads';
import { ecoin, shortDate } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { colors, fonts } from '@/lib/theme';
import { useEarn, useEarnRefresh } from '@/state/earn';
import { nextMilestone } from '@/state/streak';

export default function Home() {
  const router = useRouter();
  const { t, cur } = useI18n();
  const { profile } = useProfile();
  const wallet = useWallet(4);
  useEarnRefresh();
  const earn = useEarn();
  const name = profile?.first_name || '';
  const hour = new Date().getHours();
  const greeting = t(hour < 12 ? 'home.morning' : hour < 18 ? 'home.afternoon' : 'home.evening');
  const milestone = nextMilestone(earn.streak);

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('home.settings')} onPress={() => router.push('/settings')} hitSlop={8}>
          <Avatar name={name || 'E'} size={40} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <T v="caption" style={{ fontSize: 12 }}>{greeting}</T>
          <T v="label" style={{ fontSize: 16 }} numberOfLines={1}>{name || t('home.welcome')}</T>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.streak', { n: earn.streak })}
          onPress={() => router.push('/earn')}
          style={styles.chip}
          hitSlop={6}
        >
          <Icon.Flame active={earn.streak > 0} />
          <T v="num" style={{ fontSize: 15 }}>{earn.streak}</T>
        </Pressable>
      </View>

      <View style={{ gap: 2 }}>
        <T v="caption">{t('wallet.balance')}</T>
        {wallet.loading ? (
          <Skeleton width={190} height={50} />
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <T v="numLarge" testID="balance">{ecoin(wallet.balance)}</T>
            <T style={{ fontFamily: fonts.displaySemi, fontSize: 15, color: colors.muted }}>{cur}</T>
          </View>
        )}
        {wallet.today > 0 ? (
          <T v="num" style={{ color: colors.lime, fontSize: 13 }}>{t('home.today', { amount: ecoin(wallet.today) })}</T>
        ) : null}
      </View>

      <Card tone="forest" style={{ padding: 20 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('earn.title')} onPress={() => router.push('/earn')} style={styles.cardTitle}>
          <T v="label" style={{ flex: 1, color: colors.muted }}>{t('earn.title')}</T>
          <Icon.Chevron />
        </Pressable>
        <EarnPanel />
      </Card>

      <Pressable accessibilityRole="button" accessibilityLabel={t('home.streak', { n: earn.streak })} onPress={() => router.push('/earn')}>
        <Card style={{ padding: 16, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon.Flame active={earn.streak > 0} size={22} />
            <View style={{ flex: 1 }}>
              <T v="label">{earn.streak > 0 ? t('home.streak', { n: earn.streak }) : t('streak.start')}</T>
              <T v="caption" style={{ fontSize: 12 }}>
                {earn.streak === 0
                  ? t('streak.startBody')
                  : earn.activeToday
                    ? t('streak.next', { left: milestone.left, target: milestone.target })
                    : t('streak.keepToday')}
              </T>
            </View>
            {earn.freezes > 0 ? (
              <View style={styles.freeze} accessibilityLabel={t('streak.freezes', { n: earn.freezes })}>
                <Icon.Ice size={14} />
                <T v="num" style={{ fontSize: 12, color: colors.ice }}>{earn.freezes}</T>
              </View>
            ) : null}
          </View>
          <StreakWeek todayKey={earn.todayKey} activeDays={earn.activeDays} streak={earn.streak} activeToday={earn.activeToday} />
        </Card>
      </Pressable>

      <Pressable accessibilityRole="button" accessibilityLabel={t('impact.prove')} onPress={() => router.push('/prove')}>
        <Card style={styles.prove}>
          <View style={{ flex: 1, gap: 2 }}>
            <T v="label">{t('home.proveTitle')}</T>
            <T v="caption" style={{ fontSize: 12 }}>{t('home.proveBody')}</T>
          </View>
          <View style={styles.proveButton}>
            <Icon.Camera size={22} color={colors.navy} />
          </View>
        </Card>
      </Pressable>

      {wallet.followupsDue.length > 0 ? (
        <View>
          <SectionHeader title={t('todo.title')} />
          <Card>
            {wallet.followupsDue.slice(0, 3).map((p, i, arr) => (
              <Row
                key={p.id}
                icon={<Icon.Camera size={18} color={colors.lime} />}
                title={t('todo.followup')}
                subtitle={t('todo.followupSub', { planted: shortDate(p.planted_at ?? p.created_at), due: shortDate(p.followup_due_at!) })}
                chevron
                onPress={() => router.push({ pathname: '/prove', params: { followup: p.id } })}
                last={i === arr.length - 1}
              />
            ))}
          </Card>
        </View>
      ) : null}

      {wallet.ledger.length > 0 ? (
        <View>
          <SectionHeader title={t('recent.title')} action={t('common.seeAll')} onAction={() => router.push('/wallet')} />
          <Card>
            {wallet.ledger.slice(0, 4).map((e, i, arr) => (
              <LedgerRow key={e.id} entry={e} last={i === arr.length - 1} />
            ))}
          </Card>
        </View>
      ) : null}

      <Banner />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: colors.raised,
  },
  cardTitle: { flexDirection: 'row', alignItems: 'center', marginBottom: 6, minHeight: 28 },
  freeze: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    height: 26,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#24506b',
  },
  prove: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  proveButton: { width: 48, height: 48, borderRadius: 999, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' },
});
