import { useEffect, useState, useCallback } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { User } from "@supabase/supabase-js";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import ecoLogo from "@/assets/eco-logo.png";
import { 
  clearAuthState, 
  getUserFriendlyError, 
  withTimeout 
} from "@/lib/authHelpers";

// Google icon SVG component
const GoogleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

// Validation schemas
const emailSchema = z.string().email({ message: "Please enter a valid email" }).max(255);
const passwordSchema = z.string().min(8, { message: "Password must be at least 8 characters" }).max(72);
const nameSchema = z.string().trim().min(1, { message: "Name is required" }).max(100);
const phoneSchema = z.string()
  .min(10, { message: "Phone number must be at least 10 digits" })
  .max(15, { message: "Phone number too long" })
  .regex(/^\+?[0-9]+$/, { message: "Please enter a valid phone number" });

const AuthPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  // Get referral code from URL if present
  const referralCode = searchParams.get("ref");

  // Clear inline error when user starts typing
  const clearError = useCallback(() => {
    if (inlineError) setInlineError(null);
  }, [inlineError]);

  useEffect(() => {
    document.title = mode === "signup" ? "Sign up – Eco App" : "Log in – Eco App";
  }, [mode]);

  // Single auth listener - handles all auth state changes
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, currentSession) => {
      // Only handle sign in events - ignore others to prevent loops
      if (event === 'SIGNED_IN' && currentSession?.user) {
        // Defer navigation to avoid React state update conflicts
        setTimeout(() => {
          handlePostSignup(currentSession.user);
        }, 0);
      }
    });
    
    return () => subscription.unsubscribe();
  }, [navigate]);

  const handlePostSignup = async (signedInUser: User) => {
    // CRITICAL: Navigate to Home FIRST - instant feedback
    navigate("/home");
    
    // Process referral in background (non-blocking)
    const storedReferralCode = localStorage.getItem("referral_code");
    
    if (storedReferralCode) {
      try {
        const { data: inviter } = await supabase
          .from("profiles")
          .select("id")
          .eq("referral_code", storedReferralCode)
          .maybeSingle();

        if (inviter) {
          const authToken = (await supabase.auth.getSession()).data.session?.access_token;
          
          await fetch(
            'https://wihlzxhvqjjacictzzjb.supabase.co/functions/v1/award-referral-boost',
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                inviter_id: inviter.id,
                invitee_id: signedInUser.id,
                action: 'record_signup',
              }),
            }
          );
        }
        
        localStorage.removeItem("referral_code");
      } catch (error) {
        console.debug("Referral processing error:", error);
      }
    }
    
    // Check profile completion in background (non-blocking)
    checkProfileCompletion(signedInUser.id);
  };

  const checkProfileCompletion = async (userId: string) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const { data: profile } = await supabase
        .from('profiles')
        .select('first_name, last_name, country')
        .eq('id', userId)
        .abortSignal(controller.signal)
        .single();
      
      clearTimeout(timeoutId);

      if (!profile?.first_name || !profile?.last_name || !profile?.country) {
        navigate("/profile-completion", { replace: true });
      }
    } catch (error) {
      // On error, stay on Home - user can complete profile later
      console.debug("Profile check error:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setInlineError(null);

    try {
      // Validate inputs
      const emailValidation = emailSchema.safeParse(email);
      if (!emailValidation.success) {
        throw new Error(emailValidation.error.errors[0].message);
      }
      
      const passwordValidation = passwordSchema.safeParse(password);
      if (!passwordValidation.success) {
        throw new Error(passwordValidation.error.errors[0].message);
      }

      if (mode === "signup") {
        const nameValidation = nameSchema.safeParse(fullName);
        if (!nameValidation.success) {
          throw new Error(nameValidation.error.errors[0].message);
        }

        const phoneValidation = phoneSchema.safeParse(phone);
        if (!phoneValidation.success) {
          throw new Error(phoneValidation.error.errors[0].message);
        }

        // Store referral code before signup
        if (referralCode) {
          localStorage.setItem("referral_code", referralCode);
        }

        // Clear any stale session before signup
        await clearAuthState();

        const nameParts = fullName.trim().split(" ");
        const firstName = nameParts[0] || "";
        const lastName = nameParts.slice(1).join(" ") || "";

        const { data, error } = await withTimeout(
          supabase.auth.signUp({
            email,
            password,
            options: { 
              emailRedirectTo: `${window.location.origin}/home`,
              data: {
                first_name: firstName,
                last_name: lastName,
                full_name: fullName.trim(),
                phone: phone,
              }
            },
          }),
          12000,
          'Request timed out'
        );
        
        if (error) {
          throw error;
        }
        
        // Update profile with phone number in background
        if (data?.user) {
          supabase
            .from('profiles')
            .update({ recovery_phone: phone })
            .eq('id', data.user.id)
            .then(() => {});
        }
        
        if (!data?.session) {
          // Email confirmation required
          toast({ 
            title: "Check your email", 
            description: "We sent you a confirmation link." 
          });
          setLoading(false);
          return;
        }
        
        // Session created - auth listener will handle navigation
        toast({ 
          title: "Welcome to Eco App!",
          description: referralCode ? "You've been referred! You'll both get bonus boost time." : undefined
        });
      } else {
        // SIGN IN
        // Clear stale session before new login
        await clearAuthState();
        
        const { error } = await withTimeout(
          supabase.auth.signInWithPassword({ email, password }),
          12000,
          'Request timed out'
        );
        
        if (error) {
          throw error;
        }
        
        // Success - auth listener will handle navigation
        toast({ title: "Welcome back!" });
      }
    } catch (err: unknown) {
      const friendlyMessage = getUserFriendlyError(err);
      setInlineError(friendlyMessage);
      
      // Auto-clear error after 5 seconds
      setTimeout(() => setInlineError(null), 5000);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setInlineError(null);
    
    try {
      // Store referral code before OAuth redirect
      if (referralCode) {
        localStorage.setItem("referral_code", referralCode);
      }

      // Clear stale session before new login
      await clearAuthState();

      // Check if running inside Median native app
      const isMedian = typeof (window as any).median !== 'undefined' && 
                       typeof (window as any).median?.socialLogin?.google?.login === 'function';
      
      if (isMedian) {
        // Use Median's native Google Sign In
        (window as any).median.socialLogin.google.login({
          callback: async (result: { 
            success: boolean; 
            idToken?: string; 
            error?: string;
          }) => {
            try {
              if (result.success && result.idToken) {
                const { data, error } = await withTimeout(
                  supabase.auth.signInWithIdToken({
                    provider: 'google',
                    token: result.idToken,
                  }),
                  12000,
                  'Google sign-in timed out'
                );
                
                if (error) {
                  console.debug('[Google Auth] signInWithIdToken error:', error);
                  setInlineError(getUserFriendlyError(error));
                  setTimeout(() => setInlineError(null), 5000);
                } else if (!data?.user) {
                  setInlineError('Google sign-in failed. Please try again.');
                  setTimeout(() => setInlineError(null), 5000);
                }
                // Success handled by auth listener
              } else {
                const msg = result.error === 'cancelled' 
                  ? 'Sign in was cancelled.' 
                  : getUserFriendlyError(result.error || 'Google sign-in failed');
                setInlineError(msg);
                setTimeout(() => setInlineError(null), 5000);
              }
            } catch (e) {
              console.debug('[Google Auth] Callback error:', e);
              setInlineError(getUserFriendlyError(e));
              setTimeout(() => setInlineError(null), 5000);
            } finally {
              setGoogleLoading(false);
            }
          }
        });
      } else {
        // Fallback to web OAuth for browser
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}/home`,
          },
        });
        
        if (error) {
          console.debug('[Google Auth] OAuth error:', error);
          throw error;
        }
        // Will redirect - no need to set loading false
      }
    } catch (err: unknown) {
      console.debug('[Google Auth] Error:', err);
      const friendlyMessage = getUserFriendlyError(err);
      setInlineError(friendlyMessage);
      setTimeout(() => setInlineError(null), 5000);
      setGoogleLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      {/* Logo */}
      <div className="mb-8 flex flex-col items-center">
        <img 
          src={ecoLogo} 
          alt="Eco App Logo" 
          className="w-24 h-24 object-contain mb-3"
          loading="eager"
          fetchPriority="high"
          decoding="sync"
        />
        <h1 className="text-2xl font-semibold text-foreground">Eco App</h1>
      </div>

      {/* Auth Card */}
      <section className="w-full max-w-sm">
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === "signup" && (
              <Input 
                type="text"
                placeholder="Full name"
                value={fullName}
                onChange={(e) => { setFullName(e.target.value); clearError(); }}
                required
                maxLength={100}
                disabled={loading}
                className="h-11"
              />
            )}
            {mode === "signup" && (
              <Input 
                type="tel"
                placeholder="Phone number (e.g. +1234567890)"
                value={phone}
                onChange={(e) => { setPhone(e.target.value); clearError(); }}
                required
                maxLength={15}
                disabled={loading}
                className="h-11"
              />
            )}
            <Input 
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); clearError(); }}
              required
              maxLength={255}
              disabled={loading}
              className="h-11"
            />
            <div className="relative">
              <Input 
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); clearError(); }}
                required
                minLength={8}
                maxLength={72}
                disabled={loading}
                className="h-11 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            
            {/* Inline Error Message */}
            {inlineError && (
              <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-2 text-sm text-destructive animate-in fade-in slide-in-from-top-1 duration-200">
                {inlineError}
              </div>
            )}
            
            <Button 
              type="submit" 
              className="w-full h-11 font-semibold" 
              disabled={loading || googleLoading}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  {mode === "signup" ? "Creating account..." : "Signing in..."}
                </>
              ) : (
                mode === "signup" ? "Sign up" : "Log in"
              )}
            </Button>
            
            {/* Divider */}
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
              </div>
            </div>
            
            {/* Google Sign In Button */}
            <Button
              type="button"
              variant="outline"
              className="w-full h-11 font-medium"
              onClick={handleGoogleSignIn}
              disabled={loading || googleLoading}
            >
              {googleLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Connecting...
                </>
              ) : (
                <>
                  <GoogleIcon />
                  <span className="ml-2">Continue with Google</span>
                </>
              )}
            </Button>
            
            {mode === "signin" && (
              <div className="text-center pt-2">
                <Link 
                  to="/forgot-password" 
                  className="text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
            )}
          </form>

        </div>

        {/* Switch mode */}
        <div className="mt-4 rounded-xl border border-border bg-card p-4 text-center">
          {mode === "signin" ? (
            <span className="text-sm text-foreground">
              Don't have an account?{" "}
              <button 
                className="text-primary font-semibold hover:opacity-80 transition-opacity" 
                onClick={() => { setMode("signup"); clearError(); }}
                disabled={loading || googleLoading}
              >
                Sign up
              </button>
            </span>
          ) : (
            <span className="text-sm text-foreground">
              Have an account?{" "}
              <button 
                className="text-primary font-semibold hover:opacity-80 transition-opacity" 
                onClick={() => { setMode("signin"); clearError(); }}
                disabled={loading || googleLoading}
              >
                Log in
              </button>
            </span>
          )}
        </div>

        {/* Privacy & Terms footer */}
        <div className="mt-4 text-center">
          <p className="text-xs text-muted-foreground">
            By continuing, you agree to our{' '}
            <Link to="/privacy-policy" className="text-primary hover:underline">
              Privacy Policy
            </Link>
            {' '}and{' '}
            <Link to="/privacy-policy" className="text-primary hover:underline">
              Terms of Service
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
};

export default AuthPage;
