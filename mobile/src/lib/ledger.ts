import type { Key } from './i18n';

/** One row of eco_ledger as the app reads it. */
export type LedgerEntry = {
  id: string;
  amount: number;
  type: string;
  created_at: string;
  meta: { reason?: string; source?: string } | null;
};

export type LedgerKind = 'daily' | 'tree' | 'followup' | 'referral' | 'reward' | 'streak' | 'other';

// The reasons the backend writes into meta.reason. end_session closes a Daily
// earn session; heartbeat was the old web app's running credit for the same
// thing. A tree pays a deposit when it is submitted and the rest when the
// follow-up photo confirms it.
const BY_REASON: Record<string, LedgerKind> = {
  end_session: 'daily',
  heartbeat: 'daily',
  tree_planting_deposit: 'tree',
  tree_planting_verified: 'followup',
  step_counter_5000: 'reward',
  streak_recovery: 'streak',
};
// Some rows carry meta.source instead of a reason.
const BY_SOURCE: Record<string, LedgerKind> = {
  referral: 'referral',
  green_journey: 'reward',
};
const KEYS: Record<LedgerKind, Key> = {
  daily: 'ledger.daily',
  tree: 'ledger.treeSubmitted',
  followup: 'ledger.treeFollowup',
  referral: 'ledger.referral',
  reward: 'ledger.reward',
  streak: 'ledger.streak',
  other: 'ledger.other',
};

/** What a ledger row is. */
export const ledgerKind = (e: Pick<LedgerEntry, 'meta'>): LedgerKind =>
  BY_REASON[e.meta?.reason ?? ''] ?? BY_SOURCE[e.meta?.source ?? ''] ?? 'other';

/** Translation key for a ledger row. */
export const ledgerKey = (e: Pick<LedgerEntry, 'meta'>): Key => KEYS[ledgerKind(e)];

/**
 * The amount as the user sees it: money in is positive, money out negative.
 * The backend stores a spend as a positive amount with type "spend".
 */
export const ledgerAmount = (e: Pick<LedgerEntry, 'amount' | 'type'>): number => {
  const n = Number(e.amount) || 0;
  return e.type === 'spend' || e.type === 'debit' ? -Math.abs(n) : n;
};

/** Total earned across these rows, ignoring anything spent. */
export const earnedTotal = (rows: Pick<LedgerEntry, 'amount' | 'type'>[]): number =>
  rows.reduce((sum, r) => sum + Math.max(0, ledgerAmount(r)), 0);
