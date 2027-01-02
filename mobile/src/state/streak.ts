// Pure streak rules: no network, no React. Covered by tests in tests/streak.test.ts.

export const SESSION_HOURS = 12;

/** Streak lengths that earn a freeze on the server and a badge in the app. */
export const MILESTONES = [7, 30, 100, 200, 365] as const;

export type StreakStatus = {
  streak_freezes_available?: number;
  current_streak_days?: number;
  best_streak?: number;
  last_mined_day_key?: string | null;
  today_day_key?: string;
  is_broken?: boolean;
};

const DAY = 86_400_000;
const parse = (key: string) => Date.parse(`${key}T00:00:00Z`);
const format = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/**
 * The streak the user actually has today. The server keeps the last stored
 * count until the next check-in, so a user who skipped days would otherwise
 * still see their old number. A streak only counts if the user was active
 * today or yesterday and it is not waiting to be recovered.
 */
export function liveStreak(s: StreakStatus | null): number {
  if (!s || s.is_broken || !s.last_mined_day_key || !s.today_day_key) return 0;
  const gapDays = Math.round((parse(s.today_day_key) - parse(s.last_mined_day_key)) / DAY);
  return gapDays === 0 || gapDays === 1 ? Math.max(0, Number(s.current_streak_days) || 0) : 0;
}

export type WeekDay = { key: string; weekday: number; active: boolean; today: boolean };

/**
 * The last seven days ending today, oldest first, for the week strip.
 * A day is active if the server recorded a check-in for it. When the check-in
 * list is unavailable, the days are worked out from the streak itself.
 */
export function lastSevenDays(todayKey: string, activeDays: string[], streak: number, activeToday: boolean): WeekDay[] {
  const today = parse(todayKey);
  const known = new Set(activeDays);
  if (known.size === 0 && streak > 0) {
    const last = activeToday ? today : today - DAY;
    for (let i = 0; i < Math.min(streak, 7); i++) known.add(format(last - i * DAY));
  }
  if (activeToday) known.add(todayKey);
  return Array.from({ length: 7 }, (_, i) => {
    const ms = today - (6 - i) * DAY;
    const key = format(ms);
    return { key, weekday: new Date(ms).getUTCDay(), active: known.has(key), today: key === todayKey };
  });
}

/** The next streak length to aim for, and how far along the user is towards it. */
export function nextMilestone(streak: number) {
  const target = MILESTONES.find((m) => m > streak) ?? MILESTONES[MILESTONES.length - 1];
  const index = MILESTONES.indexOf(target);
  const from = index > 0 ? MILESTONES[index - 1] : 0;
  const share = streak >= target ? 1 : (streak - from) / (target - from);
  return { target, from, share: Math.max(0, Math.min(1, share)), left: Math.max(0, target - streak) };
}

/**
 * How grown the seedling is: 0 (a seed) to 12, one stage per hour of a
 * 12-hour session. Moves in quarter steps so the drawing changes gently.
 */
export function growthStage(done: number, phase: 'idle' | 'running' | 'ready'): number {
  if (phase === 'idle') return 0;
  if (phase === 'ready') return SESSION_HOURS;
  const raw = Math.max(0, Math.min(1, done)) * SESSION_HOURS;
  return Math.max(0.5, Math.floor(raw * 4) / 4);
}

export type Badge = { id: string; earned: boolean };

/** Badges are worked out from what the user has really done. Nothing is bought or given for ads. */
export function badges(input: { best: number; trees: number; verified: number; friends: number }): Badge[] {
  return [
    { id: 'firstDay', earned: input.best >= 1 },
    { id: 'week', earned: input.best >= 7 },
    { id: 'month', earned: input.best >= 30 },
    { id: 'hundred', earned: input.best >= 100 },
    { id: 'year', earned: input.best >= 365 },
    { id: 'firstTree', earned: input.trees >= 1 },
    { id: 'verifiedTree', earned: input.verified >= 1 },
    { id: 'keeper', earned: input.verified >= 3 },
    { id: 'grove', earned: input.verified >= 5 },
    { id: 'circle', earned: input.friends >= 3 },
  ];
}
