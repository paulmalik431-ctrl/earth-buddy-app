import { useNavigate, useLocation } from "react-router-dom";
import { Home, Wallet, Users, MessageCircle, Settings } from "lucide-react";
import { Button } from "./ui/button";

export const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { href: "/home", label: "Dashboard", icon: Home },
    { href: "/wallet", label: "Wallet", icon: Wallet },
    { href: "/team", label: "Team", icon: Users },
    { href: "/chat", label: "Chat", icon: MessageCircle },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  const isActive = (href: string) => location.pathname === href;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-sm border-t border-border shadow-lg">
      <div className="max-w-md mx-auto px-2 py-2">
        <div className="flex items-center justify-around gap-1">
          {navItems.map((item) => {
            const IconComponent = item.icon;
            const active = isActive(item.href);
            
            return (
              <Button
                key={item.href}
                variant="ghost"
                size="sm"
                onClick={() => navigate(item.href)}
                className={`flex flex-col items-center gap-1 px-3 py-2 h-auto min-w-0 transition-all duration-200 ${
                  active
                    ? "text-primary bg-primary/10"
                    : "text-muted-foreground hover:text-primary hover:bg-primary/5"
                }`}
              >
                <IconComponent className={`w-5 h-5 ${active ? "animate-pulse" : ""}`} />
                <span className="text-[10px] font-medium leading-tight">{item.label}</span>
              </Button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
