import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Zap, Clock, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface BoostCountdownProps {
  boostMultiplier: number;
}

const FIVE_MINUTES_MS = 5 * 60 * 1000;

export function BoostCountdown({ boostMultiplier }: BoostCountdownProps) {
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [expiresAt, setExpiresAt] = useState<Date | null>(null);
  const hasNotified = useRef(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetchBoostExpiry = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return;
        const user = session.user;

        const now = new Date().toISOString();
        const { data: boosts } = await supabase
          .from('boosts')
          .select('expires_at')
          .eq('user_id', user.id)
          .gt('expires_at', now)
          .order('expires_at', { ascending: false })
          .limit(1);

        if (boosts && boosts.length > 0) {
          const newExpiry = new Date(boosts[0].expires_at);
          // Reset notification flag if expiry changed (user extended boost)
          if (!expiresAt || newExpiry.getTime() !== expiresAt.getTime()) {
            hasNotified.current = false;
          }
          setExpiresAt(newExpiry);
        } else {
          setExpiresAt(null);
          hasNotified.current = false;
        }
      } catch (error) {
        console.error('Error fetching boost expiry:', error);
      }
    };

    fetchBoostExpiry();
    const interval = setInterval(fetchBoostExpiry, 10000);
    return () => clearInterval(interval);
  }, [boostMultiplier, expiresAt]);

  useEffect(() => {
    if (!expiresAt) {
      setTimeRemaining(0);
      return;
    }

    const updateTimer = () => {
      const now = new Date().getTime();
      const remaining = Math.max(0, expiresAt.getTime() - now);
      setTimeRemaining(remaining);

      // Show notification at 5 minutes remaining
      if (remaining <= FIVE_MINUTES_MS && remaining > 0 && !hasNotified.current) {
        hasNotified.current = true;
        toast({
          title: "⚡ Boost Expiring Soon!",
          description: "Your 1.5x mining boost expires in 5 minutes. Watch an ad to extend it!",
        });
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [expiresAt, toast]);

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

  const isExpiringSoon = timeRemaining <= FIVE_MINUTES_MS;

  return (
    <div className={`flex items-center gap-2 mt-2 px-3 py-2 rounded-lg border ${
      isExpiringSoon 
        ? 'bg-orange-500/20 border-orange-500/30 animate-pulse' 
        : 'bg-primary/20 border-primary/30'
    }`}>
      <div className={`flex items-center gap-1 ${isExpiringSoon ? 'text-orange-400' : 'text-primary-bright'}`}>
        {isExpiringSoon ? (
          <AlertTriangle className="w-4 h-4" />
        ) : (
          <Zap className="w-4 h-4 animate-pulse" />
        )}
        <span className="text-sm font-bold">{boostMultiplier}x Boost</span>
      </div>
      <div className={`flex items-center gap-1 ${isExpiringSoon ? 'text-orange-300' : 'text-muted-foreground'}`}>
        <Clock className="w-3 h-3" />
        <span className="text-xs font-mono">{formatTime()}</span>
      </div>
      {isExpiringSoon && (
        <span className="text-xs text-orange-400 font-medium">Expiring soon!</span>
      )}
    </div>
  );
}
