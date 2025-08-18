import { useEffect } from "react";
import ProjectsSection from "@/components/ProjectsSection";

import PiHeader from "@/components/PiHeader";

const Index = () => {
  useEffect(() => {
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
      <PiHeader />
      
      {/* Stats Section */}
      <section className="py-16 bg-gradient-to-r from-primary/5 to-secondary/5">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="space-y-2">
              <div className="text-4xl font-bold text-primary">125K+</div>
              <div className="text-muted-foreground">Active Users</div>
            </div>
            <div className="space-y-2">
              <div className="text-4xl font-bold text-primary">2.3M</div>
              <div className="text-muted-foreground">Tons CO₂ Offset</div>
            </div>
            <div className="space-y-2">
              <div className="text-4xl font-bold text-primary">450+</div>
              <div className="text-muted-foreground">Climate Projects</div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              How It Works
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Earn while making a positive climate impact
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-2xl">⛏️</span>
              </div>
              <h3 className="text-xl font-semibold">Mine Coins</h3>
              <p className="text-muted-foreground">
                Start mining sessions to earn digital coins every hour
              </p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-2xl">📺</span>
              </div>
              <h3 className="text-xl font-semibold">Watch Ads</h3>
              <p className="text-muted-foreground">
                View ads to support climate projects and earn real money
              </p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-2xl">💰</span>
              </div>
              <h3 className="text-xl font-semibold">Get Paid</h3>
              <p className="text-muted-foreground">
                Withdraw real money while funding environmental projects
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Environmental Impact Section */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Your Environmental Impact
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Every action you take creates real, measurable change for our planet
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-2xl">🌱</span>
              </div>
              <h3 className="text-xl font-semibold">Carbon Offset</h3>
              <p className="text-muted-foreground">
                Your activities directly fund verified carbon reduction projects worldwide
              </p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-2xl">🏭</span>
              </div>
              <h3 className="text-xl font-semibold">Clean Energy</h3>
              <p className="text-muted-foreground">
                Support renewable energy infrastructure in developing communities
              </p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-2xl">🌍</span>
              </div>
              <h3 className="text-xl font-semibold">Ecosystem Protection</h3>
              <p className="text-muted-foreground">
                Help preserve forests, wetlands, and marine habitats for future generations
              </p>
            </div>
          </div>
        </div>
      </section>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <section aria-label="Verified Climate Projects">
          <ProjectsSection />
        </section>
      </main>
    </div>
  );
};

export default Index;
