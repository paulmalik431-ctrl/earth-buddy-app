/**
 * useBoostSubscription - Manages premium Boost subscription ($100/month)
 * 
 * Perks when active:
 * - 2x mining rate (1 ECOIN per 12h session instead of 0.5)
 * - 25% bonus on purchases
 * - Zero transaction fees on fuel & arbitrage
 * - +10% fuel subsidy discount
 * - Daily streak bonus (0.5 ECOIN/day for consecutive mining)
 * - Large purchase limit (1M ECOIN)
 * - No interstitial ads during mining
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface BoostSubscription {
  id: string;
  status: string;
  started_at: string;
  expires_at: string;
  auto_renew: boolean;
  amount_usd: number;
}

export function useBoostSubscription() {
  const [subscription, setSubscription] = useState<BoostSubscription | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [daysRemaining, setDaysRemaining] = useState(0);
  const fetched = useRef(false);

  const fetchSubscription = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { setIsLoading(false); return; }

      const { data, error } = await supabase
        .from('boost_subscriptions')
        .select('*')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (error) {
        console.error('[useBoostSubscription] Error:', error);
        setIsLoading(false);
        return;
      }

      if (data) {
        const sub = data as BoostSubscription;
        setSubscription(sub);
        const active = sub.status === 'active' && new Date(sub.expires_at) > new Date();
        setIsActive(active);
        if (active) {
          const days = Math.ceil((new Date(sub.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          setDaysRemaining(Math.max(0, days));
        }
      } else {
        setIsActive(false);
        setSubscription(null);
      }
    } catch (err) {
      console.error('[useBoostSubscription] Error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Defer subscription check — non-critical for initial render
  useEffect(() => {
    if (fetched.current) return;
    fetched.current = true;
    const timer = setTimeout(fetchSubscription, 2000);
    return () => clearTimeout(timer);
  }, [fetchSubscription]);

  const subscribe = useCallback(async (txHash?: string): Promise<boolean> => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return false;

      const expiresAt = new Date();
      expiresAt.setMonth(expiresAt.getMonth() + 1);

      const { error } = await supabase.from('boost_subscriptions').upsert({
        user_id: session.user.id,
        status: 'active',
        started_at: new Date().toISOString(),
        expires_at: expiresAt.toISOString(),
        auto_renew: true,
        payment_method: 'crypto',
        amount_usd: 9.99,
      }, { onConflict: 'user_id' });

      if (error) {
        console.error('[useBoostSubscription] Subscribe error:', error);
        return false;
      }

      // Log the purchase
      await supabase.from('ecoin_purchases').insert({
        user_id: session.user.id,
        amount_usd: 9.99,
        ecoin_amount: 0,
        payment_method: 'crypto',
        tx_hash: txHash || null,
        status: 'pending',
      });

      await fetchSubscription();
      return true;
    } catch (err) {
      console.error('[useBoostSubscription] Subscribe error:', err);
      return false;
    }
  }, [fetchSubscription]);

  const cancel = useCallback(async (): Promise<boolean> => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return false;

      const { error } = await supabase
        .from('boost_subscriptions')
        .update({ auto_renew: false })
        .eq('user_id', session.user.id);

      if (error) return false;
      await fetchSubscription();
      return true;
    } catch { return false; }
  }, [fetchSubscription]);

  return {
    subscription,
    isActive,
    isLoading,
    daysRemaining,
    subscribe,
    cancel,
    refetch: fetchSubscription,
    // Perk calculations
    miningMultiplier: isActive ? 2 : 1,
    purchaseBonusPercent: isActive ? 25 : 0,
    fuelDiscountExtra: isActive ? 10 : 0,
    maxPurchaseLimit: isActive ? 1000000 : 100000,
    skipInterstitialAds: isActive,
    dailyStreakBonus: isActive ? 0.5 : 0,
  };
}
