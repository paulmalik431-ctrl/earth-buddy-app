import { memo, useState, useEffect, useRef } from 'react';
import { Globe, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { getCache, setCache } from '@/lib/cache';

const COMMUNITY_CACHE_KEY = 'community_stats_v1';

interface CommunityProofProps {
  className?: string;
}

export const CommunityProof = memo(({ className }: CommunityProofProps) => {
  const cached = getCache<{ activeMiners: number; totalUsers: number }>(COMMUNITY_CACHE_KEY);
  const [activeMiners, setActiveMiners] = useState(cached?.activeMiners || 0);
  const [totalUsers, setTotalUsers] = useState(cached?.totalUsers || 0);
  const fetched = useRef(false);

  useEffect(() => {
    if (fetched.current) return;
    fetched.current = true;

    // Defer community stats — low priority, doesn't affect UX
    const timer = setTimeout(async () => {
      try {
        const [{ count: activeCount }, { count: userCount }] = await Promise.all([
          supabase.from('user_mining_status').select('*', { count: 'exact', head: true }).eq('is_mining', true),
          supabase.from('profiles').select('*', { count: 'exact', head: true }),
        ]);

        const stats = { activeMiners: activeCount || 0, totalUsers: userCount || 0 };
        setActiveMiners(stats.activeMiners);
        setTotalUsers(stats.totalUsers);
        setCache(COMMUNITY_CACHE_KEY, stats, { ttl: 300000 });
      } catch {}
    }, 3000); // 3s delay — this is cosmetic data

    return () => clearTimeout(timer);
  }, []);

  const displayActive = Math.max(activeMiners, 1);

  return (
    <div className={cn(
      'flex items-center justify-between p-3 rounded-xl bg-card border border-border/50',
      className
    )}>
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
        <span className="text-[11px] font-medium text-muted-foreground">
          <span className="text-foreground font-semibold">{displayActive.toLocaleString()}</span> mining now
        </span>
      </div>
      <div className="w-px h-4 bg-border" />
      <div className="flex items-center gap-1.5">
        <Globe className="w-3.5 h-3.5 text-muted-foreground" />
        <span className="text-[11px] font-medium text-muted-foreground">
          <span className="text-foreground font-semibold">{totalUsers.toLocaleString()}</span> total users
        </span>
      </div>
      <div className="w-px h-4 bg-border" />
      <div className="flex items-center gap-1.5">
        <TrendingUp className="w-3.5 h-3.5 text-primary" />
        <span className="text-[11px] font-medium text-primary">Growing</span>
      </div>
    </div>
  );
});

CommunityProof.displayName = 'CommunityProof';
