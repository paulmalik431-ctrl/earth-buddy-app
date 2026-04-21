import { useNavigate, useLocation } from "react-router-dom";
import { Home, Users, Settings, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";

const isMedianApp = () => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent.toLowerCase();
  return ua.includes('median') || ua.includes('gonative');
};

export const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const isMedian = isMedianApp();

  const navItems = [
    { href: "/home", labelKey: "nav.home", icon: Home },
    { href: "/wallet", labelKey: "nav.wallet", icon: Wallet },
    { href: "/team", labelKey: "nav.team", icon: Users },
    { href: "/settings", labelKey: "nav.settings", icon: Settings },
  ];

  const isActive = (href: string) => location.pathname === href;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-xl border-t border-border/50 safe-bottom"
      style={isMedian ? { paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 50px)' } : undefined}
    >
      <div className="max-w-md mx-auto">
        <div className="flex items-center justify-around py-1.5">
          {navItems.map((item) => {
            const IconComponent = item.icon;
            const active = isActive(item.href);

            return (
              <button
                key={item.href}
                onClick={() => navigate(item.href)}
                className={cn(
                  'relative flex flex-col items-center gap-0.5 px-4 py-2 rounded-xl',
                  'transition-all duration-200 touch-manipulation',
                  'active:scale-95',
                  active ? 'text-primary' : 'text-muted-foreground'
                )}
              >
                <div className={cn(
                  'relative flex items-center justify-center w-7 h-7',
                  active && 'icon-glow'
                )}>
                  <IconComponent className="w-[22px] h-[22px]" strokeWidth={active ? 2.2 : 1.8} />
                </div>
                <span className={cn(
                  'text-[10px] font-medium leading-none',
                  active ? 'text-primary' : 'text-muted-foreground'
                )}>
                  {t(item.labelKey)}
                </span>
                {active && (
                  <div className="absolute -top-0.5 w-6 h-0.5 bg-primary rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};