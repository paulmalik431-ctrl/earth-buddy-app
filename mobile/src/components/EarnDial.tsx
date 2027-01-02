import { View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { useEarn, useEarnClock } from '@/state/earn';
import { growthStage, SESSION_HOURS } from '@/state/streak';
import { colors } from '@/lib/theme';
import { Seedling } from './Seedling';

/**
 * Daily earn as one picture: a 12-hour dial with a tick for every hour, and
 * a seedling inside it that grows one stage per hour. Empty ring and a seed
 * when nothing is running; full ring and a budding plant when it is time to
 * collect.
 */
export function EarnDial({ size = 236 }: { size?: number }) {
  const { phase } = useEarn();
  const { done } = useEarnClock();
  const share = phase === 'ready' ? 1 : phase === 'running' ? done : 0;
  return <DialFace size={size} share={share} stage={growthStage(done, phase)} />;
}

/** The dial itself, for any share (0 to 1) and growth stage. Also used as artwork in the welcome cards. */
export function DialFace({ size = 236, share, stage }: { size?: number; share: number; stage: number }) {
  const stroke = Math.round(size * 0.042);
  const r = (size - stroke) / 2 - 2;
  const c = 2 * Math.PI * r;
  const hoursDone = share * SESSION_HOURS;
  const mid = size / 2;
  const tickOuter = r - stroke * 0.5 - 5;
  const tickInner = tickOuter - size * 0.03;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} accessible={false}>
        <Circle cx={mid} cy={mid} r={r} stroke={colors.forestLine} strokeWidth={stroke} fill="none" />
        {share > 0 ? (
          <Circle
            cx={mid}
            cy={mid}
            r={r}
            stroke={colors.lime}
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={c * (1 - share)}
            transform={`rotate(-90 ${mid} ${mid})`}
          />
        ) : null}
        {Array.from({ length: SESSION_HOURS }, (_, i) => {
          const a = ((i / SESSION_HOURS) * 360 - 90) * (Math.PI / 180);
          const passed = hoursDone >= i + 0.001 && share > 0;
          return (
            <Line
              key={i}
              x1={mid + Math.cos(a) * tickInner}
              y1={mid + Math.sin(a) * tickInner}
              x2={mid + Math.cos(a) * tickOuter}
              y2={mid + Math.sin(a) * tickOuter}
              stroke={passed ? colors.lime : colors.lineStrong}
              strokeOpacity={passed ? 0.9 : 0.35}
              strokeWidth={2}
              strokeLinecap="round"
            />
          );
        })}
      </Svg>
      <View style={{ position: 'absolute', left: 0, right: 0, top: size * 0.07, alignItems: 'center' }}>
        <Seedling stage={stage} size={size * 0.84} />
      </View>
    </View>
  );
}
