/**
 * Nairobi (Africa/Nairobi, UTC+3) date boundary helpers.
 *
 * All daily aggregations (today's earnings, today's steps, session resets,
 * streak check-ins) must use Nairobi-day boundaries — never raw UTC — so that
 * a user in Nairobi sees "today" rollover at local midnight.
 */
export const NAIROBI_OFFSET_MINUTES = 3 * 60;

/**
 * Returns the UTC ISO timestamps for the start (inclusive) and end (exclusive)
 * of "today" in Africa/Nairobi.
 */
export function getNairobiTodayUtcBounds(now: Date = new Date()): {
  startUtcIso: string;
  endUtcIso: string;
} {
  // Shift now into Nairobi local wall-clock time.
  const localNow = new Date(now.getTime() + NAIROBI_OFFSET_MINUTES * 60_000);

  // Compute local midnight for "today" in Nairobi.
  const localMidnight = new Date(localNow);
  localMidnight.setUTCHours(0, 0, 0, 0);
  const localNextMidnight = new Date(localMidnight.getTime() + 24 * 60 * 60 * 1000);

  // Convert those local-wall-clock moments back to true UTC.
  const startUtc = new Date(localMidnight.getTime() - NAIROBI_OFFSET_MINUTES * 60_000);
  const endUtc = new Date(localNextMidnight.getTime() - NAIROBI_OFFSET_MINUTES * 60_000);

  return { startUtcIso: startUtc.toISOString(), endUtcIso: endUtc.toISOString() };
}

/** Day key (YYYY-MM-DD) in Africa/Nairobi for grouping. */
export function getNairobiDayKey(now: Date = new Date()): string {
  const localNow = new Date(now.getTime() + NAIROBI_OFFSET_MINUTES * 60_000);
  return localNow.toISOString().slice(0, 10);
}
