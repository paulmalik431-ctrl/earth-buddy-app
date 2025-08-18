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
      {/* How It Works Section */}
      <section className="py-3 md:py-4 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-3 md:mb-4">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-1 md:mb-2">
              How It Works
            </h2>
            <p className="text-sm md:text-base text-muted-foreground max-w-2xl mx-auto">
              Earn while making a positive climate impact
            </p>
          </div>
          
          <div className="max-w-sm md:max-w-md mx-auto">
            <div className="text-center space-y-1 md:space-y-2">
              <div className="w-10 h-10 md:w-12 md:h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-base md:text-lg">⛏️</span>
              </div>
              <h3 className="text-base md:text-lg font-semibold">Mine Coins</h3>
              <p className="text-xs md:text-sm text-muted-foreground">
                Mine coins to unlock $10,000 seed capital
              </p>
            </div>
          </div>
        </div>
      </section>

      <PiHeader />
      
      {/* Stats Section */}
      <section className="py-4 md:py-6 bg-gradient-to-r from-primary/5 to-secondary/5">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6 text-center">
            <div className="space-y-1">
              <div className="text-xl md:text-3xl font-bold text-primary">125K+</div>
              <div className="text-xs md:text-sm text-muted-foreground">Active Users</div>
            </div>
            <div className="space-y-1">
              <div className="text-xl md:text-3xl font-bold text-primary">2.3M</div>
              <div className="text-xs md:text-sm text-muted-foreground">Tons CO₂ Offset</div>
            </div>
            <div className="space-y-1">
              <div className="text-xl md:text-3xl font-bold text-primary">450+</div>
              <div className="text-xs md:text-sm text-muted-foreground">Climate Projects</div>
            </div>
          </div>
        </div>
      </section>

      {/* Environmental Impact Section */}
      <section className="py-4 md:py-6 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-4 md:mb-6">
            <h2 className="text-xl md:text-3xl font-bold text-foreground mb-1 md:mb-2">
              Your Environmental Impact
            </h2>
            <p className="text-xs md:text-base text-muted-foreground max-w-2xl mx-auto">
              Every action you take creates real, measurable change for our planet
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 max-w-4xl md:max-w-5xl mx-auto">
            <div className="text-center space-y-2 md:space-y-3">
              <div className="w-12 h-12 md:w-14 md:h-14 bg-green-500/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-lg md:text-xl">🌱</span>
              </div>
              <h3 className="text-base md:text-lg font-semibold">Carbon Offset</h3>
              <p className="text-xs md:text-sm text-muted-foreground">
                Your activities directly fund verified carbon reduction projects worldwide
              </p>
            </div>
            
            <div className="text-center space-y-2 md:space-y-3">
              <div className="w-12 h-12 md:w-14 md:h-14 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-lg md:text-xl">🏭</span>
              </div>
              <h3 className="text-base md:text-lg font-semibold">Clean Energy</h3>
              <p className="text-xs md:text-sm text-muted-foreground">
                Support renewable energy infrastructure in developing communities
              </p>
            </div>
            
            <div className="text-center space-y-2 md:space-y-3">
              <div className="w-12 h-12 md:w-14 md:h-14 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto">
                <span className="text-lg md:text-xl">🌍</span>
              </div>
              <h3 className="text-base md:text-lg font-semibold">Ecosystem Protection</h3>
              <p className="text-xs md:text-sm text-muted-foreground">
                Help preserve forests, wetlands, and marine habitats for future generations
              </p>
            </div>
          </div>
        </div>
      </section>

      <main className="py-3 md:py-4">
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
