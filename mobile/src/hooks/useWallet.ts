import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useAuth';

export type LedgerEntry = {
  id: string;
  amount: number;
  type: string;
  created_at: string;
  meta: { reason?: string } | null;
};
export type Planting = {
  id: string;
  status: string;
  ecoin_awarded: number | null;
  planted_at: string | null;
  created_at: string;
  followup_due_at: string | null;
  followup_submitted_at: string | null;
  rejection_reason: string | null;
};

const LEDGER_LABELS: Record<string, string> = {
  session: 'Daily earn',
  mining: 'Daily earn',
  tree_planting_deposit: 'Tree submitted',
  tree_planting_followup: 'Tree follow-up',
  referral: 'Referral bonus',
  withdrawal: 'Withdrawal',
};

const tidy = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

/** A readable label for a ledger entry, from its recorded reason or type. */
export const ledgerLabel = (e: Pick<LedgerEntry, 'type' | 'meta'>) => {
  const reason = e.meta?.reason;
  if (reason) return LEDGER_LABELS[reason] ?? tidy(reason);
  return LEDGER_LABELS[e.type] ?? tidy(e.type);
};

/** Balance, recent ledger entries and plantings for the signed-in user only. */
export function useWallet(ledgerLimit = 20) {
  const userId = useUserId();
  const [balance, setBalance] = useState(0);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [plantings, setPlantings] = useState<Planting[]>([]);
  const [loading, setLoading] = useState(true);
  const [dueCutoff, setDueCutoff] = useState(0);
  const [forUser, setForUser] = useState(userId);
  if (forUser !== userId) {
    // A different user signed in: clear everything before loading theirs.
    setForUser(userId);
    setBalance(0);
    setLedger([]);
    setPlantings([]);
    setLoading(true);
  }

  const load = useCallback(async () => {
    if (!userId) return;
    const [bal, led, pl] = await Promise.all([
      supabase.from('eco_balances').select('balance_points').eq('user_id', userId).maybeSingle(),
      supabase
        .from('eco_ledger')
        .select('id, amount, type, created_at, meta')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(ledgerLimit),
      supabase
        .from('planting_records')
        .select('id, status, ecoin_awarded, planted_at, created_at, followup_due_at, followup_submitted_at, rejection_reason')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50),
    ]);
    setBalance(Number(bal.data?.balance_points) || 0);
    setLedger((led.data as LedgerEntry[]) ?? []);
    setPlantings((pl.data as Planting[]) ?? []);
    setDueCutoff(Date.now() + 2 * 86400_000);
    setLoading(false);
  }, [userId, ledgerLimit]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const pending = plantings.filter((p) => p.status === 'pending');
  const followupsDue = plantings.filter(
    (p) =>
      p.status !== 'rejected' &&
      p.status !== 'pending' &&
      !p.followup_submitted_at &&
      p.followup_due_at &&
      new Date(p.followup_due_at).getTime() <= dueCutoff,
  );

  return { balance, ledger, plantings, pending, followupsDue, loading, reload: load };
}
