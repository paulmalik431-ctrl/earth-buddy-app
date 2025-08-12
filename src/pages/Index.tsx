import { useEffect } from "react";
import ProjectsSection from "@/components/ProjectsSection";
import SubscriptionPlans from "@/components/SubscriptionPlans";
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
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-10">
          Verified Climate Projects and Payment Plans
        </h1>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <section aria-label="Verified Climate Projects" className="mb-16 lg:mb-0 lg:col-span-7">
            <ProjectsSection />
          </section>
          <section aria-label="Payment Plans" className="lg:col-span-5">
            <SubscriptionPlans />
          </section>
        </div>
      </main>
    </div>
  );
};

export default Index;
