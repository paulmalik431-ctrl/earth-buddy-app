import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";

const SUPPORT_EMAIL = "info@e-coin.live";

export function DataExportSection() {
  const [user, setUser] = useState<{ id: string; email: string | null } | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) setUser({ id: data.user.id, email: data.user.email ?? null });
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
