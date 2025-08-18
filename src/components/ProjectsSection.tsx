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
    <section id="projects" className="py-1 bg-muted/30">
      <div className="container mx-auto px-4">
        {/* Earnings Dashboard */}
        <div className="text-center mb-2">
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

        {/* Section Header */}
        <div className="text-center mb-4">
          <h2 className="text-lg font-bold text-foreground mb-2">
            Verified Climate Projects
          </h2>
          <p className="text-sm text-muted-foreground max-w-3xl mx-auto">
            Support high-quality, certified projects by watching ads. Earn $0.01 USD per ad that you can withdraw.
          </p>
        </div>

        {/* Submit Your Project Section */}
        <div className="mb-4 max-w-4xl mx-auto text-center">
          <Button 
            size="sm" 
            variant="outline" 
            onClick={() => navigate('/submit-project')}
            className="bg-primary/5 hover:bg-primary/10 border-primary/20"
          >
            Submit Your Climate Project
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>

        {/* View Projects Button */}
        <div className="text-center">
          <Button 
            size="sm" 
            className="bg-primary hover:bg-primary/90"
            onClick={() => toast.info("Projects view coming soon!")}
          >
            View All Climate Projects
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </section>
  );
};

export default ProjectsSection;