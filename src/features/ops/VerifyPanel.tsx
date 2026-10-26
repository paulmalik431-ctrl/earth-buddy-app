// ECO Verify reviewer UI (Meta Global AI Developer Hackathon, Oct 2026).
// Shows the latest Meta-model check for a tree planting, lets reviewers run a new one,
// and draws SAM 3.1's boxes over both photos. Read-only for the planting itself:
// the result is advice for the human reviewer, it never changes status or rewards.
import { useEffect, useState } from "react";
import { ScanSearch } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/features/ops/api";

export interface TreePlanting {
  id: string; display_name: string | null; planted_at: string; gps_lat: number; gps_lng: number;
  photo_url: string; followup_photo_url: string | null; status: string;
}

export type VerifyRecommendation = "consistent" | "unresolved" | "contradicted";

interface Box { id: number; x1: number; y1: number; x2: number; y2: number; w: number; h: number; c: number | null }
interface SamPart { count: number; boxes: Box[]; latency_ms: number }
export interface VerifyResult {
  id: string;
  planting_id: string;
  recommendation: VerifyRecommendation;
  reasons: string[];
  sam_prompt: string;
  sam_planting: SamPart;
  sam_followup: SamPart | null;
  spark: {
    sapling_in_planting_photo: string; sapling_in_followup_photo: string | null; same_site: string | null;
    tree_alive_at_followup: string | null; possibly_ai_generated_or_edited: boolean; confidence: number; notes: string; latency_ms: number;
  };
  models: { segmentation: string; reasoning: string };
  created_at: string;
}

const TONE: Record<VerifyRecommendation, string> = {
  consistent: "bg-emerald-600 text-white hover:bg-emerald-600",
  unresolved: "bg-amber-500 text-black hover:bg-amber-500",
  contradicted: "bg-red-600 text-white hover:bg-red-600",
};
const WORD: Record<VerifyRecommendation, string> = {
  consistent: "Consistent",
  unresolved: "Needs a look",
  contradicted: "Contradicted",
};

export function VerifyBadge({ rec }: { rec: VerifyRecommendation }) {
  return <Badge className={TONE[rec]}>{WORD[rec]}</Badge>;
}

/** Latest result per planting, newest first. */
export async function loadLatestVerify(ids: string[]): Promise<Record<string, VerifyResult>> {
  if (ids.length === 0) return {};
  const { data, error } = await db.from("verify_results").select("*").in("planting_id", ids).order("created_at", { ascending: false });
  if (error) return {}; // table not deployed yet, or no read role: show nothing rather than break the page
  const out: Record<string, VerifyResult> = {};
  for (const r of (data ?? []) as VerifyResult[]) if (!out[r.planting_id]) out[r.planting_id] = r;
  return out;
}

export async function runVerify(plantingId: string): Promise<VerifyResult | null> {
  const { data, error } = await supabase.functions.invoke("eco-verify", { body: { planting_id: plantingId } });
  if (error) {
    let msg = error.message;
    try {
      const ctx = (error as { context?: Response }).context;
      const b = ctx ? await ctx.json() : null;
      if (b?.error) msg = b.error;
    } catch { /* keep message */ }
    toast.error(msg);
    return null;
  }
  return (data as { result?: VerifyResult } | null)?.result ?? null;
}

async function viewUrl(path: string | null): Promise<string | null> {
  if (!path) return null;
  if (/^https?:/.test(path)) return path;
  const { data } = await supabase.storage.from("tree-plantings").createSignedUrl(path, 600);
  return data?.signedUrl ?? null;
}

function PhotoWithBoxes({ src, title, sam }: { src: string | null; title: string; sam: SamPart | null }) {
  return (
    <figure className="space-y-1">
      <figcaption className="text-xs text-muted-foreground">
        {title}{sam && <> · SAM 3.1 found <b className="text-foreground">{sam.count}</b> {sam.count === 1 ? "sapling" : "saplings"}</>}
      </figcaption>
      {src ? (
        <div className="relative rounded-lg overflow-hidden border border-border bg-muted">
          <img src={src} alt={title} className="block w-full h-auto" />
          {sam?.boxes.map((b) => (
            <div
              key={b.id}
              className="absolute border-2 border-emerald-400 rounded-sm shadow-[0_0_0_1px_rgba(0,0,0,.5)]"
              style={{ left: `${(b.x1 / b.w) * 100}%`, top: `${(b.y1 / b.h) * 100}%`, width: `${((b.x2 - b.x1) / b.w) * 100}%`, height: `${((b.y2 - b.y1) / b.h) * 100}%` }}
            >
              {b.c !== null && <span className="absolute -top-5 left-0 text-[10px] px-1 rounded bg-emerald-400 text-black">{Math.round(b.c * 100)}%</span>}
            </div>
          ))}
        </div>
      ) : <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">No photo yet</div>}
    </figure>
  );
}

const ans = (v: string | null) => (v === null ? "—" : v);

export function VerifyDialog({ planting, result, canReview, onClose, onResult }: {
  planting: TreePlanting;
  result: VerifyResult | null;
  canReview: boolean;
  onClose: () => void;
  onResult: (r: VerifyResult) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [urls, setUrls] = useState<{ a: string | null; b: string | null }>({ a: null, b: null });

  useEffect(() => {
    let live = true;
    Promise.all([viewUrl(planting.photo_url), viewUrl(planting.followup_photo_url)]).then(([a, b]) => live && setUrls({ a, b }));
    return () => { live = false; };
  }, [planting]);

  const run = async () => {
    setBusy(true);
    const r = await runVerify(planting.id);
    setBusy(false);
    if (r) { onResult(r); toast.success("Meta check finished"); }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            ECO Verify {result && <VerifyBadge rec={result.recommendation} />}
          </DialogTitle>
        </DialogHeader>

        <p className="text-xs text-muted-foreground">
          {planting.display_name ?? "Unnamed user"} · planted {new Date(planting.planted_at).toLocaleDateString()} · {Number(planting.gps_lat).toFixed(4)}, {Number(planting.gps_lng).toFixed(4)}
        </p>

        <div className="grid sm:grid-cols-2 gap-3">
          <PhotoWithBoxes src={urls.a} title="Planting photo" sam={result?.sam_planting ?? null} />
          <PhotoWithBoxes src={urls.b} title="30-day follow-up" sam={result?.sam_followup ?? null} />
        </div>

        {result ? (
          <div className="space-y-3 text-sm">
            <ul className="list-disc pl-5 space-y-1">{result.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
            <div className="rounded-lg bg-muted p-3 space-y-2">
              <p className="text-xs font-medium text-foreground">What Muse Spark saw</p>
              <p className="text-sm">{result.spark.notes || "—"}</p>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1 text-xs">
                <dt className="text-muted-foreground">Sapling at planting</dt><dd>{ans(result.spark.sapling_in_planting_photo)}</dd>
                <dt className="text-muted-foreground">Sapling at follow-up</dt><dd>{ans(result.spark.sapling_in_followup_photo)}</dd>
                <dt className="text-muted-foreground">Same site</dt><dd>{ans(result.spark.same_site)}</dd>
                <dt className="text-muted-foreground">Alive</dt><dd>{ans(result.spark.tree_alive_at_followup)}</dd>
                <dt className="text-muted-foreground">Possibly AI-made</dt><dd>{result.spark.possibly_ai_generated_or_edited ? "yes" : "no"}</dd>
                <dt className="text-muted-foreground">Confidence</dt><dd>{Math.round(result.spark.confidence * 100)}%</dd>
              </dl>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {result.models.segmentation} ({result.sam_planting.latency_ms + (result.sam_followup?.latency_ms ?? 0)} ms) · {result.models.reasoning} ({result.spark.latency_ms} ms) · run {new Date(result.created_at).toLocaleString()}.
              Advice only: a reviewer makes the final call, and nothing here changes the planting or its rewards.
            </p>
          </div>
        ) : <p className="text-sm text-muted-foreground">No Meta check has been run on this planting yet.</p>}

        {canReview && (
          <div className="flex justify-end">
            <Button onClick={run} disabled={busy}><ScanSearch className="w-4 h-4 mr-1" />{busy ? "Checking with Meta…" : result ? "Run again" : "Run Meta check"}</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
