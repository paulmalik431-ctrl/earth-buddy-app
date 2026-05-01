import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { clearAuthState } from "@/lib/authHelpers";
import ecoLogo from "@/assets/eco-logo.png";

const Onboarding = () => {
  const navigate = useNavigate();
  const isRedirectingRef = useRef(false);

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

  return (
    <div
      className="min-h-screen flex flex-col px-6 safe-top safe-bottom py-10 animate-fade-in"
      style={{ background: "#000000" }}
    >
      {/* Centered content with slight upward bias */}
      <div className="flex-1 flex flex-col items-center justify-center -mt-10">
        <img
          src={ecoLogo}
          alt="Eco App logo"
          className="h-[120px] w-[120px] object-contain"
          width={120}
          height={120}
          loading="eager"
          decoding="sync"
          fetchPriority="high"
        />
        <h1 className="mt-8 text-[28px] font-bold text-white tracking-tight text-center leading-tight">
          Welcome to Eco App
        </h1>
        <p className="mt-3 text-[16px] text-white/50 text-center max-w-[300px]">
          Earn rewards for living green
        </p>
      </div>

      {/* CTAs */}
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
  );
};

export default Onboarding;
