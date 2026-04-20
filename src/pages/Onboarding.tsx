import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Check, Globe } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { clearAuthState } from "@/lib/authHelpers";
import { useLanguage, languages } from "@/contexts/LanguageContext";

const Onboarding = () => {
  const navigate = useNavigate();
  const isRedirectingRef = useRef(false);
  const { currentLanguage, changeLanguage } = useLanguage();

  const [showLangPicker, setShowLangPicker] = useState(
    () => !localStorage.getItem("language_selected"),
  );

  useEffect(() => {
    document.title = "Eco App – Mine ECOIN Daily";
  }, []);

  useEffect(() => {
    const check = async () => {
      if (isRedirectingRef.current) return;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && !isRedirectingRef.current) {
          isRedirectingRef.current = true;
          navigate("/home", { replace: true });
        }
      } catch {
        await clearAuthState().catch(() => {});
      }
    };
    check();
  }, [navigate]);

  const handleSelectLanguage = useCallback(
    (lang: typeof languages[0]) => {
      changeLanguage(lang);
      localStorage.setItem("language_selected", "true");
      setShowLangPicker(false);
    },
    [changeLanguage],
  );

  if (showLangPicker) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center px-6 safe-top safe-bottom"
        style={{ background: "hsl(0 0% 0%)" }}
      >
        <Globe className="w-10 h-10 text-primary mb-4" />
        <h1 className="text-2xl font-bold text-white mb-1">Choose Language</h1>
        <p className="text-white/50 text-sm mb-6">
          Select your preferred language
        </p>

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
                {currentLanguage.code === lang.code && (
                  <Check className="w-4 h-4 text-primary" />
                )}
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
    <div
      className="relative min-h-screen flex flex-col px-6 safe-top safe-bottom py-8 overflow-hidden"
      style={{ background: "hsl(0 0% 0%)" }}
    >
      {/* Ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] rounded-full blur-3xl opacity-30"
        style={{ background: "radial-gradient(circle, hsl(var(--primary)) 0%, transparent 60%)" }}
      />

      {/* Centered content */}
      <div className="relative flex-1 flex flex-col items-center justify-center z-10">
        <img
          src="/logo.png"
          alt="Eco App logo"
          className="h-20 w-20"
          width={80}
          height={80}
          loading="eager"
          decoding="sync"
          fetchPriority="high"
        />
        <h1 className="mt-4 text-3xl font-bold text-white tracking-tight">
          Eco App
        </h1>
        <p className="mt-2 text-white/60 text-sm text-center max-w-[280px]">
          Mine ECOIN free. Build a 365-day streak. Unlock real rewards.
        </p>
      </div>

      {/* CTAs */}
      <div className="relative w-full max-w-md mx-auto safe-bottom z-10 space-y-2">
        <Button
          onClick={() => navigate("/auth", { state: { mode: "signup" } })}
          className="w-full rounded-full h-14 text-base font-bold touch-manipulation active:scale-[0.97] transition-transform bg-primary text-primary-foreground"
        >
          Start Mining Free
        </Button>
        <Button
          onClick={() => navigate("/auth")}
          variant="ghost"
          className="w-full h-12 text-white/60 hover:text-white hover:bg-white/5 touch-manipulation font-medium"
        >
          I already have an account
        </Button>
      </div>
    </div>
  );
};

export default Onboarding;
