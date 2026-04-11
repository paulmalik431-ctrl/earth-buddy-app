import { Suspense, useState, useCallback } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { MiningProvider } from "@/contexts/MiningContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { StreakCelebration } from "@/components/mining/StreakCelebration";
import { lazyWithRetry } from "@/lib/lazyWithRetry";
import { HomeSkeleton, TeamSkeleton, SettingsSkeleton } from "@/components/skeletons/TabSkeletons";
import { PageSkeleton } from "@/components/skeletons/PageSkeleton";
import { BottomNav } from "@/components/BottomNav";
import { useNotificationRegistration } from "@/hooks/useNotifications";

import Onboarding from "./pages/Onboarding";

const Index = lazyWithRetry(() => import("./pages/Index"), 'Index');
const NotFound = lazyWithRetry(() => import("./pages/NotFound"), 'NotFound');
const ProfileCompletion = lazyWithRetry(() => import("./pages/ProfileCompletion"), 'ProfileCompletion');
const AuthPage = lazyWithRetry(() => import("./pages/Auth"), 'Auth');
const Profile = lazyWithRetry(() => import("./pages/Profile"), 'Profile');
const Team = lazyWithRetry(() => import("./pages/Team"), 'Team');
const Settings = lazyWithRetry(() => import("./pages/Settings"), 'Settings');
const AdminDashboard = lazyWithRetry(() => import("./pages/AdminDashboard"), 'AdminDashboard');
const AdminControls = lazyWithRetry(() => import("./pages/AdminControls"), 'AdminControls');
const PrivacyPolicy = lazyWithRetry(() => import("./pages/PrivacyPolicy"), 'PrivacyPolicy');
const ForgotPassword = lazyWithRetry(() => import("./pages/ForgotPassword"), 'ForgotPassword');
const ResetPassword = lazyWithRetry(() => import("./pages/ResetPassword"), 'ResetPassword');
const BuyEcoin = lazyWithRetry(() => import("./pages/BuyEcoin"), 'BuyEcoin');
const BoostSubscription = lazyWithRetry(() => import("./pages/BoostSubscription"), 'BoostSubscription');

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60000,
      gcTime: 300000,
      refetchOnWindowFocus: false,
    },
  },
});

const TabShell = ({ children, skeleton }: { children: React.ReactNode; skeleton: React.ReactNode }) => (
  <div className="min-h-screen bg-background">
    <Suspense fallback={skeleton}>{children}</Suspense>
    <BottomNav />
  </div>
);

const AuthFallback = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

/**
 * AuthGate — Shows loading spinner while auth resolves.
 * NEVER renders main UI before auth state is known.
 */
function AuthGate({ children }: { children: React.ReactNode }) {
  const { isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}

/**
 * Inner app content — can safely use useAuth since AuthProvider is above.
 * 
 * CRITICAL ARCHITECTURE:
 * - BrowserRouter is OUTSIDE MiningProvider so it never remounts on auth changes
 * - MiningProvider is keyed by userId so it remounts when user changes,
 *   destroying all mining timers/intervals/state from the previous user
 * - AuthGate blocks rendering until auth state is resolved
 */
function AppContent() {
  const { userId } = useAuth();
  const [showStreakCelebration, setShowStreakCelebration] = useState(false);
  const [celebrationStreak, setCelebrationStreak] = useState(0);

  useNotificationRegistration();

  const handleStreakUpdate = useCallback((newStreak: number) => {
    setCelebrationStreak(newStreak);
    setShowStreakCelebration(true);
  }, []);

  return (
    <LanguageProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <StreakCelebration
          show={showStreakCelebration}
          streakDays={celebrationStreak}
          onComplete={() => setShowStreakCelebration(false)}
        />
        {/* BrowserRouter is STABLE — never remounts on auth changes */}
        <BrowserRouter>
          <AuthGate>
            {/* MiningProvider remounts on user change, inside stable router */}
            <MiningProvider key={userId ?? '__no_user__'} onStreakUpdate={handleStreakUpdate}>
              <Routes>
                <Route path="/" element={<Onboarding />} />
                <Route path="/home" element={
                  <div className="min-h-screen bg-background">
                    <Suspense fallback={<HomeSkeleton />}><Index /></Suspense>
                    <BottomNav />
                  </div>
                } />
                <Route path="/team" element={
                  <TabShell skeleton={<TeamSkeleton />}><Team /></TabShell>
                } />
                <Route path="/settings" element={
                  <TabShell skeleton={<SettingsSkeleton />}><Settings /></TabShell>
                } />
                <Route path="/auth" element={
                  <Suspense fallback={<AuthFallback />}><AuthPage /></Suspense>
                } />
                <Route path="/profile" element={
                  <Suspense fallback={<PageSkeleton />}><Profile /></Suspense>
                } />
                <Route path="/profile-completion" element={
                  <Suspense fallback={<PageSkeleton />}><ProfileCompletion /></Suspense>
                } />
                <Route path="/admin" element={
                  <Suspense fallback={<PageSkeleton />}><AdminDashboard /></Suspense>
                } />
                <Route path="/admin-controls" element={
                  <Suspense fallback={<PageSkeleton />}><AdminControls /></Suspense>
                } />
                <Route path="/privacy-policy" element={
                  <Suspense fallback={<PageSkeleton />}><PrivacyPolicy /></Suspense>
                } />
                <Route path="/forgot-password" element={
                  <Suspense fallback={<PageSkeleton />}><ForgotPassword /></Suspense>
                } />
                <Route path="/reset-password" element={
                  <Suspense fallback={<PageSkeleton />}><ResetPassword /></Suspense>
                } />
                <Route path="/buy-ecoin" element={
                  <Suspense fallback={<PageSkeleton />}><BuyEcoin /></Suspense>
                } />
                <Route path="/boost" element={
                  <Suspense fallback={<PageSkeleton />}><BoostSubscription /></Suspense>
                } />
                <Route path="*" element={
                  <Suspense fallback={<PageSkeleton />}><NotFound /></Suspense>
                } />
              </Routes>
            </MiningProvider>
          </AuthGate>
        </BrowserRouter>
      </TooltipProvider>
    </LanguageProvider>
  );
}

const App = () => {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ThemeProvider>
            <AppContent />
          </ThemeProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
