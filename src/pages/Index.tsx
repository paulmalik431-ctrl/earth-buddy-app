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
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <section aria-label="Verified Climate Projects">
          <ProjectsSection />
        </section>
      </main>
    </div>
  );
};

export default Index;
