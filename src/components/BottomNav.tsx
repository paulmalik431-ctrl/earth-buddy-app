import { useNavigate, useLocation } from "react-router-dom";
import { Home, Wallet, Users, Compass, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

export const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { href: "/home", label: "Home", icon: Home },
    { href: "/wallet", label: "Wallet", icon: Wallet },
    { href: "/team", label: "Team", icon: Users },
    { href: "/climate-gigs", label: "Hub", icon: Compass },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  const isActive = (href: string) => location.pathname === href;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border safe-bottom">
      <div className="max-w-md mx-auto px-1">
        <div className="flex items-center justify-around py-2">
          {navItems.map((item) => {
            const IconComponent = item.icon;
            const active = isActive(item.href);
            
            return (
              <button
                key={item.href}
                onClick={() => navigate(item.href)}
                className={cn(
                  'relative flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-colors duration-150 touch-manipulation',
                  active
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground active:text-foreground'
                )}
              >
                {/* Rounded outline icons - 24px size, 2px stroke */}
                <IconComponent 
                  className={cn(
                    "w-6 h-6 transition-all",
                    active ? "text-primary icon-glow" : "text-muted-foreground"
                  )} 
                  strokeWidth={2}
                />
                <span className={cn(
                  "text-[10px] font-medium",
                  active ? "text-primary" : "text-muted-foreground"
                )}>
                  {item.label}
                </span>
                {active && (
                  <div className="absolute -bottom-1 w-8 h-0.5 bg-primary rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
