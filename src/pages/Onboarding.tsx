import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { clearAuthState } from "@/lib/authHelpers";
import ecoEarthLogo from "@/assets/eco-earth-logo.png";

const Onboarding = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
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
    <div className="relative min-h-screen flex flex-col items-center justify-center text-center px-4 safe-top safe-bottom" style={{ background: 'hsl(0 0% 0%)' }}>
      <div>
        <img
          src={ecoEarthLogo}
          alt="Eco App logo"
          className="mx-auto h-36 w-36"
          width={144}
          height={144}
          loading="eager"
          decoding="sync"
        />
        <h1 className="mt-4 text-3xl font-bold text-white">{t('app.title')}</h1>
        <p className="mt-2 text-white/60 text-sm max-w-xs mx-auto">
          Mine rewards for climate action
        </p>
      </div>

      <div className="absolute bottom-16 w-full px-6 safe-bottom">
        <Button
          onClick={() => navigate("/auth", { state: { mode: "signup" } })}
          className="mx-auto block w-full max-w-md rounded-full h-14 text-base font-bold onboarding-continue-btn touch-manipulation active:scale-[0.97] transition-transform"
        >
          {t('onboarding.create_account') || 'Get Started'}
        </Button>
        <p className="mt-4 text-white/60">
          {t('onboarding.member')}
          <Button
            onClick={() => navigate("/auth")}
            variant="ghost"
            size="sm"
            className="ml-2 h-auto p-2 text-white font-semibold underline hover:bg-white/10 hover:no-underline touch-manipulation"
          >
            {t('onboarding.login')}
          </Button>
        </p>
      </div>
    </div>
  );
};

export default Onboarding;
