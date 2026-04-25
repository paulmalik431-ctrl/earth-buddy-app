/**
 * AuthCallback - OAuth return handler
 *
 * Receives the redirect from Supabase after Google sign-in completes.
 * Verifies the session was established and routes the user into the app.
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

    const finish = async () => {
      // Give Supabase a tick to parse the URL hash / exchange the code.
      await new Promise((r) => setTimeout(r, 50));
      const { data: { session } } = await supabase.auth.getSession();
      if (cancelled) return;

      if (session) {
        navigate("/home", { replace: true });
      } else {
        toast({
          title: "Sign in failed",
          description: "We couldn't complete Google sign in. Please try again.",
          variant: "destructive",
        });
        navigate("/auth", { replace: true });
      }
    };

    finish();
    return () => { cancelled = true; };
  }, [navigate, toast]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-6">
      <img src={ecoLogo} alt="E-Coin" className="w-20 h-20 animate-pulse" />
      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      <p className="text-sm text-muted-foreground">Signing you in…</p>
    </div>
  );
};

export default AuthCallback;
