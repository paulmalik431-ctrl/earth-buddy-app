import { Suspense, useState, useCallback, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { MiningProvider } from "@/contexts/MiningContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { StreakCelebration } from "@/components/mining/StreakCelebration";
import { lazyWithRetry } from "@/lib/lazyWithRetry";
import { 
  HomeSkeleton, 
  WalletSkeleton, 
  TeamSkeleton, 
  HubSkeleton, 
  SettingsSkeleton 
} from "@/components/skeletons/TabSkeletons";
import { PageSkeleton } from "@/components/skeletons/PageSkeleton";
import { BottomNav } from "@/components/BottomNav";
import { useNotificationRegistration } from "@/hooks/useNotifications";

// Onboarding eager-loaded for instant first screen
import Onboarding from "./pages/Onboarding";

// Lazy load Index/Home to reduce initial bundle
const Index = lazyWithRetry(() => import("./pages/Index"), 'Index');

// Lazy load secondary pages with retry logic for iOS WebView stability
const NotFound = lazyWithRetry(() => import("./pages/NotFound"), 'NotFound');
const ProfileCompletion = lazyWithRetry(() => import("./pages/ProfileCompletion"), 'ProfileCompletion');
const AuthPage = lazyWithRetry(() => import("./pages/Auth"), 'Auth');
const Profile = lazyWithRetry(() => import("./pages/Profile"), 'Profile');
const SubmitProject = lazyWithRetry(() => import("./pages/SubmitProject"), 'SubmitProject');
const Projects = lazyWithRetry(() => import("./pages/Projects"), 'Projects');
const ClimateGigs = lazyWithRetry(() => import("./pages/ClimateGigs"), 'ClimateGigs');
const Wallet = lazyWithRetry(() => import("./pages/Wallet"), 'Wallet');
const Team = lazyWithRetry(() => import("./pages/Team"), 'Team');
const Chat = lazyWithRetry(() => import("./pages/Chat"), 'Chat');
const Settings = lazyWithRetry(() => import("./pages/Settings"), 'Settings');
const ClimateDashboard = lazyWithRetry(() => import("./pages/ClimateDashboard"), 'ClimateDashboard');
const AdminDashboard = lazyWithRetry(() => import("./pages/AdminDashboard"), 'AdminDashboard');
const AdminControls = lazyWithRetry(() => import("./pages/AdminControls"), 'AdminControls');
const PrivacyPolicy = lazyWithRetry(() => import("./pages/PrivacyPolicy"), 'PrivacyPolicy');
const ForgotPassword = lazyWithRetry(() => import("./pages/ForgotPassword"), 'ForgotPassword');
const ResetPassword = lazyWithRetry(() => import("./pages/ResetPassword"), 'ResetPassword');
const Support = lazyWithRetry(() => import("./pages/Support"), 'Support');
const BuyEcoin = lazyWithRetry(() => import("./pages/BuyEcoin"), 'BuyEcoin');
const RedeemFuel = lazyWithRetry(() => import("./pages/RedeemFuel"), 'RedeemFuel');
const ArbitrageDashboard = lazyWithRetry(() => import("./pages/ArbitrageDashboard"), 'ArbitrageDashboard');
const PartnerPortal = lazyWithRetry(() => import("./pages/PartnerPortal"), 'PartnerPortal');
const BoostSubscription = lazyWithRetry(() => import("./pages/BoostSubscription"), 'BoostSubscription');

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60000, // 1 minute
      gcTime: 300000, // 5 minutes (formerly cacheTime)
      refetchOnWindowFocus: false,
    },
  },
});

/** Shell wrapper for main tabs - instant nav skeleton */
const TabShell = ({ 
  children, 
  skeleton 
}: { 
  children: React.ReactNode; 
  skeleton: React.ReactNode 
}) => (
  <div className="min-h-screen bg-background">
    <Suspense fallback={skeleton}>
      {children}
    </Suspense>
    <BottomNav />
  </div>
);

// Minimal inline fallback for auth - no heavy skeleton
const AuthFallback = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const App = () => {
  const [showStreakCelebration, setShowStreakCelebration] = useState(false);
  const [celebrationStreak, setCelebrationStreak] = useState(0);
  
  // Register push token for notifications (deferred, non-blocking)
  useNotificationRegistration();
  
  const handleStreakUpdate = useCallback((newStreak: number) => {
    setCelebrationStreak(newStreak);
    setShowStreakCelebration(true);
  }, []);
  
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <MiningProvider onStreakUpdate={handleStreakUpdate}>
            <LanguageProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <StreakCelebration 
                  show={showStreakCelebration} 
                  streakDays={celebrationStreak}
                  onComplete={() => setShowStreakCelebration(false)}
                />
                <BrowserRouter>
                  <Routes>
                    <Route path="/" element={<Onboarding />} />
                    <Route path="/home" element={
                      <div className="min-h-screen bg-background">
                        <Suspense fallback={<HomeSkeleton />}>
                          <Index />
                        </Suspense>
                        <BottomNav />
                      </div>
                    } />
                    <Route path="/wallet" element={
                      <TabShell skeleton={<WalletSkeleton />}>
                        <Wallet />
                      </TabShell>
                    } />
                    <Route path="/team" element={
                      <TabShell skeleton={<TeamSkeleton />}>
                        <Team />
                      </TabShell>
                    } />
                    <Route path="/climate-gigs" element={
                      <TabShell skeleton={<HubSkeleton />}>
                        <ClimateGigs />
                      </TabShell>
                    } />
                    <Route path="/settings" element={
                      <TabShell skeleton={<SettingsSkeleton />}>
                        <Settings />
                      </TabShell>
                    } />
                    <Route path="/chat" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <Chat />
                      </Suspense>
                    } />
                    <Route path="/projects" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <Projects />
                      </Suspense>
                    } />
                    <Route path="/profile" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <Profile />
                      </Suspense>
                    } />
                    <Route path="/submit-project" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <SubmitProject />
                      </Suspense>
                    } />
                    <Route path="/climate-dashboard" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <ClimateDashboard />
                      </Suspense>
                    } />
                    <Route path="/auth" element={
                      <Suspense fallback={<AuthFallback />}>
                        <AuthPage />
                      </Suspense>
                    } />
                    <Route path="/profile-completion" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <ProfileCompletion />
                      </Suspense>
                    } />
                    <Route path="/admin" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <AdminDashboard />
                      </Suspense>
                    } />
                    <Route path="/admin-controls" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <AdminControls />
                      </Suspense>
                    } />
                    <Route path="/privacy-policy" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <PrivacyPolicy />
                      </Suspense>
                    } />
                    <Route path="/forgot-password" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <ForgotPassword />
                      </Suspense>
                    } />
                    <Route path="/reset-password" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <ResetPassword />
                      </Suspense>
                    } />
                    <Route path="/support" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <Support />
                      </Suspense>
                    } />
                    <Route path="/buy-ecoin" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <BuyEcoin />
                      </Suspense>
                    } />
                    <Route path="/redeem-fuel" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <RedeemFuel />
                      </Suspense>
                    } />
                    <Route path="/arbitrage" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <ArbitrageDashboard />
                      </Suspense>
                    } />
                    <Route path="/partner" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <PartnerPortal />
                      </Suspense>
                    } />
                    <Route path="/boost" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <BoostSubscription />
                      </Suspense>
                    } />
                    {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                    <Route path="*" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <NotFound />
                      </Suspense>
                    } />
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
