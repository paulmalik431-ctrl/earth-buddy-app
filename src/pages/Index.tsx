import { useState, useEffect, useMemo, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PiHeader } from "@/components/PiHeader";
import { useLanguage } from "@/contexts/LanguageContext";
import { getCache, setCache, CACHE_KEYS } from "@/lib/cache";
import { StatsSkeleton } from "@/components/skeletons/PageSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

// Lazy load ProjectsSection - it's below the fold
const ProjectsSection = lazy(() => import("@/components/ProjectsSection"));

// Skeleton for projects section
const ProjectsSkeleton = () => (
  <div className="space-y-4 py-8">
    <Skeleton className="h-6 w-48 mx-auto" />
    <div className="grid gap-4">
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
    </div>
  </div>
);

// Preload commonly visited pages - DEFERRED
const preloadPages = () => {
  // Use requestIdleCallback if available
  if ('requestIdleCallback' in window) {
    (window as any).requestIdleCallback(() => {
      import("./Wallet");
      import("./Profile");
      import("./Team");
      import("./Settings");
    }, { timeout: 5000 });
  } else {
    setTimeout(() => {
      import("./Wallet");
      import("./Profile");
    }, 2000);
  }
};

interface UserBalance {
  available: number;
  totalEarned: number;
  totalWithdrawn: number;
}

const IndexContent = () => {
  // Initialize with cached data for instant display
  const cachedBalance = useMemo(() => 
    getCache<UserBalance>(CACHE_KEYS.DASHBOARD_BALANCE), []
  );
  
  const [userBalance, setUserBalance] = useState<UserBalance>(
    cachedBalance || { available: 0, totalEarned: 0, totalWithdrawn: 0 }
  );
  const [isLoading, setIsLoading] = useState(!cachedBalance);
  const { t } = useLanguage();

  // Fetch user balance - non-blocking
  useEffect(() => {
    const fetchUserBalance = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          setIsLoading(false);
          return;
        }

        const { data, error } = await supabase.functions.invoke('process-ad-reward', {
          body: { action: 'get_balance' }
        });
        
        if (error) throw error;
        
        if (data.success && data.balance) {
          setUserBalance(data.balance);
          // Cache for offline-first reads
          setCache(CACHE_KEYS.DASHBOARD_BALANCE, data.balance, { ttl: 5 * 60 * 1000 });
        }
      } catch (error) {
        console.error('Error fetching balance:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserBalance();
  }, []);

  // Setup: preload pages, SEO
  useEffect(() => {
    // Preload other pages after initial render
    const timer = setTimeout(preloadPages, 100);
    
    // SEO
    document.title = "Verified Climate Projects & Plans | Eco App";
    const desc = "Browse verified climate projects and choose transparent payment plans to maximize your impact.";
    
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', desc);
    
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', `${window.location.origin}/home`);
    
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      {/* Header - Always renders immediately */}
      <PiHeader />
      
      {/* Stats Section */}
      <section className="py-4 bg-gradient-to-b from-background via-primary/5 to-muted/10">
        <div className="container-app">
          {isLoading ? (
            <StatsSkeleton />
          ) : (
            <div className="grid grid-cols-3 gap-2 text-center">
              <StatItem value="125K+" label={t('home.active_users')} />
              <StatItem value="2.3M" label={t('home.co2_offset')} />
              <StatItem value="450+" label={t('home.climate_projects')} />
            </div>
          )}
        </div>
      </section>

      {/* Environmental Impact Section */}
      <section className="bg-gradient-to-b from-muted/10 via-muted/20 to-background">
        <div className="container-app py-8">
          <div className="text-center mb-6">
            <h2 className="text-lg font-bold mb-2">
              {t('home.environmental_impact')}
            </h2>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              {t('home.impact_description')}
            </p>
          </div>
          
          <div className="grid grid-cols-3 gap-4">
            <ImpactCard
              emoji="🌱"
              color="green"
              title={t('home.carbon_offset')}
              description={t('home.carbon_description')}
            />
            <ImpactCard
              emoji="🏭"
              color="blue"
              title={t('home.clean_energy')}
              description={t('home.energy_description')}
            />
            <ImpactCard
              emoji="🌍"
              color="emerald"
              title={t('home.ecosystem_protection')}
              description={t('home.ecosystem_description')}
            />
          </div>
        </div>
      </section>

      {/* Projects Section - Lazy loaded (below fold) */}
      <main className="bg-background">
        <div className="container-app">
          <section aria-label="Verified Climate Projects">
            <Suspense fallback={<ProjectsSkeleton />}>
              <ProjectsSection />
            </Suspense>
          </section>
        </div>
      </main>
    </>
  );
};

// Extracted components for better organization
const StatItem = ({ value, label }: { value: string; label: string }) => (
  <div className="space-y-0 animate-fade-in">
    <div className="text-lg font-bold text-primary">{value}</div>
    <div className="text-xs text-muted-foreground">{label}</div>
  </div>
);

const ImpactCard = ({ 
  emoji, 
  color, 
  title, 
  description 
}: { 
  emoji: string; 
  color: 'green' | 'blue' | 'emerald'; 
  title: string; 
  description: string;
}) => {
  const bgColors = {
    green: 'bg-green-500/10',
    blue: 'bg-blue-500/10',
    emerald: 'bg-emerald-500/10',
  };
  
  return (
    <div className="text-center space-y-2 animate-fade-in">
      <div className={`w-10 h-10 ${bgColors[color]} rounded-full flex items-center justify-center mx-auto`}>
        <span className="text-base">{emoji}</span>
      </div>
      <h3 className="text-xs font-semibold">{title}</h3>
      <p className="text-2xs text-muted-foreground leading-tight">
        {description}
      </p>
    </div>
  );
};

export default IndexContent;
