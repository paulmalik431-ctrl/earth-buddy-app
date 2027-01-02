import { View } from 'react-native';
import { EarnPanel } from '@/components/EarnPanel';
import { Icon } from '@/components/icons';
import { StreakWeek } from '@/components/StreakWeek';
import { Button, Card, Header, Screen, T } from '@/components/ui';
import { Banner, useRewardedAd } from '@/lib/ads';
import { rate } from '@/lib/format';
import { useI18n, type Key } from '@/lib/i18n';
import { useInviteCodes } from '@/lib/invites';
import { INVITE_PERK_COPY } from '@/lib/platformRules';
import { colors, fonts, tabular } from '@/lib/theme';
import { claimAdFreeze, useEarn, useEarnRefresh } from '@/state/earn';
import { nextMilestone } from '@/state/streak';

const MAX_FREEZES = 3;

export default function Earn() {
  const { t, cur } = useI18n();
  useEarnRefresh();
  const earn = useEarn();
  // A freeze for a friend joining is only mentioned where friends can join with a code.
  const codesOn = useInviteCodes();
  const reward = useRewardedAd(claimAdFreeze);
  const milestone = nextMilestone(earn.streak);
  // The ad offer shows only when the server can hand out a freeze and the user has room for one.
  const adOffer = reward.available && (earn.adFreeze === 'ready' || earn.adFreeze === 'used') && earn.freezes < MAX_FREEZES;

  return (
    <Screen>
      <Header title={t('earn.title')} />

      <Card tone="forest" style={{ padding: 24, paddingTop: 28 }}>
        <EarnPanel large />
      </Card>

      <Card style={{ padding: 18, gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon.Flame active={earn.streak > 0} size={34} />
          <View style={{ flex: 1 }}>
            <T style={{ fontFamily: fonts.display, fontSize: 24, color: colors.ink, ...tabular }}>
              {earn.streak > 0 ? t('home.streak', { n: earn.streak }) : t('streak.start')}
            </T>
            <T v="caption">
              {earn.streak === 0 ? t('streak.startBody') : earn.activeToday ? t('streak.safeToday') : t('streak.keepToday')}
            </T>
          </View>
        </View>

        <StreakWeek todayKey={earn.todayKey} activeDays={earn.activeDays} streak={earn.streak} activeToday={earn.activeToday} />

        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <T v="caption" style={{ flex: 1 }}>{t('streak.next', { left: milestone.left, target: milestone.target })}</T>
            <T v="num" style={{ fontSize: 12, color: colors.muted }}>{`${earn.streak} / ${milestone.target}`}</T>
          </View>
          <View style={{ height: 8, borderRadius: 999, backgroundColor: colors.line }}>
            <View style={{ height: 8, borderRadius: 999, backgroundColor: colors.lime, width: `${Math.max(3, Math.round(milestone.share * 100))}%` }} />
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 14 }}>
          <View style={{ flexDirection: 'row', gap: 6 }} accessibilityLabel={t('streak.freezes', { n: earn.freezes })}>
            {Array.from({ length: MAX_FREEZES }, (_, i) => (
              <View
                key={i}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 999,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1.5,
                  borderColor: i < earn.freezes ? colors.ice : colors.line,
                  backgroundColor: i < earn.freezes ? '#0d2a3d' : 'transparent',
                }}
              >
                <Icon.Ice size={15} color={i < earn.freezes ? colors.ice : colors.line} />
              </View>
            ))}
          </View>
          <T v="caption" style={{ flex: 1, fontSize: 12 }}>{t(INVITE_PERK_COPY && codesOn ? 'streak.freezeWhat' : 'streak.freezeWhatPlain')}</T>
        </View>

        {adOffer ? (
          <View style={{ gap: 8 }}>
            {reward.done ? <T v="caption" style={{ color: colors.success }}>{t('reward.done')}</T> : null}
            {reward.error ? <T v="caption" style={{ color: colors.danger }}>{t(reward.error as Key)}</T> : null}
            {earn.adFreeze === 'ready' ? (
              <Button
                kind="outline"
                small
                label={reward.state === 'idle' ? t('reward.watch') : t('earn.loadingAd')}
                onPress={reward.watch}
                disabled={reward.state !== 'idle'}
              />
            ) : (
              <T v="caption" style={{ fontSize: 12 }}>{t('reward.used')}</T>
            )}
          </View>
        ) : null}
      </Card>

      <View style={{ gap: 14, paddingHorizontal: 4 }}>
        {(['earn.how1', 'earn.how2', 'earn.how3'] as const).map((k, i) => (
          <View key={k} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <View style={{ width: 28, height: 28, borderRadius: 999, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center' }}>
              <T v="num" style={{ fontSize: 13, color: colors.lime }}>{i + 1}</T>
            </View>
            <T v="body" style={{ flex: 1, color: colors.muted, fontSize: 14 }}>{t(k)}</T>
          </View>
        ))}
        {earn.ratePerHour > 0 ? (
          <T v="caption" style={{ fontSize: 12, color: colors.faint }}>{t('earn.rate', { rate: rate(earn.ratePerHour), cur })}</T>
        ) : null}
      </View>

      <Banner />
    </Screen>
  );
}
