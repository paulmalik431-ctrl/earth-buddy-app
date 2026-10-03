import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useAuthSession } from "@/hooks/useAuthSession";
import { db, errText, label, RECORD_TYPES, uploadEvidence, type OpsRecord } from "@/features/ops/api";

const empty = { record_type: "activity", title: "", responsible_person: "", organisation: "", description: "", event_date: "", location_text: "", county: "", purpose: "", process: "" };

export default function SubmitRecord() {
  const navigate = useNavigate();
  const { userId } = useAuthSession();
  const [f, setF] = useState(empty);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mine, setMine] = useState<OpsRecord[] | null>(null);

  const load = async () => {
    if (!userId) return;
    const { data, error } = await db.from("ops_records").select("id,title,status,status_reason,created_at,record_type").eq("submitter_user_id", userId).order("created_at", { ascending: false }).limit(50);
    if (error) setError(errText(error)); else setMine(data);
  };
  useEffect(() => { load(); }, [userId]);

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setBusy(true); setError(null);
    try {
      const id = crypto.randomUUID();
      const row: Record<string, unknown> = { id, source: "app", submitter_user_id: userId, status: "new" };
      for (const [k, v] of Object.entries(f)) row[k] = v.trim() === "" ? null : v.trim();
      const { error } = await db.from("ops_records").insert(row);
      if (error) throw new Error(errText(error));
      for (const file of files) await uploadEvidence(id, file, userId);
      toast.success("Record submitted");
      setF(empty); setFiles([]); load();
    } catch (err) {
      setError((err as Error).message);
    } finally { setBusy(false); }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-xl mx-auto p-4 space-y-4 pb-16">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Back" className="touch-manipulation active:scale-[0.97]"><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-lg font-semibold text-foreground">Submit a record</h1>
        </div>

        <form onSubmit={submit} className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <div><Label>Type</Label>
            <select value={f.record_type} onChange={set("record_type")} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground">
              {RECORD_TYPES.map((t) => <option key={t} value={t}>{label(t)}</option>)}
            </select></div>
          <div><Label>What happened? (title)*</Label><Input required maxLength={200} value={f.title} onChange={set("title")} placeholder="e.g. Planted 50 seedlings at school" /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Who (person)</Label><Input maxLength={200} value={f.responsible_person} onChange={set("responsible_person")} /></div>
            <div><Label>Organisation</Label><Input maxLength={200} value={f.organisation} onChange={set("organisation")} /></div>
          </div>
          <div><Label>Details</Label><Textarea maxLength={5000} value={f.description} onChange={set("description")} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>When</Label><Input type="date" value={f.event_date} onChange={set("event_date")} /></div>
            <div><Label>County</Label><Input maxLength={100} value={f.county} onChange={set("county")} /></div>
          </div>
          <div><Label>Where (place)</Label><Input maxLength={300} value={f.location_text} onChange={set("location_text")} /></div>
          <div><Label>Why (purpose)</Label><Textarea maxLength={2000} value={f.purpose} onChange={set("purpose")} /></div>
          <div><Label>How (process)</Label><Textarea maxLength={3000} value={f.process} onChange={set("process")} /></div>
          <div><Label>Evidence (photos, documents — max 20 MB each)</Label>
            <label className="flex items-center gap-2 h-10 px-3 rounded-md border border-dashed border-border text-sm text-muted-foreground cursor-pointer">
              <Upload className="w-4 h-4" />{files.length ? `${files.length} file(s) selected` : "Choose files"}
              <input type="file" multiple className="hidden" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
            </label></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={busy || !f.title.trim()} className="w-full touch-manipulation active:scale-[0.97]">{busy ? "Submitting…" : "Submit record"}</Button>
        </form>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-foreground">My submissions</h2>
          {mine === null ? <p className="text-sm text-muted-foreground">Loading…</p> : mine.length === 0 ? (
            <p className="text-sm text-muted-foreground">No submissions yet. Records you submit appear here with their review status.</p>
          ) : mine.map((r) => (
            <div key={r.id} className="rounded-xl border border-border bg-card p-3">
              <div className="flex justify-between gap-2"><span className="text-sm font-medium text-foreground">{r.title}</span><Badge variant="secondary">{label(r.status)}</Badge></div>
              <p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString()} · {label(r.record_type)}</p>
              {r.status_reason && <p className="text-xs text-foreground mt-1">Reviewer note: {r.status_reason}</p>}
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
