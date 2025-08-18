import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);

  const navItems = [
    { href: "#mining", label: "Mine" },
    { href: "#calculator", label: "Calculator" },
    { href: "#dashboard", label: "Dashboard" },
    { href: "#projects", label: "Projects" },
    { href: "#plans", label: "Plans" },
    { href: "#learn", label: "Learn" },
  ];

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
            <span className="text-xl font-bold text-foreground">Eco App</span>
          </div>

          {/* Desktop Navigation */}
          <div className="flex items-center space-x-8">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-muted-foreground hover:text-primary transition-colors duration-200"
              >
                {item.label}
              </a>
            ))}
          </div>

          {/* CTA Button */}
          <div>
            <Button
              variant="eco"
              size="sm"
              onClick={() =>
                document.getElementById('calculator')?.scrollIntoView({ behavior: 'smooth' })
              }
            >
              Get Started
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;