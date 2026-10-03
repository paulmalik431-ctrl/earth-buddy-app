import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Globe,
  HelpCircle,
  FileText,
  Moon,
  Sun,
  Search,
  Check,
  LogOut,
  Bell,
  Shield,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { useLanguage, languages } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { NotificationSettings } from "@/components/settings/NotificationSettings";
import { DeleteAccountSection } from "@/components/settings/DeleteAccountSection";
import { DataExportSection } from "@/components/settings/DataExportSection";
import { useAuthSession } from "@/hooks/useAuthSession";

const Settings = () => {
  const navigate = useNavigate();
  const { currentLanguage, changeLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { userId, isLoading: authLoading, isAuthenticated } = useAuthSession();
  const [userName, setUserName] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) navigate("/auth");
  }, [authLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!userId) return;
    const run = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, first_name")
        .eq("id", userId)
        .maybeSingle();
      if (data) setUserName(data.full_name || data.first_name || "User");
    };
    if ("requestIdleCallback" in window) {
      (window as any).requestIdleCallback(run, { timeout: 2000 });
    } else {
      setTimeout(run, 250);
    }
  }, [userId]);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) { toast.error("Failed to sign out"); return; }
    toast.success("Signed out successfully");
    navigate("/auth");
  };

  const themeOptions = [
    { value: "dark", label: "Dark", icon: Moon },
    { value: "light", label: "Light", icon: Sun },
  ];

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden bg-background pb-[var(--page-bottom-space)]">
      <div className="sticky top-0 z-40 bg-card border-b border-border px-4 py-4">
        <div className="max-w-md mx-auto">
          <h1 className="text-2xl font-bold text-center text-foreground">Settings</h1>
          {userName && <p className="text-sm text-muted-foreground text-center mt-1">{userName}</p>}
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 py-6 space-y-4">
        {/* Appearance */}
        <Card>
          <CardHeader><CardTitle className="text-lg">Appearance</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Theme Mode</Label>
              <div className="grid grid-cols-2 gap-2">
                {themeOptions.map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <Button key={opt.value} variant={theme === opt.value ? "default" : "outline"} size="sm"
                      onClick={() => setTheme(opt.value as any)}
                      className="flex flex-col items-center gap-2 h-auto py-3 touch-manipulation">
                      <Icon className="w-5 h-5" /><span className="text-xs">{opt.label}</span>
                    </Button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bell className="w-5 h-5 text-primary" /> Notifications
            </CardTitle>
          </CardHeader>
          <CardContent><NotificationSettings /></CardContent>
        </Card>

        {/* Language */}
        <LanguageCard currentLanguage={currentLanguage} changeLanguage={changeLanguage} />

        {/* About ECOIN */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <span aria-hidden>⛏️</span> About ECOIN
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground leading-relaxed">
              ECOIN is your earning reward. Earn it free daily just by tapping Start Earning.
            </p>
            <div className="space-y-2.5">
              {[
                { icon: "⛏️", text: "Earn 1 ECOIN/day free (2 with Boost)" },
                { icon: "🔥", text: "365-day streak unlocks redemption" },
                { icon: "👥", text: "Earn passively from your referral team" },
                { icon: "⚡", text: "Watch ads for +10% boost, any time" },
              ].map((item) => (
                <div key={item.text} className="flex items-start gap-2.5 text-sm">
                  <span className="shrink-0" aria-hidden>{item.icon}</span>
                  <span className="text-foreground">{item.text}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Help & Legal */}
        <Card>
          <CardHeader><CardTitle className="text-lg">Help & Legal</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <Button variant="ghost" className="w-full justify-between h-auto py-3 px-3 touch-manipulation active:scale-[0.97]"
              onClick={() => navigate('/submit')}>
              <span className="flex items-center gap-3"><FileText className="w-5 h-5 text-primary" /><span>Submit a record</span></span>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Button>
            <Button variant="ghost" className="w-full justify-between h-auto py-3 px-3 touch-manipulation"
              onClick={() => navigate('/privacy-policy')}>
              <span className="flex items-center gap-3"><HelpCircle className="w-5 h-5 text-primary" /><span>Support & FAQ</span></span>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Button>
            <Button variant="ghost" className="w-full justify-between h-auto py-3 px-3 touch-manipulation"
              onClick={() => navigate('/privacy-policy')}>
              <span className="flex items-center gap-3"><Shield className="w-5 h-5 text-primary" /><span>Privacy Policy</span></span>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Button>
            <Button variant="ghost" className="w-full justify-between h-auto py-3 px-3 touch-manipulation"
              onClick={() => navigate('/privacy-policy')}>
              <span className="flex items-center gap-3"><FileText className="w-5 h-5 text-primary" /><span>Terms of Service</span></span>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Button>
          </CardContent>
        </Card>

        {/* Account & Data */}
        <Card className="border-destructive/20">
          <CardHeader>
            <CardTitle className="text-lg">Account & Data</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button variant="outline"
              className="w-full justify-start touch-manipulation"
              onClick={handleLogout}>
              <LogOut className="w-5 h-5 mr-3 text-primary" /> Sign Out
            </Button>
            <DataExportSection />
            <DeleteAccountSection />
          </CardContent>
        </Card>

        {/* App Info */}
        <Card className="bg-muted/10">
          <CardContent className="pt-6 text-center">
            <div className="text-sm text-muted-foreground space-y-1">
              <p>Eco App v1.0.0</p>
              <p className="text-xs">© 2026 Eco App. All rights reserved.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// Language Card Component
const LanguageCard = ({ currentLanguage, changeLanguage }: {
  currentLanguage: { code: string; name: string; nativeName: string };
  changeLanguage: (lang: { code: string; name: string; nativeName: string }) => void;
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);

  const filteredLanguages = languages.filter((lang) =>
    lang.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    lang.nativeName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg"><Globe className="w-5 h-5 text-primary" /> Language</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button variant="outline" className="w-full justify-between touch-manipulation"
          onClick={() => setIsExpanded(!isExpanded)}>
          <span className="flex items-center gap-2">
            <span className="font-medium">{currentLanguage.name}</span>
            <span className="text-muted-foreground text-sm">({currentLanguage.nativeName})</span>
          </span>
          <Check className="w-4 h-4 text-primary" />
        </Button>
        {isExpanded && (
          <div className="space-y-3 animate-fade-in">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search languages..." value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)} className="pl-9" />
            </div>
            <ScrollArea className="h-64 rounded-md border bg-background">
              <div className="p-2 space-y-1">
                {filteredLanguages.map((lang) => (
                  <Button key={lang.code}
                    variant={currentLanguage.code === lang.code ? "secondary" : "ghost"}
                    size="sm" className="w-full justify-between h-auto py-2 touch-manipulation"
                    onClick={() => { changeLanguage(lang); setIsExpanded(false); setSearchTerm(""); }}>
                    <span className="text-left">
                      <span className="font-medium">{lang.name}</span>
                      <span className="text-muted-foreground text-xs ml-2">{lang.nativeName}</span>
                    </span>
                    {currentLanguage.code === lang.code && <Check className="w-4 h-4 text-primary flex-shrink-0" />}
                  </Button>
                ))}
                {filteredLanguages.length === 0 && (
                  <p className="text-center text-muted-foreground text-sm py-4">No languages found</p>
                )}
              </div>
            </ScrollArea>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default Settings;
