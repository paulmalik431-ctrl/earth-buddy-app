import { useNavigate, useLocation } from "react-router-dom";
import { Home, Wallet, Users, Compass, Settings } from "lucide-react";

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
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-xl border-t border-border shadow-lg safe-bottom">
      <div className="max-w-md mx-auto px-2 py-2">
        <div className="flex items-center justify-around">
          {navItems.map((item) => {
            const IconComponent = item.icon;
            const active = isActive(item.href);
            
            return (
              <button
                key={item.href}
                onClick={() => navigate(item.href)}
                className={`relative flex flex-col items-center gap-0.5 px-4 py-2 rounded-lg transition-all duration-200 active:scale-95 ${
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <IconComponent className="w-5 h-5" />
                <span className="text-2xs font-medium">{item.label}</span>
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
