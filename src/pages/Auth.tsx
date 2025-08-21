import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const AuthPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [authMethod, setAuthMethod] = useState<"email" | "phone">("email");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation() as any;

  useEffect(() => {
    document.title = mode === "signup" ? "Create account – Eco App" : "Log in – Eco App";
  }, [mode]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        navigate("/home");
      }
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) navigate("/home");
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/` },
        });
        if (error) throw error;
        toast({ title: "Verify your email", description: "We sent you a confirmation link." });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast({ title: "Welcome back" });
        navigate("/home");
      }
    } catch (err: any) {
      toast({ title: "Authentication error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!otpSent) {
        // Send OTP to phone number
        const { error } = await supabase.auth.signInWithOtp({
          phone: phone,
        });
        if (error) throw error;
        
        setOtpSent(true);
        toast({ 
          title: "OTP Sent", 
          description: "Check your phone for the verification code." 
        });
      } else {
        // Verify OTP
        const { error } = await supabase.auth.verifyOtp({
          phone: phone,
          token: otp,
          type: 'sms',
        });
        if (error) throw error;
        
        toast({ title: "Welcome!" });
        navigate("/home");
      }
    } catch (err: any) {
      toast({ 
        title: "Phone authentication error", 
        description: err.message, 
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
          redirectTo: window.location.origin,
        },
      });
      if (error) throw error;
    } catch (err: any) {
      toast({ title: 'Google sign-in failed', description: err.message, variant: 'destructive' });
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
              <div>
                <label className="block text-sm mb-1">Email</label>
                <Input 
                  type="email" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  required 
                  placeholder="you@example.com" 
                />
              </div>
              <div>
                <label className="block text-sm mb-1">Password</label>
                <Input 
                  type="password" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  required 
                  placeholder="••••••••" 
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Please wait..." : mode === "signup" ? "Sign up" : "Log in"}
              </Button>
            </form>
          </TabsContent>
          
          <TabsContent value="phone">
            <form onSubmit={handlePhoneSubmit} className="space-y-4">
              <div>
                <label className="block text-sm mb-1">Phone Number</label>
                <Input 
                  type="tel" 
                  value={phone} 
                  onChange={(e) => setPhone(e.target.value)} 
                  required 
                  placeholder="+1234567890"
                  disabled={otpSent}
                />
              </div>
              
              {otpSent && (
                <div>
                  <label className="block text-sm mb-1">Verification Code</label>
                  <Input 
                    type="text" 
                    value={otp} 
                    onChange={(e) => setOtp(e.target.value)} 
                    required 
                    placeholder="Enter 6-digit code"
                    maxLength={6}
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
