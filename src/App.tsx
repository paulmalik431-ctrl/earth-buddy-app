import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { MiningProvider } from "@/contexts/MiningContext";
import { ThemeSelectionModal } from "@/components/ThemeSelectionModal";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import SplashScreen from "@/components/SplashScreen";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Onboarding from "./pages/Onboarding";
import ProfileCompletion from "./pages/ProfileCompletion";
import AuthPage from "./pages/Auth";
import Profile from "./pages/Profile";
import SubmitProject from "./pages/SubmitProject";
import Projects from "./pages/Projects";
import ClimateGigs from "./pages/ClimateGigs";
import Wallet from "./pages/Wallet";
import Team from "./pages/Team";
import Chat from "./pages/Chat";
import Settings from "./pages/Settings";
import ClimateDashboard from "./pages/ClimateDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import AdminControls from "./pages/AdminControls";
import PrivacyPolicy from "./pages/PrivacyPolicy";

const queryClient = new QueryClient();

const App = () => {
  const [showThemeSelection, setShowThemeSelection] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const hasCompletedThemeSelection = localStorage.getItem("theme-selection-completed");
    if (!hasCompletedThemeSelection) {
      setShowThemeSelection(true);
    }
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <MiningProvider>
            <LanguageProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <AnimatePresence mode="wait">
                  {showSplash && (
                    <SplashScreen onComplete={() => setShowSplash(false)} />
                  )}
                </AnimatePresence>
                <ThemeSelectionModal 
                  open={showThemeSelection && !showSplash} 
                  onComplete={() => setShowThemeSelection(false)} 
                />
                <BrowserRouter>
                  <Routes>
                    <Route path="/" element={<Onboarding />} />
                    <Route path="/home" element={<Index />} />
                    <Route path="/wallet" element={<Wallet />} />
                    <Route path="/team" element={<Team />} />
                    <Route path="/chat" element={<Chat />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/projects" element={<Projects />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/submit-project" element={<SubmitProject />} />
                    <Route path="/climate-gigs" element={<ClimateGigs />} />
                    <Route path="/climate-dashboard" element={<ClimateDashboard />} />
                    <Route path="/auth" element={<AuthPage />} />
                    <Route path="/profile-completion" element={<ProfileCompletion />} />
                    <Route path="/admin" element={<AdminDashboard />} />
                    <Route path="/admin-controls" element={<AdminControls />} />
                    <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                    {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </BrowserRouter>
              </TooltipProvider>
            </LanguageProvider>
          </MiningProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
