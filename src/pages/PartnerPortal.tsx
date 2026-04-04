import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, QrCode, CheckCircle, XCircle, Clock, Search, Loader2, Fuel, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";

interface Redemption {
  id: string;
  voucher_code: string;
  liters: number;
  ecoin_amount: number;
  subsidy_rate: number;
  status: string;
  country_code: string;
  created_at: string;
  verified_at: string | null;
}

const PartnerPortal = () => {
  const navigate = useNavigate();
  const [voucherInput, setVoucherInput] = useState("");
  const [foundVoucher, setFoundVoucher] = useState<Redemption | null>(null);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [stationId, setStationId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { navigate("/auth"); return; }

    // Check if user has a partner station
    const { data: stations } = await supabase
      .from("partner_stations" as any)
      .select("id")
      .eq("owner_user_id", user.id)
      .limit(1);

    if (stations && (stations as any[]).length > 0) {
      const sid = (stations as any[])[0].id;
      setStationId(sid);
      
      // Load recent redemptions for this station
      const { data: redeems } = await supabase
        .from("fuel_redemptions" as any)
        .select("*")
        .eq("partner_station_id", sid)
        .order("created_at", { ascending: false })
        .limit(20);
      
      if (redeems) setRedemptions(redeems as any[]);
    }
    setLoading(false);
  };

  const searchVoucher = async () => {
    if (!voucherInput.trim()) return;
    setSearching(true);
    setFoundVoucher(null);

    try {
      const { data, error } = await supabase
        .from("fuel_redemptions" as any)
        .select("*")
        .eq("voucher_code", voucherInput.trim().toUpperCase())
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        toast.error("Voucher not found");
      } else {
        setFoundVoucher(data as any);
      }
    } catch {
      toast.error("Error searching voucher");
    } finally {
      setSearching(false);
    }
  };

  const verifyVoucher = async (status: "verified" | "completed") => {
    if (!foundVoucher) return;
    setVerifying(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase
        .from("fuel_redemptions" as any)
        .update({
          status,
          verified_by: user?.id,
          verified_at: new Date().toISOString(),
          partner_station_id: stationId,
        })
        .eq("id", foundVoucher.id);

      if (error) throw error;
      toast.success(`Voucher ${status === "completed" ? "completed" : "verified"}!`);
      setFoundVoucher({ ...foundVoucher, status });
      loadData();
    } catch {
      toast.error("Failed to update voucher");
    } finally {
      setVerifying(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const configs: Record<string, { icon: any; color: string; label: string }> = {
      pending: { icon: Clock, color: "text-warning", label: "Pending" },
      verified: { icon: CheckCircle, color: "text-info", label: "Verified" },
      completed: { icon: CheckCircle, color: "text-primary", label: "Completed" },
      expired: { icon: XCircle, color: "text-destructive", label: "Expired" },
    };
    const c = configs[status] || configs.pending;
    const Icon = c.icon;
    return (
      <span className={`inline-flex items-center gap-1 text-xs font-medium ${c.color}`}>
        <Icon className="w-3.5 h-3.5" />
        {c.label}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-8">
      <div className="sticky top-0 z-40 bg-background/90 backdrop-blur-xl border-b border-border/50 px-5 py-4 safe-top">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-xl hover:bg-muted/50 transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <Fuel className="w-5 h-5 text-primary" />
          <h1 className="text-xl font-bold text-foreground">Partner Portal</h1>
        </div>
      </div>

      <div className="max-w-md mx-auto px-5 py-5 space-y-5">
        {/* Voucher scanner */}
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <QrCode className="w-5 h-5 text-primary" />
              Scan / Enter Voucher
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input
                placeholder="ECO-XXXXXXXX"
                value={voucherInput}
                onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                className="font-mono text-sm"
              />
              <Button onClick={searchVoucher} disabled={searching} size="sm" className="shrink-0">
                {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Found voucher */}
        {foundVoucher && (
          <Card className="border-primary/30 bg-primary/[0.02]">
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-foreground font-mono">{foundVoucher.voucher_code}</h3>
                {getStatusBadge(foundVoucher.status)}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">Liters</p>
                  <p className="font-bold text-foreground">{foundVoucher.liters}L</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">ECOIN</p>
                  <p className="font-bold text-primary">{Number(foundVoucher.ecoin_amount).toFixed(4)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Subsidy</p>
                  <p className="font-bold text-foreground">{foundVoucher.subsidy_rate}%</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Country</p>
                  <p className="font-bold text-foreground">{foundVoucher.country_code}</p>
                </div>
              </div>
              {foundVoucher.status === "pending" && (
                <div className="grid grid-cols-2 gap-3">
                  <Button onClick={() => verifyVoucher("verified")} disabled={verifying} variant="outline" className="w-full">
                    Verify
                  </Button>
                  <Button onClick={() => verifyVoucher("completed")} disabled={verifying} className="w-full">
                    Complete
                  </Button>
                </div>
              )}
              {foundVoucher.status === "verified" && (
                <Button onClick={() => verifyVoucher("completed")} disabled={verifying} className="w-full">
                  Mark as Completed
                </Button>
              )}
              {foundVoucher.status === "completed" && (
                <div className="text-center p-3 rounded-xl bg-primary/5">
                  <CheckCircle className="w-6 h-6 text-primary mx-auto mb-1" />
                  <p className="text-sm font-medium text-primary">Already Completed</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Redemption history */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <History className="w-5 h-5 text-primary" />
              Recent Redemptions
            </CardTitle>
          </CardHeader>
          <CardContent>
            {redemptions.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-sm text-muted-foreground">No redemptions yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {redemptions.map(r => (
                  <div key={r.id} className="flex items-center justify-between py-3 border-b border-border/30 last:border-0">
                    <div>
                      <p className="text-sm font-mono font-medium text-foreground">{r.voucher_code}</p>
                      <p className="text-[11px] text-muted-foreground">{format(new Date(r.created_at), "dd MMM HH:mm")} · {r.liters}L</p>
                    </div>
                    {getStatusBadge(r.status)}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {!stationId && (
          <div className="text-center p-6 rounded-xl bg-muted/20">
            <Fuel className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium text-foreground mb-1">Not a Partner Yet?</p>
            <p className="text-xs text-muted-foreground mb-3">
              Contact us to register your gas station as an Eco App partner.
            </p>
            <Button variant="outline" size="sm" onClick={() => navigate("/support")}>
              Contact Support
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PartnerPortal;
