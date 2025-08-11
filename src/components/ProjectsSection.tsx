import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, TreePine, Zap, Waves, ArrowRight } from "lucide-react";
import { toast } from "sonner";

const ProjectsSection = () => {
  const projects = [
    {
      id: 1,
      title: "Amazon Rainforest Conservation",
      location: "Brazil",
      type: "Reforestation",
      icon: TreePine,
      impact: "2,500 tons CO2/year",
      description: "Protecting 10,000 hectares of Amazon rainforest while supporting local communities through sustainable forest management.",
      image: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=500&q=80",
      verified: true,
      progress: 78
    },
    {
      id: 2,
      title: "Solar Energy Development",
      location: "India",
      type: "Renewable Energy",
      icon: Zap,
      impact: "5,200 tons CO2/year",
      description: "Building solar power infrastructure in rural communities, providing clean energy access to 50,000 people.",
      image: "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=500&q=80",
      verified: true,
      progress: 92
    },
    {
      id: 3,
      title: "Mangrove Restoration",
      location: "Philippines",
      type: "Marine Conservation",
      icon: Waves,
      impact: "1,800 tons CO2/year",
      description: "Restoring coastal mangrove ecosystems that protect shorelines and serve as crucial carbon sinks.",
      image: "https://images.unsplash.com/photo-1583212292454-1fe6229603b7?w=500&q=80",
      verified: true,
      progress: 65
    },
    {
      id: 4,
      title: "Wind Farm Initiative",
      location: "Kenya",
      type: "Renewable Energy",
      icon: Zap,
      impact: "8,100 tons CO2/year",
      description: "Developing wind energy infrastructure to replace fossil fuel dependency in East Africa.",
      image: "https://images.unsplash.com/photo-1466611653911-95081537e5b7?w=500&q=80",
      verified: true,
      progress: 45
    },
    {
      id: 5,
      title: "Forest Protection Program",
      location: "Indonesia",
      type: "Conservation",
      icon: TreePine,
      impact: "3,700 tons CO2/year",
      description: "Preventing deforestation and supporting biodiversity conservation in critical forest ecosystems.",
      image: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=500&q=80",
      verified: true,
      progress: 88
    },
    {
      id: 6,
      title: "Coastal Wetland Recovery",
      location: "USA",
      type: "Restoration",
      icon: Waves,
      impact: "2,200 tons CO2/year",
      description: "Restoring coastal wetlands that provide natural flood protection and carbon sequestration.",
      image: "https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=500&q=80",
      verified: true,
      progress: 71
    }
  ];

  const getTypeColor = (type: string) => {
    switch (type) {
      case "Reforestation":
      case "Conservation":
        return "bg-green-100 text-green-800 border-green-200";
      case "Renewable Energy":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "Marine Conservation":
      case "Restoration":
        return "bg-cyan-100 text-cyan-800 border-cyan-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section id="projects" className="py-20 bg-muted/30">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-6">
            Verified Climate Projects
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Support high-quality, certified projects that make a real difference. Every contribution is tracked and verified for maximum impact.
          </p>
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {projects.map((project) => (
            <Card key={project.id} className="group hover:shadow-lg transition-all duration-300 border-border hover:border-primary/30 overflow-hidden">
              {/* Project Image */}
              <div className="relative h-48 overflow-hidden">
                <img 
                  src={project.image} 
                  alt={project.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-4 left-4">
                  <Badge variant="secondary" className={getTypeColor(project.type)}>
                    {project.type}
                  </Badge>
                </div>
                {project.verified && (
                  <div className="absolute top-4 right-4">
                    <Badge className="bg-primary text-primary-foreground">
                      ✓ Verified
                    </Badge>
                  </div>
                )}
              </div>

              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2 mb-2">
                    <project.icon className="w-5 h-5 text-primary" />
                    <div className="flex items-center text-sm text-muted-foreground">
                      <MapPin className="w-4 h-4 mr-1" />
                      {project.location}
                    </div>
                  </div>
                </div>
                <CardTitle className="text-xl font-semibold text-foreground group-hover:text-primary transition-colors">
                  {project.title}
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {project.description}
                </p>

                {/* Impact Stats */}
                <div className="bg-accent/20 rounded-lg p-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-foreground">Impact</span>
                    <span className="text-sm font-bold text-primary">{project.impact}</span>
                  </div>
                  <div className="w-full bg-background rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-primary to-primary-bright h-2 rounded-full transition-all duration-300"
                      style={{ width: `${project.progress}%` }}
                    ></div>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {project.progress}% funded
                  </div>
                </div>

                <Button
                  variant="outline"
                  className="w-full group-hover:border-primary group-hover:text-primary"
                  onClick={() => {
                    scrollTo('plans');
                    toast.success('Select a plan to support this project');
                  }}
                >
                  Support Project
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* View All Projects Button */}
        <div className="text-center mt-12">
          <Button variant="eco" size="lg" onClick={() => scrollTo('projects')}>
            View All Projects
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      </div>
    </section>
  );
};

export default ProjectsSection;