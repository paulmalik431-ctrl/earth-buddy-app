import { useState, useEffect } from "react";
import ProjectsSection from "@/components/ProjectsSection";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DollarSign } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

import PiHeader from "@/components/PiHeader";
import Navigation from "@/components/Navigation";

const DEMO_USER_ID = "00000000-0000-0000-0000-000000000001";

const Index = () => {
  const [userBalance, setUserBalance] = useState({ available: 0, totalEarned: 0, totalWithdrawn: 0 });

  // Fetch user balance
  const fetchUserBalance = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('process-ad-reward', {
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

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      {/* How It Works Section */}
      <section className="py-1 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-1">
            <h2 className="text-lg font-bold text-foreground mb-1">
              How It Works
            </h2>
            <p className="text-xs text-muted-foreground max-w-2xl mx-auto">
              Earn while making a positive climate impact
            </p>
          </div>
          
          <div className="max-w-md mx-auto">
            <div className="text-center space-y-1">
              <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-sm">⛏️</span>
              </div>
              <h3 className="text-sm font-semibold">Mine Coins</h3>
              <p className="text-xs text-muted-foreground">
                Mine coins to unlock $10,000 seed capital
              </p>
            </div>
          </div>
        </div>
      </section>

      <PiHeader />
      
      {/* Stats Section */}
      <section className="py-1 bg-gradient-to-r from-primary/5 to-secondary/5">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="space-y-0">
              <div className="text-lg font-bold text-primary">125K+</div>
              <div className="text-xs text-muted-foreground">Active Users</div>
            </div>
            <div className="space-y-0">
              <div className="text-lg font-bold text-primary">2.3M</div>
              <div className="text-xs text-muted-foreground">Tons CO₂ Offset</div>
            </div>
            <div className="space-y-0">
              <div className="text-lg font-bold text-primary">450+</div>
              <div className="text-xs text-muted-foreground">Climate Projects</div>
            </div>
          </div>
        </div>
      </section>

      {/* Environmental Impact Section */}
      <section className="py-1 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-2">
            <h2 className="text-lg font-bold text-foreground mb-1">
              Your Environmental Impact
            </h2>
            <p className="text-xs text-muted-foreground max-w-2xl mx-auto">
              Every action you take creates real, measurable change for our planet
            </p>
          </div>
          
          <div className="grid grid-cols-3 gap-2 max-w-4xl mx-auto">
            <div className="text-center space-y-1">
              <div className="w-6 h-6 bg-green-500/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-xs">🌱</span>
              </div>
              <h3 className="text-xs font-semibold">Carbon Offset</h3>
              <p className="text-xs text-muted-foreground">
                Fund verified carbon reduction projects
              </p>
            </div>
            
            <div className="text-center space-y-1">
              <div className="w-6 h-6 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-xs">🏭</span>
              </div>
              <h3 className="text-xs font-semibold">Clean Energy</h3>
              <p className="text-xs text-muted-foreground">
                Support renewable energy infrastructure
              </p>
            </div>
            
            <div className="text-center space-y-1">
              <div className="w-6 h-6 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-xs">🌍</span>
              </div>
              <h3 className="text-xs font-semibold">Ecosystem Protection</h3>
              <p className="text-xs text-muted-foreground">
                Help preserve forests and habitats
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Earnings Dashboard */}
      <section className="py-2 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <Card className="inline-block bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
              <CardContent className="p-2">
                <div className="flex items-center justify-center gap-4">
                  <div className="text-center">
                    <div className="text-lg font-bold text-green-600">
                      ${userBalance.available.toFixed(2)}
                    </div>
                    <div className="text-xs text-muted-foreground">Available</div>
                  </div>
                  <div className="text-center">
                    <div className="text-sm font-semibold text-blue-600">
                      ${userBalance.totalEarned.toFixed(2)}
                    </div>
                    <div className="text-xs text-muted-foreground">Total Earned</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-muted-foreground">
                      Min withdrawal: $5.00
                    </div>
                  </div>
                  {userBalance.available >= 5 && (
                    <Button 
                      size="sm" 
                      className="bg-blue-600 hover:bg-blue-700"
                      onClick={() => {
                        toast.info("Withdrawal feature coming soon! PayPal and bank transfer options will be available.");
                      }}
                    >
                      <DollarSign className="w-4 h-4 mr-1" />
                      Withdraw
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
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
    </div>
  );
};

export default Index;
