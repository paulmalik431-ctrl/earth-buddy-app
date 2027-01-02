import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { earnedTotal, type LedgerEntry } from '@/lib/ledger';
import { planFollowups } from '@/lib/reminders';
import { realTrees, treeState, type Planting } from '@/lib/trees';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useAuth';

type Snapshot = { balance: number; today: number; ledger: LedgerEntry[]; plantings: Planting[] };

// The last answer for each account, so a screen paints at once instead of
// flashing 0.00 while the network replies. The balance also survives a restart.
const memory = new Map<string, Snapshot>();
const balanceKey = (uid: string) => `eco.cache.balance.${uid}`;

/** Balance, recent ledger entries and plantings for the signed-in user only. */
export function useWallet(ledgerLimit = 20) {
  const userId = useUserId();
  const [snap, setSnap] = useState<Snapshot | null>(() => (userId ? memory.get(userId) ?? null : null));
  const [loadedAt, setLoadedAt] = useState(0);
  const [forUser, setForUser] = useState(userId);
  if (forUser !== userId) {
    // A different user signed in: show theirs (if known), never the last user's.
    setForUser(userId);
    setSnap(userId ? memory.get(userId) ?? null : null);
  }

  // Cold start: show the balance this phone last saw until the server answers.
  useEffect(() => {
    if (!userId || memory.has(userId)) return;
    let alive = true;
    AsyncStorage.getItem(balanceKey(userId))
      .then((v) => {
        if (!alive || v === null || memory.has(userId)) return;
        setSnap((cur) => cur ?? { balance: Number(v) || 0, today: 0, ledger: [], plantings: [] });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [userId]);

  const load = useCallback(async () => {
    if (!userId) return;
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    const [bal, led, pl, day] = await Promise.all([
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
      supabase.from('eco_ledger').select('amount, type').eq('user_id', userId).gte('created_at', dayStart.toISOString()).limit(200),
    ]);
    // Drop a late reply if another user signed in meanwhile.
    if ((await supabase.auth.getSession()).data.session?.user.id !== userId) return;
    // A failed request keeps what is on screen instead of showing zero.
    const before = memory.get(userId);
    const next: Snapshot = {
      balance: bal.error ? before?.balance ?? 0 : Number(bal.data?.balance_points) || 0,
      today: day.error
        ? before?.today ?? 0
        : earnedTotal((day.data as { amount: number; type: string }[] | null) ?? []),
      ledger: led.error ? before?.ledger ?? [] : ((led.data as LedgerEntry[]) ?? []),
      // The backend's follow-up marker rows are bookkeeping, not trees.
      plantings: pl.error ? before?.plantings ?? [] : realTrees((pl.data as Planting[]) ?? []),
    };
    memory.set(userId, next);
    setSnap(next);
    setLoadedAt(Date.now());
    if (!pl.error) planFollowups(next.plantings).catch(() => undefined);
    if (!bal.error) AsyncStorage.setItem(balanceKey(userId), String(next.balance)).catch(() => undefined);
  }, [userId, ledgerLimit]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => undefined);
    }, [load]),
  );

  const plantings = snap?.plantings ?? [];
  // Waiting for a follow-up photo (the deposit for these is already in the balance).
  const pending = plantings.filter((p) => p.status === 'pending');
  // The follow-up photo can be taken now: 30 days have passed.
  const followupsDue = pending.filter((p) => treeState(p, loadedAt) === 'due');

  return {
    balance: snap?.balance ?? 0,
    today: snap?.today ?? 0,
    ledger: snap?.ledger ?? [],
    plantings,
    pending,
    followupsDue,
    /** True until there is something real to show. */
    loading: snap === null,
    reload: load,
  };
}
