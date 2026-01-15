import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import {
  Globe,
  HelpCircle,
  FileText,
  Mail,
  Moon,
  Sun,
  Monitor,
  Search,
  Check,
  LogOut,
  Bell,
  Bug,
} from "lucide-react";
import { toast } from "sonner";
import { useLanguage, languages } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { notificationService } from "@/services/notificationService";
import { PushDiagnosticsCard } from "@/components/PushDiagnosticsCard";
import { admobService } from "@/services/admobService";

const Settings = () => {
  const navigate = useNavigate();
  const { currentLanguage, changeLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const [userName, setUserName] = useState("");
  const [miningReminders, setMiningReminders] = useState(true);
  const [notificationsAvailable, setNotificationsAvailable] = useState(false);

  useEffect(() => {
    checkAuth();
    loadNotificationSettings();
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
    <>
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

        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bell className="w-5 h-5 text-primary" />
              Notifications
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="mining-reminders">Mining reminders</Label>
                <p className="text-xs text-muted-foreground">
                  Get notified when your mining session ends
                </p>
              </div>
              <Switch
                id="mining-reminders"
                checked={miningReminders}
                onCheckedChange={handleMiningRemindersChange}
              />
            </div>
          </CardContent>
        </Card>

        <PushDiagnosticsCard />

        {/* Language */}
        <LanguageCard 
          currentLanguage={currentLanguage} 
          changeLanguage={changeLanguage} 
        />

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

        {/* Logout */}
        <Card className="border-destructive/20">
          <CardContent className="pt-6">
            <Button
              variant="outline"
              className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30"
              onClick={handleLogout}
            >
              <LogOut className="w-5 h-5 mr-3" />
              Sign Out
            </Button>
          </CardContent>
        </Card>

        {/* Debug AdMob */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bug className="w-5 h-5 text-primary" />
              AdMob Debug
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              variant="outline"
              className="w-full"
              onClick={async () => {
                const status = await admobService.debugBridgeStatus();
                console.log('AdMob Debug Status:', status);

                toast.info(
                  `Bridge obj: ${(status as any).bridgeAvailable ? '✓' : '✗'} | ` +
                  `Protocol: ${(status as any).protocolScheme ? '✓' : '✗'}\n` +
                  `median.admob: ${(status as any).medianAdmob ? '✓' : '✗'} | ` +
                  `gonative.admob: ${(status as any).gonativeAdmob ? '✓' : '✗'}\n` +
                  `UA median: ${(status as any).userAgentHasMedian ? '✓' : '✗'} | ` +
                  `UA gonative: ${(status as any).userAgentHasGonative ? '✓' : '✗'}`
                );
              }}
            >
              Check AdMob Bridge Status
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={async () => {
                try {
                  await admobService.showInterstitialAd();
                  toast.success('Ad triggered successfully');
                } catch (e) {
                  toast.error('Ad failed: ' + String(e));
                }
              }}
            >
              Test Interstitial Ad
            </Button>
            <p className="text-xs text-muted-foreground">
              Use this to verify AdMob is properly configured
            </p>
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
    </>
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
          className="w-full justify-between"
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
                    className="w-full justify-between h-auto py-2"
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
