import { useEffect, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { Session, User } from "@supabase/supabase-js";
import { Eye, EyeOff } from "lucide-react";
import ecoLogo from "@/assets/eco-logo.png";

// Validation schemas
const emailSchema = z.string().email({ message: "Invalid email address" }).max(255);
const passwordSchema = z.string().min(8, { message: "Password must be at least 8 characters" }).max(72);
const nameSchema = z.string().trim().min(1, { message: "Name is required" }).max(100);
const phoneSchema = z.string()
  .min(10, { message: "Phone number must be at least 10 digits" })
  .max(15, { message: "Phone number too long" })
  .regex(/^\+?[0-9]+$/, { message: "Invalid phone number format" });

const AuthPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  // Get referral code from URL if present
  const referralCode = searchParams.get("ref");

  useEffect(() => {
    document.title = mode === "signup" ? "Sign up – Eco App" : "Log in – Eco App";
  }, [mode]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, currentSession) => {
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      
      if (currentSession?.user) {
        setTimeout(() => {
          handlePostSignup(currentSession.user);
        }, 0);
      }
    });
    
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      
      if (currentSession?.user) {
        setTimeout(() => {
          checkProfileCompletion(currentSession.user.id);
        }, 0);
      }
    });
    
    return () => subscription.unsubscribe();
  }, [navigate]);

  const handlePostSignup = async (signedInUser: User) => {
    // Check if this is a new signup with a referral code
    const storedReferralCode = localStorage.getItem("referral_code");
    
    if (storedReferralCode) {
      try {
        // Find the inviter by referral code
        const { data: inviter } = await supabase
          .from("users")
          .select("id")
          .eq("referral_code", storedReferralCode)
          .maybeSingle();

        if (inviter) {
          // Award boost time to both users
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
        console.error("Error processing referral:", error);
      }
    }
    
    checkProfileCompletion(signedInUser.id);
  };

  const checkProfileCompletion = async (userId: string) => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('first_name, last_name, country')
        .eq('id', userId)
        .single();

      if (!profile?.first_name || !profile?.last_name || !profile?.country) {
        navigate("/profile-completion");
      } else {
        navigate("/home");
      }
    } catch (error) {
      console.error("Error checking profile:", error);
      navigate("/home");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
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

        const nameParts = fullName.trim().split(" ");
        const firstName = nameParts[0] || "";
        const lastName = nameParts.slice(1).join(" ") || "";

        const { data, error } = await supabase.auth.signUp({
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
        });
        
        if (error) {
          if (error.message.includes("already registered")) {
            throw new Error("This email is already registered. Please log in instead.");
          }
          throw error;
        }
        
        // Update profile with phone number
        if (data.user) {
          await supabase
            .from('profiles')
            .update({ recovery_phone: phone })
            .eq('id', data.user.id);
        }
        
        if (data.session) {
          toast({ 
            title: "Welcome to Eco App!",
            description: referralCode ? "You've been referred! You'll both get bonus boost time." : undefined
          });
        } else {
          toast({ 
            title: "Check your email", 
            description: "We sent you a confirmation link." 
          });
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        
        if (error) {
          if (error.message.includes("Invalid login credentials")) {
            throw new Error("Invalid email or password.");
          }
          throw error;
        }
        
        toast({ title: "Welcome back!" });
      }
    } catch (err: any) {
      toast({ 
        title: "Error", 
        description: err.message || "Something went wrong", 
        variant: "destructive" 
      });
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
                onChange={(e) => setFullName(e.target.value)}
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
                onChange={(e) => setPhone(e.target.value)}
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
              onChange={(e) => setEmail(e.target.value)}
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
                onChange={(e) => setPassword(e.target.value)}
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
            <Button 
              type="submit" 
              className="w-full h-11 font-semibold" 
              disabled={loading}
            >
              {loading ? "Please wait..." : mode === "signup" ? "Sign up" : "Log in"}
            </Button>
            
            {mode === "signin" && (
              <div className="text-center">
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
                onClick={() => setMode("signup")}
              >
                Sign up
              </button>
            </span>
          ) : (
            <span className="text-sm text-foreground">
              Have an account?{" "}
              <button 
                className="text-primary font-semibold hover:opacity-80 transition-opacity" 
                onClick={() => setMode("signin")}
              >
                Log in
              </button>
            </span>
          )}
        </div>
      </section>
    </main>
  );
};

export default AuthPage;
