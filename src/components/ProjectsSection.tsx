import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, TreePine, Zap, Waves, ArrowRight, ChevronDown, ChevronUp, Calendar, Users, Award, Play, DollarSign, Clock } from "lucide-react";
import { toast } from "sonner";
import { admobService } from "@/services/admobService";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { useTransactionLogger } from "@/hooks/useTransactionLogger";
const DEMO_USER_ID = "00000000-0000-0000-0000-000000000001";
const ProjectsSection = () => {
  const navigate = useNavigate();
  const { logTransaction } = useTransactionLogger();
  const [expandedProject, setExpandedProject] = useState<number | null>(null);
  const [showAdModal, setShowAdModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [isWatchingAd, setIsWatchingAd] = useState(false);
  const [adCountdown, setAdCountdown] = useState(5);
  const [userBalance, setUserBalance] = useState({
    available: 0,
    totalEarned: 0,
    totalWithdrawn: 0
  });
  const [cooldownStatus, setCooldownStatus] = useState({
    active: false,
    remainingSeconds: 0,
    nextAvailableAt: null as string | null
  });
  const [activeBoost, setActiveBoost] = useState({
    active: false,
    multiplier: 0,
    expiresAt: null as string | null
  });

  // Watch ad for project support
  const watchAdForProject = async (project: any) => {
    setIsWatchingAd(true);
    
    try {
      // Show AdMob interstitial ad for support
      console.log('Showing AdMob interstitial ad for project support...');
      await admobService.showInterstitialAd();
      console.log('Interstitial ad completed');
      
      // Process the reward after ad completion
      await processAdReward(project);
      
    } catch (error) {
      console.error('AdMob ad error:', error);
      toast.error("Unable to show ad. Please try again.");
      setIsWatchingAd(false);
      setShowAdModal(false);
    }
  };

  // Process ad reward
  const processAdReward = async (project?: any) => {
    try {
      // Get the current session to ensure we have a valid auth token
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Please sign in to earn rewards");
        setIsWatchingAd(false);
        setShowAdModal(false);
        return;
      }

      const { data, error } = await supabase.functions.invoke('process-ad-reward', {
        body: {
          action: 'watch_ad',
          projectId: project?.id?.toString()
        }
      });
      if (error) throw error;
      
      if (data.success) {
        toast.success(data.message || "✨ Reward earned! Speed boost active! 🌍");
        
        // Log support bonus transaction
        if (data.earnings?.amount) {
          await logTransaction(data.earnings.amount, 'support', `Supported project: ${project?.title || 'Climate Action'}`);
        }
        
        // Update boost status
        if (data.boost) {
          setActiveBoost({
            active: true,
            multiplier: data.boost.multiplier,
            expiresAt: data.boost.expiresAt
          });
        }
        
        // Update cooldown status
        if (data.cooldown) {
          setCooldownStatus({
            active: true,
            remainingSeconds: 600, // 10 minutes
            nextAvailableAt: data.cooldown.nextAvailableAt
          });
        }
        
        await fetchUserBalance();
        setShowAdModal(false);
        setIsWatchingAd(false);
      } else if (data.cooldown?.active) {
        // Cooldown active
        setCooldownStatus({
          active: true,
          remainingSeconds: data.cooldown.remainingSeconds,
          nextAvailableAt: data.cooldown.nextAvailableAt
        });
        toast.error(data.error || "Please wait before watching another ad");
        setIsWatchingAd(false);
        setShowAdModal(false);
      } else {
        toast.error(data.error || "Failed to process ad reward");
        setIsWatchingAd(false);
      }
    } catch (error) {
      console.error('Error processing ad reward:', error);
      toast.error("Failed to process ad reward");
      setIsWatchingAd(false);
    }
  };

  // Fetch user balance
  const fetchUserBalance = async () => {
    try {
      // Get the current session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        console.log('No active session, skipping balance fetch');
        return;
      }

      const { data, error } = await supabase.functions.invoke('process-ad-reward', {
        body: {
          action: 'get_balance'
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

  // Initialize balance and cooldown on component mount
  useEffect(() => {
    fetchUserBalance();
    checkCooldownStatus();
  }, []);

  // Cooldown timer
  useEffect(() => {
    if (!cooldownStatus.active || cooldownStatus.remainingSeconds <= 0) return;

    const interval = setInterval(() => {
      setCooldownStatus(prev => {
        const newRemaining = prev.remainingSeconds - 1;
        if (newRemaining <= 0) {
          return { active: false, remainingSeconds: 0, nextAvailableAt: null };
        }
        return { ...prev, remainingSeconds: newRemaining };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [cooldownStatus.active, cooldownStatus.remainingSeconds]);

  // Boost timer
  useEffect(() => {
    if (!activeBoost.active || !activeBoost.expiresAt) return;

    const checkBoostExpiry = () => {
      const now = Date.now();
      const expiresAt = new Date(activeBoost.expiresAt!).getTime();
      if (now >= expiresAt) {
        setActiveBoost({ active: false, multiplier: 0, expiresAt: null });
      }
    };

    checkBoostExpiry();
    const interval = setInterval(checkBoostExpiry, 1000);

    return () => clearInterval(interval);
  }, [activeBoost.active, activeBoost.expiresAt]);

  // Check cooldown status
  const checkCooldownStatus = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data } = await supabase
        .from('ad_support_history')
        .select('watched_at')
        .eq('user_id', session.user.id)
        .order('watched_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data) {
        const lastWatchTime = new Date(data.watched_at).getTime();
        const now = Date.now();
        const cooldownMs = 10 * 60 * 1000;
        const timeSinceLastAd = now - lastWatchTime;

        if (timeSinceLastAd < cooldownMs) {
          const remainingSeconds = Math.ceil((cooldownMs - timeSinceLastAd) / 1000);
          const nextAvailableAt = new Date(lastWatchTime + cooldownMs).toISOString();
          setCooldownStatus({
            active: true,
            remainingSeconds,
            nextAvailableAt
          });
        }
      }
    } catch (error) {
      console.error('Error checking cooldown:', error);
    }
  };

  // Format cooldown time
  const formatCooldownTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  const projects = [{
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
  }, {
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
  }, {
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
  }, {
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
  }, {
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
  }, {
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
  }];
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
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth"
    });
  };
  return <section id="projects" className="py-1 bg-muted/30">
      <div className="container mx-auto px-4 py-[20px]">

        {/* Section Header */}
        <div className="text-center mb-4">
          <h2 className="text-lg font-bold text-foreground mb-2">
            Verified Climate Projects
          </h2>
          <p className="text-sm text-muted-foreground max-w-3xl mx-auto">
            Support high-quality, certified projects by tapping support. Earn $0.01 USD per session that you can withdraw.
          </p>

          {/* Active Boost Banner */}
          {activeBoost.active && <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-2 mt-3 animate-pulse">
              <Zap className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold text-primary">
                +{(activeBoost.multiplier * 100).toFixed(0)}% Speed Boost Active!
              </span>
            </div>}

          {/* Balance Display */}
          <div className="inline-flex items-center gap-2 bg-card border rounded-lg px-4 py-2 mt-2">
            <DollarSign className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">
              Balance: <span className="text-primary">${userBalance.available.toFixed(2)}</span>
            </span>
          </div>
        </div>

        {/* Submit Your Project Section */}
        <div className="mb-4 max-w-4xl mx-auto text-center">
          <Button size="sm" variant="outline" onClick={() => navigate('/submit-project')} className="bg-primary/5 hover:bg-primary/10 border-primary/20">
            Submit Your Climate Project
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
          {projects.map(project => {
          const IconComponent = project.icon;
          return <Card key={project.id} className="group hover:shadow-lg transition-all duration-300 border-border/50">
                <div className="relative">
                  <img src={project.image} alt={project.title} className="w-full h-48 object-cover rounded-t-lg" />
                  {project.verified && <Badge className="absolute top-3 right-3 bg-green-600 text-white">
                      Verified
                    </Badge>}
                </div>
                
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <IconComponent className="w-5 h-5 text-primary" />
                      <Badge variant="outline" className={getTypeColor(project.type)}>
                        {project.type}
                      </Badge>
                    </div>
                  </div>
                  <CardTitle className="text-lg group-hover:text-primary transition-colors">
                    {project.title}
                  </CardTitle>
                  <div className="flex items-center text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4 mr-1" />
                    {project.location}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {project.description}
                  </p>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium">{project.progress}%</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div className="bg-primary h-2 rounded-full transition-all duration-300" style={{
                    width: `${project.progress}%`
                  }} />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div>
                      <p className="text-xs text-muted-foreground">Impact</p>
                      <p className="font-semibold text-sm text-primary">{project.impact}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Button 
                        size="sm" 
                        onClick={() => supportProject(project)} 
                        disabled={cooldownStatus.active}
                        className="bg-primary hover:bg-primary/90 disabled:opacity-50"
                      >
                        <Play className="w-4 h-4 mr-1" />
                        Support
                      </Button>
                      {cooldownStatus.active && <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          <span>{formatCooldownTime(cooldownStatus.remainingSeconds)}</span>
                        </div>}
                    </div>
                  </div>

                  {expandedProject === project.id && <div className="mt-4 pt-4 border-t border-border space-y-3">
                      <p className="text-sm text-muted-foreground">
                        {project.fullDescription}
                      </p>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          <span>{project.timeline}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-muted-foreground" />
                          <span>{project.beneficiaries}</span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="text-sm font-medium">Certifications:</p>
                        <div className="flex flex-wrap gap-1">
                          {project.certifications.map((cert, index) => <Badge key={index} variant="outline" className="text-xs">
                              <Award className="w-3 h-3 mr-1" />
                              {cert}
                            </Badge>)}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="text-sm font-medium">Project Details:</p>
                        <div className="grid grid-cols-1 gap-1 text-xs text-muted-foreground">
                          {Object.entries(project.details).map(([key, value], index) => <div key={index} className="flex justify-between">
                              <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}:</span>
                              <span>{value}</span>
                            </div>)}
                        </div>
                      </div>
                    </div>}

                  <Button variant="ghost" size="sm" onClick={() => setExpandedProject(expandedProject === project.id ? null : project.id)} className="w-full mt-2">
                    {expandedProject === project.id ? <>
                        <ChevronUp className="w-4 h-4 mr-1" />
                        Show Less
                      </> : <>
                        <ChevronDown className="w-4 h-4 mr-1" />
                        Learn More
                      </>}
                  </Button>
                </CardContent>
              </Card>;
        })}
        </div>

        {/* Ad Modal */}
        {showAdModal && selectedProject && <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Play className="w-5 h-5" />
                  Support {selectedProject.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Watch a short ad to support this climate project and earn rewards:
                </p>
                
                <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">E-coin Bonus</span>
                    <span className="text-primary font-bold">+0.01</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">USD Reward</span>
                    <span className="text-primary font-bold">$0.01</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Speed Boost</span>
                    <span className="text-primary font-bold">+10% for 30 min</span>
                  </div>
                </div>
                
                <div className="text-center">
                  <p className="text-lg font-semibold mb-2">Your Current Balance</p>
                  <p className="text-2xl font-bold text-primary">
                    ${userBalance.available.toFixed(2)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Total earned: ${userBalance.totalEarned.toFixed(2)}
                  </p>
                </div>

                {isWatchingAd ? <div className="text-center space-y-4">
                    <div className="animate-pulse">
                      <Play className="w-16 h-16 mx-auto text-primary" />
                    </div>
                    <p className="text-sm font-medium">Showing advertisement...</p>
                    <p className="text-xs text-muted-foreground">Please complete the ad to earn your reward</p>
                  </div> : <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setShowAdModal(false)} className="flex-1">
                      Cancel
                    </Button>
                    <Button onClick={() => watchAdForProject(selectedProject)} className="flex-1 bg-primary hover:bg-primary/90">
                      <Play className="w-4 h-4 mr-1" />
                      Watch Ad
                    </Button>
                  </div>}
              </CardContent>
            </Card>
          </div>}
      </div>
    </section>;
};
export default ProjectsSection;