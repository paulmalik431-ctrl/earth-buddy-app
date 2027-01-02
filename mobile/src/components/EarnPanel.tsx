import { View } from 'react-native';
import { Button, T } from '@/components/ui';
import { showInterstitialAtBreak } from '@/lib/ads';
import { hms } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { colors, fonts, tabular } from '@/lib/theme';
import { useEarn, useEarnClock } from '@/state/earn';
import { EarnDial } from './EarnDial';

/** The clock and running total. The only part of Daily earn that redraws every second. */
function Readout({ large }: { large?: boolean }) {
  const { t, cur } = useI18n();
  const { phase, ratePerHour, sessionNumber } = useEarn();
  const { leftSec, earned } = useEarnClock();

  if (phase === 'idle') {
    return (
      <View style={{ alignItems: 'center', gap: 4 }}>
        <T v="h2" style={{ textAlign: 'center' }}>{t('earn.idleTitle')}</T>
        <T v="caption" style={{ textAlign: 'center' }}>{t('earn.idleBody')}</T>
      </View>
    );
  }
  if (phase === 'ready') {
    return (
      <View style={{ alignItems: 'center', gap: 4 }}>
        <T v="h2" style={{ textAlign: 'center', color: colors.lime }}>{t('earn.ready')}</T>
        <T v="caption" style={{ textAlign: 'center' }}>{t('earn.readyBody')}</T>
      </View>
    );
  }
  return (
    <View style={{ alignItems: 'center', gap: 2 }} accessibilityLiveRegion="none">
      <T
        style={{ fontFamily: fonts.display, fontSize: large ? 40 : 32, lineHeight: large ? 46 : 38, color: colors.ink, letterSpacing: -0.5, ...tabular }}
        accessibilityLabel={t('earn.left', { time: hms(leftSec) })}
      >
        {hms(leftSec)}
      </T>
      <T v="caption">
        {sessionNumber ? `${t('earn.session', { n: sessionNumber })} · ` : ''}
        {t('earn.untilCollect')}
      </T>
      {ratePerHour > 0 ? (
        <T v="num" style={{ color: colors.lime, fontSize: 15, marginTop: 6 }}>{`+${earned.toFixed(6)} ${cur}`}</T>
      ) : null}
    </View>
  );
}

/**
 * Daily earn in one block: the dial with the growing seedling, the clock,
 * and the single button that matters right now (start, or collect and start
 * the next). While a session runs there is no button: nothing to do but wait.
 */
export function EarnPanel({ large }: { large?: boolean }) {
  const { t } = useI18n();
  const earn = useEarn();
  return (
    <View style={{ alignItems: 'center', gap: large ? 18 : 14 }}>
      <EarnDial size={large ? 264 : 212} />
      <Readout large={large} />
      {earn.error ? <T v="caption" style={{ color: colors.danger, textAlign: 'center' }}>{t(earn.error)}</T> : null}
      {earn.phase === 'ready' ? (
        <View style={{ alignSelf: 'stretch' }}>
          <Button
            testID="earn-collect-next"
            label={t('earn.collectAndNext')}
            onPress={() => earn.collectAndStart().then((ok) => ok && showInterstitialAtBreak())}
            loading={earn.busy}
          />
        </View>
      ) : earn.phase === 'idle' ? (
        <View style={{ alignSelf: 'stretch' }}>
          <Button testID="earn-start" label={t('earn.startEarning')} onPress={earn.start} loading={earn.busy} disabled={!earn.loaded} />
        </View>
      ) : null}
    </View>
  );
}
