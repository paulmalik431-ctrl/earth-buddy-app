import { useState, useEffect, Suspense, lazy } from "react";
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
import { PageSkeleton } from "@/components/skeletons/PageSkeleton";
import { admobService } from "@/services/admobService";

// Eager load main pages for instant navigation
import Index from "./pages/Index";
import Onboarding from "./pages/Onboarding";

// Lazy load secondary pages
const NotFound = lazy(() => import("./pages/NotFound"));
const ProfileCompletion = lazy(() => import("./pages/ProfileCompletion"));
const AuthPage = lazy(() => import("./pages/Auth"));
const Profile = lazy(() => import("./pages/Profile"));
const SubmitProject = lazy(() => import("./pages/SubmitProject"));
const Projects = lazy(() => import("./pages/Projects"));
const ClimateGigs = lazy(() => import("./pages/ClimateGigs"));
const Wallet = lazy(() => import("./pages/Wallet"));
const Team = lazy(() => import("./pages/Team"));
const Chat = lazy(() => import("./pages/Chat"));
const Settings = lazy(() => import("./pages/Settings"));
const ClimateDashboard = lazy(() => import("./pages/ClimateDashboard"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminControls = lazy(() => import("./pages/AdminControls"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60000, // 1 minute
      gcTime: 300000, // 5 minutes (formerly cacheTime)
      refetchOnWindowFocus: false,
    },
  },
});

const App = () => {
  const [showThemeSelection, setShowThemeSelection] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const hasCompletedThemeSelection = localStorage.getItem("theme-selection-completed");
    if (!hasCompletedThemeSelection) {
      setShowThemeSelection(true);
    }
    
    // Initialize AdMob for native builds
    admobService.initialize().catch(console.error);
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
                  <Suspense fallback={<PageSkeleton />}>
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
                  </Suspense>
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