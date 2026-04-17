import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { CountrySelector } from "@/components/CountrySelector";
import { z } from "zod";

const nameSchema = z.string().trim().min(1, { message: "Name is required" }).max(100);
const countrySchema = z.string().length(2, { message: "Please select a country" });

const ProfileCompletion = () => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [country, setCountry] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Complete Your Profile – Eco App";
    checkExistingProfile();
  }, []);

  const checkExistingProfile = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) {
        navigate("/auth");
        return;
      }

      // Check if profile already has required fields
      const { data: profile } = await supabase
        .from('profiles')
        .select('first_name, last_name, country')
        .eq('id', user.id)
        .single();

      if (profile?.first_name && profile?.last_name && profile?.country) {
        // Profile is complete, redirect to home
        navigate("/home");
      }
    } catch (error) {
      console.error("Error checking profile:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate inputs
      const firstNameValidation = nameSchema.safeParse(firstName);
      if (!firstNameValidation.success) {
        throw new Error("First name: " + firstNameValidation.error.errors[0].message);
      }
      
      const lastNameValidation = nameSchema.safeParse(lastName);
      if (!lastNameValidation.success) {
        throw new Error("Last name: " + lastNameValidation.error.errors[0].message);
      }

      const countryValidation = countrySchema.safeParse(country);
      if (!countryValidation.success) {
        throw new Error(countryValidation.error.errors[0].message);
      }

      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) { navigate('/auth'); return; }

      // Update profile with required information
      const { error } = await supabase
        .from('profiles')
        .update({
          first_name: firstName,
          last_name: lastName,
          full_name: `${firstName} ${lastName}`,
          country: country,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (error) throw error;

      toast({ 
        title: "Profile completed!", 
        description: "Welcome to Eco App" 
      });
      
      navigate("/home");
    } catch (err: any) {
      toast({ 
        title: "Error completing profile", 
        description: err.message || "An unexpected error occurred", 
        variant: "destructive" 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4">
      <section className="w-full max-w-md rounded-2xl border bg-card p-6 shadow">
        <h1 className="text-2xl font-bold text-foreground mb-1">
          Complete Your Profile
        </h1>
        <p className="text-muted-foreground mb-6">
          We need a few more details to get you started
        </p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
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
              placeholder="Enter your first name"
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
              placeholder="Enter your last name"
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
          
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Saving..." : "Continue"}
          </Button>
        </form>
      </section>
    </main>
  );
};

export default ProfileCompletion;
