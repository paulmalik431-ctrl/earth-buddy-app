import Navigation from "@/components/Navigation";
import HeroSection from "@/components/HeroSection";
import FeaturesSection from "@/components/FeaturesSection";
import CarbonCalculator from "@/components/CarbonCalculator";
import ProjectsSection from "@/components/ProjectsSection";
import SubscriptionPlans from "@/components/SubscriptionPlans";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <HeroSection />
      <FeaturesSection />
      <CarbonCalculator />
      <ProjectsSection />
      <SubscriptionPlans />
      <Footer />
    </div>
  );
};

export default Index;
