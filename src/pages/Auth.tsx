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
import { CountrySelector, countries } from "@/components/CountrySelector";

// Country dial codes mapping
const countryDialCodes: Record<string, string> = {
  AF: "+93", AL: "+355", DZ: "+213", AD: "+376", AO: "+244", AG: "+1268", AR: "+54", AM: "+374",
  AU: "+61", AT: "+43", AZ: "+994", BS: "+1242", BH: "+973", BD: "+880", BB: "+1246", BY: "+375",
  BE: "+32", BZ: "+501", BJ: "+229", BT: "+975", BO: "+591", BA: "+387", BW: "+267", BR: "+55",
  BN: "+673", BG: "+359", BF: "+226", BI: "+257", KH: "+855", CM: "+237", CA: "+1", CV: "+238",
  CF: "+236", TD: "+235", CL: "+56", CN: "+86", CO: "+57", KM: "+269", CG: "+242", CR: "+506",
  HR: "+385", CU: "+53", CY: "+357", CZ: "+420", DK: "+45", DJ: "+253", DM: "+1767", DO: "+1809",
  EC: "+593", EG: "+20", SV: "+503", GQ: "+240", ER: "+291", EE: "+372", ET: "+251", FJ: "+679",
  FI: "+358", FR: "+33", GA: "+241", GM: "+220", GE: "+995", DE: "+49", GH: "+233", GR: "+30",
  GD: "+1473", GT: "+502", GN: "+224", GW: "+245", GY: "+592", HT: "+509", HN: "+504", HU: "+36",
  IS: "+354", IN: "+91", ID: "+62", IR: "+98", IQ: "+964", IE: "+353", IL: "+972", IT: "+39",
  JM: "+1876", JP: "+81", JO: "+962", KZ: "+7", KE: "+254", KI: "+686", KW: "+965", KG: "+996",
  LA: "+856", LV: "+371", LB: "+961", LS: "+266", LR: "+231", LY: "+218", LI: "+423", LT: "+370",
  LU: "+352", MG: "+261", MW: "+265", MY: "+60", MV: "+960", ML: "+223", MT: "+356", MH: "+692",
  MR: "+222", MU: "+230", MX: "+52", FM: "+691", MD: "+373", MC: "+377", MN: "+976", ME: "+382",
  MA: "+212", MZ: "+258", MM: "+95", NA: "+264", NR: "+674", NP: "+977", NL: "+31", NZ: "+64",
  NI: "+505", NE: "+227", NG: "+234", KP: "+850", MK: "+389", NO: "+47", OM: "+968", PK: "+92",
  PW: "+680", PA: "+507", PG: "+675", PY: "+595", PE: "+51", PH: "+63", PL: "+48", PT: "+351",
  QA: "+974", RO: "+40", RU: "+7", RW: "+250", KN: "+1869", LC: "+1758", VC: "+1784", WS: "+685",
  SM: "+378", ST: "+239", SA: "+966", SN: "+221", RS: "+381", SC: "+248", SL: "+232", SG: "+65",
  SK: "+421", SI: "+386", SB: "+677", SO: "+252", ZA: "+27", KR: "+82", SS: "+211", ES: "+34",
  LK: "+94", SD: "+249", SR: "+597", SE: "+46", CH: "+41", SY: "+963", TW: "+886", TJ: "+992",
  TZ: "+255", TH: "+66", TL: "+670", TG: "+228", TO: "+676", TT: "+1868", TN: "+216", TR: "+90",
  TM: "+993", TV: "+688", UG: "+256", UA: "+380", AE: "+971", GB: "+44", US: "+1", UY: "+598",
  UZ: "+998", VU: "+678", VA: "+379", VE: "+58", VN: "+84", YE: "+967", ZM: "+260", ZW: "+263",
};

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
const countrySchema = z.string().length(2, { message: "Please select a country" });
const phoneSchema = z.string()
  .min(4, { message: "Phone number is required" })
  .max(15, { message: "Phone number too long" })
  .regex(/^[0-9]+$/, { message: "Please enter digits only (without country code)" });

const AuthPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [country, setCountry] = useState("");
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

  // Get dial code for selected country
  const dialCode = country ? countryDialCodes[country] || "" : "";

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

        const countryValidation = countrySchema.safeParse(country);
        if (!countryValidation.success) {
          throw new Error(countryValidation.error.errors[0].message);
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
        
        // Format full phone number with country dial code
        const fullPhoneNumber = `${dialCode}${phone}`;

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
                phone: fullPhoneNumber,
                country: country,
              }
            },
          }),
          12000,
          'Request timed out'
        );
        
        // Check if email confirmation is required (session will be null)
        if (data?.user && !data?.session) {
          // Email confirmation is enabled - show helpful message
          toast({ 
            title: "Check your email",
            description: "We sent you a confirmation link. Please check your inbox.",
          });
          setLoading(false);
          return; // Don't proceed - wait for email confirmation
        }
        
        if (error) {
          throw error;
        }
        
        // Update profile with phone and country in background
        if (data?.user) {
          supabase
            .from('profiles')
            .update({ 
              recovery_phone: fullPhoneNumber,
              country: country,
              first_name: firstName,
              last_name: lastName,
              full_name: fullName.trim(),
            })
            .eq('id', data.user.id)
            .then(() => {});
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
              <div>
                <CountrySelector
                  value={country}
                  onChange={(val) => { setCountry(val); clearError(); }}
                  disabled={loading}
                />
              </div>
            )}
            {mode === "signup" && (
              <div className="flex gap-2">
                <div className="flex items-center justify-center h-11 px-3 bg-muted border border-border rounded-md text-sm text-muted-foreground min-w-[60px]">
                  {dialCode || "+---"}
                </div>
                <Input 
                  type="tel"
                  placeholder="Phone number"
                  value={phone}
                  onChange={(e) => { 
                    // Only allow digits
                    const digits = e.target.value.replace(/\D/g, '');
                    setPhone(digits); 
                    clearError(); 
                  }}
                  required
                  maxLength={12}
                  disabled={loading || !country}
                  className="h-11 flex-1"
                />
              </div>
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
