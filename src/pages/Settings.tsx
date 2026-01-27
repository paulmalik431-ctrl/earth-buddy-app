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
  Monitor,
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
import { notificationService } from "@/services/notificationService";
import { BannerAdSlot } from "@/components/ads/BannerAdSlot";
import { BottomNav } from "@/components/BottomNav";
import { NotificationSettings } from "@/components/settings/NotificationSettings";
import { useAuthSession } from "@/hooks/useAuthSession";

const Settings = () => {
  const navigate = useNavigate();
  const { currentLanguage, changeLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { userId, isLoading: authLoading, isAuthenticated } = useAuthSession();
  const [userName, setUserName] = useState("");
  const [miningReminders, setMiningReminders] = useState(true);
  const [notificationsAvailable, setNotificationsAvailable] = useState(false);

  useEffect(() => {
    loadNotificationSettings();
  }, []);

  // Fast auth gate (no network): if not signed in, redirect.
  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      navigate("/auth");
    }
  }, [authLoading, isAuthenticated, navigate]);

  // Fetch display name in background once we have a userId.
  useEffect(() => {
    if (!userId) return;

    const run = async () => {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("full_name, first_name")
        .eq("id", userId)
        .maybeSingle();

      if (profileData) {
        setUserName(profileData.full_name || profileData.first_name || "User");
      }
    };

    // Defer so Settings UI can paint instantly.
    if ("requestIdleCallback" in window) {
      (window as any).requestIdleCallback(run, { timeout: 2000 });
    } else {
      setTimeout(run, 250);
    }
  }, [userId]);

  const loadNotificationSettings = async () => {
    const isAvailable = await notificationService.isAvailable();
    setNotificationsAvailable(isAvailable);
    
    // Load saved preference from localStorage
    const savedPreference = localStorage.getItem('mining_reminders');
    if (savedPreference !== null) {
      setMiningReminders(savedPreference === 'true');
    }
  };

  const handleMiningRemindersChange = async (enabled: boolean) => {
    setMiningReminders(enabled);
    localStorage.setItem('mining_reminders', String(enabled));
    
    if (enabled) {
      const hasPermission = await notificationService.requestPermissions();
      if (!hasPermission && notificationsAvailable) {
        toast.info("Please enable notifications in your device settings to receive mining reminders");
      }
    } else {
      await notificationService.cancelMiningNotifications();
    }
    
    toast.success(enabled ? "Mining reminders enabled" : "Mining reminders disabled");
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Failed to sign out");
      return;
    }
    toast.success("Signed out successfully");
    navigate("/auth");
  };

  const themeOptions = [
    { value: "dark", label: "Dark", icon: Moon },
    { value: "light", label: "Light", icon: Sun },
    { value: "system", label: "System", icon: Monitor },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-card border-b border-border px-4 py-4">
        <div className="max-w-md mx-auto">
          <h1 className="text-2xl font-bold text-center text-foreground">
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
      <div className="max-w-md mx-auto px-4 py-6 space-y-4">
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
                      className="flex flex-col items-center gap-2 h-auto py-3 touch-manipulation"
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

        {/* Notifications - New Comprehensive Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bell className="w-5 h-5 text-primary" strokeWidth={2} />
              Notifications
            </CardTitle>
          </CardHeader>
          <CardContent>
            <NotificationSettings />
          </CardContent>
        </Card>

        {/* Language */}
        <LanguageCard 
          currentLanguage={currentLanguage} 
          changeLanguage={changeLanguage} 
        />

        {/* Help & Legal - Clean section */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Help & Legal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              variant="ghost"
              className="w-full justify-between h-auto py-3 px-3 touch-manipulation"
              onClick={() => navigate('/support')}
            >
              <span className="flex items-center gap-3">
                <HelpCircle className="w-5 h-5 text-primary" />
                <span>Support & FAQ</span>
              </span>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Button>

            <Button
              variant="ghost"
              className="w-full justify-between h-auto py-3 px-3 touch-manipulation"
              onClick={() => navigate('/privacy-policy')}
            >
              <span className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-primary" />
                <span>Privacy Policy</span>
              </span>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Button>

            <Button
              variant="ghost"
              className="w-full justify-between h-auto py-3 px-3 touch-manipulation"
              onClick={() => navigate('/privacy-policy')}
            >
              <span className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-primary" />
                <span>Terms of Service</span>
              </span>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Button>
          </CardContent>
        </Card>

        {/* Logout */}
        <Card className="border-destructive/20">
          <CardContent className="pt-6">
            <Button
              variant="outline"
              className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30 touch-manipulation"
              onClick={handleLogout}
            >
              <LogOut className="w-5 h-5 mr-3" />
              Sign Out
            </Button>
          </CardContent>
        </Card>

        {/* App Info */}
        <Card className="bg-muted/10">
          <CardContent className="pt-6 text-center">
            <div className="text-sm text-muted-foreground space-y-1">
              <p>Earth Buddy v1.0</p>
              <p className="text-xs">© 2026 Earth Buddy. All rights reserved.</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Banner ad above bottom nav */}
      <BannerAdSlot className="fixed bottom-16 left-0 right-0 z-30" />
      
      <BottomNav />
    </div>
  );
};

// Language Card Component with search
const LanguageCard = ({ 
  currentLanguage, 
  changeLanguage 
}: { 
  currentLanguage: { code: string; name: string; nativeName: string };
  changeLanguage: (lang: { code: string; name: string; nativeName: string }) => void;
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);

  const filteredLanguages = languages.filter(
    (lang) =>
      lang.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lang.nativeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lang.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Globe className="w-5 h-5 text-primary" />
          Language
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Current Language Display */}
        <Button
          variant="outline"
          className="w-full justify-between touch-manipulation"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <span className="flex items-center gap-2">
            <span className="font-medium">{currentLanguage.name}</span>
            <span className="text-muted-foreground text-sm">({currentLanguage.nativeName})</span>
          </span>
          <Check className="w-4 h-4 text-primary" />
        </Button>

        {isExpanded && (
          <div className="space-y-3 animate-fade-in">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search languages..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* Language List */}
            <ScrollArea className="h-64 rounded-md border bg-background">
              <div className="p-2 space-y-1">
                {filteredLanguages.map((lang) => (
                  <Button
                    key={lang.code}
                    variant={currentLanguage.code === lang.code ? "secondary" : "ghost"}
                    size="sm"
                    className="w-full justify-between h-auto py-2 touch-manipulation"
                    onClick={() => {
                      changeLanguage(lang);
                      setIsExpanded(false);
                      setSearchTerm("");
                    }}
                  >
                    <span className="text-left">
                      <span className="font-medium">{lang.name}</span>
                      <span className="text-muted-foreground text-xs ml-2">
                        {lang.nativeName}
                      </span>
                    </span>
                    {currentLanguage.code === lang.code && (
                      <Check className="w-4 h-4 text-primary flex-shrink-0" />
                    )}
                  </Button>
                ))}
                {filteredLanguages.length === 0 && (
                  <p className="text-center text-muted-foreground text-sm py-4">
                    No languages found
                  </p>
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
