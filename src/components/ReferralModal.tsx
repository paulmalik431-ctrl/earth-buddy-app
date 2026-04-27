import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Copy, Share2, QrCode, X, MessageCircle, Send, MessageSquare, Users, Trophy, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";


interface ReferralModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const REFERRAL_REWARD = 0.05;
const APP_DOMAIN = 'https://app.ecoapp.co';

export const ReferralModal = ({ open, onOpenChange }: ReferralModalProps) => {
  const { toast } = useToast();
  const [referralCode, setReferralCode] = useState("");
  const [referralLink, setReferralLink] = useState("");
  const [showQR, setShowQR] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [stats, setStats] = useState({ completed: 0, pending: 0, earned: 0 });

  useEffect(() => {
    if (!open) return;
    const fetch = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles").select("referral_code").eq("id", user.id).single();
      if (profile?.referral_code) {
        setReferralCode(profile.referral_code);
        setReferralLink(`${APP_DOMAIN}/?ref=${profile.referral_code}`);
      }

      const { data: referrals } = await supabase
        .from("referrals").select("status").eq("inviter_id", user.id);
      const completed = referrals?.filter(r => r.status === "completed" || r.status === "first_session_complete").length || 0;
      const pending = referrals?.filter(r => r.status === "signed_up" || r.status === "clicked").length || 0;
      setStats({ completed, pending, earned: completed * REFERRAL_REWARD });
    };
    fetch();
  }, [open]);

  const shareMessage = `⛏️ I'm earning EcoPoints on Eco App — totally free!\nJoin my team and we both earn more.\nMy code: ${referralCode}\n${referralLink}`;

  const copyLink = () => {
    navigator.clipboard.writeText(referralLink);
    toast({ title: "Link copied!", description: "Share it with friends to earn EcoPoints" });
  };

  const shareWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(shareMessage)}`, '_blank');
  };

  const shareTelegram = () => {
    window.open(`https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(shareMessage)}`, '_blank');
  };

  const shareSMS = () => {
    window.open(`sms:?body=${encodeURIComponent(shareMessage)}`, '_blank');
  };

  const shareNative = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Join Eco App", text: shareMessage, url: referralLink });
      } catch {}
    } else {
      copyLink();
    }
  };

  const generateQRCode = async () => {
    if (!referralLink) return;
    try {
      const QRCodeLib = (await import("qrcode")).default;
      const url = await QRCodeLib.toDataURL(referralLink, {
        width: 300, margin: 2,
        color: { dark: "#0A4D3C", light: "#FFFFFF" },
      });
      setQrCodeUrl(url);
      setShowQR(true);
    } catch {
      toast({ title: "Error generating QR code", variant: "destructive" });
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Users className="w-5 h-5 text-primary" />
              Invite Friends & Grow Together
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* Hero motivator */}
            <div className="text-center p-4 rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border border-primary/15">
              <div className="text-3xl mb-2">🚀</div>
              <p className="text-sm font-semibold text-foreground mb-1">
                Every friend you invite earns you <span className="text-primary">{REFERRAL_REWARD} EcoPoints</span>
              </p>
              <p className="text-xs text-muted-foreground">
                More friends = more rewards, higher rank, faster growth
              </p>
            </div>

            {/* Live stats */}
            <div className="grid grid-cols-3 gap-2">
              <div className="text-center p-3 rounded-xl bg-card border border-border/50">
                <div className="text-xl font-bold text-primary">{stats.completed}</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">Joined</div>
              </div>
              <div className="text-center p-3 rounded-xl bg-card border border-border/50">
                <div className="text-xl font-bold text-warning">{stats.pending}</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">Pending</div>
              </div>
              <div className="text-center p-3 rounded-xl bg-card border border-border/50">
                <div className="text-xl font-bold text-primary">{stats.earned.toFixed(2)}</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">EcoPoints Earned</div>
              </div>
            </div>

            {/* Referral code */}
            <div className="flex items-center gap-2 p-3 rounded-xl bg-muted/50 border border-border/50">
              <div className="flex-1 text-center font-mono text-lg font-bold text-primary tracking-wider">
                {referralCode || "Loading..."}
              </div>
              <Button size="sm" variant="outline" onClick={copyLink} className="shrink-0">
                <Copy className="w-4 h-4" />
              </Button>
            </div>

            {/* One-tap share buttons */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Share via</p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  onClick={shareWhatsApp}
                  className="bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#25D366] border border-[#25D366]/20"
                  variant="outline"
                >
                  <MessageCircle className="w-4 h-4 mr-2" />
                  WhatsApp
                </Button>
                <Button
                  onClick={shareTelegram}
                  className="bg-[#0088cc]/10 hover:bg-[#0088cc]/20 text-[#0088cc] border border-[#0088cc]/20"
                  variant="outline"
                >
                  <Send className="w-4 h-4 mr-2" />
                  Telegram
                </Button>
                <Button onClick={shareSMS} variant="outline">
                  <MessageSquare className="w-4 h-4 mr-2" />
                  SMS
                </Button>
                <Button onClick={shareNative} variant="outline">
                  <Share2 className="w-4 h-4 mr-2" />
                  More
                </Button>
              </div>
            </div>

            {/* QR Code button */}
            <Button variant="outline" onClick={generateQRCode} className="w-full">
              <QrCode className="w-4 h-4 mr-2" />
              Show QR Code
            </Button>

            {/* Social proof */}
            <div className="p-3 rounded-xl bg-primary/5 border border-primary/10">
              <div className="flex items-center gap-2 mb-2">
                <Trophy className="w-4 h-4 text-primary" />
                <span className="text-xs font-semibold text-foreground">Why invite friends?</span>
              </div>
              <ul className="text-[11px] text-muted-foreground space-y-1">
                <li className="flex items-center gap-1.5">
                  <span className="text-primary">+</span> Earn {REFERRAL_REWARD} EcoPoints per friend
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-primary">+</span> Climb the leaderboard faster
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-primary">+</span> Earn passively forever — no effort needed
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-primary">+</span> No limit on invites
                </li>
              </ul>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* QR Code Modal */}
      <Dialog open={showQR} onOpenChange={setShowQR}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-primary" />
              Scan to Join
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center py-4">
            {qrCodeUrl && (
              <img src={qrCodeUrl} alt="Referral QR Code" className="w-full max-w-[200px] rounded-lg border-4 border-primary/20" />
            )}
            <p className="text-xs text-muted-foreground mt-3 text-center">
              Have your friend scan this code to join
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
