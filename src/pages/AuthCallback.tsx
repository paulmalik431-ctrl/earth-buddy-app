/**
 * AuthCallback - OAuth return handler
 *
 * Receives the redirect from Supabase after Google sign-in completes.
 * Verifies the session was established (via getSession AND onAuthStateChange
 * to catch the hash-fragment exchange) and routes the user into the app.
 *
 * REQUIRED Supabase dashboard configuration
 *   Authentication → URL Configuration → Redirect URLs:
 *     - https://e-coin.live/auth/callback
 *     - http://localhost:5173/auth/callback   (for local dev)
 *   Site URL: https://e-coin.live
 */

import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import ecoLogo from "@/assets/eco-logo.png";

const AuthCallback = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    let cancelled = false;
    let navigated = false;

    const goHome = () => {
      if (navigated || cancelled) return;
      navigated = true;
      navigate("/home", { replace: true });
    };

    // Subscribe FIRST so we don't miss the SIGNED_IN event from the
    // hash fragment exchange that happens right after page load.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        goHome();
      }
    });

    const finish = async () => {
      // Give Supabase a tick to parse the URL hash / exchange the code.
      await new Promise((r) => setTimeout(r, 50));
      const { data: { session } } = await supabase.auth.getSession();
      if (cancelled || navigated) return;

      if (session) {
        goHome();
        return;
      }

      // No session yet — wait briefly for onAuthStateChange to fire,
      // then bail out with an error.
      setTimeout(() => {
        if (cancelled || navigated) return;
        toast({
          title: "Sign in failed",
          description: "We couldn't complete Google sign in. Please try again.",
          variant: "destructive",
        });
        navigate("/auth", { replace: true });
      }, 2500);
    };

    finish();

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [navigate, toast]);

  // Centered E-Coin logo with green spinning circle — never a blank screen.
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-6">
      <img src={ecoLogo} alt="E-Coin" className="w-20 h-20 animate-pulse" />
      <div className="w-10 h-10 border-[3px] border-primary/30 border-t-primary rounded-full animate-spin" />
      <p className="text-sm text-muted-foreground">Signing you in…</p>
    </div>
  );
};

export default AuthCallback;
