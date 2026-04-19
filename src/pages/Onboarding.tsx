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
    icon: "⛏️",
    title: "Mine free every day",
    desc: "Tap once. Two 12-hour sessions earn ECOIN automatically — no effort needed.",
  },
  {
    icon: "🔥",
    title: "365-day streak = redemption",
    desc: "Mine every day for a year and unlock ECOIN redemption. Miss a day? Recover with an ad.",
  },
  {
    icon: "👥",
    title: "Passive earnings from your team",
    desc: "Invite friends and earn ECOIN from their mining forever — no limit on team size.",
  },
  {
    icon: "⚡",
    title: "Double your rate anytime",
    desc: "Watch an ad for +10% boost. Go premium for permanent 2x speed and no ads.",
  },
];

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
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[480px] h-[480px] rounded-full blur-3xl opacity-30"
        style={{ background: "radial-gradient(circle, hsl(var(--primary)) 0%, transparent 60%)" }}
      />

      {/* Content */}
      <div className="relative flex flex-col items-center mt-2 z-10">
        <img
          src="/logo.png"
          alt="Eco App logo"
          className="h-16 w-16"
          width={64}
          height={64}
          loading="eager"
          decoding="sync"
          fetchPriority="high"
        />
        <h1 className="mt-3 text-2xl font-bold text-white tracking-tight">
          Eco App
        </h1>
        <p className="mt-1 text-white/60 text-sm text-center max-w-[280px]">
          Mine ECOIN free. Build a 365-day streak. Unlock real rewards.
        </p>
      </div>

      {/* Value props */}
      <div className="relative flex-1 flex flex-col justify-center max-w-md mx-auto w-full py-6 space-y-3 z-10">
        {VALUE_PROPS.map((item) => (
          <div
            key={item.title}
            className="flex gap-3 rounded-2xl bg-white/5 border border-white/10 p-4 backdrop-blur-sm"
          >
            <span className="text-2xl shrink-0" aria-hidden>
              {item.icon}
            </span>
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
