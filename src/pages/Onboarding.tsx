import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Check, Globe } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { clearAuthState } from "@/lib/authHelpers";
import { useLanguage, languages } from "@/contexts/LanguageContext";
import type { Language } from "@/lib/i18n/types";

type FeaturedLang = { code: string; flag: string };

const FEATURED_LANGUAGES: FeaturedLang[] = [
  { code: "en", flag: "🇬🇧" },
  { code: "es", flag: "🇪🇸" },
  { code: "fr", flag: "🇫🇷" },
  { code: "de", flag: "🇩🇪" },
  { code: "it", flag: "🇮🇹" },
  { code: "pt", flag: "🇵🇹" },
  { code: "sw", flag: "🇰🇪" },
  { code: "ar", flag: "🇸🇦" },
  { code: "hi", flag: "🇮🇳" },
  { code: "ja", flag: "🇯🇵" },
  { code: "ko", flag: "🇰🇷" },
  { code: "zh", flag: "🇨🇳" },
];

const Onboarding = () => {
  const navigate = useNavigate();
  const isRedirectingRef = useRef(false);
  const { currentLanguage, changeLanguage } = useLanguage();

  const [showLangPicker, setShowLangPicker] = useState(
    () => !localStorage.getItem("language_selected"),
  );
  const [pendingCode, setPendingCode] = useState<string | null>(null);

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
    (code: string) => {
      if (pendingCode) return;
      const lang = languages.find((l) => l.code === code);
      if (!lang) return;
      setPendingCode(code);
      changeLanguage(lang as Language);
      window.setTimeout(() => {
        localStorage.setItem("language_selected", "true");
        setShowLangPicker(false);
        setPendingCode(null);
      }, 400);
    },
    [changeLanguage, pendingCode],
  );

  if (showLangPicker) {
    return (
      <div
        className="min-h-screen flex flex-col items-center px-5 safe-top safe-bottom py-8 overflow-y-auto"
        style={{ background: "hsl(0 0% 0%)" }}
      >
        <div className="flex flex-col items-center mt-2 mb-6">
          <Globe className="w-10 h-10 text-primary mb-3" />
          <h1 className="text-2xl font-bold text-white mb-1">Choose Language</h1>
          <p className="text-white/50 text-sm text-center">
            You can change this later in Settings.
          </p>
        </div>

        <div className="w-full max-w-md grid grid-cols-2 gap-3">
          {FEATURED_LANGUAGES.map(({ code, flag }) => {
            const lang = languages.find((l) => l.code === code);
            if (!lang) return null;
            const isSelected =
              pendingCode === code ||
              (!pendingCode && currentLanguage.code === code);
            return (
              <button
                key={code}
                onClick={() => handleSelectLanguage(code)}
                className={`relative rounded-2xl p-4 flex flex-col items-center justify-center text-center min-h-[120px] touch-manipulation transition-all duration-200 active:scale-[0.96] border-2 ${
                  isSelected
                    ? "border-[#00cc44] bg-[#1a1a1a]"
                    : "border-transparent bg-[#1a1a1a] hover:border-white/10"
                }`}
                style={{ WebkitTapHighlightColor: "transparent" }}
              >
                {isSelected && (
                  <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#00cc44] flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 text-black" strokeWidth={3} />
                  </span>
                )}
                <span className="text-[32px] leading-none mb-2" aria-hidden>
                  {flag}
                </span>
                <span className="text-white font-bold text-sm leading-tight">
                  {lang.name}
                </span>
                <span className="text-white/50 text-xs mt-0.5 leading-tight">
                  {lang.nativeName}
                </span>
              </button>
            );
          })}
        </div>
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
