import { useState, useEffect } from "react";
import ProjectsSection from "@/components/ProjectsSection";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DollarSign } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import PiHeader from "@/components/PiHeader";
import Navigation, { FloatingButtons } from "@/components/Navigation";
import { useLanguage } from "@/contexts/LanguageContext";
const DEMO_USER_ID = "00000000-0000-0000-0000-000000000001";
const Index = () => {
  const [userBalance, setUserBalance] = useState({
    available: 0,
    totalEarned: 0,
    totalWithdrawn: 0
  });
  const { t } = useLanguage();

  // Fetch user balance
  const fetchUserBalance = async () => {
    try {
      const {
        data,
        error
      } = await supabase.functions.invoke('process-ad-reward', {
        body: {
          action: 'get_balance',
          userId: DEMO_USER_ID
        }
      });
      if (error) throw error;
      if (data.success && data.balance) {
        setUserBalance(data.balance);
      }
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  };
  useEffect(() => {
    fetchUserBalance();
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
  }, []);
  return <div className="min-h-screen bg-background">
      <Navigation />
      <FloatingButtons />
      {/* How It Works Section */}
      <section className="py-1 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-1">
            <h2 className="text-lg font-bold text-foreground mb-1">
              {t('home.how_it_works')}
            </h2>
            <p className="text-xs text-muted-foreground max-w-2xl mx-auto">
              {t('home.earn_impact')}
            </p>
          </div>
          
          <div className="max-w-md mx-auto">
            <div className="text-center space-y-1">
              <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-sm">⛏️</span>
              </div>
              <h3 className="text-sm font-semibold">{t('home.mine_coins')}</h3>
              <p className="text-xs text-muted-foreground">
                {t('home.mine_description')}
              </p>
            </div>
          </div>
        </div>
      </section>

      <PiHeader />
      
      {/* Stats Section */}
      <section className="py-1 bg-gradient-to-r from-primary/5 to-secondary/5 mt-8">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="space-y-0">
              <div className="text-lg font-bold text-primary">125K+</div>
              <div className="text-xs text-muted-foreground">{t('home.active_users')}</div>
            </div>
            <div className="space-y-0">
              <div className="text-lg font-bold text-primary">2.3M</div>
              <div className="text-xs text-muted-foreground">{t('home.co2_offset')}</div>
            </div>
            <div className="space-y-0">
              <div className="text-lg font-bold text-primary">450+</div>
              <div className="text-xs text-muted-foreground">{t('home.climate_projects')}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Environmental Impact Section */}
      <section className="py-1 bg-muted/30">
        <div className="container mx-auto px-6 my-[3px] py-[50px]">
          <div className="text-center mb-6">
            <h2 className="text-lg font-bold text-foreground mb-3">
              {t('home.environmental_impact')}
            </h2>
            <p className="text-xs text-muted-foreground max-w-2xl mx-auto">
              {t('home.impact_description')}
            </p>
          </div>
          
          <div className="grid grid-cols-3 gap-6 max-w-4xl mx-auto">
            <div className="text-center space-y-2">
              <div className="w-8 h-8 bg-green-500/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-sm">🌱</span>
              </div>
              <h3 className="text-xs font-semibold">{t('home.carbon_offset')}</h3>
              <p className="text-xs text-muted-foreground">
                {t('home.carbon_description')}
              </p>
            </div>
            
            <div className="text-center space-y-2">
              <div className="w-8 h-8 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-sm">🏭</span>
              </div>
              <h3 className="text-xs font-semibold">{t('home.clean_energy')}</h3>
              <p className="text-xs text-muted-foreground">
                {t('home.energy_description')}
              </p>
            </div>
            
            <div className="text-center space-y-2">
              <div className="w-8 h-8 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-sm">🌍</span>
              </div>
              <h3 className="text-xs font-semibold">{t('home.ecosystem_protection')}</h3>
              <p className="text-xs text-muted-foreground">
                {t('home.ecosystem_description')}
              </p>
            </div>
          </div>
        </div>
      </section>

      <main className="py-1">
        <div className="container mx-auto px-4">
          <section aria-label="Verified Climate Projects">
            <ProjectsSection />
          </section>
        </div>
      </main>
    </div>;
};
export default Index;