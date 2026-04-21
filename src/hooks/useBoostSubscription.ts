/**
 * useBoostSubscription - Manages 3-tier premium subscriptions
 *
 * Tiers:
 *  - boost ($50/mo): 2x mining, no mining ads, 1 streak shield/mo, normal referrals
 *  - pro   ($100/mo): 3x mining, no ads anywhere, 2 shields/mo, 2x referrals, +5% team bonus
 *  - elite ($150/mo): 5x mining, ad-free, auto streak recovery, 3x referrals, +10% team bonus
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

export type BoostTier = 'boost' | 'pro' | 'elite';

interface BoostSubscription {
  id: string;
  status: string;
  started_at: string;
  expires_at: string;
  auto_renew: boolean;
  amount_usd: number;
  tier: BoostTier;
}

export const TIER_PRICE: Record<BoostTier, number> = {
  boost: 50,
  pro: 100,
  elite: 150,
};

export const TIER_MINING_MULTIPLIER: Record<BoostTier | 'free', number> = {
  free: 1,
  boost: 2,
  pro: 3,
  elite: 5,
};

export const TIER_REFERRAL_MULTIPLIER: Record<BoostTier | 'free', number> = {
  free: 1,
  boost: 1,
  pro: 2,
  elite: 3,
};

export const TIER_STREAK_SHIELDS: Record<BoostTier | 'free', number> = {
  free: 0,
  boost: 1,
  pro: 2,
  elite: 0, // elite gets auto-recovery instead
};

export const TIER_TEAM_BONUS_PCT: Record<BoostTier | 'free', number> = {
  free: 0,
  boost: 0,
  pro: 5,
  elite: 10,
};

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

  const subscribe = useCallback(async (tier: BoostTier, txHash?: string): Promise<boolean> => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return false;

      const expiresAt = new Date();
      expiresAt.setMonth(expiresAt.getMonth() + 1);
      const amount = TIER_PRICE[tier];

      const { error } = await supabase.from('boost_subscriptions').upsert({
        user_id: session.user.id,
        status: 'active',
        started_at: new Date().toISOString(),
        expires_at: expiresAt.toISOString(),
        auto_renew: true,
        payment_method: 'crypto',
        amount_usd: amount,
        tier,
      } as any, { onConflict: 'user_id' });

      if (error) {
        console.error('[useBoostSubscription] Subscribe error:', error);
        return false;
      }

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

  const tier: BoostTier | 'free' = isActive && subscription?.tier ? subscription.tier : 'free';

  return {
    subscription,
    isActive,
    isLoading,
    daysRemaining,
    tier,
    subscribe,
    cancel,
    refetch: fetchSubscription,
    // Perk calculations
    miningMultiplier: TIER_MINING_MULTIPLIER[tier],
    referralMultiplier: TIER_REFERRAL_MULTIPLIER[tier],
    teamBonusPct: TIER_TEAM_BONUS_PCT[tier],
    streakShieldsPerMonth: TIER_STREAK_SHIELDS[tier],
    autoStreakRecovery: tier === 'elite',
    // Ad skipping: pro/elite skip ads everywhere; boost only during mining
    skipInterstitialAds: isActive,
    skipAllAds: tier === 'pro' || tier === 'elite',
    // Legacy fields kept for back-compat with any callers
    purchaseBonusPercent: isActive ? 25 : 0,
    fuelDiscountExtra: isActive ? 10 : 0,
    maxPurchaseLimit: isActive ? 1000000 : 100000,
    dailyStreakBonus: isActive ? 0.5 : 0,
  };
}
