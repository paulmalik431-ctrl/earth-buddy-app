import { Button } from "@/components/ui/button";
import { ArrowRight, Play } from "lucide-react";
import heroImage from "@/assets/eco-hero.jpg";
import { useLanguage } from "@/contexts/LanguageContext";

const HeroSection = () => {
  const { t } = useLanguage();
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${heroImage})` }}
      >
        <div className="absolute inset-0 bg-black/40"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 text-center">
        <div className="max-w-4xl mx-auto">
          {/* Badge */}
          <div className="inline-flex items-center px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white text-sm font-medium mb-8">
            {t('hero.badge')}
          </div>

          {/* Main Heading */}
          <h1 className="text-7xl font-bold text-white mb-6 leading-tight">
            {t('hero.title')}{" "}
            <span className="bg-gradient-to-r from-primary-bright to-primary bg-clip-text text-transparent">
              {t('hero.title_highlight')}
            </span>
          </h1>

          {/* Subheading */}
          <p className="text-2xl text-white/90 mb-8 max-w-3xl mx-auto leading-relaxed">
            {t('hero.subtitle')}
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-row items-center justify-center gap-4 mb-12">
            <Button
              variant="hero"
              size="lg"
              className="min-w-[200px]"
              onClick={() =>
                document.getElementById('calculator')?.scrollIntoView({ behavior: 'smooth' })
              }
            >
              {t('hero.start_journey')}
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <Button
              variant="glass"
              size="lg"
              className="min-w-[200px]"
              onClick={() =>
                document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })
              }
            >
              <Play className="w-5 h-5 mr-2" />
              {t('hero.watch_demo')}
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-8 max-w-2xl mx-auto">
            <div className="text-center">
              <div className="text-4xl font-bold text-white mb-2">50K+</div>
              <div className="text-white/80">{t('hero.active_users')}</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-white mb-2">2M</div>
              <div className="text-white/80">{t('hero.co2_offset')}</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-white mb-2">150+</div>
              <div className="text-white/80">{t('hero.climate_projects')}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 text-white animate-bounce">
        <div className="w-6 h-10 border-2 border-white/30 rounded-full flex justify-center">
          <div className="w-1 h-3 bg-white/60 rounded-full mt-2 animate-pulse"></div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;