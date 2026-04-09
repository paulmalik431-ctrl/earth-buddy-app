import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Check, Globe } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { clearAuthState } from "@/lib/authHelpers";
import { useLanguage, languages } from "@/contexts/LanguageContext";
import ecoEarthLogo from "@/assets/eco-earth-logo.png";

const Onboarding = () => {
  const navigate = useNavigate();
  const isRedirectingRef = useRef(false);
  const { currentLanguage, changeLanguage } = useLanguage();

  // Show language picker on first visit
  const [showLangPicker, setShowLangPicker] = useState(() => {
    return !localStorage.getItem("language_selected");
  });

  useEffect(() => {
    document.title = "Eco App – Mine rewards for climate action";
  }, []);

  useEffect(() => {
    const checkSession = async () => {
      if (isRedirectingRef.current) return;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && !isRedirectingRef.current) {
          isRedirectingRef.current = true;
          navigate("/home", { replace: true });
        }
      } catch (e) {
        await clearAuthState().catch(() => {});
      }
    };
    checkSession();
  }, [navigate]);

  const handleSelectLanguage = useCallback((lang: typeof languages[0]) => {
    changeLanguage(lang);
    localStorage.setItem("language_selected", "true");
    setShowLangPicker(false);
  }, [changeLanguage]);

  // Language selection screen
  if (showLangPicker) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 safe-top safe-bottom" style={{ background: 'hsl(0 0% 0%)' }}>
        <Globe className="w-10 h-10 text-primary mb-4" />
        <h1 className="text-2xl font-bold text-white mb-1">Choose Language</h1>
        <p className="text-white/50 text-sm mb-6">Select your preferred language</p>

        <ScrollArea className="h-80 w-full max-w-sm rounded-xl border border-white/10 bg-white/5">
          <div className="p-3 space-y-1">
            {languages.map((lang) => (
              <Button
                key={lang.code}
                variant={currentLanguage.code === lang.code ? "secondary" : "ghost"}
                className="w-full justify-between h-auto py-3 text-white hover:bg-white/10 touch-manipulation"
                onClick={() => handleSelectLanguage(lang)}
              >
                <span className="text-left">
                  <span className="font-medium">{lang.name}</span>
                  <span className="text-white/50 text-xs ml-2">{lang.nativeName}</span>
                </span>
                {currentLanguage.code === lang.code && <Check className="w-4 h-4 text-primary" />}
              </Button>
            ))}
          </div>
        </ScrollArea>

        <Button
          onClick={() => {
            localStorage.setItem("language_selected", "true");
            setShowLangPicker(false);
          }}
          className="mt-6 w-full max-w-sm rounded-full h-12 text-base font-bold bg-primary text-primary-foreground touch-manipulation"
        >
          Continue
        </Button>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 safe-top safe-bottom" style={{ background: 'hsl(0 0% 0%)' }}>
      <div className="flex flex-col items-center -mt-16">
        <img src={ecoEarthLogo} alt="Eco App logo" className="mx-auto h-28 w-28" width={112} height={112} loading="eager" decoding="sync" />
        <h1 className="mt-5 text-3xl font-bold text-white tracking-tight">Eco App</h1>
        <p className="mt-2 text-white/60 text-sm max-w-[260px]">Mine rewards for climate action</p>
      </div>

      <div className="absolute bottom-12 w-full px-6 safe-bottom">
        <Button
          onClick={() => navigate("/auth", { state: { mode: "signup" } })}
          className="mx-auto block w-full max-w-md rounded-full h-14 text-base font-bold touch-manipulation active:scale-[0.97] transition-transform bg-primary text-primary-foreground"
        >
          Create Account
        </Button>
        <p className="mt-4 text-white/50 text-sm">
          Already have an account?
          <Button onClick={() => navigate("/auth")} variant="ghost" size="sm"
            className="ml-1.5 h-auto p-1.5 text-white font-semibold underline hover:bg-white/10 hover:no-underline touch-manipulation">
            Log In
          </Button>
        </p>
      </div>
    </div>
  );
};

export default Onboarding;
