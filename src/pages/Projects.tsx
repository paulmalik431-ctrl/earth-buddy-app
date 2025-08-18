import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ProjectsSection from "@/components/ProjectsSection";

const Projects = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // SEO optimization
    document.title = "Climate Projects - Carbon Offset Platform";
    
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', 'Browse and support verified climate projects. Help fight climate change by supporting reforestation, renewable energy, and conservation initiatives worldwide.');
    }

    // Add canonical URL
    const canonicalLink = document.querySelector('link[rel="canonical"]');
    if (canonicalLink) {
      canonicalLink.setAttribute('href', window.location.origin + '/projects');
    }
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/home')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Button>
            <h1 className="text-2xl font-bold text-foreground">Climate Projects</h1>
            <div></div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main>
        <ProjectsSection />
      </main>
    </div>
  );
};

export default Projects;