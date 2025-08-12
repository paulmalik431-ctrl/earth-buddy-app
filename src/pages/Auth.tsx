import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";

const AuthPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signup");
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

  const handleSubmit = async (e: React.FormEvent) => {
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

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4">
      <section className="w-full max-w-md rounded-2xl border bg-card p-6 shadow">
        <h1 className="text-2xl font-bold text-foreground mb-1">{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
        <p className="text-muted-foreground mb-6">{location?.state?.result ? `Your footprint estimate: ${location.state.result} Tons CO₂e` : ""}</p>
        <Button type="button" variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={loading}>
          Continue with Google
        </Button>
        <Separator className="my-4" />
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Email</label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
          </div>
          <div>
            <label className="block text-sm mb-1">Password</label>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Please wait..." : mode === "signup" ? "Sign up" : "Log in"}
          </Button>
        </form>
        <div className="mt-4 text-center text-sm">
          {mode === "signup" ? (
            <span>
              Already have an account? {" "}
              <button className="text-primary underline-offset-4 hover:underline" onClick={() => setMode("signin")}>Log in</button>
            </span>
          ) : (
            <span>
              New here? {" "}
              <button className="text-primary underline-offset-4 hover:underline" onClick={() => setMode("signup")}>Create account</button>
            </span>
          )}
        </div>
      </section>
    </main>
  );
};

export default AuthPage;
