import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CountrySelector } from "@/components/CountrySelector";
import { z } from "zod";
import { Session, User } from "@supabase/supabase-js";

// Validation schemas
const emailSchema = z.string().email({ message: "Invalid email address" }).max(255);
const passwordSchema = z.string().min(8, { message: "Password must be at least 8 characters" }).max(72);
const phoneSchema = z.string().regex(/^\+[1-9]\d{1,14}$/, { message: "Phone must be in E.164 format (e.g., +1234567890)" });
const otpSchema = z.string().length(6, { message: "OTP must be 6 digits" }).regex(/^\d+$/, { message: "OTP must be numeric" });
const nameSchema = z.string().trim().min(1, { message: "Name is required" }).max(100);
const countrySchema = z.string().length(2, { message: "Please select a country" });

const AuthPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [country, setCountry] = useState("");
  const [recoveryPhone, setRecoveryPhone] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [authMethod, setAuthMethod] = useState<"email" | "phone">("email");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation() as any;

  useEffect(() => {
    document.title = mode === "signup" ? "Create account – Eco App" : "Log in – Eco App";
  }, [mode]);

  // Auth state management with session and user
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, currentSession) => {
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      
      if (currentSession?.user) {
        // Check if profile completion is needed
        setTimeout(() => {
          checkProfileCompletion(currentSession.user.id);
        }, 0);
      }
    });
    
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      
      if (currentSession?.user) {
        // Check if profile completion is needed
        setTimeout(() => {
          checkProfileCompletion(currentSession.user.id);
        }, 0);
      }
    });
    
    return () => subscription.unsubscribe();
  }, [navigate]);

  const checkProfileCompletion = async (userId: string) => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('first_name, last_name, country')
        .eq('id', userId)
        .single();

      // If any required field is missing, redirect to profile completion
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

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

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
        // Validate first name and last name for signup
        const firstNameValidation = nameSchema.safeParse(firstName);
        if (!firstNameValidation.success) {
          throw new Error("First name: " + firstNameValidation.error.errors[0].message);
        }
        
        const lastNameValidation = nameSchema.safeParse(lastName);
        if (!lastNameValidation.success) {
          throw new Error("Last name: " + lastNameValidation.error.errors[0].message);
        }

        // Validate country for signup
        const countryValidation = countrySchema.safeParse(country);
        if (!countryValidation.success) {
          throw new Error(countryValidation.error.errors[0].message);
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { 
            emailRedirectTo: `${window.location.origin}/home`,
            data: {
              first_name: firstName,
              last_name: lastName,
              full_name: `${firstName} ${lastName}`,
              country: country,
              recovery_phone: recoveryPhone || null,
            }
          },
        });
        
        if (error) {
          if (error.message.includes("already registered")) {
            throw new Error("This email is already registered. Please log in instead.");
          }
          throw error;
        }
        
        // If user is immediately confirmed (email confirmation disabled)
        if (data.session) {
          toast({ 
            title: "Account created successfully!", 
            description: "Welcome to Eco App" 
          });
          // Profile will be checked by auth state listener
        } else {
          // Email confirmation is required
          toast({ 
            title: "Verify your email", 
            description: "We sent you a confirmation link. Check your inbox." 
          });
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        
        if (error) {
          if (error.message.includes("Invalid login credentials")) {
            throw new Error("Invalid email or password. Please try again.");
          }
          throw error;
        }
        
        toast({ title: "Welcome back!" });
        // Profile check will be handled by auth state listener
      }
    } catch (err: any) {
      toast({ 
        title: "Authentication error", 
        description: err.message || "An unexpected error occurred", 
        variant: "destructive" 
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!otpSent) {
        // Validate phone number
        const phoneValidation = phoneSchema.safeParse(phone);
        if (!phoneValidation.success) {
          throw new Error(phoneValidation.error.errors[0].message);
        }

        // Send OTP to phone number
        const { error } = await supabase.auth.signInWithOtp({
          phone: phone,
        });
        
        if (error) {
          if (error.message.includes("Twilio") || error.message.includes("SMS")) {
            throw new Error("SMS service not configured. Please contact support or use email authentication.");
          }
          throw error;
        }
        
        setOtpSent(true);
        toast({ 
          title: "OTP Sent", 
          description: "Check your phone for the 6-digit verification code." 
        });
      } else {
        // Validate OTP
        const otpValidation = otpSchema.safeParse(otp);
        if (!otpValidation.success) {
          throw new Error(otpValidation.error.errors[0].message);
        }

        // Verify OTP
        const { error } = await supabase.auth.verifyOtp({
          phone: phone,
          token: otp,
          type: 'sms',
        });
        
        if (error) {
          if (error.message.includes("expired")) {
            throw new Error("OTP has expired. Please request a new code.");
          }
          if (error.message.includes("invalid")) {
            throw new Error("Invalid verification code. Please try again.");
          }
          throw error;
        }
        
        toast({ title: "Welcome!" });
        // Profile check will be handled by auth state listener
      }
    } catch (err: any) {
      toast({ 
        title: "Phone authentication error", 
        description: err.message || "An unexpected error occurred", 
        variant: "destructive" 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/home`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });
      
      if (error) {
        if (error.message.includes("not enabled")) {
          throw new Error("Google sign-in is not configured. Please contact support or use email authentication.");
        }
        throw error;
      }
    } catch (err: any) {
      toast({ 
        title: 'Google sign-in failed', 
        description: err.message || "An unexpected error occurred", 
        variant: 'destructive' 
      });
    } finally {
      setLoading(false);
    }
  };

  const resetPhoneFlow = () => {
    setOtpSent(false);
    setOtp("");
  };

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4">
      <section className="w-full max-w-md rounded-2xl border bg-card p-6 shadow">
        <h1 className="text-2xl font-bold text-foreground mb-1">
          {mode === "signup" ? "Create your account" : "Welcome back"}
        </h1>
        <p className="text-muted-foreground mb-6">
          {location?.state?.result ? `Your footprint estimate: ${location.state.result} Tons CO₂e` : ""}
        </p>
        
        {/* Google Sign In */}
        <Button type="button" variant="outline" className="w-full mb-4" onClick={handleGoogleSignIn} disabled={loading}>
          Continue with Google
        </Button>
        
        <Separator className="my-4" />
        
        {/* Email/Phone Tabs */}
        <Tabs value={authMethod} onValueChange={(value: "email" | "phone") => {
          setAuthMethod(value);
          resetPhoneFlow();
        }}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="email">Email</TabsTrigger>
            <TabsTrigger value="phone">Phone</TabsTrigger>
          </TabsList>
          
          <TabsContent value="email">
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              {mode === "signup" && (
                <>
                  <div>
                    <Label htmlFor="firstName" className="text-sm">First Name</Label>
                    <Input 
                      id="firstName"
                      type="text" 
                      value={firstName} 
                      onChange={(e) => setFirstName(e.target.value)} 
                      required 
                      maxLength={100}
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <Label htmlFor="lastName" className="text-sm">Last Name</Label>
                    <Input 
                      id="lastName"
                      type="text" 
                      value={lastName} 
                      onChange={(e) => setLastName(e.target.value)} 
                      required 
                      maxLength={100}
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <Label htmlFor="country" className="text-sm">Country</Label>
                    <CountrySelector
                      value={country}
                      onChange={setCountry}
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <Label htmlFor="recoveryPhone" className="text-sm">Recovery Phone (Optional)</Label>
                    <Input 
                      id="recoveryPhone"
                      type="tel" 
                      value={recoveryPhone} 
                      onChange={(e) => setRecoveryPhone(e.target.value)} 
                      maxLength={20}
                      disabled={loading}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Include country code for account recovery
                    </p>
                  </div>
                </>
              )}
              <div>
                <Label htmlFor="email" className="text-sm">Email</Label>
                <Input 
                  id="email"
                  type="email" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  required 
                  maxLength={255}
                  disabled={loading}
                />
              </div>
              <div>
                <Label htmlFor="password" className="text-sm">Password</Label>
                <Input 
                  id="password"
                  type="password" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  required 
                  minLength={8}
                  maxLength={72}
                  disabled={loading}
                />
                {mode === "signup" && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Minimum 8 characters
                  </p>
                )}
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Please wait..." : mode === "signup" ? "Sign up" : "Log in"}
              </Button>
            </form>
          </TabsContent>
          
          <TabsContent value="phone">
            <form onSubmit={handlePhoneSubmit} className="space-y-4">
              <div>
                <Label htmlFor="phone" className="text-sm">Phone Number</Label>
                <Input 
                  id="phone"
                  type="tel" 
                  value={phone} 
                  onChange={(e) => setPhone(e.target.value)} 
                  required 
                  disabled={otpSent || loading}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Include country code (e.g., +1 for US)
                </p>
              </div>
              
              {otpSent && (
                <div>
                  <Label htmlFor="otp" className="text-sm">Verification Code</Label>
                  <Input 
                    id="otp"
                    type="text" 
                    value={otp} 
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} 
                    required 
                    maxLength={6}
                    disabled={loading}
                  />
                </div>
              )}
              
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Please wait..." : otpSent ? "Verify Code" : "Send Code"}
              </Button>
              
              {otpSent && (
                <Button 
                  type="button" 
                  variant="ghost" 
                  className="w-full" 
                  onClick={resetPhoneFlow}
                  disabled={loading}
                >
                  Change Phone Number
                </Button>
              )}
            </form>
          </TabsContent>
        </Tabs>
        
        <div className="mt-4 text-center text-sm">
          {mode === "signup" ? (
            <span>
              Already have an account?{" "}
              <button 
                className="text-primary underline-offset-4 hover:underline" 
                onClick={() => {
                  setMode("signin");
                  resetPhoneFlow();
                }}
              >
                Log in
              </button>
            </span>
          ) : (
            <span>
              New here?{" "}
              <button 
                className="text-primary underline-offset-4 hover:underline" 
                onClick={() => {
                  setMode("signup");
                  resetPhoneFlow();
                }}
              >
                Create account
              </button>
            </span>
          )}
        </div>
      </section>
    </main>
  );
};

export default AuthPage;
