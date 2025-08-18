import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, TreePine, Zap, Waves, ArrowRight, ChevronDown, ChevronUp, Calendar, Users, Award, Play, DollarSign } from "lucide-react";
import { toast } from "sonner";
import { admobService } from "@/services/admobService";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

const DEMO_USER_ID = "00000000-0000-0000-0000-000000000001";

const ProjectsSection = () => {
  const navigate = useNavigate();
  const [expandedProject, setExpandedProject] = useState<number | null>(null);
  const [showAdModal, setShowAdModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [isWatchingAd, setIsWatchingAd] = useState(false);
  const [adCountdown, setAdCountdown] = useState(5);
  const [userBalance, setUserBalance] = useState({ available: 0, totalEarned: 0, totalWithdrawn: 0 });

  // Watch ad for project support
  const watchAdForProject = async (project: any) => {
    setIsWatchingAd(true);
    setAdCountdown(5);
    
    const countdown = setInterval(() => {
      setAdCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdown);
          processAdReward(project);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Process ad reward
  const processAdReward = async (project?: any) => {
    try {
      const { data, error } = await supabase.functions.invoke('process-ad-reward', {
        body: {
          action: 'watch_ad',
          userId: DEMO_USER_ID,
          projectId: project?.id.toString()
        }
      });

      if (error) throw error;
      
      if (data.success) {
        toast.success(data.message || "You earned $0.01!");
        fetchUserBalance();
        setShowAdModal(false);
        setIsWatchingAd(false);
      } else {
        toast.error(data.error || "Failed to process ad reward");
      }
    } catch (error) {
      console.error('Error processing ad reward:', error);
      toast.error("Failed to process ad reward");
    }
  };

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

  // Support project with ad
  const supportProject = (project: any) => {
    setSelectedProject(project);
    setShowAdModal(true);
  };

  // Initialize balance on component mount
  useEffect(() => {
    fetchUserBalance();
  }, []);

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
      progress: 78,
      fullDescription: "This comprehensive conservation project focuses on protecting vital Amazon rainforest ecosystems through community-based forest management. Working directly with indigenous communities, we implement sustainable practices that preserve biodiversity while providing economic opportunities for local families.",
      timeline: "2023-2026",
      beneficiaries: "15,000 people",
      certifications: ["VCS", "Gold Standard", "CCBS"],
      details: {
        area: "10,000 hectares",
        species: "200+ protected species",
        communities: "12 indigenous communities involved",
        jobs: "300 sustainable jobs created"
      }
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
      progress: 92,
      fullDescription: "A large-scale solar energy initiative bringing clean, affordable electricity to rural communities across India. This project replaces diesel generators and grid electricity from coal-fired power plants, significantly reducing carbon emissions while improving quality of life.",
      timeline: "2022-2025",
      beneficiaries: "50,000 people",
      certifications: ["VCS", "CDM"],
      details: {
        capacity: "25 MW solar capacity",
        panels: "80,000 solar panels installed",
        villages: "35 villages connected",
        savings: "$2M annual energy cost savings"
      }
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
      progress: 65,
      fullDescription: "Comprehensive mangrove restoration project protecting coastal communities from storms and tsunamis while sequestering significant amounts of carbon. These vital ecosystems also support fisheries and provide sustainable livelihoods for coastal families.",
      timeline: "2023-2027",
      beneficiaries: "8,500 people",
      certifications: ["VCS", "Plan Vivo"],
      details: {
        area: "500 hectares restored",
        seedlings: "2M mangrove seedlings planted",
        protection: "15km of coastline protected",
        fisheries: "30% increase in fish populations"
      }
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
      progress: 45,
      fullDescription: "Major wind energy development project establishing Kenya as a regional leader in renewable energy. This initiative reduces reliance on imported fossil fuels while creating green jobs and technical expertise in the wind energy sector.",
      timeline: "2024-2028",
      beneficiaries: "200,000 people", 
      certifications: ["VCS", "Gold Standard"],
      details: {
        capacity: "50 MW wind capacity",
        turbines: "25 wind turbines",
        grid: "Connected to national grid",
        training: "500 locals trained in wind tech"
      }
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
      progress: 88,
      fullDescription: "Critical forest protection initiative safeguarding Indonesia's remaining old-growth forests from palm oil expansion and illegal logging. Working with local communities to develop alternative income sources while preserving irreplaceable biodiversity.",
      timeline: "2021-2025",
      beneficiaries: "12,000 people",
      certifications: ["VCS", "CCBS", "FSC"],
      details: {
        area: "25,000 hectares protected",
        species: "150+ endangered species",
        patrols: "24/7 community patrol system", 
        alternatives: "Sustainable agriculture programs"
      }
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
      progress: 71,
      fullDescription: "Large-scale wetland restoration project along the Gulf Coast, rebuilding natural barriers against hurricanes and storm surge while creating vital habitat for migratory birds and marine life. These restored wetlands also serve as powerful carbon sinks.",
      timeline: "2022-2026",
      beneficiaries: "75,000 people",
      certifications: ["VCS", "ACR"],
      details: {
        area: "1,200 hectares restored",
        protection: "Hurricane surge protection",
        wildlife: "50+ bird species habitat",
        research: "Marine research station"
      }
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
        {/* Earnings Dashboard */}
        <div className="text-center mb-8">
          <Card className="inline-block bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-center gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    ${userBalance.available.toFixed(2)}
                  </div>
                  <div className="text-sm text-muted-foreground">Available</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-semibold text-blue-600">
                    ${userBalance.totalEarned.toFixed(2)}
                  </div>
                  <div className="text-sm text-muted-foreground">Total Earned</div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-muted-foreground">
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

        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-6">
            Verified Climate Projects
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Support high-quality, certified projects by watching ads. Earn $0.01 USD per ad that you can withdraw.
          </p>
        </div>

        {/* Submit Your Project Section */}
        <div className="mb-16 max-w-4xl mx-auto">
          <Card className="bg-gradient-to-r from-primary/5 to-secondary/5 border-primary/20">
            <CardContent className="p-8 text-center">
              <div className="mb-6">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">🚀</span>
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-2">
                  Have a Climate Project?
                </h3>
                <p className="text-muted-foreground text-lg">
                  Submit your verified climate project for community funding
                </p>
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => window.location.href = '/submit-project'}
                  className="mt-4"
                >
                  Submit Project
                </Button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="text-center">
                  <div className="w-12 h-12 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-2">
                    <span className="text-lg">📋</span>
                  </div>
                  <h4 className="font-semibold text-sm">Submit Details</h4>
                  <p className="text-xs text-muted-foreground">Project info & impact metrics</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-2">
                    <span className="text-lg">✅</span>
                  </div>
                  <h4 className="font-semibold text-sm">Get Verified</h4>
                  <p className="text-xs text-muted-foreground">Third-party certification review</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-purple-500/10 rounded-full flex items-center justify-center mx-auto mb-2">
                    <span className="text-lg">💰</span>
                  </div>
                  <h4 className="font-semibold text-sm">Receive Funding</h4>
                  <p className="text-xs text-muted-foreground">Get community support</p>
                </div>
              </div>

              <Button 
                size="lg" 
                className="bg-primary hover:bg-primary/90"
                onClick={() => navigate('/submit-project')}
              >
                Submit Your Project
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              
              <p className="text-sm text-muted-foreground mt-4">
                Requirements: Third-party verification, measurable impact, community benefit
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Expandable Project Buttons */}
        <div className="space-y-4 max-w-4xl mx-auto">
          {projects.map((project) => (
            <Card key={project.id} className="transition-all duration-300 border-border overflow-hidden">
              {/* Project Button Header */}
              <Button
                variant="ghost"
                className="w-full p-6 h-auto text-left flex items-center justify-between hover:bg-accent/50 transition-colors"
                onClick={() => setExpandedProject(expandedProject === project.id ? null : project.id)}
              >
                <div className="flex items-center space-x-4 flex-1">
                  <div className="relative w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                    <img 
                      src={project.image} 
                      alt={project.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/20" />
                    <project.icon className="absolute inset-0 w-6 h-6 text-white m-auto" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <Badge variant="secondary" className={getTypeColor(project.type) + " text-xs"}>
                        {project.type}
                      </Badge>
                      {project.verified && (
                        <Badge className="bg-primary text-primary-foreground text-xs">
                          ✓ Verified
                        </Badge>
                      )}
                    </div>
                    <h3 className="font-semibold text-lg text-foreground truncate">
                      {project.title}
                    </h3>
                    <div className="flex items-center text-sm text-muted-foreground mt-1">
                      <MapPin className="w-4 h-4 mr-1 flex-shrink-0" />
                      <span className="mr-4">{project.location}</span>
                      <span className="font-medium text-primary">{project.impact}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="text-right">
                    <div className="text-sm font-medium text-foreground">{project.progress}% funded</div>
                    <div className="w-24 bg-background rounded-full h-2 mt-1">
                      <div 
                        className="bg-gradient-to-r from-primary to-primary-bright h-2 rounded-full transition-all duration-300"
                        style={{ width: `${project.progress}%` }}
                      ></div>
                    </div>
                  </div>
                  {expandedProject === project.id ? (
                    <ChevronUp className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-muted-foreground" />
                  )}
                </div>
              </Button>

              {/* Expanded Content */}
              {expandedProject === project.id && (
                <CardContent className="px-6 pb-6 pt-0 animate-fade-in">
                  <div className="border-t border-border pt-6">
                    {/* Full Description */}
                    <p className="text-muted-foreground mb-6 leading-relaxed">
                      {project.fullDescription}
                    </p>

                    {/* Key Details Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                      <div className="bg-accent/10 rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <Calendar className="w-4 h-4 text-primary" />
                          <span className="font-medium text-sm">Timeline</span>
                        </div>
                        <p className="text-sm text-muted-foreground">{project.timeline}</p>
                      </div>
                      
                      <div className="bg-accent/10 rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <Users className="w-4 h-4 text-primary" />
                          <span className="font-medium text-sm">Beneficiaries</span>
                        </div>
                        <p className="text-sm text-muted-foreground">{project.beneficiaries}</p>
                      </div>

                      <div className="bg-accent/10 rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <Award className="w-4 h-4 text-primary" />
                          <span className="font-medium text-sm">Certifications</span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {project.certifications.map((cert) => (
                            <Badge key={cert} variant="outline" className="text-xs">
                              {cert}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Project Details */}
                    <div className="bg-muted/30 rounded-lg p-4 mb-6">
                      <h4 className="font-medium text-foreground mb-3">Project Details</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {Object.entries(project.details).map(([key, value]) => (
                          <div key={key} className="flex justify-between">
                            <span className="text-sm text-muted-foreground capitalize">
                              {key.replace(/([A-Z])/g, ' $1').trim()}:
                            </span>
                            <span className="text-sm font-medium text-foreground">{value}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex space-x-3">
                      <Button
                        className="flex-1 bg-green-600 hover:bg-green-700"
                        onClick={() => supportProject(project)}
                      >
                        <Play className="w-4 h-4 mr-2" />
                        Watch Ad to Support (+$0.01)
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => toast.info("Learn more feature coming soon!")}
                      >
                        Learn More
                      </Button>
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>

        {/* Ad Modal */}
        {showAdModal && selectedProject && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md bg-background/95 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Play className="w-5 h-5" />
                  Support {selectedProject.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  Watch a short advertisement to support this project and earn $0.01.
                </p>
                
                <div className="bg-muted/50 rounded-lg p-8 text-center">
                  {isWatchingAd ? (
                    <div className="space-y-3">
                      <div className="text-lg font-medium">Advertisement Playing</div>
                      <div className="text-4xl font-bold text-primary">{adCountdown}</div>
                      <div className="text-sm text-muted-foreground">
                        {adCountdown > 0 ? "Please wait..." : "Processing reward..."}
                      </div>
                    </div>
                  ) : (
                    <div className="animate-pulse">
                      <div className="text-lg font-medium mb-2">Advertisement</div>
                      <div className="text-sm text-muted-foreground">Ready to watch</div>
                    </div>
                  )}
                </div>

                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-green-700">
                    <DollarSign className="w-4 h-4" />
                    <span className="text-sm font-medium">
                      You'll earn $0.01 USD after watching this ad
                    </span>
                  </div>
                </div>

                <div className="flex gap-3">
                  {!isWatchingAd ? (
                    <>
                      <Button 
                        onClick={() => watchAdForProject(selectedProject)} 
                        className="flex-1 bg-green-600 hover:bg-green-700"
                      >
                        <Play className="w-4 h-4 mr-2" />
                        Watch Ad (5s)
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={() => setShowAdModal(false)}
                      >
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <Button 
                      variant="outline" 
                      className="w-full"
                      disabled
                    >
                      Ad in progress...
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

      </div>
    </section>
  );
};

export default ProjectsSection;