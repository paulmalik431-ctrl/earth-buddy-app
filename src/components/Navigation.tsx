import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useNavigate, useLocation } from "react-router-dom";
import { Menu, X, Home, Briefcase, Zap, User } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { MiningCountdown } from "@/components/MiningCountdown";
import { MiningStatsModal } from "@/components/MiningStatsModal";
import { SpeedTierModal } from "@/components/SpeedTierModal";
import { useMining } from "@/contexts/MiningContext";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showMiningStats, setShowMiningStats] = useState(false);
  const [showSpeedModal, setShowSpeedModal] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const { isMining, timeRemaining, formatTimeRemaining } = useMining();

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (data) {
        setProfile(data);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    }
  };

  const navItems = [
    { href: "/home", label: t('navigation.home'), icon: Home },
    { href: "/climate-gigs", label: t('navigation.climate_gigs'), icon: Briefcase },
    { href: "/projects", label: t('navigation.projects'), icon: Zap },
  ];

  const handleNavigation = (href: string) => {
    navigate(href);
    setIsOpen(false);
  };

  return (
    <nav className="bg-card/95 backdrop-blur-sm border-b border-border sticky top-0 z-50 transition-colors duration-300 shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center py-4 gap-4">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <img
              src="/lovable-uploads/10a9573e-1a4e-4367-864a-2241f11e7dc1.png"
              alt="Eco App logo"
              className="w-8 h-8 rounded-lg shadow"
              width={32}
              height={32}
            />
            <span className="text-xl font-bold text-foreground">{t('app.title')}</span>
          </div>

          {/* Mining Countdown - Center */}
          <div className="flex-1 flex items-center justify-center">
            <MiningCountdown 
              isMining={isMining}
              timeRemaining={timeRemaining}
              formatTimeRemaining={formatTimeRemaining}
              onClick={() => setShowMiningStats(true)}
            />
          </div>

          {/* Mining Stats Modal */}
          <MiningStatsModal
            open={showMiningStats}
            onClose={() => setShowMiningStats(false)}
            onUpgrade={() => {
              setShowMiningStats(false);
              setShowSpeedModal(true);
            }}
          />

          {/* Speed Tier Modal */}
          <SpeedTierModal
            open={showSpeedModal}
            onOpenChange={setShowSpeedModal}
            currentRate={0.011415525}
          />

          {/* Desktop Navigation - Profile Avatar */}
          <div className="hidden md:flex items-center space-x-4">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full"
              onClick={() => navigate("/profile")}
            >
              {profile ? (
                <Avatar className="w-8 h-8">
                  <AvatarImage src={profile.avatar_url} alt={profile.full_name} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                    {profile.first_name?.charAt(0)}{profile.last_name?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
              ) : (
                <User className="w-5 h-5" />
              )}
            </Button>
          </div>
          
          <div className="hidden md:flex items-center space-x-8">
            {navItems.filter(item => item.href === '/home').map((item) => {
              const IconComponent = item.icon;
              const isActive = location.pathname === item.href;
              
              return (
                <button
                  key={item.href}
                  onClick={() => handleNavigation(item.href)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors duration-200 ${
                    isActive 
                      ? 'bg-primary/10 text-primary' 
                      : 'text-muted-foreground hover:text-primary hover:bg-primary/5'
                  }`}
                >
                  <IconComponent className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Mobile - Profile Avatar and Menu */}
          <div className="flex md:hidden items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full w-8 h-8"
              onClick={() => navigate("/profile")}
            >
              {profile ? (
                <Avatar className="w-8 h-8">
                  <AvatarImage src={profile.avatar_url} alt={profile.full_name} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                    {profile.first_name?.charAt(0)}{profile.last_name?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
              ) : (
                <User className="w-4 h-4" />
              )}
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(!isOpen)}
              className="p-2"
            >
              {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>

          {/* CTA Button - Desktop */}
          <div className="hidden md:block">
            <Button
              variant="eco"
              size="sm"
              onClick={() => handleNavigation('/climate-gigs')}
            >
              {t('navigation.earn_ecoin')}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {isOpen && (
          <div className="md:hidden border-t border-border py-4">
            <div className="flex flex-col space-y-2">
              {navItems.map((item) => {
                const IconComponent = item.icon;
                const isActive = location.pathname === item.href;
                
                return (
                  <button
                    key={item.href}
                    onClick={() => handleNavigation(item.href)}
                    className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors duration-200 ${
                      isActive 
                        ? 'bg-primary/10 text-primary' 
                        : 'text-muted-foreground hover:text-primary hover:bg-primary/5'
                    }`}
                  >
                    <IconComponent className="w-5 h-5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              
              <div className="pt-4 border-t border-border">
                <Button
                  variant="eco"
                  className="w-full"
                  onClick={() => handleNavigation('/climate-gigs')}
                >
                  {t('navigation.earn_ecoin')}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};


export default Navigation;