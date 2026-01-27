import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import OnboardingQuiz from "@/components/OnboardingQuiz";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { clearAuthState } from "@/lib/authHelpers";
import ecoEarthLogo from "@/assets/eco-earth-logo.png";

/**
 * ONBOARDING - Renders INSTANTLY, checks auth in background
 * Never blocks UI for network calls
 */
const Onboarding = () => {
  const [started, setStarted] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const navigate = useNavigate();
  const { t, currentLanguage } = useLanguage();
  
  // Track if already redirecting to prevent double-redirect
  const isRedirectingRef = useRef(false);

  useEffect(() => {
    document.title = "Eco App – Calculate your footprint";
  }, []);

  // Background auth check - DOES NOT block render
  useEffect(() => {
    const checkSession = async () => {
      if (isRedirectingRef.current) return;
      
      try {
        // Single fast call - getSession is cached locally
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session?.user && !isRedirectingRef.current) {
          isRedirectingRef.current = true;
          navigate("/home", { replace: true });
        }
      } catch (e) {
        // Silently clear on any error
        console.debug("[Onboarding] Session check failed:", e);
        await clearAuthState().catch(() => {});
      }
    };
    
    // Run immediately but don't block render
    checkSession();
  }, [navigate]);

  // Force re-render when language changes
  useEffect(() => {
    // This ensures component re-renders when currentLanguage changes
  }, [currentLanguage]);

  const handleFinish = (r: number) => setResult(r);

  // ALWAYS render UI immediately - no loading state
  return (
    <div className="relative min-h-screen" style={{ background: 'hsl(0 0% 0%)' }}>

      {!started && result === null && (
        <section className="relative z-10 flex min-h-screen flex-col items-center justify-center text-center px-4 safe-top safe-bottom">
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
          </div>
          <div className="absolute bottom-16 w-full px-6 safe-bottom">
            <Button
              onClick={() => setStarted(true)}
              className="mx-auto block w-full max-w-md rounded-full h-14 text-base font-bold onboarding-continue-btn touch-manipulation active:scale-[0.97] transition-transform"
            >
              {t('onboarding.calculate')}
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
        </section>
      )}

      {started && result === null && (
        <OnboardingQuiz onFinish={handleFinish} />
      )}

      {result !== null && (
        <section className="relative z-10 min-h-screen px-4 flex items-end pb-24 safe-bottom" style={{ background: 'hsl(0 0% 0%)' }}>
          {result > 10 && (
            <div className="fixed inset-0 pointer-events-none z-0">
              <div className="lightning-container">
                {[...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="lightning"
                    style={{
                      left: `${Math.random() * 100}%`,
                      animationDelay: `${Math.random() * 2}s`
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="mx-auto w-full max-w-md">
            <div className="rounded-[20px] bg-[hsl(0_0%_10%)] border border-white/10 p-6 text-center">
              {result <= 5 ? (
                <div className="mb-4">
                  <div className="text-2xl mb-2">{t('onboarding.congratulations')}</div>
                  <h2 className="text-primary text-lg font-semibold mb-2">
                    {t('onboarding.low_footprint')}
                  </h2>
                  <p className="text-sm text-white/60 mb-4">
                    {t('onboarding.low_description')}
                  </p>
                </div>
              ) : result > 10 ? (
                <div className="mb-4">
                  <div className="text-2xl mb-2">{t('onboarding.action_time')}</div>
                  <h2 className="text-destructive text-lg font-semibold mb-2">
                    {t('onboarding.high_footprint')}
                  </h2>
                  <p className="text-sm text-white/60 mb-4">
                    {t('onboarding.high_description')}
                  </p>
                </div>
              ) : (
                <div className="mb-4">
                  <div className="text-2xl mb-2">{t('onboarding.good_progress')}</div>
                  <h2 className="text-info text-lg font-semibold mb-2">
                    {t('onboarding.average_footprint')}
                  </h2>
                  <p className="text-sm text-white/60 mb-4">
                    {t('onboarding.average_description')}
                  </p>
                </div>
              )}
              
              <div className="text-white text-lg mb-2">{t('onboarding.personal_footprint')}</div>
              <div className="mx-auto mt-2 rounded-[20px] bg-[hsl(0_0%_15%)] p-6">
                <div className={`text-5xl font-extrabold ${
                  result <= 5 ? 'text-primary' :
                  result > 10 ? 'text-destructive' :
                  'text-info'
                }`}>
                  {result.toFixed(2)}
                </div>
                <div className="text-white/60">Tons CO₂e</div>
              </div>
              <div className="mt-6">
                <Button 
                  onClick={() => navigate("/auth", { state: { result } })} 
                  className="w-full rounded-full h-14 text-base font-bold onboarding-continue-btn touch-manipulation active:scale-[0.97] transition-transform"
                >
                  {t('onboarding.create_account')}
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default Onboarding;
