import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Zap, Clock } from 'lucide-react';

interface BoostCountdownProps {
  boostMultiplier: number;
}

export function BoostCountdown({ boostMultiplier }: BoostCountdownProps) {
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [expiresAt, setExpiresAt] = useState<Date | null>(null);

  useEffect(() => {
    const fetchBoostExpiry = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const now = new Date().toISOString();
        const { data: boosts } = await supabase
          .from('boosts')
          .select('expires_at')
          .eq('user_id', user.id)
          .gt('expires_at', now)
          .order('expires_at', { ascending: false })
          .limit(1);

        if (boosts && boosts.length > 0) {
          setExpiresAt(new Date(boosts[0].expires_at));
        } else {
          setExpiresAt(null);
        }
      } catch (error) {
        console.error('Error fetching boost expiry:', error);
      }
    };

    fetchBoostExpiry();
    // Refresh expiry every 10 seconds
    const interval = setInterval(fetchBoostExpiry, 10000);
    return () => clearInterval(interval);
  }, [boostMultiplier]);

  useEffect(() => {
    if (!expiresAt) {
      setTimeRemaining(0);
      return;
    }

    const updateTimer = () => {
      const now = new Date().getTime();
      const remaining = Math.max(0, expiresAt.getTime() - now);
      setTimeRemaining(remaining);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  if (boostMultiplier <= 1 || timeRemaining === 0) {
    return null;
  }

  const formatTime = () => {
    const hours = Math.floor(timeRemaining / (1000 * 60 * 60));
    const minutes = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((timeRemaining % (1000 * 60)) / 1000);

    if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`;
    }
    return `${minutes}m ${seconds}s`;
  };

  return (
    <div className="flex items-center gap-2 mt-2 px-3 py-2 bg-primary/20 rounded-lg border border-primary/30">
      <div className="flex items-center gap-1 text-primary-bright">
        <Zap className="w-4 h-4 animate-pulse" />
        <span className="text-sm font-bold">{boostMultiplier}x Boost</span>
      </div>
      <div className="flex items-center gap-1 text-muted-foreground">
        <Clock className="w-3 h-3" />
        <span className="text-xs font-mono">{formatTime()}</span>
      </div>
    </div>
  );
}
