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
import { useLanguage, languages } from "@/contexts/LanguageContext";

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

// Country to language mapping (primary language only, no duplicates)
const countryToLanguage: Record<string, string> = {
  // English-speaking countries
  US: "en", GB: "en", AU: "en", NZ: "en", IE: "en", ZA: "en", NG: "en", GH: "en", KE: "en", UG: "en", TZ: "en", ZM: "en", ZW: "en", JM: "en", TT: "en", SG: "en", PH: "en",
  // Spanish-speaking countries
  ES: "es", MX: "es", AR: "es", CO: "es", PE: "es", VE: "es", CL: "es", EC: "es", GT: "es", CU: "es", BO: "es", DO: "es", HN: "es", PY: "es", SV: "es", NI: "es", CR: "es", PA: "es", UY: "es",
  // French-speaking countries
  FR: "fr", SN: "fr", CI: "fr", ML: "fr", BF: "fr", NE: "fr", TG: "fr", BJ: "fr", CM: "fr", MG: "fr", HT: "fr",
  // Portuguese-speaking countries
  BR: "pt", PT: "pt", AO: "pt", MZ: "pt", GW: "pt", CV: "pt", ST: "pt",
  // German-speaking countries
  DE: "de", AT: "de", LI: "de",
  // Multilingual countries (pick primary)
  CA: "en", CH: "de", BE: "fr",
  // Chinese
  CN: "zh", TW: "zh", HK: "zh", MO: "zh",
  // Japanese & Korean
  JP: "ja",
  KR: "ko", KP: "ko",
  // Russian
  RU: "ru", BY: "ru", KG: "ru",
  // Arabic
  SA: "ar", EG: "ar", IQ: "ar", MA: "ar", DZ: "ar", SD: "ar", YE: "ar", SY: "ar", TN: "ar", JO: "ar", AE: "ar", LB: "ar", LY: "ar", OM: "ar", KW: "ar", QA: "ar", BH: "ar",
  // South Asian
  IN: "hi", NP: "ne", BD: "bn", PK: "ur", LK: "si",
  // Southeast Asian
  ID: "id", MY: "ms", BN: "ms", TH: "th", VN: "vi", MM: "my", KH: "km", LA: "lo",
  // Other European
  TR: "tr", PL: "pl", NL: "nl", SE: "sv", NO: "no", DK: "da", FI: "fi", IS: "is", CZ: "cs", SK: "sk", HU: "hu", RO: "ro", MD: "ro", BG: "bg", HR: "hr", RS: "sr", BA: "sr", ME: "sr", SI: "sl", EE: "et", LV: "lv", LT: "lt", GR: "el", CY: "el",
  // Middle East & Central Asia
  IL: "he", IR: "fa", AF: "fa", GE: "ka", AM: "hy", AZ: "az", KZ: "ru", UZ: "uz", TM: "tk", TJ: "tg", MN: "mn",
  // African
  ET: "am",
};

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
  const [mode, setMode] = useState<"signin" | "signup">("signup"); // Default to signup for new users
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { changeLanguage } = useLanguage();
  
  // Get referral code from URL if present
  const referralCode = searchParams.get("ref");

  // Get dial code for selected country
  const dialCode = country ? countryDialCodes[country] || "" : "";

  // Clear inline error when user starts typing
  const clearError = useCallback(() => {
    if (inlineError) setInlineError(null);
  }, [inlineError]);

  // Auto-set language when country changes
  useEffect(() => {
    if (country && countryToLanguage[country]) {
      const langCode = countryToLanguage[country];
      const matchedLang = languages.find(l => l.code === langCode);
      if (matchedLang) {
        changeLanguage(matchedLang);
      }
    }
  }, [country, changeLanguage]);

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
        {mode === "signup" && (
          <p className="text-sm text-muted-foreground mt-1">Join the climate action movement</p>
        )}
      </div>

      {/* Auth Card */}
      <section className="w-full max-w-sm">
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          {/* Mode-specific header */}
          <h2 className="text-lg font-semibold text-center mb-4 text-foreground">
            {mode === "signup" ? "Create your account" : "Welcome back"}
          </h2>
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
              className="w-full h-12 font-semibold text-base" 
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  {mode === "signup" ? "Creating account..." : "Signing in..."}
                </>
              ) : (
                mode === "signup" ? "Create Account" : "Log in"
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
                disabled={loading}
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
                disabled={loading}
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
