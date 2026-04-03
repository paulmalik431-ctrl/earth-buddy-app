import { memo, useState, useEffect } from 'react';
import { Users, Flame, Globe, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';

interface CommunityProofProps {
  className?: string;
}

export const CommunityProof = memo(({ className }: CommunityProofProps) => {
  const [activeMiners, setActiveMiners] = useState(0);
  const [totalUsers, setTotalUsers] = useState(0);

  useEffect(() => {
    // Fetch community stats
    const fetchStats = async () => {
      try {
        const { count: activeCount } = await supabase
          .from('user_mining_status')
          .select('*', { count: 'exact', head: true })
          .eq('is_mining', true);
        
        const { count: userCount } = await supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true });

        setActiveMiners(activeCount || 0);
        setTotalUsers(userCount || 0);
      } catch {}
    };
    fetchStats();
  }, []);

  // Add some visual activity simulation for social proof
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
