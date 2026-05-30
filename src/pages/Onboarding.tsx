import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { clearAuthState } from "@/lib/authHelpers";
import { Footprints, Satellite, TreePine } from "lucide-react";
import { cn } from "@/lib/utils";

type Slide = {
  Icon: typeof Footprints;
  iconColor: string;
  iconBg: string;
  headline: string;
  subtitle: string;
};

const SLIDES: Slide[] = [
  {
    Icon: Footprints,
    iconColor: "#00cc44",
    iconBg: "rgba(0, 204, 68, 0.12)",
    headline: "Earn while you act",
    subtitle: "Walk, plant trees, and recycle to earn EcoPoints every day",
  },
  {
    Icon: Satellite,
    iconColor: "#3b82f6",
    iconBg: "rgba(59, 130, 246, 0.12)",
    headline: "Verified by satellite",
    subtitle: "European Space Agency imagery confirms your climate impact is real",
  },
  {
    Icon: TreePine,
    iconColor: "#10b981",
    iconBg: "rgba(16, 185, 129, 0.12)",
    headline: "Real climate impact",
    subtitle: "Your actions become carbon credits that corporations purchase",
  },
];

const Onboarding = () => {
  const navigate = useNavigate();
  const isRedirectingRef = useRef(false);
  const [index, setIndex] = useState(0);
  const [showCTAs, setShowCTAs] = useState(false);

  useEffect(() => {
    document.title = "Eco App – Green Rewards";
  }, []);

  // First-launch language picker gate
  useEffect(() => {
    try {
      const picked = localStorage.getItem("eco_app_language_picked");
      if (!picked) {
        isRedirectingRef.current = true;
        navigate("/language", { replace: true });
      }
    } catch {}
  }, [navigate]);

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

  const next = () => {
    if (index < SLIDES.length - 1) setIndex((i) => i + 1);
    else setShowCTAs(true);
  };
  const skip = () => setShowCTAs(true);

  return (
    <div
      className="min-h-screen flex flex-col px-6 safe-top safe-bottom py-10"
      style={{ background: "#000000" }}
    >
      {!showCTAs ? (
        <>
          {/* Skip in top-right */}
          <div className="flex justify-end">
            <button
              onClick={skip}
              className="text-white/60 text-sm font-medium px-3 py-1.5 active:scale-[0.97] touch-manipulation"
            >
              Skip
            </button>
          </div>

          {/* Slide viewport */}
          <div className="flex-1 overflow-hidden relative">
            <div
              className="flex h-full transition-transform duration-300 ease-out"
              style={{ transform: `translateX(-${index * 100}%)` }}
            >
              {SLIDES.map((s, i) => {
                const Icon = s.Icon;
                return (
                  <div
                    key={i}
                    className="w-full flex-shrink-0 flex flex-col items-center justify-center px-2"
                  >
                    <div
                      className="w-[120px] h-[120px] rounded-full flex items-center justify-center mb-8"
                      style={{ background: s.iconBg }}
                    >
                      <Icon size={56} color={s.iconColor} strokeWidth={1.75} />
                    </div>
                    <h1 className="text-[28px] font-bold text-white tracking-tight text-center leading-tight max-w-[320px]">
                      {s.headline}
                    </h1>
                    <p className="mt-3 text-[16px] text-white/60 text-center max-w-[320px] leading-snug">
                      {s.subtitle}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dot indicators */}
          <div className="flex items-center justify-center gap-2 mb-6">
            {SLIDES.map((_, i) => (
              <span
                key={i}
                className={cn(
                  "h-2 rounded-full transition-all duration-200",
                  i === index ? "w-6 bg-[#00cc44]" : "w-2 bg-white/25"
                )}
              />
            ))}
          </div>

          {/* Next */}
          <div className="w-full max-w-md mx-auto">
            <Button
              onClick={next}
              className="w-full rounded-full h-14 text-base font-bold touch-manipulation active:scale-[0.97] transition-transform"
              style={{ background: "#00cc44", color: "#000000" }}
            >
              {index < SLIDES.length - 1 ? "Next" : "Get Started"}
            </Button>
          </div>
        </>
      ) : (
        <div className="flex-1 flex flex-col animate-fade-in">
          <div className="flex-1 flex flex-col items-center justify-center -mt-10">
            <div
              className="w-[120px] h-[120px] rounded-full flex items-center justify-center"
              style={{ background: "rgba(0, 204, 68, 0.12)" }}
            >
              <TreePine size={56} color="#00cc44" strokeWidth={1.75} />
            </div>
            <h1 className="mt-8 text-[28px] font-bold text-white tracking-tight text-center leading-tight">
              Welcome to Eco App
            </h1>
            <p className="mt-3 text-[16px] text-white/50 text-center max-w-[300px]">
              Earn rewards for living green
            </p>
          </div>

          <div className="w-full max-w-md mx-auto space-y-3">
            <Button
              onClick={() => navigate("/auth", { state: { mode: "signup" } })}
              className="w-full rounded-full h-14 text-base font-bold touch-manipulation active:scale-[0.97] transition-transform"
              style={{ background: "#00cc44", color: "#000000" }}
            >
              Create Account
            </Button>
            <Button
              onClick={() => navigate("/auth", { state: { mode: "signin" } })}
              variant="outline"
              className="w-full rounded-full h-14 text-base font-semibold touch-manipulation active:scale-[0.97] transition-transform bg-transparent text-white hover:bg-white/5 hover:text-white"
              style={{ borderColor: "#222222", borderWidth: 1 }}
            >
              I already have an account
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Onboarding;
