import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import FullscreenVideo from "@/components/FullscreenVideo";
import OnboardingQuiz from "@/components/OnboardingQuiz";
import LanguageSelector from "@/components/LanguageSelector";
import LanguageSelectionModal from "@/components/LanguageSelectionModal";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import ecoEarthLogo from "@/assets/eco-earth-logo.png";

const Onboarding = () => {
  const [started, setStarted] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const navigate = useNavigate();
  const { t, currentLanguage } = useLanguage();

  useEffect(() => {
    document.title = "Eco App – Calculate your footprint";
    
    // Check if user has already selected a language
    const hasSelectedLanguage = localStorage.getItem('hasSelectedLanguage');
    if (!hasSelectedLanguage) {
      setShowLanguageModal(true);
    }
  }, []);

  // Force re-render when language changes
  useEffect(() => {
    // This ensures component re-renders when currentLanguage changes
  }, [currentLanguage]);

  const handleFinish = (r: number) => setResult(r);

  return (
    <div className="relative min-h-screen">
      <LanguageSelectionModal 
        isOpen={showLanguageModal} 
        onClose={() => setShowLanguageModal(false)} 
      />
      
      {(!started || result !== null) && (
        <FullscreenVideo 
          src="/videos/tropical-mountains.mp4" 
          poster="/videos/tropical-mountains-poster.jpg"
        />
      )}

      {!started && result === null && (
        <section className="relative z-10 flex min-h-screen flex-col items-center justify-center text-center">
          <LanguageSelector />
          <div className="animate-fade-in">
            <div className="relative inline-block">
              <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-full animate-pulse"></div>
              <div className="absolute inset-0 bg-cyan-400/10 blur-2xl rounded-full animate-[pulse_4s_ease-in-out_infinite]"></div>
              <img
                src={ecoEarthLogo}
                alt="Eco App logo"
                className="relative mx-auto h-40 w-40 drop-shadow-2xl transition-all duration-700 hover:scale-110 animate-[float_6s_ease-in-out_infinite]"
                style={{ 
                  filter: 'drop-shadow(0 0 40px rgba(59, 130, 246, 0.6)) drop-shadow(0 0 80px rgba(59, 130, 246, 0.4))',
                  animation: 'float 6s ease-in-out infinite'
                }}
                width={160}
                height={160}
              />
            </div>
            <h1 className="mt-6 text-4xl font-bold text-white drop-shadow-lg">{t('app.title')}</h1>
          </div>
          <div className="absolute bottom-16 w-full px-6">
            <Button
              onClick={() => setStarted(true)}
              className="mx-auto block w-full max-w-md rounded-full h-12 text-base bg-primary-bright text-primary-bright-foreground hover:bg-primary-bright/90"
            >
              {t('onboarding.calculate')}
            </Button>
            <p className="mt-4 text-white/80">
              {t('onboarding.member')}
              <Button
                onClick={() => navigate("/auth")}
                variant="ghost"
                size="sm"
                className="ml-2 h-auto p-2 text-white font-semibold underline hover:bg-white/10 hover:no-underline"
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
        <section className="relative z-10 min-h-screen px-4 flex items-end pb-24">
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
            <div className="rounded-3xl bg-background/90 backdrop-blur-md border border-white/10 p-6 text-center shadow-2xl animate-fade-in">
              {result <= 5 ? (
                <div className="mb-4">
                  <div className="text-2xl mb-2">{t('onboarding.congratulations')}</div>
                  <h2 className="text-green-600 dark:text-green-400 text-lg font-semibold mb-2">
                    {t('onboarding.low_footprint')}
                  </h2>
                  <p className="text-sm text-muted-foreground mb-4">
                    {t('onboarding.low_description')}
                  </p>
                </div>
              ) : result > 10 ? (
                <div className="mb-4">
                  <div className="text-2xl mb-2">{t('onboarding.action_time')}</div>
                  <h2 className="text-red-600 dark:text-red-400 text-lg font-semibold mb-2">
                    {t('onboarding.high_footprint')}
                  </h2>
                  <p className="text-sm text-muted-foreground mb-4">
                    {t('onboarding.high_description')}
                  </p>
                </div>
              ) : (
                <div className="mb-4">
                  <div className="text-2xl mb-2">{t('onboarding.good_progress')}</div>
                  <h2 className="text-blue-600 dark:text-blue-400 text-lg font-semibold mb-2">
                    {t('onboarding.average_footprint')}
                  </h2>
                  <p className="text-sm text-muted-foreground mb-4">
                    {t('onboarding.average_description')}
                  </p>
                </div>
              )}
              
              <div className="text-foreground text-lg mb-2">{t('onboarding.personal_footprint')}</div>
              <div className="mx-auto mt-2 rounded-2xl bg-background p-6 shadow">
                <div className={`text-5xl font-extrabold ${
                  result <= 5 ? 'text-green-600 dark:text-green-400' :
                  result > 10 ? 'text-red-600 dark:text-red-400' :
                  'text-blue-600 dark:text-blue-400'
                }`}>
                  {result.toFixed(2)}
                </div>
                <div className="text-muted-foreground">Tons CO₂e</div>
              </div>
              <div className="mt-6">
                <Button onClick={() => navigate("/auth", { state: { result } })} className="w-full rounded-full h-12 text-base">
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
