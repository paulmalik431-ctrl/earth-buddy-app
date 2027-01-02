import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Icon } from '@/components/icons';
import { Button, Card, Screen, T } from '@/components/ui';
import { useEarnSession } from '@/hooks/useEarnSession';
import { Banner, showInterstitialAtBreak, useRewardedCosmetic } from '@/lib/ads';
import { hms, rate } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { colors } from '@/lib/theme';

const SIZE = 240;
const STROKE = 14;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

export default function Earn() {
  const router = useRouter();
  const { t } = useI18n();
  const earn = useEarnSession();
  const reward = useRewardedCosmetic();

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={() => router.back()} hitSlop={12}>
          <Icon.Back color={colors.ink} />
        </Pressable>
        <T v="title" style={{ flex: 1 }}>{t('earn.title')}</T>
        <View style={styles.chip} accessibilityLabel={t('home.streak', { n: earn.streak })}>
          <Icon.Flame active={earn.streak > 0} />
          <T v="mono">{t('earn.days', { n: earn.streak })}</T>
        </View>
      </View>

      <View style={{ alignItems: 'center', marginVertical: 8 }}>
        <View style={{ width: SIZE, height: SIZE }}>
          <Svg width={SIZE} height={SIZE}>
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.line} strokeWidth={STROKE} fill="none" />
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              stroke={colors.lime}
              strokeWidth={STROKE}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${C} ${C}`}
              strokeDashoffset={C * (1 - earn.progress)}
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            />
          </Svg>
          <View style={styles.ringCenter} accessibilityLiveRegion="polite">
            {earn.ratePerHour > 0 ? (
              <>
                <T v="mono" style={{ fontSize: 26, color: colors.lime }}>
                  +{earn.earnedSoFar.toFixed(6)}
                </T>
                <T v="caption">{t('earn.thisSession')}</T>
              </>
            ) : earn.finished ? (
              <T v="mono" style={{ fontSize: 22, color: colors.lime }}>{t('earn.ready')}</T>
            ) : null}
            <T v="mono" style={{ marginTop: 8, color: colors.muted }}>
              {earn.running ? t('earn.left', { time: hms(earn.leftSec) }) : earn.finished ? t('earn.complete') : t('earn.notStarted')}
            </T>
          </View>
        </View>
      </View>

      {earn.error ? <T v="caption" style={{ color: colors.danger, textAlign: 'center' }}>{earn.error}</T> : null}

      {[3, 7, 14, 30, 60, 100].includes(earn.streak) && earn.running ? (
        <Card style={{ padding: 16, gap: 4, borderColor: colors.lime, borderWidth: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon.Flame />
            <T v="label" style={{ color: colors.lime }}>{t('streak.milestone', { n: earn.streak })}</T>
          </View>
          <T v="caption" style={{ fontSize: 13 }}>{t('streak.milestoneBody', { n: earn.streak })}</T>
        </Card>
      ) : null}

      {earn.finished ? (
        <Button
          label={t('earn.collectAndNext')}
          onPress={() => earn.collectAndStart().then((ok) => ok && showInterstitialAtBreak())}
          loading={earn.busy}
        />
      ) : earn.running ? null : (
        <Button label={t('earn.startEarning')} onPress={earn.start} loading={earn.busy} />
      )}

      <Card style={{ padding: 16, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon.Flame active={earn.streak > 0} />
          <T v="label" style={{ flex: 1 }}>{t('streak.howTitle')}</T>
          <T v="mono" style={{ color: colors.muted, fontSize: 12 }}>{t('streak.freezes', { n: earn.freezes })}</T>
        </View>
        <T v="caption" style={{ fontSize: 13 }}>{t('streak.howBody')}</T>
      </Card>

      <Card style={{ padding: 16, gap: 6 }}>
        <T v="label">{t('earn.howTitle')}</T>
        <T v="caption" style={{ fontSize: 13 }}>{t('earn.howBody')}</T>
        {earn.ratePerHour > 0 ? (
          <T v="mono" style={{ color: colors.muted, fontSize: 12 }}>{t('earn.rate', { rate: rate(earn.ratePerHour) })}</T>
        ) : null}
      </Card>

      <Card style={{ padding: 16, gap: 8 }}>
        <T v="label">{t('earn.badgeTitle')}</T>
        <T v="caption" style={{ fontSize: 13 }}>{t('earn.badgeBody')}</T>
        {reward.result ? (
          <T v="caption" style={{ color: colors.success }}>
            {t('earn.badgeUnlocked', { badge: reward.result.badge, n: reward.result.remaining_today })}
          </T>
        ) : null}
        {reward.error ? <T v="caption" style={{ color: colors.danger }}>{reward.error === 'earn.noAd' ? t('earn.noAd') : reward.error}</T> : null}
        <Button
          kind="outline"
          label={reward.state === 'idle' ? t('earn.watchAd') : t('earn.loadingAd')}
          onPress={reward.watch}
          disabled={reward.state !== 'idle'}
        />
      </Card>

      <Banner />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: colors.raised,
  },
  ringCenter: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
