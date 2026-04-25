import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Trash2, AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { clearAuthState } from "@/lib/authHelpers";

export function DeleteAccountSection() {
  const navigate = useNavigate();
  const [showDialog, setShowDialog] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [confirmText, setConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const openDialog = () => {
    setStep(1);
    setConfirmText("");
    setShowDialog(true);
  };

  const closeDialog = () => {
    if (isDeleting) return;
    setShowDialog(false);
    setStep(1);
    setConfirmText("");
  };

  const handleDelete = async () => {
    if (confirmText !== "DELETE") return;
    setIsDeleting(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Please log in again before deleting your account");
        navigate("/auth");
        return;
      }

      const { data, error } = await supabase.functions.invoke("delete-account");

      if (error) throw error;
      if (!data?.success) throw new Error("Deletion failed");

      // Clear all local state
      localStorage.clear();
      sessionStorage.clear();
      await clearAuthState().catch(() => {});

      toast.success("Account deleted successfully");
      navigate("/auth", { replace: true });
    } catch (err: any) {
      console.error("Delete account error:", err);
      toast.error(err.message || "Failed to delete account. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30 touch-manipulation"
        onClick={() => setShowDialog(true)}
      >
        <Trash2 className="w-5 h-5 mr-3" />
        Delete Account
      </Button>

      <Dialog open={showDialog} onOpenChange={(open) => { if (!isDeleting) setShowDialog(open); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5" />
              Delete Account
            </DialogTitle>
            <DialogDescription className="text-left space-y-2 pt-2">
              <p>This action is <strong>permanent and irreversible</strong>. All your data will be deleted:</p>
              <ul className="text-xs space-y-1 list-disc pl-4 text-muted-foreground">
                <li>ECOIN balance and mining history</li>
                <li>Referral data and team connections</li>
                <li>Leaderboard rankings and badges</li>
                <li>Profile and account information</li>
              </ul>
              <p className="pt-2 font-medium text-foreground">
                Type <code className="bg-muted px-1.5 py-0.5 rounded text-destructive font-bold">DELETE</code> to confirm:
              </p>
            </DialogDescription>
          </DialogHeader>
          <Input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value.toUpperCase())}
            placeholder="Type DELETE"
            className="font-mono"
            disabled={isDeleting}
          />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setShowDialog(false)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={confirmText !== "DELETE" || isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete My Account"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
