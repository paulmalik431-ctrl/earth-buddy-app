import { useNavigate, useLocation } from "react-router-dom";
import { Home, Users, Settings, Gift, Sparkles } from "lucide-react";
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
    { href: "/wallet", labelKey: "nav.wallet", icon: Gift, fallback: "Rewards" },
    { href: "/dividend", labelKey: "nav.dividend", icon: Sparkles, fallback: "Impact" },
    { href: "/team", labelKey: "nav.team", icon: Users },
    { href: "/settings", labelKey: "nav.settings", icon: Settings },
  ];

  const isActive = (href: string) => location.pathname === href;

  return (
    <nav
      className="fixed left-0 right-0 z-50 bg-background/90 backdrop-blur-xl border-t border-border/50"
      style={{
        bottom: isMedian ? '50px' : '0px',
        height: 'var(--bottom-nav-height)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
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
                  'relative flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl',
                  'transition-all duration-200 touch-manipulation',
                  'active:scale-95',
                  active ? 'text-primary' : 'text-muted-foreground'
                )}
              >
                <div className={cn(
                  'flex items-center justify-center transition-all duration-200',
                  active
                    ? 'w-9 h-9 rounded-2xl bg-primary/15'
                    : 'w-9 h-9'
                )}>
                  <IconComponent className="w-[22px] h-[22px]" strokeWidth={active ? 2.2 : 1.8} />
                </div>
                <span className={cn(
                  'text-[10px] font-medium leading-none',
                  active ? 'text-primary' : 'text-muted-foreground'
                )}>
                  {(() => {
                    const label = t(item.labelKey);
                    return label === item.labelKey && (item as any).fallback ? (item as any).fallback : label;
                  })()}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};