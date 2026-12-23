import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";

const SUPPORT_EMAIL = "info@ecotechnologiesgroup.com";

export function DataExportSection() {
  const [user, setUser] = useState<{ id: string; email: string | null } | null>(null);

  useEffect(() => {
    // Bug 4 fix: use cached session instead of getUser() — avoids a network
    // round-trip and prevents stale "null user" reads during app startup.
    supabase.auth.getSession().then(({ data }) => {
      const u = data?.session?.user;
      if (u) setUser({ id: u.id, email: u.email ?? null });
    });
  }, []);

  const handleExport = () => {
    if (!user) {
      toast.error("Please sign in first");
      return;
    }
    const subject = encodeURIComponent("Data Export Request");
    const body = encodeURIComponent(
      `Hello Eco App Team,\n\nI would like to request an export of all my account data.\n\nUser Email: ${user.email ?? "(unknown)"}\nUser ID: ${user.id}\n\nThank you.`
    );
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
    toast.success("Opening your email app...");
  };

  return (
    <Button
      variant="outline"
      className="w-full justify-start touch-manipulation"
      onClick={handleExport}
    >
      <Download className="w-5 h-5 mr-3 text-primary" />
      Request Data Export
    </Button>
  );
}
