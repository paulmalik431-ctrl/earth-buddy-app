import { Leaf, Mail, Phone, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const Footer = () => {
  const footerSections = [
    {
      title: "Product",
      links: [
        { label: "Carbon Calculator", href: "#calculator" },
        { label: "Dashboard", href: "#dashboard" },
        { label: "Climate Projects", href: "#projects" },
        { label: "Subscription Plans", href: "#plans" },
        { label: "Mobile App", href: "#" }
      ]
    },
    {
      title: "Learn",
      links: [
        { label: "Climate Science", href: "#" },
        { label: "Carbon Offsetting", href: "#" },
        { label: "Sustainability Tips", href: "#" },
        { label: "Impact Stories", href: "#" },
        { label: "Research & Reports", href: "#" }
      ]
    },
    {
      title: "Company",
      links: [
        { label: "About Us", href: "#" },
        { label: "Our Mission", href: "#" },
        { label: "Team", href: "#" },
        { label: "Careers", href: "#" },
        { label: "Press", href: "#" }
      ]
    },
    {
      title: "Support",
      links: [
        { label: "Help Center", href: "#" },
        { label: "Contact Us", href: "#" },
        { label: "Privacy Policy", href: "#" },
        { label: "Terms of Service", href: "#" },
        { label: "Security", href: "#" }
      ]
    }
  ];

  return (
    <footer className="bg-secondary text-secondary-foreground">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Footer Content */}
        <div className="py-16">
          <div className="grid grid-cols-1 lg:grid-cols-6 gap-8">
            {/* Brand Section */}
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary-bright rounded-lg flex items-center justify-center">
                  <Leaf className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold">Eco App</span>
              </div>
              
              <p className="text-secondary-foreground/80 leading-relaxed max-w-md">
                Join the fight against climate change with one powerful app. 
                Offset your carbon footprint, reduce emissions, and multiply your impact.
              </p>

              <div className="space-y-3">
                <div className="flex items-center space-x-3 text-sm text-secondary-foreground/80">
                  <Mail className="w-4 h-4" />
                  <span>hello@eco-app.com</span>
                </div>
                <div className="flex items-center space-x-3 text-sm text-secondary-foreground/80">
                  <Phone className="w-4 h-4" />
                  <span>+1 (555) 123-4567</span>
                </div>
                <div className="flex items-center space-x-3 text-sm text-secondary-foreground/80">
                  <MapPin className="w-4 h-4" />
                  <span>San Francisco, CA</span>
                </div>
              </div>
            </div>

            {/* Footer Links */}
            {footerSections.map((section, index) => (
              <div key={index} className="space-y-4">
                <h3 className="font-semibold text-secondary-foreground">{section.title}</h3>
                <ul className="space-y-3">
                  {section.links.map((link, linkIndex) => (
                    <li key={linkIndex}>
                      <a 
                        href={link.href}
                        className="text-sm text-secondary-foreground/80 hover:text-primary transition-colors duration-200"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Newsletter Section */}
        <div className="border-t border-secondary-foreground/10 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
            <div>
              <h3 className="font-semibold text-secondary-foreground mb-2">
                Stay updated on climate action
              </h3>
              <p className="text-sm text-secondary-foreground/80">
                Get weekly tips, project updates, and impact stories delivered to your inbox.
              </p>
            </div>
            
            <div className="flex space-x-3 w-full md:w-auto">
              <input 
                type="email" 
                placeholder="Enter your email"
                className="flex-1 md:w-64 px-4 py-2 rounded-md bg-background border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <Button variant="eco">
                Subscribe
              </Button>
            </div>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="border-t border-secondary-foreground/10 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
            <div className="text-sm text-secondary-foreground/80">
              © 2024 Eco App. All rights reserved.
            </div>
            
            <div className="flex items-center space-x-6">
              <span className="text-sm text-secondary-foreground/80">Made with 🌱 for the planet</span>
              <div className="flex items-center space-x-4">
                <Badge className="bg-primary/10 text-primary border border-primary/20">
                  Carbon Neutral
                </Badge>
                <Badge className="bg-accent/10 text-accent-foreground border border-accent/20">
                  B-Corp Certified
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;