import { useState, useEffect } from "react";
import { BottomNav } from "@/components/BottomNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Globe,
  HelpCircle,
  FileText,
  Mail,
  Moon,
  Sun,
  Monitor,
} from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

const Settings = () => {
  const navigate = useNavigate();
  const { currentLanguage, changeLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const [userName, setUserName] = useState("");

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/auth");
      return;
    }

    const { data: profileData } = await supabase
      .from("profiles")
      .select("full_name, first_name")
      .eq("id", user.id)
      .maybeSingle();

    if (profileData) {
      setUserName(profileData.full_name || profileData.first_name || "User");
    }
  };

  const themeOptions = [
    { value: "dark", label: "Dark", icon: Moon },
    { value: "light", label: "Light", icon: Sun },
    { value: "system", label: "System", icon: Monitor },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#012E1A] to-[#001109] pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-card/95 backdrop-blur-sm border-b border-border px-4 py-4">
        <div className="max-w-md mx-auto">
          <h1 className="text-2xl font-bold text-center bg-gradient-to-r from-primary to-primary-bright bg-clip-text text-transparent">
            Settings
          </h1>
          {userName && (
            <p className="text-sm text-muted-foreground text-center mt-1">
              {userName}
            </p>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-md mx-auto px-4 py-6 space-y-6">
        {/* Appearance */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Appearance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="theme">Theme Mode</Label>
              <div className="grid grid-cols-3 gap-2">
                {themeOptions.map((option) => {
                  const Icon = option.icon;
                  return (
                    <Button
                      key={option.value}
                      variant={theme === option.value ? "default" : "outline"}
                      size="sm"
                      onClick={() => setTheme(option.value as any)}
                      className="flex flex-col items-center gap-2 h-auto py-3"
                    >
                      <Icon className="w-5 h-5" />
                      <span className="text-xs">{option.label}</span>
                    </Button>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">
                Default: Dark mode for optimal battery life and visibility
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Language */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Globe className="w-5 h-5 text-primary" />
              Language
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={currentLanguage.code} onValueChange={(code) => {
              const lang = [
                { code: "en", name: "English", nativeName: "English" },
                { code: "fr", name: "French", nativeName: "Français" },
                { code: "es", name: "Spanish", nativeName: "Español" },
                { code: "de", name: "German", nativeName: "Deutsch" },
              ].find((l) => l.code === code);
              if (lang) changeLanguage(lang);
            }}>
              <SelectTrigger>
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="fr">Français</SelectItem>
                <SelectItem value="es">Español</SelectItem>
                <SelectItem value="de">Deutsch</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Help & Resources */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Help & Resources</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => window.open("https://docs.ecoapp.example/faq", "_blank")}
            >
              <HelpCircle className="w-5 h-5 mr-3 text-primary" />
              FAQ
            </Button>

            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() =>
                window.open("https://docs.ecoapp.example/whitepaper", "_blank")
              }
            >
              <FileText className="w-5 h-5 mr-3 text-primary" />
              White Paper
            </Button>

            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => navigate("/chat")}
            >
              <Mail className="w-5 h-5 mr-3 text-primary" />
              Support Team
            </Button>
          </CardContent>
        </Card>

        {/* App Info */}
        <Card className="bg-muted/10">
          <CardContent className="pt-6 text-center">
            <div className="text-sm text-muted-foreground space-y-1">
              <p>Eco App v1.0.0</p>
              <p className="text-xs">Mining for a greener future 🌱</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <BottomNav />
    </div>
  );
};

export default Settings;
