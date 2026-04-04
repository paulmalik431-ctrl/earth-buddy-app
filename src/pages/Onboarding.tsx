import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { clearAuthState } from "@/lib/authHelpers";
import ecoEarthLogo from "@/assets/eco-earth-logo.png";

const Onboarding = () => {
  const navigate = useNavigate();
  const isRedirectingRef = useRef(false);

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
        console.debug("[Onboarding] Session check failed:", e);
        await clearAuthState().catch(() => {});
      }
    };
    checkSession();
  }, [navigate]);

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 safe-top safe-bottom" style={{ background: 'hsl(0 0% 0%)' }}>
      <div className="flex flex-col items-center -mt-16">
        <img
          src={ecoEarthLogo}
          alt="Eco App logo"
          className="mx-auto h-28 w-28"
          width={112}
          height={112}
          loading="eager"
          decoding="sync"
        />
        <h1 className="mt-5 text-3xl font-bold text-white tracking-tight">Eco App</h1>
        <p className="mt-2 text-white/60 text-sm max-w-[260px]">
          Mine rewards for climate action
        </p>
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
          <Button
            onClick={() => navigate("/auth")}
            variant="ghost"
            size="sm"
            className="ml-1.5 h-auto p-1.5 text-white font-semibold underline hover:bg-white/10 hover:no-underline touch-manipulation"
          >
            Log In
          </Button>
        </p>
      </div>
    </div>
  );
};

export default Onboarding;
