import { Suspense, useState, useCallback, useEffect } from "react";
import { admobService } from "@/services/admobService";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { MiningProvider } from "@/contexts/MiningContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { StreakCelebration } from "@/components/mining/StreakCelebration";
import { lazyWithRetry } from "@/lib/lazyWithRetry";
import { HomeSkeleton, TeamSkeleton, SettingsSkeleton } from "@/components/skeletons/TabSkeletons";
import { PageSkeleton } from "@/components/skeletons/PageSkeleton";
import { BottomNav } from "@/components/BottomNav";
import { useNotificationRegistration } from "@/hooks/useNotifications";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { RewardAnimation } from "@/components/RewardAnimation";
import { NotificationPermissionGate } from "@/components/permissions/NotificationPermissionGate";

import Onboarding from "./pages/Onboarding";

const LanguageSelect = lazyWithRetry(() => import("./pages/LanguageSelect"), 'LanguageSelect');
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

const Wallet = lazyWithRetry(() => import("./pages/Wallet"), 'Wallet');
const Redeem = lazyWithRetry(() => import("./pages/Redeem"), 'Redeem');
const Impact = lazyWithRetry(() => import("./pages/Impact"), 'Impact');
const EcoHub = lazyWithRetry(() => import("./pages/EcoHub"), 'EcoHub');
const Support = lazyWithRetry(() => import("./pages/Support"), 'Support');
const DeleteAccount = lazyWithRetry(() => import("./pages/DeleteAccount"), 'DeleteAccount');
const Intelligence = lazyWithRetry(() => import("./pages/Intelligence"), 'Intelligence');
const OpsAdmin = lazyWithRetry(() => import("./pages/OpsAdmin"), 'OpsAdmin');
const SubmitRecord = lazyWithRetry(() => import("./pages/SubmitRecord"), 'SubmitRecord');


const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: 1,
      retryDelay: 1000,
    },
  },
});

const Spinner = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

// Only show spinner on cold start when there is no cached user yet.
// If we already have a user from localStorage, render immediately —
// the auth listener will correct state in the background if needed.
function AuthGate({ children }: { children: React.ReactNode }) {
  const { isLoading, user } = useAuthSession();
  if (isLoading && !user) return <Spinner />;
  return <>{children}</>;
}

// Redirects unauthenticated users to /auth
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuthSession();
  // If we have ANY user data (even cached), render immediately.
  if (user || isAuthenticated) return <>{children}</>;
  if (isLoading) return <Spinner />;
  return <Navigate to="/auth" replace />;
}

// Redirects non-admins to /home (and unauthenticated to /auth).
// Uses useAdminCheck which calls the secure `admin-status` edge function
// backed by the user_roles table + has_role() — NOT a profiles.is_admin column
// (storing roles on profiles is a documented privilege-escalation anti-pattern).
function AdminRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuthSession();
  const { isAdmin, isLoading: adminLoading } = useAdminCheck();

  if (isLoading || adminLoading) return <Spinner />;
  if (!user || !isAuthenticated) return <Navigate to="/auth" replace />;
  if (!isAdmin) return <Navigate to="/home" replace />;
  return <>{children}</>;
}

// Redirects authenticated users away from public-only pages
function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuthSession();
  if (user || isAuthenticated) return <Navigate to="/home" replace />;
  if (isLoading) return <Spinner />;
  return <>{children}</>;
}

const TabShell = ({ children, skeleton }: { children: React.ReactNode; skeleton: React.ReactNode }) => (
  <Suspense fallback={<div className="flex-1 overflow-y-auto overflow-x-hidden bg-background">{skeleton}</div>}>
    {children}
  </Suspense>
);

function AppNav() {
  const location = useLocation();
  const tabRoutes = ["/home", "/ecohub", "/impact", "/team", "/settings", "/wallet", "/profile"];
  const showNav = tabRoutes.some(r => location.pathname.startsWith(r));
  if (!showNav) return null;
  return <BottomNav />;
}

// Inner app — has access to useAuthSession
function AppContent() {
  const { userId } = useAuthSession();
  const [showStreakCelebration, setShowStreakCelebration] = useState(false);
  const [celebrationStreak, setCelebrationStreak] = useState(0);
  const [showReward, setShowReward] = useState(false);
  const [rewardAmt, setRewardAmt] = useState(0);

  useNotificationRegistration();

  // Preload all tab chunks immediately on login so navigation is instant
  useEffect(() => {
    if (!userId) return;
    import("./pages/Index").catch(() => {});
    import("./pages/Team").catch(() => {});
    import("./pages/Wallet").catch(() => {});
    import("./pages/Settings").catch(() => {});
    import("./pages/Profile").catch(() => {});
  }, [userId]);

  // Persistent banner ad — initialize once, never disable.
  // AdMob native banners persist across navigation at the OS level.
  useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    const isMedian = ua.includes('median') || ua.includes('gonative') ||
      Boolean((window as any).median || (window as any).gonative);
    document.body.classList.toggle('median-app', isMedian);
    if (!isMedian) return;
    const t = setTimeout(async () => {
      try {
        await admobService.initialize();
        await admobService.showBannerAd();
      } catch {}
    }, 5000);
    return () => clearTimeout(t);
  }, []);

  const handleStreakUpdate = useCallback((newStreak: number) => {
    if (newStreak > 1) {
      setCelebrationStreak(newStreak);
      setShowStreakCelebration(true);
    }
  }, []);

  const handleReward = useCallback((amount: number) => {
    setRewardAmt(amount);
    setShowReward(true);
  }, []);

  return (
    // key={userId} is CRITICAL — forces MiningProvider to fully remount
    // when the user changes, destroying all previous user's mining state
    <MiningProvider key={userId ?? 'anon'} onReward={handleReward} onStreakUpdate={handleStreakUpdate}>
      <LanguageProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <StreakCelebration
            show={showStreakCelebration}
            streakDays={celebrationStreak}
            onComplete={() => setShowStreakCelebration(false)}
          />
          <RewardAnimation
            show={showReward}
            amount={rewardAmt}
            onComplete={() => setShowReward(false)}
          />
          <NotificationPermissionGate />
          <BrowserRouter>
            <div
              className="h-[100dvh] bg-background overflow-hidden flex flex-col"
              style={{
                paddingTop: 'env(safe-area-inset-top)',
                paddingBottom: 'env(safe-area-inset-bottom)',
              }}
            >

              <Routes>
              {/* First-launch language picker */}
              <Route path="/language" element={
                <Suspense fallback={<Spinner />}><LanguageSelect /></Suspense>
              } />

              {/* Onboarding — public landing */}
              <Route path="/" element={
                <PublicOnlyRoute><Onboarding /></PublicOnlyRoute>
              } />

              {/* Public-only — redirect to /home if logged in */}
              <Route path="/auth" element={
                <PublicOnlyRoute>
                  <Suspense fallback={<Spinner />}><AuthPage /></Suspense>
                </PublicOnlyRoute>
              } />
              <Route path="/forgot-password" element={
                <PublicOnlyRoute>
                  <Suspense fallback={<PageSkeleton />}><ForgotPassword /></Suspense>
                </PublicOnlyRoute>
              } />
              <Route path="/reset-password" element={
                <Suspense fallback={<PageSkeleton />}><ResetPassword /></Suspense>
              } />


              {/* Protected — redirect to /auth if not logged in */}
              <Route path="/home" element={
                <ProtectedRoute>
                  <Suspense fallback={<HomeSkeleton />}><Index /></Suspense>
                </ProtectedRoute>
              } />
              <Route path="/team" element={
                <ProtectedRoute>
                  <TabShell skeleton={<TeamSkeleton />}><Team /></TabShell>
                </ProtectedRoute>
              } />
              <Route path="/settings" element={
                <ProtectedRoute>
                  <TabShell skeleton={<SettingsSkeleton />}><Settings /></TabShell>
                </ProtectedRoute>
              } />
              <Route path="/profile" element={
                <ProtectedRoute>
                  <TabShell skeleton={<PageSkeleton />}><Profile /></TabShell>
                </ProtectedRoute>
              } />
              <Route path="/profile-completion" element={
                <ProtectedRoute>
                  <Suspense fallback={<PageSkeleton />}><ProfileCompletion /></Suspense>
                </ProtectedRoute>
              } />
              <Route path="/admin" element={
                <AdminRoute>
                  <Suspense fallback={<PageSkeleton />}><AdminDashboard /></Suspense>
                </AdminRoute>
              } />
              <Route path="/admin-controls" element={
                <AdminRoute>
                  <Suspense fallback={<PageSkeleton />}><AdminControls /></Suspense>
                </AdminRoute>
              } />
              <Route path="/wallet" element={
                <ProtectedRoute>
                  <TabShell skeleton={<PageSkeleton />}><Wallet /></TabShell>
                </ProtectedRoute>
              } />
              <Route path="/redeem" element={
                <ProtectedRoute>
                  <Suspense fallback={<PageSkeleton />}><Redeem /></Suspense>
                </ProtectedRoute>
              } />
              <Route path="/impact" element={
                <ProtectedRoute>
                  <TabShell skeleton={<PageSkeleton />}><Impact /></TabShell>
                </ProtectedRoute>
              } />
              <Route path="/ecohub" element={
                <ProtectedRoute>
                  <TabShell skeleton={<PageSkeleton />}><EcoHub /></TabShell>
                </ProtectedRoute>
              } />

              {/* Public info pages */}
              <Route path="/privacy-policy" element={
                <Suspense fallback={<PageSkeleton />}><PrivacyPolicy /></Suspense>
              } />
              <Route path="/delete-account" element={
                <Suspense fallback={<PageSkeleton />}><DeleteAccount /></Suspense>
              } />
              <Route path="/support" element={
                <Suspense fallback={<PageSkeleton />}><Support /></Suspense>
              } />
              <Route path="/intelligence" element={
                <Suspense fallback={<Spinner />}><Intelligence /></Suspense>
              } />
              {/* ECO Admin (ops) — access enforced by RLS + role functions; page also checks roles */}
              <Route path="/admin/ops" element={
                <ProtectedRoute>
                  <Suspense fallback={<PageSkeleton />}><OpsAdmin /></Suspense>
                </ProtectedRoute>
              } />
              <Route path="/submit" element={
                <ProtectedRoute>
                  <Suspense fallback={<PageSkeleton />}><SubmitRecord /></Suspense>
                </ProtectedRoute>
              } />


              <Route path="*" element={
                <Suspense fallback={<PageSkeleton />}><NotFound /></Suspense>
              } />
              </Routes>
              <AppNav />
            </div>
          </BrowserRouter>
        </TooltipProvider>
      </LanguageProvider>
    </MiningProvider>
  );
}

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthGate>
          <AppContent />
        </AuthGate>
      </ThemeProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
