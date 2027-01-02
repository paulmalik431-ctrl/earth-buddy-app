import { View } from 'react-native';
import { Icon } from '@/components/icons';
import { T } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { colors } from '@/lib/theme';
import { lastSevenDays } from '@/state/streak';

/** The last seven days: which ones counted, and whether today is still open. */
export function StreakWeek({
  todayKey,
  activeDays,
  streak,
  activeToday,
}: {
  todayKey: string | null;
  activeDays: string[];
  streak: number;
  activeToday: boolean;
}) {
  const { lang, t } = useI18n();
  const key = todayKey ?? new Date().toISOString().slice(0, 10);
  const days = lastSevenDays(key, activeDays, streak, activeToday);
  const letter = (k: string) => {
    try {
      return new Date(`${k}T12:00:00Z`).toLocaleDateString(lang, { weekday: 'narrow', timeZone: 'UTC' });
    } catch {
      return 'SMTWTFS'[new Date(`${k}T12:00:00Z`).getUTCDay()];
    }
  };
  return (
    <View
      style={{ flexDirection: 'row', justifyContent: 'space-between' }}
      accessible
      accessibilityLabel={t('streak.weekLabel', { n: days.filter((d) => d.active).length })}
    >
      {days.map((d) => (
        <View key={d.key} style={{ alignItems: 'center', gap: 6, width: 36 }}>
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: 999,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: d.active ? colors.lime : 'transparent',
              borderWidth: d.active ? 0 : 1.5,
              borderColor: d.today ? colors.lime : colors.line,
              borderStyle: d.today && !d.active ? 'dashed' : 'solid',
            }}
          >
            {d.active ? <Icon.Check size={15} color={colors.navy} /> : null}
          </View>
          <T v="caption" style={{ fontSize: 11, color: d.today ? colors.ink : colors.faint }}>{letter(d.key)}</T>
        </View>
      ))}
    </View>
  );
}
