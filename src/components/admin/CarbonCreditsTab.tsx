import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Leaf, Award, Download, RefreshCw, Loader2, TrendingUp, Users, FileCheck } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface BatchRow {
  id: string;
  certificate_number: string;
  total_kg_co2: number;
  user_count: number;
  actions_count: number;
  status: string;
  period_start: string;
  period_end: string;
  issued_at: string | null;
  sold_at: string | null;
  sale_price_usd: number | null;
  created_at: string;
}

interface CarbonStats {
  total_batches: number;
  total_kg_co2: number;
  total_tonnes: number;
  issued_count: number;
  sold_count: number;
  draft_count: number;
  pending_kg: number;
  pending_progress_pct: number;
  contributing_users: number;
}

const statusColors: Record<string, string> = {
  draft: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
  issued: "bg-green-500/10 text-green-500 border-green-500/20",
  sold: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  retired: "bg-gray-500/10 text-gray-500 border-gray-500/20",
};

export const CarbonCreditsTab = () => {
  const [stats, setStats] = useState<CarbonStats | null>(null);
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [{ data: statsData, error: statsErr }, { data: batchData, error: batchErr }] = await Promise.all([
        supabase.rpc("get_carbon_credit_stats" as any),
        supabase
          .from("carbon_credit_batches" as any)
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
      ]);
      if (statsErr) throw statsErr;
      if (batchErr) throw batchErr;
      setStats(statsData as unknown as CarbonStats);
      setBatches((batchData as unknown as BatchRow[]) ?? []);
    } catch (e: any) {
      console.error(e);
      toast.error(e.message ?? "Failed to load carbon credits");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const runEngine = async () => {
    setRunning(true);
    try {
      const { data, error } = await supabase.functions.invoke("calculate-carbon-credits");
      if (error) throw error;
      toast.success(
        `Engine run complete · ${data?.batches_created ?? 0} new certificate(s) · ${
          data?.total_kg_processed?.toFixed?.(2) ?? 0
        } kg processed`
      );
      await fetchData();
    } catch (e: any) {
      console.error(e);
      toast.error(e.message ?? "Engine run failed");
    } finally {
      setRunning(false);
    }
  };

  const downloadCsv = () => {
    if (batches.length === 0) {
      toast.error("No certificates to export");
      return;
    }
    const header = [
      "certificate_number",
      "status",
      "total_kg_co2",
      "tonnes",
      "user_count",
      "actions_count",
      "period_start",
      "period_end",
      "issued_at",
      "sold_at",
      "sale_price_usd",
    ];
    const rows = batches.map((b) =>
      [
        b.certificate_number,
        b.status,
        b.total_kg_co2,
        (b.total_kg_co2 / 1000).toFixed(3),
        b.user_count,
        b.actions_count,
        b.period_start,
        b.period_end,
        b.issued_at ?? "",
        b.sold_at ?? "",
        b.sale_price_usd ?? "",
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `eco-carbon-credits-${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("CSV downloaded");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Carbon Credit Engine</h2>
          <p className="text-sm text-muted-foreground">
            Aggregates verified green actions into 1-tonne CO₂ certificates.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={runEngine} disabled={running} size="sm" variant="outline">
            {running ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            Run engine now
          </Button>
          <Button onClick={downloadCsv} size="sm" className="bg-green-600 hover:bg-green-700">
            <Download className="w-4 h-4 mr-2" />
            Download CSV
          </Button>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="border-green-500/20 bg-gradient-to-br from-green-500/5 to-transparent">
            <CardContent className="pt-5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Leaf className="w-3.5 h-3.5" /> Total CO₂
              </div>
              <p className="text-2xl font-bold text-green-500 mt-1">
                {stats.total_tonnes.toFixed(3)} t
              </p>
              <p className="text-[11px] text-muted-foreground">{stats.total_kg_co2.toFixed(2)} kg</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Award className="w-3.5 h-3.5" /> Certificates
              </div>
              <p className="text-2xl font-bold mt-1">{stats.total_batches}</p>
              <p className="text-[11px] text-muted-foreground">
                {stats.issued_count} issued · {stats.sold_count} sold
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Users className="w-3.5 h-3.5" /> Contributors
              </div>
              <p className="text-2xl font-bold mt-1">{stats.contributing_users}</p>
              <p className="text-[11px] text-muted-foreground">unique users</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <TrendingUp className="w-3.5 h-3.5" /> Next certificate
              </div>
              <p className="text-2xl font-bold mt-1">{stats.pending_progress_pct.toFixed(0)}%</p>
              <Progress value={stats.pending_progress_pct} className="h-1.5 mt-1.5" />
              <p className="text-[11px] text-muted-foreground mt-1">
                {stats.pending_kg.toFixed(1)} / 1,000 kg
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Certificates list */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-primary" />
            Issued Certificates
          </CardTitle>
        </CardHeader>
        <CardContent>
          {batches.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No certificates issued yet. Run the engine when you have at least 1 tonne of pending CO₂.
            </div>
          ) : (
            <div className="space-y-2">
              {batches.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border border-border/60 bg-card/40"
                >
                  <div className="flex-1 min-w-[180px]">
                    <p className="font-mono text-sm font-semibold">{b.certificate_number}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {b.period_start} → {b.period_end} · {b.user_count} users · {b.actions_count} actions
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-500">
                      {(b.total_kg_co2 / 1000).toFixed(3)} t
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {b.issued_at ? format(new Date(b.issued_at), "dd MMM yyyy") : "—"}
                    </p>
                  </div>
                  <Badge className={statusColors[b.status] ?? statusColors.draft}>{b.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
