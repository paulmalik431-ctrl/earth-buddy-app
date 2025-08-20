import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useNavigate, useLocation } from "react-router-dom";
import { Menu, X, Home, Briefcase, Zap } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();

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
    <nav className="bg-white/95 backdrop-blur-sm border-b border-border sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center py-4">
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

// Floating Action Buttons - Climate Gigs and Projects
export const FloatingButtons = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  
  const navItems = [
    { href: "/climate-gigs", label: t('navigation.climate_gigs'), icon: Briefcase },
    { href: "/projects", label: t('navigation.projects'), icon: Zap },
  ];

  const handleNavigation = (href: string) => {
    navigate(href);
  };

  return (
    <div className="fixed bottom-6 right-6 flex flex-col gap-3 z-[9999]">
      {navItems.map((item) => {
        const IconComponent = item.icon;
        const isActive = location.pathname === item.href;
        
        return (
          <Button
            key={item.href}
            variant={isActive ? "eco" : "secondary"}
            size="icon"
            onClick={() => handleNavigation(item.href)}
            className="w-14 h-14 rounded-full shadow-xl hover:scale-110 transition-all duration-300 bg-white border border-border animate-fade-in"
            title={item.label}
          >
            <IconComponent className="w-6 h-6" />
          </Button>
        );
      })}
    </div>
  );
};

export default Navigation;