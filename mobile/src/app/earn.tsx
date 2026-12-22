import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Icon } from '@/components/icons';
import { Button, Card, Screen, T } from '@/components/ui';
import { useEarnSession } from '@/hooks/useEarnSession';
import { Banner, useRewardedCosmetic } from '@/lib/ads';
import { hms } from '@/lib/format';
import { colors } from '@/lib/theme';

const SIZE = 240;
const STROKE = 14;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

export default function Earn() {
  const router = useRouter();
  const earn = useEarnSession();
  const reward = useRewardedCosmetic();

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} hitSlop={12}>
          <Icon.Back color={colors.ink} />
        </Pressable>
        <T v="title" style={{ flex: 1 }}>Daily earn</T>
        <View style={styles.chip} accessibilityLabel={`${earn.streak}-day streak`}>
          <Icon.Flame />
          <T v="mono">{earn.streak} days</T>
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
            <T v="mono" style={{ fontSize: 26, color: colors.lime }}>
              +{earn.earnedSoFar.toFixed(6)}
            </T>
            <T v="caption">ECOIN this session</T>
            <T v="mono" style={{ marginTop: 8, color: colors.muted }}>
              {earn.running ? `${hms(earn.leftSec)} left` : earn.finished ? 'Session complete' : 'Not started'}
            </T>
          </View>
        </View>
      </View>

      {earn.error ? <T v="caption" style={{ color: colors.danger, textAlign: 'center' }}>{earn.error}</T> : null}

      {earn.finished ? (
        <Button label="Collect earnings" onPress={earn.claim} loading={earn.busy} />
      ) : earn.running ? (
        <Button kind="outline" label="Session running" onPress={() => undefined} disabled />
      ) : (
        <Button label={`Start session ${earn.sessionNumber}`} onPress={earn.start} loading={earn.busy} />
      )}

      <Card style={{ padding: 16, gap: 6 }}>
        <T v="label">How Daily earn works</T>
        <T v="caption" style={{ fontSize: 13 }}>
          Open the app and start a session to keep your streak. Each session runs for 12 hours, two a day. Earnings come from
          ECO’s ad-revenue pool and can change.
        </T>
        <T v="mono" style={{ color: colors.muted, fontSize: 12 }}>
          Current rate: {earn.ratePerHour.toFixed(4)} ECOIN / hour
        </T>
      </Card>

      <Card style={{ padding: 16, gap: 8 }}>
        <T v="label">Collect a badge</T>
        <T v="caption" style={{ fontSize: 13 }}>
          Watch a short ad to unlock a profile badge. Badges are for show only and don’t change your earnings.
        </T>
        {reward.result ? (
          <T v="caption" style={{ color: colors.success }}>
            Badge unlocked: {reward.result.badge}. {reward.result.remaining_today} left today.
          </T>
        ) : null}
        {reward.error ? <T v="caption" style={{ color: colors.danger }}>{reward.error}</T> : null}
        <Button
          kind="outline"
          label={reward.state === 'idle' ? 'Watch an ad' : 'Loading ad…'}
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
