import { useEffect, useState, useCallback, useRef } from "react";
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
import { CountrySelector } from "@/components/CountrySelector";
import { useLanguage } from "@/contexts/LanguageContext";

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
  const [showPassword, setShowPassword] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t, setLanguageByCountry } = useLanguage();
  const isRedirectingRef = useRef(false);
  
  const referralCode = searchParams.get("ref");
  const dialCode = country ? countryDialCodes[country] || "" : "";

  const handleGoogleSignIn = async () => {
    if (loading) return;
    setLoading(true);
    setInlineError(null);
    try {
      if (referralCode) localStorage.setItem("referral_code", referralCode);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
        redirectTo: `${window.location.origin}/profile-completion`,
        },
      });
      if (error) throw error;
    } catch (err: unknown) {
      setInlineError(getUserFriendlyError(err));
      setTimeout(() => setInlineError(null), 5000);
      setLoading(false);
    }
  };

  const clearError = useCallback(() => {
    if (inlineError) setInlineError(null);
  }, [inlineError]);

  useEffect(() => {
    if (country) setLanguageByCountry(country);
  }, [country, setLanguageByCountry]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, currentSession) => {
      if (event === 'SIGNED_IN' && currentSession?.user && !isRedirectingRef.current) {
        isRedirectingRef.current = true;
        handlePostSignup(currentSession.user);
      }
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  const handlePostSignup = async (signedInUser: User) => {
    // Process referral in background
    const storedReferralCode = localStorage.getItem("referral_code");
    if (storedReferralCode) {
      try {
        const { data: inviter } = await supabase
          .from("profiles").select("id").eq("referral_code", storedReferralCode).maybeSingle();
        if (inviter) {
          const authToken = (await supabase.auth.getSession()).data.session?.access_token;
          await fetch('https://wihlzxhvqjjacictzzjb.supabase.co/functions/v1/award-referral-boost', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${authToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ inviter_id: inviter.id, invitee_id: signedInUser.id, action: 'record_signup' }),
          });
        }
        localStorage.removeItem("referral_code");
      } catch (error) { console.debug("Referral processing error:", error); }
    }
    
    // Check profile completeness before deciding where to navigate
    try {
      const { data: profile } = await supabase.from('profiles').select('first_name, last_name, country')
        .eq('id', signedInUser.id).single();
      if (!profile?.first_name || !profile?.last_name || !profile?.country) {
        navigate("/profile-completion", { replace: true });
        return;
      }
    } catch { /* fall through to home */ }
    
    navigate("/home", { replace: true });
  };

  const checkProfileCompletion = async (userId: string) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      const { data: profile } = await supabase.from('profiles').select('first_name, last_name, country')
        .eq('id', userId).abortSignal(controller.signal).single();
      clearTimeout(timeoutId);
      if (!profile?.first_name || !profile?.last_name || !profile?.country) {
        navigate("/profile-completion", { replace: true });
      }
    } catch (error) { console.debug("Profile check error:", error); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setInlineError(null);

    try {
      const emailValidation = emailSchema.safeParse(email);
      if (!emailValidation.success) throw new Error(emailValidation.error.errors[0].message);
      const passwordValidation = passwordSchema.safeParse(password);
      if (!passwordValidation.success) throw new Error(passwordValidation.error.errors[0].message);

      if (mode === "signup") {
        const nameValidation = nameSchema.safeParse(fullName);
        if (!nameValidation.success) throw new Error(nameValidation.error.errors[0].message);
        const countryValidation = countrySchema.safeParse(country);
        if (!countryValidation.success) throw new Error(countryValidation.error.errors[0].message);
        const phoneValidation = phoneSchema.safeParse(phone);
        if (!phoneValidation.success) throw new Error(phoneValidation.error.errors[0].message);

        if (referralCode) localStorage.setItem("referral_code", referralCode);
        await clearAuthState();

        const nameParts = fullName.trim().split(" ");
        const firstName = nameParts[0] || "";
        const lastName = nameParts.slice(1).join(" ") || "";
        const fullPhoneNumber = `${dialCode}${phone}`;

        const { data, error } = await withTimeout(
          supabase.auth.signUp({
            email, password,
            options: { 
              emailRedirectTo: `${window.location.origin}/profile-completion`,
              data: { first_name: firstName, last_name: lastName, full_name: fullName.trim(), phone: fullPhoneNumber, country },
            },
          }), 12000, 'Request timed out'
        );
        
        if (data?.user && !data?.session) {
          toast({ title: t('auth.checkEmail'), description: t('auth.confirmationSent') });
          setLoading(false);
          return;
        }
        if (error) throw error;
        
        if (data?.user) {
          supabase.from('profiles').update({ 
            recovery_phone: fullPhoneNumber, country, first_name: firstName, last_name: lastName, full_name: fullName.trim(),
          }).eq('id', data.user.id).then(() => {});
        }
        toast({ title: t('auth.welcomeToEco'), description: referralCode ? t('auth.referralBonus') : undefined });
      } else {
        await clearAuthState();
        const { error } = await withTimeout(
          supabase.auth.signInWithPassword({ email, password }), 12000, 'Request timed out'
        );
        if (error) throw error;
        toast({ title: t('auth.welcomeBack') });
      }
    } catch (err: unknown) {
      const friendlyMessage = getUserFriendlyError(err);
      setInlineError(friendlyMessage);
      setTimeout(() => setInlineError(null), 5000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background flex flex-col items-center justify-center px-5">
      {/* Logo - compact */}
      <div className="mb-10 flex flex-col items-center">
        <img 
          src={ecoLogo} 
          alt="Eco App" 
          className="w-20 h-20 object-contain"
          loading="eager"
          decoding="sync"
        />
        <h1 className="text-2xl font-bold text-foreground mt-2 tracking-tight">Eco App</h1>
      </div>

      {/* Auth Form - clean, minimal */}
      <section className="w-full max-w-sm">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "signup" && (
            <>
              <Input 
                type="text"
                placeholder={t('auth.fullName')}
                value={fullName}
                onChange={(e) => { setFullName(e.target.value); clearError(); }}
                required
                maxLength={100}
                disabled={loading}
                className="h-12 rounded-xl bg-muted/50 border-border text-base"
                autoComplete="name"
              />
              <CountrySelector
                value={country}
                onChange={(val) => { setCountry(val); clearError(); }}
                disabled={loading}
              />
              <div className="flex gap-2">
                <div className="flex items-center justify-center h-12 px-3 bg-muted/50 border border-border rounded-xl text-sm text-muted-foreground min-w-[64px] font-medium">
                  {dialCode || "+---"}
                </div>
                <Input 
                  type="tel"
                  placeholder={t('auth.phone')}
                  value={phone}
                  onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '')); clearError(); }}
                  required
                  maxLength={12}
                  disabled={loading || !country}
                  className="h-12 rounded-xl bg-muted/50 border-border text-base flex-1"
                  autoComplete="tel"
                />
              </div>
            </>
          )}

          <Input 
            type="email"
            placeholder={t('auth.email')}
            value={email}
            onChange={(e) => { setEmail(e.target.value); clearError(); }}
            required
            maxLength={255}
            disabled={loading}
            className="h-12 rounded-xl bg-muted/50 border-border text-base"
            autoComplete="email"
          />

          <div className="relative">
            <Input 
              type={showPassword ? "text" : "password"}
              placeholder={t('auth.password')}
              value={password}
              onChange={(e) => { setPassword(e.target.value); clearError(); }}
              required
              minLength={8}
              maxLength={72}
              disabled={loading}
              className="h-12 rounded-xl bg-muted/50 border-border text-base pr-11"
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          
          {inlineError && (
            <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-4 py-2.5 text-sm text-destructive">
              {inlineError}
            </div>
          )}
          
          <Button 
            type="submit" 
            className="w-full h-12 font-semibold text-base rounded-xl mt-1" 
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              mode === "signup" ? "Create Account" : "Log In"
            )}
          </Button>
          
          {mode === "signin" && (
            <div className="text-center">
              <Link 
                to="/forgot-password" 
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                {t('auth.forgotPassword')}
              </Link>
            </div>
          )}

          {/* Divider */}
          <div className="flex items-center gap-3 my-2">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted-foreground">OR</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Google Sign-In */}
          <Button
            type="button"
            variant="outline"
            className="w-full h-12 rounded-xl text-base font-medium gap-3"
            disabled={loading}
            onClick={handleGoogleSignIn}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Continue with Google
          </Button>
        </form>

        {/* Toggle login/signup */}
        <div className="mt-6 text-center">
          {mode === "signin" ? (
            <p className="text-sm text-muted-foreground">
              {t('auth.noAccount')}{" "}
              <button 
                className="text-primary font-semibold" 
                onClick={() => { setMode("signup"); clearError(); }}
                disabled={loading}
              >
                {t('auth.signup')}
              </button>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t('auth.haveAccount')}{" "}
              <button 
                className="text-primary font-semibold" 
                onClick={() => { setMode("signin"); clearError(); }}
                disabled={loading}
              >
                {t('auth.login')}
              </button>
            </p>
          )}
        </div>

        <div className="mt-6 text-center">
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {t('auth.agreeTerms')}{' '}
            <Link to="/privacy-policy" className="text-primary hover:underline">{t('auth.privacyPolicy')}</Link>
            {' & '}
            <Link to="/privacy-policy" className="text-primary hover:underline">{t('auth.termsOfService')}</Link>
          </p>
        </div>
      </section>
    </main>
  );
};

export default AuthPage;
