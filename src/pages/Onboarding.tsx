import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Check, Globe } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { clearAuthState } from "@/lib/authHelpers";
import { useLanguage, languages } from "@/contexts/LanguageContext";

const VALUE_PROPS = [
  {
    icon: '⛏️',
    title: 'Mine ECOIN daily — free',
    desc: 'Tap once. Two 12-hour sessions earn you ECOIN automatically while you live your life.'
  },
  {
    icon: '📈',
    title: 'ECOIN is appreciating',
    desc: 'Early miners get ECOIN at the lowest rate. As adoption grows, so does its value.'
  },
  {
    icon: '👥',
    title: 'Your network multiplies earnings',
    desc: 'Every person you invite mines alongside you. Their activity boosts your earnings.'
  },
  {
    icon: '🌍',
    title: 'Real utility coming Q3 2026',
    desc: 'Fuel discounts, airtime, data bundles — spend your ECOIN at partner merchants.'
  },
];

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
    <div className="min-h-screen flex flex-col px-6 safe-top safe-bottom py-8" style={{ background: 'hsl(0 0% 0%)' }}>
      <div className="flex flex-col items-center mt-4">
        <img src="/logo.png" alt="Eco App logo" className="mx-auto h-20 w-20" width={80} height={80} loading="eager" decoding="sync" fetchPriority="high" />
        <h1 className="mt-4 text-2xl font-bold text-white tracking-tight">Eco App</h1>
        <p className="mt-1 text-white/60 text-sm">Mine rewards for climate action</p>
      </div>

      <div className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full py-6 space-y-3">
        {VALUE_PROPS.map((item) => (
          <div key={item.title} className="flex gap-3 rounded-2xl bg-white/5 border border-white/10 p-4">
            <span className="text-2xl shrink-0" aria-hidden>{item.icon}</span>
            <div className="min-w-0">
              <p className="text-white font-semibold text-sm leading-tight">
                {item.title}
              </p>
              <p className="text-white/60 text-xs mt-1 leading-relaxed">
                {item.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="w-full max-w-md mx-auto safe-bottom">
        <Button
          onClick={() => navigate("/auth", { state: { mode: "signup" } })}
          className="block w-full rounded-full h-14 text-base font-bold touch-manipulation active:scale-[0.97] transition-transform bg-primary text-primary-foreground"
        >
          Start Mining — It's Free
        </Button>
        <p className="mt-3 text-center text-white/50 text-sm">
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
