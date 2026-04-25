import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate, useSearchParams, useLocation, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { User } from "@supabase/supabase-js";
import { Eye, EyeOff, Loader2, ArrowLeft, Mail } from "lucide-react";
import {
  clearAuthState,
  getUserFriendlyError,
  withTimeout,
} from "@/lib/authHelpers";

const emailSchema = z.string().email({ message: "Please enter a valid email" }).max(255);
const passwordSchema = z.string().min(8, { message: "Password must be at least 8 characters" }).max(72);
const nameSchema = z.string().trim().min(1, { message: "Name is required" }).max(100);

type Screen = "signup" | "signin" | "verify";

const inputClass =
  "h-[56px] w-full rounded-[14px] text-white text-base placeholder:text-white/40 focus-visible:ring-1 focus-visible:ring-[#00cc44]";
const inputStyle: React.CSSProperties = {
  background: "#111111",
  border: "1px solid #222222",
  paddingLeft: 18,
  paddingRight: 18,
};

const primaryBtnStyle: React.CSSProperties = {
  background: "#00cc44",
  color: "#000000",
};

const AuthPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const isRedirectingRef = useRef(false);

  const initialMode: Screen =
    (location.state as { mode?: Screen } | null)?.mode === "signup" ? "signup" : "signin";
  const [screen, setScreen] = useState<Screen>(initialMode);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [verifiedEmail, setVerifiedEmail] = useState("");

  const referralCode = searchParams.get("ref");

  const clearError = useCallback(() => {
    if (inlineError) setInlineError(null);
  }, [inlineError]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, currentSession) => {
      if (event === "SIGNED_IN" && currentSession?.user && !isRedirectingRef.current) {
        isRedirectingRef.current = true;
        handlePostAuth(currentSession.user);
      }
    });
    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePostAuth = async (signedInUser: User) => {
    navigate("/home");

    const storedReferralCode = localStorage.getItem("referral_code");
    if (storedReferralCode) {
      try {
        const { data: inviter } = await supabase
          .from("profiles").select("id").eq("referral_code", storedReferralCode).maybeSingle();
        if (inviter) {
          const authToken = (await supabase.auth.getSession()).data.session?.access_token;
          await fetch("https://wihlzxhvqjjacictzzjb.supabase.co/functions/v1/award-referral-boost", {
            method: "POST",
            headers: { Authorization: `Bearer ${authToken}`, "Content-Type": "application/json" },
            body: JSON.stringify({ inviter_id: inviter.id, invitee_id: signedInUser.id, action: "record_signup" }),
          });
        }
        localStorage.removeItem("referral_code");
      } catch (error) {
        console.debug("Referral processing error:", error);
      }
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setInlineError(null);

    try {
      const nameValidation = nameSchema.safeParse(fullName);
      if (!nameValidation.success) throw new Error(nameValidation.error.errors[0].message);
      const emailValidation = emailSchema.safeParse(email);
      if (!emailValidation.success) throw new Error(emailValidation.error.errors[0].message);
      const passwordValidation = passwordSchema.safeParse(password);
      if (!passwordValidation.success) throw new Error(passwordValidation.error.errors[0].message);

      if (referralCode) localStorage.setItem("referral_code", referralCode);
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
            data: { first_name: firstName, last_name: lastName, full_name: fullName.trim() },
          },
        }),
        12000,
        "Request timed out",
      );

      // Email confirmation required
      if (data?.user && !data?.session) {
        setVerifiedEmail(email);
        setScreen("verify");
        setLoading(false);
        return;
      }
      if (error) throw error;

      if (data?.user) {
        supabase.from("profiles")
          .update({ first_name: firstName, last_name: lastName, full_name: fullName.trim() })
          .eq("id", data.user.id).then(() => {});
      }
    } catch (err: unknown) {
      const friendlyMessage = getUserFriendlyError(err);
      setInlineError(friendlyMessage);
      setTimeout(() => setInlineError(null), 5000);
    } finally {
      setLoading(false);
    }
  };

  const handleSignin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setInlineError(null);

    try {
      const emailValidation = emailSchema.safeParse(email);
      if (!emailValidation.success) throw new Error(emailValidation.error.errors[0].message);
      const passwordValidation = passwordSchema.safeParse(password);
      if (!passwordValidation.success) throw new Error(passwordValidation.error.errors[0].message);

      await clearAuthState();
      const { error } = await withTimeout(
        supabase.auth.signInWithPassword({ email, password }),
        12000,
        "Request timed out",
      );
      if (error) throw error;
    } catch (err: unknown) {
      const friendlyMessage = getUserFriendlyError(err);
      setInlineError(friendlyMessage);
      setTimeout(() => setInlineError(null), 5000);
    } finally {
      setLoading(false);
    }
  };

  const handleResendEmail = async () => {
    if (!verifiedEmail) return;
    try {
      await supabase.auth.resend({ type: "signup", email: verifiedEmail });
      toast({ title: "Email sent", description: "Check your inbox for the verification link." });
    } catch {
      toast({ title: "Could not resend", description: "Please try again in a moment.", variant: "destructive" });
    }
  };

  // ============== VERIFY EMAIL SCREEN ==============
  if (screen === "verify") {
    return (
      <main
        className="min-h-screen flex flex-col px-6 safe-top safe-bottom py-10 animate-fade-in"
        style={{ background: "#000000" }}
      >
        <div className="flex-1 flex flex-col items-center justify-center -mt-10 max-w-sm mx-auto w-full text-center">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
            style={{ background: "#00cc4422" }}
          >
            <Mail className="w-10 h-10" style={{ color: "#00cc44" }} strokeWidth={2} />
          </div>
          <h1 className="text-[24px] font-bold text-white tracking-tight">Check your email</h1>
          <p className="mt-3 text-[16px] text-white/50 leading-relaxed">
            We sent a verification link to{" "}
            <span className="text-white/80 font-medium break-all">{verifiedEmail}</span>
          </p>

          <div className="w-full mt-10 space-y-4">
            <Button
              onClick={() => { window.location.href = "mailto:"; }}
              className="w-full rounded-full h-14 text-base font-bold touch-manipulation active:scale-[0.97] transition-transform"
              style={primaryBtnStyle}
            >
              Open Email App
            </Button>

            <button
              type="button"
              onClick={handleResendEmail}
              className="block w-full text-center text-sm text-white/60 hover:text-white transition-colors py-2"
            >
              Resend email
            </button>
            <button
              type="button"
              onClick={() => { setScreen("signup"); setVerifiedEmail(""); }}
              className="block w-full text-center text-sm text-white/40 hover:text-white/70 transition-colors"
            >
              Wrong email? Go back
            </button>
          </div>
        </div>
      </main>
    );
  }

  // ============== SIGNUP SCREEN ==============
  if (screen === "signup") {
    return (
      <main
        className="min-h-screen flex flex-col px-6 safe-top safe-bottom py-6 animate-fade-in"
        style={{ background: "#000000" }}
      >
        <button
          type="button"
          onClick={() => navigate("/")}
          className="w-10 h-10 -ml-2 flex items-center justify-center rounded-full text-white/70 hover:text-white hover:bg-white/5 transition-colors"
          aria-label="Go back"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>

        <div className="flex-1 flex flex-col justify-center -mt-6 max-w-sm mx-auto w-full">
          <h1 className="text-[24px] font-bold text-white tracking-tight mb-8">
            Create your account
          </h1>

          <form onSubmit={handleSignup} className="space-y-3">
            <Input
              type="text"
              placeholder="Your full name"
              value={fullName}
              onChange={(e) => { setFullName(e.target.value); clearError(); }}
              required
              maxLength={100}
              disabled={loading}
              className={inputClass}
              style={inputStyle}
              autoComplete="name"
            />
            <Input
              type="email"
              inputMode="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => { setEmail(e.target.value); clearError(); }}
              required
              maxLength={255}
              disabled={loading}
              className={inputClass}
              style={inputStyle}
              autoComplete="email"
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
                className={`${inputClass} pr-12`}
                style={inputStyle}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white p-2"
                tabIndex={-1}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>

            {inlineError && (
              <div
                className="rounded-[14px] px-4 py-3 text-sm"
                style={{ background: "#ff3b3022", border: "1px solid #ff3b3044", color: "#ff8a80" }}
              >
                {inlineError}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="w-full rounded-full h-14 text-base font-bold touch-manipulation active:scale-[0.97] transition-transform mt-4"
              style={primaryBtnStyle}
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Continue"}
            </Button>

            <p className="text-center text-[12px] text-white/40 leading-relaxed pt-3 px-2">
              By continuing you agree to our{" "}
              <Link to="/privacy-policy" className="text-white/70 underline underline-offset-2">Terms</Link>
              {" "}and{" "}
              <Link to="/privacy-policy" className="text-white/70 underline underline-offset-2">Privacy Policy</Link>
            </p>
          </form>

          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => { setScreen("signin"); clearError(); }}
              disabled={loading}
              className="text-sm text-white/50 hover:text-white transition-colors"
            >
              Already have an account?{" "}
              <span className="text-white font-semibold">Log in</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  // ============== SIGNIN SCREEN ==============
  return (
    <main
      className="min-h-screen flex flex-col px-6 safe-top safe-bottom py-6 animate-fade-in"
      style={{ background: "#000000" }}
    >
      <button
        type="button"
        onClick={() => navigate("/")}
        className="w-10 h-10 -ml-2 flex items-center justify-center rounded-full text-white/70 hover:text-white hover:bg-white/5 transition-colors"
        aria-label="Go back"
      >
        <ArrowLeft className="w-6 h-6" />
      </button>

      <div className="flex-1 flex flex-col justify-center -mt-6 max-w-sm mx-auto w-full">
        <h1 className="text-[24px] font-bold text-white tracking-tight mb-8">
          Welcome back
        </h1>

        <form onSubmit={handleSignin} className="space-y-3">
          <Input
            type="email"
            inputMode="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => { setEmail(e.target.value); clearError(); }}
            required
            maxLength={255}
            disabled={loading}
            className={inputClass}
            style={inputStyle}
            autoComplete="email"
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
              className={`${inputClass} pr-12`}
              style={inputStyle}
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white p-2"
              tabIndex={-1}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

          {inlineError && (
            <div
              className="rounded-[14px] px-4 py-3 text-sm"
              style={{ background: "#ff3b3022", border: "1px solid #ff3b3044", color: "#ff8a80" }}
            >
              {inlineError}
            </div>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full rounded-full h-14 text-base font-bold touch-manipulation active:scale-[0.97] transition-transform mt-4"
            style={primaryBtnStyle}
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Log in"}
          </Button>

          <div className="text-center pt-2">
            <Link
              to="/forgot-password"
              className="text-sm text-white/60 hover:text-white transition-colors"
            >
              Forgot password?
            </Link>
          </div>
        </form>

        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => { setScreen("signup"); clearError(); }}
            disabled={loading}
            className="text-sm text-white/50 hover:text-white transition-colors"
          >
            New to Eco App?{" "}
            <span className="text-white font-semibold">Create account</span>
          </button>
        </div>
      </div>
    </main>
  );
};

export default AuthPage;
