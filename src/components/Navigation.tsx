import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useNavigate, useLocation } from "react-router-dom";
import { Menu, X, Home, Briefcase, Zap } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { MiningCountdown } from "@/components/MiningCountdown";
import { MiningStatsModal } from "@/components/MiningStatsModal";
import { SpeedTierModal } from "@/components/SpeedTierModal";
import { useMining } from "@/contexts/MiningContext";

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showMiningStats, setShowMiningStats] = useState(false);
  const [showSpeedModal, setShowSpeedModal] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const { isMining, timeRemaining, formatTimeRemaining } = useMining();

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

          {/* Mining Countdown - Desktop & Tablet */}
          <div className="hidden sm:flex items-center flex-1 justify-center max-w-xs">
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

          {/* Desktop Navigation - Only Home */}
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

          {/* Mobile Navigation Toggle */}
          <div className="md:hidden">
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
            {/* Mining Countdown - Mobile */}
            <div className="flex justify-center mb-4">
              <MiningCountdown 
                isMining={isMining}
                timeRemaining={timeRemaining}
                formatTimeRemaining={formatTimeRemaining}
                onClick={() => setShowMiningStats(true)}
              />
            </div>
            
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