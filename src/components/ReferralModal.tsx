import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Copy, Share2, QrCode, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import QRCodeLib from "qrcode";

interface ReferralModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ReferralModal = ({ open, onOpenChange }: ReferralModalProps) => {
  const { toast } = useToast();
  const [referralCode, setReferralCode] = useState("");
  const [referralLink, setReferralLink] = useState("");
  const [showQR, setShowQR] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState("");

  useEffect(() => {
    const fetchReferralCode = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data, error } = await supabase
          .from("profiles")
          .select("referral_code")
          .eq("id", user.id)
          .single();

        if (error) {
          console.error("Error fetching referral code:", error);
          return;
        }

        if (data?.referral_code) {
          setReferralCode(data.referral_code);
          const link = `${window.location.origin}/?ref=${data.referral_code}`;
          setReferralLink(link);
        }
      } catch (error) {
        console.error("Error in fetchReferralCode:", error);
      }
    };

    if (open) {
      fetchReferralCode();
    }
  }, [open]);

  const generateQRCode = async () => {
    if (!referralLink) return;
    
    try {
      const url = await QRCodeLib.toDataURL(referralLink, {
        width: 300,
        margin: 2,
        color: {
          dark: "#0A4D3C", // primary color
          light: "#FFFFFF",
        },
      });
      setQrCodeUrl(url);
      setShowQR(true);
    } catch (error) {
      console.error("Error generating QR code:", error);
      toast({
        title: "Error",
        description: "Failed to generate QR code",
        variant: "destructive",
      });
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(referralLink);
    toast({
      title: "Copied!",
      description: "Referral link copied to clipboard",
    });
  };

  const shareViaWeb = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Join Eco App",
          text: "Start mining ECO tokens and help save the planet! Use my referral code to get started.",
          url: referralLink,
        });
      } catch (error) {
        console.error("Error sharing:", error);
      }
    } else {
      copyToClipboard();
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Share2 className="w-5 h-5 text-primary" />
              Invite Friends & Earn Rewards
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* Info Card */}
            <div className="bg-gradient-to-r from-primary/10 to-primary-bright/10 p-4 rounded-lg border border-primary/20">
              <p className="text-sm font-medium text-center mb-2">
                🎁 Earn <span className="text-primary font-bold">+5% mining boost</span> for each friend!
              </p>
              <p className="text-xs text-muted-foreground text-center">
                Boost applies when your friend completes their first 24-hour mining session
              </p>
            </div>

            {/* Referral Code */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Your Referral Code</label>
              <div className="flex gap-2">
                <div className="flex-1 px-4 py-3 bg-muted rounded-lg font-mono text-lg font-bold text-center">
                  {referralCode || "Loading..."}
                </div>
              </div>
            </div>

            {/* Referral Link */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Your Referral Link</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={referralLink}
                  className="flex-1 px-3 py-2 bg-background border border-border rounded-md text-sm"
                />
                <Button
                  size="icon"
                  variant="outline"
                  onClick={copyToClipboard}
                  title="Copy link"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="hero"
                onClick={shareViaWeb}
                className="w-full"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
              <Button
                variant="outline"
                onClick={generateQRCode}
                className="w-full"
              >
                <QrCode className="w-4 h-4 mr-2" />
                QR Code
              </Button>
            </div>

            {/* Stats */}
            <div className="pt-4 border-t">
              <div className="text-center text-sm text-muted-foreground">
                <p>Friends joined: <span className="font-bold text-primary">0</span></p>
                <p className="mt-1">Total boost earned: <span className="font-bold text-primary">0%</span></p>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* QR Code Modal */}
      <Dialog open={showQR} onOpenChange={setShowQR}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-primary" />
                Scan to Join
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowQR(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center py-6">
            {qrCodeUrl && (
              <img
                src={qrCodeUrl}
                alt="Referral QR Code"
                className="w-full max-w-xs rounded-lg shadow-lg border-4 border-primary/20"
              />
            )}
            <p className="text-sm text-muted-foreground mt-4 text-center">
              Have your friend scan this code to join with your referral
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
