import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { ArrowLeft, Mail, CheckCircle } from "lucide-react";
import ecoLogoAsset from "@/assets/eco-logo.png.asset.json";

const ecoLogo = ecoLogoAsset.url;

const emailSchema = z.string().email({ message: "Invalid email address" }).max(255);

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const emailValidation = emailSchema.safeParse(email);
      if (!emailValidation.success) {
        throw new Error(emailValidation.error.errors[0].message);
      }

      const redirectUrl = `${window.location.origin}/reset-password`;

      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: redirectUrl,
      });

      // Always show success for privacy (don't reveal if email exists)
      if (error) {
        console.error("Password reset error:", error);
      }
      
      setSubmitted(true);
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <main className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
        <div className="mb-8 flex flex-col items-center">
          <img
            src={ecoLogo}
            alt="Eco App Logo"
            className="w-24 h-24 object-contain mb-3"
          />
        </div>

        <section className="w-full max-w-sm">
          <div className="rounded-xl border border-border bg-card p-6 text-center">
            <CheckCircle className="w-16 h-16 text-primary mx-auto mb-4" />
            <h1 className="text-xl font-semibold text-foreground mb-2">
              Check your email
            </h1>
            <p className="text-sm text-muted-foreground mb-6">
              If an account exists for {email}, we've sent a password reset link.
              Please check your inbox and spam folder.
            </p>
            <Link to="/auth">
              <Button variant="outline" className="w-full">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to login
              </Button>
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      <div className="mb-8 flex flex-col items-center">
        <img
          src={ecoLogo}
          alt="Eco App Logo"
          className="w-24 h-24 object-contain mb-3"
        />
        <h1 className="text-2xl font-semibold text-foreground">Forgot Password</h1>
      </div>

      <section className="w-full max-w-sm">
        <div className="rounded-xl border border-border bg-card p-6">
          <p className="text-sm text-muted-foreground mb-4 text-center">
            Enter your email address and we'll send you a link to reset your password.
          </p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                maxLength={255}
                disabled={loading}
                className="h-11 pl-10"
              />
            </div>
            <Button
              type="submit"
              className="w-full h-11 font-semibold"
              disabled={loading}
            >
              {loading ? "Sending..." : "Send reset link"}
            </Button>
          </form>
        </div>

        <div className="mt-4 rounded-xl border border-border bg-card p-4 text-center">
          <Link
            to="/auth"
            className="text-sm text-primary font-semibold hover:opacity-80 transition-opacity inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to login
          </Link>
        </div>
      </section>
    </main>
  );
};

export default ForgotPasswordPage;