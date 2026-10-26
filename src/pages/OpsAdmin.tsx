import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Sparkles, Download, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuthSession } from "@/hooks/useAuthSession";
import {
  db, errText, label, downloadCsv, uploadEvidence, RECORD_TYPES, STATUSES, ASSURANCE, FLAG_KINDS, SEVERITIES,
  type OpsRecord, type OpsFlag,
} from "@/features/ops/api";
import { VerifyBadge, VerifyDialog, loadLatestVerify, type VerifyResult } from "@/features/ops/VerifyPanel";

type Filter = { status?: string; assurance?: string; overdue?: boolean; ids?: string[]; label?: string };
const sel = "h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground";
const today = () => new Date().toISOString().slice(0, 10);

function Select({ value, onChange, options, all }: { value: string; onChange: (v: string) => void; options: readonly string[]; all?: string }) {
  return (
    <select className={sel} value={value} onChange={(e) => onChange(e.target.value)}>
      {all && <option value="">{all}</option>}
      {options.map((o) => <option key={o} value={o}>{label(o)}</option>)}
    </select>
  );
}

const sevVariant = (s: string) => (s === "critical" || s === "high" ? "destructive" : "secondary") as "destructive" | "secondary";

export default function OpsAdmin() {
  const navigate = useNavigate();
  const { userId } = useAuthSession();
  const [roles, setRoles] = useState<string[] | null>(null);
  const [tab, setTab] = useState("overview");
  const [filter, setFilter] = useState<Filter>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const [staffOpen, setStaffOpen] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const bump = () => setRefresh((n) => n + 1);

  useEffect(() => {
    db.rpc("ops_my_roles").then(({ data, error }: any) => setRoles(error ? [] : data ?? []));
  }, [userId]);

  const isAdmin = roles?.includes("administrator") ?? false;
  const canReview = isAdmin || (roles?.includes("reviewer") ?? false);
  const canStaffEntry = canReview || (roles?.includes("field_officer") ?? false);

  if (roles === null) return <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">Checking access…</div>;
  if (roles.length === 0) return (
    <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-foreground font-medium">This area is for ECO staff only.</p>
      <p className="text-sm text-muted-foreground">Ask an administrator to give your account a staff role.</p>
      <Button variant="outline" onClick={() => navigate("/home")}>Back to app</Button>
    </div>
  );

  const openRecords = (f: Filter) => { setFilter(f); setTab("activities"); };

  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-6xl mx-auto p-3 sm:p-5 space-y-4 pb-16">
        <header className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => navigate("/home")} aria-label="Back"><ArrowLeft className="w-5 h-5" /></Button>
          <div className="flex-1">
            <h1 className="text-lg font-semibold text-foreground">ECO Admin</h1>
            <p className="text-xs text-muted-foreground">Roles: {roles.map(label).join(", ")}</p>
          </div>
          {canStaffEntry && <Button size="sm" onClick={() => setStaffOpen(true)}><Plus className="w-4 h-4 mr-1" />Staff entry</Button>}
        </header>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full overflow-x-auto justify-start">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="people">People & Orgs</TabsTrigger>
            <TabsTrigger value="activities">Activities & Evidence</TabsTrigger>
            <TabsTrigger value="opportunities">Opportunities</TabsTrigger>
            <TabsTrigger value="flags">AI Flags</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
          </TabsList>
          <TabsContent value="overview"><Overview refresh={refresh} onOpen={openRecords} onTab={setTab} /></TabsContent>
          <TabsContent value="people"><People isAdmin={isAdmin} refresh={refresh} onOpen={openRecords} /></TabsContent>
          <TabsContent value="activities"><Activities filter={filter} setFilter={setFilter} refresh={refresh} onOpenRecord={setOpenId} canReview={canReview} /></TabsContent>
          <TabsContent value="opportunities"><Opportunities canReview={canReview} refresh={refresh} onOpenRecord={setOpenId} /></TabsContent>
          <TabsContent value="flags"><Flags refresh={refresh} onOpenRecord={setOpenId} /></TabsContent>
          <TabsContent value="reports"><Reports /></TabsContent>
        </Tabs>
      </div>
      {openId && <RecordDetail id={openId} canReview={canReview} userId={userId!} onClose={() => setOpenId(null)} onChanged={bump} />}
      {staffOpen && <StaffEntry userId={userId!} onClose={() => setStaffOpen(false)} onSaved={(id) => { bump(); setStaffOpen(false); setOpenId(id); }} />}
    </div>
  );
}

/* ───────── Overview ───────── */
function Overview({ refresh, onOpen, onTab }: { refresh: number; onOpen: (f: Filter) => void; onTab: (t: string) => void }) {
  const [m, setM] = useState<Record<string, number> | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      const rc = () => db.from("ops_records").select("id", { count: "exact", head: true }).eq("is_test", false);
      const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
      const [total, nw, ar, sr, iv, od, fl, op, ev] = await Promise.all([
        rc(), rc().eq("status", "new"), rc().eq("status", "action_required"),
        rc().eq("assurance_level", "self_reported"), rc().eq("assurance_level", "independently_verified"),
        rc().lt("follow_up_due", today()).not("status", "in", "(verified,rejected)"),
        db.from("ops_flags").select("id, ops_records!inner(is_test)", { count: "exact", head: true }).eq("status", "open").eq("ops_records.is_test", false),
        db.from("ops_opportunities").select("id", { count: "exact", head: true }).eq("status", "traceable").eq("is_test", false),
        db.from("ops_events").select("id", { count: "exact", head: true }).gte("created_at", weekAgo),
      ]);
      const firstErr = [total, nw, ar, sr, iv, od, fl, op, ev].find((r: any) => r.error);
      if (firstErr) { setErr(errText((firstErr as any).error)); return; }
      setM({ total: total.count, new: nw.count, action: ar.count, flags: fl.count, opps: op.count, self: sr.count, indep: iv.count, recent: ev.count, overdue: od.count });
    })();
  }, [refresh]);
  if (err) return <p className="text-sm text-destructive p-3">{err}</p>;
  if (!m) return <p className="text-sm text-muted-foreground p-3">Loading…</p>;
  const cards: [string, number, () => void][] = [
    ["Total submissions", m.total, () => onOpen({})],
    ["New, awaiting review", m.new, () => onOpen({ status: "new" })],
    ["Action required", m.action, () => onOpen({ status: "action_required" })],
    ["Open flags", m.flags, () => onTab("flags")],
    ["Traceable opportunities", m.opps, () => onTab("opportunities")],
    ["Self-reported outcomes", m.self, () => onOpen({ assurance: "self_reported" })],
    ["Independently verified", m.indep, () => onOpen({ assurance: "independently_verified" })],
    ["Actions in last 7 days", m.recent, () => onTab("reports")],
    ["Overdue follow-ups", m.overdue, () => onOpen({ overdue: true, label: "Overdue follow-ups" })],
  ];
  return (
    <div className="space-y-3 pt-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {cards.map(([t, v, go]) => (
          <button key={t} onClick={go} className="text-left rounded-xl border border-border bg-card p-3 hover:border-primary transition-colors touch-manipulation active:scale-[0.97]">
            <div className="text-2xl font-semibold text-foreground">{v}</div>
            <div className="text-xs text-muted-foreground">{t}</div>
          </button>
        ))}
      </div>
      {m.total === 0 && <p className="text-xs text-muted-foreground">No real records yet. Start collecting with "Submit a record" in the app (Settings), the website form, or the Staff entry button above. Test records are excluded.</p>}
    </div>
  );
}

/* ───────── Activities ───────── */
function Activities({ filter, setFilter, refresh, onOpenRecord, canReview }: { filter: Filter; setFilter: (f: Filter) => void; refresh: number; onOpenRecord: (id: string) => void; canReview: boolean }) {
  const [rows, setRows] = useState<OpsRecord[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [source, setSource] = useState("");
  const [showTest, setShowTest] = useState(false);
  const [trees, setTrees] = useState<any[] | null>(null);
  const [treeErr, setTreeErr] = useState<string | null>(null);
  const [verify, setVerify] = useState<Record<string, VerifyResult>>({});
  const [verifyOpen, setVerifyOpen] = useState<any | null>(null);

  useEffect(() => {
    let query = db.from("ops_records").select("*").order("created_at", { ascending: false }).limit(500);
    if (!showTest) query = query.eq("is_test", false);
    if (filter.status) query = query.eq("status", filter.status);
    if (filter.assurance) query = query.eq("assurance_level", filter.assurance);
    if (filter.overdue) query = query.lt("follow_up_due", today()).not("status", "in", "(verified,rejected)");
    if (filter.ids) query = query.in("id", filter.ids);
    if (type) query = query.eq("record_type", type);
    if (source) query = query.eq("source", source);
    query.then(({ data, error }: any) => { if (error) setErr(errText(error)); else { setErr(null); setRows(data); } });
  }, [filter, type, source, showTest, refresh]);

  useEffect(() => {
    db.rpc("ops_list_tree_plantings", { p_limit: 200 }).then(({ data, error }: any) => {
      if (error) { setTreeErr(errText(error)); return; }
      setTrees(data);
      loadLatestVerify((data ?? []).map((t: any) => t.id)).then(setVerify);
    });
  }, [refresh]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (rows ?? []).filter((r) => !s || [r.title, r.organisation, r.responsible_person, r.county, r.location_text, r.description].some((x) => x?.toLowerCase().includes(s)));
  }, [rows, q]);

  const openPhoto = async (path: string) => {
    if (/^https?:/.test(path)) { window.open(path, "_blank", "noopener"); return; }
    const { data, error } = await supabase.storage.from("tree-plantings").createSignedUrl(path, 300);
    if (error) toast.error(error.message); else window.open(data.signedUrl, "_blank", "noopener");
  };

  return (
    <div className="space-y-3 pt-3">
      <div className="flex flex-wrap gap-2 items-center">
        <Input placeholder="Search title, org, place…" value={q} onChange={(e) => setQ(e.target.value)} className="h-9 w-full sm:w-64" />
        <Select value={filter.status ?? ""} onChange={(v) => setFilter({ ...filter, status: v || undefined })} options={STATUSES} all="All statuses" />
        <Select value={type} onChange={setType} options={RECORD_TYPES} all="All types" />
        <Select value={source} onChange={setSource} options={["app", "website", "staff_entry", "partner_feed", "integration"]} all="All sources" />
        <label className="text-xs text-muted-foreground flex items-center gap-1"><input type="checkbox" checked={showTest} onChange={(e) => setShowTest(e.target.checked)} />Include test</label>
        {(filter.label || filter.assurance || filter.ids) && <Button size="sm" variant="ghost" onClick={() => setFilter({})}>Clear: {filter.label ?? (filter.assurance ? label(filter.assurance) : "selection")}</Button>}
      </div>
      {err && <p className="text-sm text-destructive">{err}</p>}
      <div className="rounded-xl border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted text-muted-foreground text-xs"><tr>
            <th className="text-left p-2">Title</th><th className="text-left p-2 hidden sm:table-cell">Source</th><th className="text-left p-2 hidden md:table-cell">County</th>
            <th className="text-left p-2">Status</th><th className="text-left p-2 hidden md:table-cell">Assurance</th><th className="text-left p-2 hidden sm:table-cell">Created</th>
          </tr></thead>
          <tbody>
            {rows === null ? <tr><td className="p-3 text-muted-foreground" colSpan={6}>Loading…</td></tr> :
              shown.length === 0 ? <tr><td className="p-3 text-muted-foreground" colSpan={6}>0 records. Records arrive from the app's "Submit a record" screen, the website form, or Staff entry.</td></tr> :
              shown.map((r) => (
                <tr key={r.id} onClick={() => onOpenRecord(r.id)} className="border-t border-border cursor-pointer hover:bg-muted/50">
                  <td className="p-2 text-foreground">{r.title}{r.is_test && <Badge variant="outline" className="ml-1">test</Badge>}</td>
                  <td className="p-2 hidden sm:table-cell">{label(r.source)}</td>
                  <td className="p-2 hidden md:table-cell">{r.county ?? "—"}</td>
                  <td className="p-2"><Badge variant="secondary">{label(r.status)}</Badge></td>
                  <td className="p-2 hidden md:table-cell text-xs">{label(r.assurance_level)}</td>
                  <td className="p-2 hidden sm:table-cell text-xs">{new Date(r.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-foreground">Tree plantings <span className="font-normal text-muted-foreground">— read-only, from the existing app tree-planting flow. "Meta check" runs ECO Verify (SAM 3.1 + Muse Spark) as advice for reviewers.</span></h3>
        {treeErr ? <p className="text-sm text-destructive">{treeErr}</p> : trees === null ? <p className="text-sm text-muted-foreground">Loading…</p> : trees.length === 0 ? <p className="text-sm text-muted-foreground">0 tree plantings submitted in the app yet.</p> : (
          <div className="rounded-xl border border-border overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted text-muted-foreground text-xs"><tr><th className="text-left p-2">Planted</th><th className="text-left p-2">By</th><th className="text-left p-2 hidden sm:table-cell">GPS</th><th className="text-left p-2">Status</th><th className="text-left p-2">Photos</th><th className="text-left p-2">Meta check</th></tr></thead>
              <tbody>{trees.map((t) => (
                <tr key={t.id} className="border-t border-border">
                  <td className="p-2 text-xs">{new Date(t.planted_at).toLocaleDateString()}</td>
                  <td className="p-2">{t.display_name ?? "Unnamed user"}</td>
                  <td className="p-2 hidden sm:table-cell text-xs">{Number(t.gps_lat).toFixed(4)}, {Number(t.gps_lng).toFixed(4)}</td>
                  <td className="p-2"><Badge variant="secondary">{label(t.status)}</Badge></td>
                  <td className="p-2 space-x-2 text-xs">
                    <button className="text-primary underline" onClick={() => openPhoto(t.photo_url)}>Photo</button>
                    {t.followup_photo_url && <button className="text-primary underline" onClick={() => openPhoto(t.followup_photo_url)}>Follow-up</button>}
                  </td>
                  <td className="p-2 text-xs">
                    <button className="inline-flex items-center gap-1" onClick={() => setVerifyOpen(t)}>
                      {verify[t.id] ? <VerifyBadge rec={verify[t.id].recommendation} /> : <span className="text-primary underline">{canReview ? "Run" : "None"}</span>}
                    </button>
                  </td>
                </tr>))}</tbody>
            </table>
          </div>
        )}
        {verifyOpen && (
          <VerifyDialog
            planting={verifyOpen}
            result={verify[verifyOpen.id] ?? null}
            canReview={canReview}
            onClose={() => setVerifyOpen(null)}
            onResult={(r) => setVerify((v) => ({ ...v, [r.planting_id]: r }))}
          />
        )}
      </section>
    </div>
  );
}

/* ───────── Record detail ───────── */
function RecordDetail({ id, canReview, userId, onClose, onChanged }: { id: string; canReview: boolean; userId: string; onClose: () => void; onChanged: () => void }) {
  const [r, setR] = useState<OpsRecord | null>(null);
  const [ev, setEv] = useState<any[]>([]);
  const [flags, setFlags] = useState<OpsFlag[]>([]);
  const [hist, setHist] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [decision, setDecision] = useState({ status: "under_review", reason: "" });
  const [follow, setFollow] = useState({ action: "", due: "" });
  const [flag, setFlag] = useState({ kind: "inconsistency", severity: "medium", explanation: "" });
  const [ai, setAi] = useState<any>(null);

  const load = useCallback(async () => {
    const [a, b, c, d] = await Promise.all([
      db.from("ops_records").select("*").eq("id", id).maybeSingle(),
      db.from("ops_evidence").select("*").eq("record_id", id).order("created_at"),
      db.from("ops_flags").select("*").eq("record_id", id).order("created_at", { ascending: false }),
      db.from("ops_events").select("*").eq("record_id", id).order("created_at", { ascending: false }),
    ]);
    if (a.error || !a.data) { setErr(a.error ? errText(a.error) : "Record not found or not visible to you."); return; }
    setR(a.data); setEv(b.data ?? []); setFlags(c.data ?? []); setHist(d.data ?? []);
    setFollow({ action: a.data.follow_up_action ?? "", due: a.data.follow_up_due ?? "" });
  }, [id]);
  useEffect(() => { load(); db.rpc("ops_list_staff").then(({ data }: any) => setStaff(data ?? [])); }, [load]);

  const act = async (fn: () => Promise<{ error: any } | void>, ok: string) => {
    setBusy(true);
    try {
      const res = await fn();
      if (res && res.error) throw res.error;
      toast.success(ok); await load(); onChanged();
    } catch (e) { toast.error(errText(e)); } finally { setBusy(false); }
  };
  const update = (patch: Partial<OpsRecord>) => db.from("ops_records").update(patch).eq("id", id);
  const openEvidence = async (path: string) => {
    const { data, error } = await supabase.storage.from("ops-evidence").createSignedUrl(path, 300);
    if (error) toast.error(error.message); else window.open(data.signedUrl, "_blank", "noopener");
  };
  const runAi = () => act(async () => {
    const { data, error } = await supabase.functions.invoke("ops-ai-check", { body: { record_id: id } });
    if (error) {
      let msg = error.message;
      try { msg = (await (error as any).context?.json())?.error ?? msg; } catch { /* keep */ }
      throw new Error(msg);
    }
    setAi(data);
  }, "AI check saved as flags");

  const fields: [string, unknown][] = r ? [
    ["Type", label(r.record_type)], ["Source", label(r.source)], ["Person", r.responsible_person], ["Organisation", r.organisation], ["Contact", r.contact],
    ["When", r.event_date], ["Where", [r.location_text, r.county].filter(Boolean).join(", ")], ["GPS", r.lat != null ? `${r.lat}, ${r.lng}` : null],
    ["What", r.description], ["Why", r.purpose], ["How", r.process], ["Quantity", r.quantity != null ? `${r.quantity} ${r.quantity_unit ?? ""}` : null],
    ["Costs", r.costs], ["Revenue", r.revenue], ["Next action", r.next_action], ["Assurance", label(r.assurance_level)],
  ] : [];

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>{r?.title ?? "Record"}</DialogTitle></DialogHeader>
        {err ? <p className="text-sm text-destructive">{err}</p> : !r ? <p className="text-sm text-muted-foreground">Loading…</p> : (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2"><Badge>{label(r.status)}</Badge>{r.is_test && <Badge variant="outline">test</Badge>}{r.status_reason && <span className="text-xs text-muted-foreground">Reason: {r.status_reason}</span>}</div>
            <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1">
              {fields.filter(([, v]) => v != null && v !== "").map(([k, v]) => <Fragment key={k}><dt className="text-muted-foreground">{k}</dt><dd className="text-foreground whitespace-pre-wrap break-words">{String(v)}</dd></Fragment>)}
            </dl>

            <section><h4 className="font-semibold mb-1">Evidence ({ev.length})</h4>
              {ev.length === 0 ? <p className="text-xs text-muted-foreground">No evidence attached.</p> : ev.map((e) => (
                <button key={e.id} onClick={() => openEvidence(e.file_path)} className="flex items-center gap-1 text-primary underline text-xs"><ExternalLink className="w-3 h-3" />{e.file_name}<span className="text-muted-foreground no-underline"> · sha256 {e.sha256?.slice(0, 10)}…</span></button>
              ))}
              <label className="block mt-1 text-xs text-muted-foreground cursor-pointer">+ Attach file
                <input type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) act(async () => { await uploadEvidence(id, f, userId); }, "Evidence uploaded"); }} /></label>
            </section>

            <section><div className="flex items-center justify-between mb-1"><h4 className="font-semibold">Flags ({flags.filter((f) => f.status === "open").length} open)</h4>
              {canReview && <Button size="sm" variant="outline" disabled={busy} onClick={runAi}><Sparkles className="w-4 h-4 mr-1" />{busy ? "Working…" : "Run AI check"}</Button>}</div>
              {ai && <div className="rounded-lg border border-primary/40 p-2 text-xs mb-2"><b>AI summary:</b> {ai.summary}<br /><b>Suggested next action:</b> {ai.suggested_next_action}{ai.opportunity && <><br /><b>Opportunity:</b> {ai.opportunity.title} ({label(ai.opportunity.status)})</>}</div>}
              {flags.map((f) => <FlagRow key={f.id} f={f} canReview={canReview} onDone={() => { load(); onChanged(); }} />)}
              {canReview && (
                <div className="mt-2 grid gap-2 rounded-lg border border-border p-2">
                  <div className="flex gap-2"><Select value={flag.kind} onChange={(v) => setFlag({ ...flag, kind: v })} options={FLAG_KINDS} /><Select value={flag.severity} onChange={(v) => setFlag({ ...flag, severity: v })} options={SEVERITIES} /></div>
                  <Textarea placeholder="Explain the issue (required)" value={flag.explanation} onChange={(e) => setFlag({ ...flag, explanation: e.target.value })} />
                  <Button size="sm" variant="outline" disabled={busy || flag.explanation.trim().length < 3}
                    onClick={() => act(async () => { const res = await db.from("ops_flags").insert({ record_id: id, kind: flag.kind, severity: flag.severity, origin: "reviewer", explanation: flag.explanation.trim() }); if (!res.error) setFlag({ ...flag, explanation: "" }); return res; }, "Flag added")}>Add flag</Button>
                </div>)}
            </section>

            {canReview && (
              <section className="space-y-2"><h4 className="font-semibold">Review</h4>
                <div className="grid sm:grid-cols-2 gap-2">
                  <div><Label className="text-xs">Assign reviewer</Label>
                    <select className={sel + " w-full"} value={r.assigned_reviewer ?? ""} onChange={(e) => act(() => update({ assigned_reviewer: e.target.value || null }), "Reviewer assigned")}>
                      <option value="">Unassigned</option>{staff.filter((s) => s.roles.some((x: string) => x === "reviewer" || x === "administrator")).map((s) => <option key={s.user_id} value={s.user_id}>{s.display_name ?? s.email}</option>)}
                    </select></div>
                  <div><Label className="text-xs">Assign field officer</Label>
                    <select className={sel + " w-full"} value={r.assigned_officer ?? ""} onChange={(e) => act(() => update({ assigned_officer: e.target.value || null }), "Officer assigned")}>
                      <option value="">Unassigned</option>{staff.filter((s) => s.roles.includes("field_officer")).map((s) => <option key={s.user_id} value={s.user_id}>{s.display_name ?? s.email}</option>)}
                    </select></div>
                </div>
                <div className="grid sm:grid-cols-[1fr_150px_auto] gap-2 items-end">
                  <div><Label className="text-xs">Follow-up action</Label><Input value={follow.action} onChange={(e) => setFollow({ ...follow, action: e.target.value })} /></div>
                  <div><Label className="text-xs">Due</Label><Input type="date" value={follow.due} onChange={(e) => setFollow({ ...follow, due: e.target.value })} /></div>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => act(() => update({ follow_up_action: follow.action || null, follow_up_due: follow.due || null }), "Follow-up saved")}>Save</Button>
                </div>
                <div className="rounded-lg border border-border p-2 space-y-2">
                  <div className="flex flex-wrap gap-2 items-center">
                    <Select value={decision.status} onChange={(v) => setDecision({ ...decision, status: v })} options={["under_review", "action_required", "verified", "rejected"]} />
                    <Select value={r.assurance_level} onChange={(v) => act(() => update({ assurance_level: v }), "Assurance updated")} options={ASSURANCE} />
                  </div>
                  <Textarea placeholder={decision.status === "action_required" ? "What clarification is needed? (sent to submitter)" : "Reason for this decision (required to verify or reject)"} value={decision.reason} onChange={(e) => setDecision({ ...decision, reason: e.target.value })} />
                  <Button className="w-full" disabled={busy || (["verified", "rejected", "action_required"].includes(decision.status) && !decision.reason.trim())}
                    onClick={() => act(async () => { const res = await update({ status: decision.status, status_reason: decision.reason.trim() || r.status_reason }); if (!res.error) setDecision({ ...decision, reason: "" }); return res; }, "Decision saved")}>
                    {decision.status === "action_required" ? "Request clarification" : `Set ${label(decision.status)}`}
                  </Button>
                </div>
              </section>)}

            <section><h4 className="font-semibold mb-1">History</h4>
              <ol className="space-y-1 border-l border-border pl-3">
                {hist.map((h) => <li key={h.id} className="text-xs"><span className="text-muted-foreground">{new Date(h.created_at).toLocaleString()}</span> · <b>{label(h.action)}</b>
                  {h.after_summary && <span className="text-muted-foreground"> {Object.entries(h.after_summary).filter(([k]) => !["id", "lat", "lng"].includes(k)).slice(0, 4).map(([k, v]) => `${k}: ${typeof v === "string" ? v.slice(0, 60) : JSON.stringify(v)}`).join(" · ")}</span>}
                  {h.reason && <span> — “{h.reason}”</span>}</li>)}
              </ol>
            </section>
          </div>)}
      </DialogContent>
    </Dialog>
  );
}

function FlagRow({ f, canReview, onDone }: { f: OpsFlag; canReview: boolean; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const resolve = async (status: "resolved" | "dismissed") => {
    const { error } = await db.from("ops_flags").update({ status, resolution_reason: reason.trim() }).eq("id", f.id);
    if (error) toast.error(errText(error)); else { toast.success(`Flag ${status}`); onDone(); }
  };
  return (
    <div className="rounded-lg border border-border p-2 mb-1 text-xs space-y-1">
      <div className="flex flex-wrap gap-1 items-center"><Badge variant={sevVariant(f.severity)}>{f.severity}</Badge><Badge variant="outline">{label(f.kind)}</Badge><Badge variant="outline">{f.origin}</Badge>
        {f.confidence != null && <span className="text-muted-foreground">conf {Math.round(f.confidence * 100)}%</span>}<span className="ml-auto">{label(f.status)}</span></div>
      <p className="whitespace-pre-wrap text-foreground">{f.explanation}</p>
      {f.source_record_ids?.length > 0 && <p className="text-muted-foreground">Related: {f.source_record_ids.map((x) => x.slice(0, 8)).join(", ")}</p>}
      {f.resolution_reason && <p className="text-muted-foreground">Resolution: {f.resolution_reason}</p>}
      {canReview && f.status === "open" && <div className="flex gap-1"><Input className="h-8" placeholder="Reason (required)" value={reason} onChange={(e) => setReason(e.target.value)} />
        <Button size="sm" variant="outline" disabled={!reason.trim()} onClick={() => resolve("resolved")}>Resolve</Button>
        <Button size="sm" variant="ghost" disabled={!reason.trim()} onClick={() => resolve("dismissed")}>Dismiss</Button></div>}
    </div>
  );
}

/* ───────── Staff entry ───────── */
function StaffEntry({ userId, onClose, onSaved }: { userId: string; onClose: () => void; onSaved: (id: string) => void }) {
  const [f, setF] = useState<Record<string, string>>({ record_type: "activity", channel: "field_visit" });
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inp = (k: string, p?: string, type = "text") => <Input type={type} placeholder={p} value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} />;
  const save = async () => {
    setBusy(true); setErr(null);
    try {
      const id = crypto.randomUUID();
      const num = (k: string) => (f[k]?.trim() ? Number(f[k]) : null);
      const { error } = await db.from("ops_records").insert({
        id, source: "staff_entry", status: "new", record_type: f.record_type, title: (f.title ?? "").trim(),
        responsible_person: f.responsible_person || null, organisation: f.organisation || null, contact: f.contact || null,
        description: [f.channel === "call" ? "[Phone call]" : "[Field visit]", f.description].filter(Boolean).join(" "),
        event_date: f.event_date || null, location_text: f.location_text || null, county: f.county || null, lat: num("lat"), lng: num("lng"),
        purpose: f.purpose || null, process: f.process || null, costs: num("costs"), revenue: num("revenue"),
        quantity: num("quantity"), quantity_unit: f.quantity_unit || null, next_action: f.next_action || null, is_test: f.is_test === "1",
      });
      if (error) throw new Error(errText(error));
      if (file) await uploadEvidence(id, file, userId);
      toast.success("Staff entry saved"); onSaved(id);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>Staff entry (call / field visit)</DialogTitle></DialogHeader>
        <div className="grid gap-2 text-sm">
          <div className="flex gap-2"><Select value={f.channel} onChange={(v) => setF({ ...f, channel: v })} options={["field_visit", "call"]} /><Select value={f.record_type} onChange={(v) => setF({ ...f, record_type: v })} options={RECORD_TYPES} /></div>
          {inp("title", "Title *")}
          <div className="grid grid-cols-2 gap-2">{inp("responsible_person", "Person")}{inp("organisation", "Organisation")}</div>
          {inp("contact", "Contact (kept private, never sent to AI)")}
          <Textarea placeholder="What happened" value={f.description ?? ""} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">{inp("event_date", "", "date")}{inp("county", "County")}</div>
          {inp("location_text", "Place")}
          <div className="grid grid-cols-2 gap-2">{inp("lat", "Latitude", "number")}{inp("lng", "Longitude", "number")}</div>
          {inp("purpose", "Why / intended outcome")}
          {inp("process", "How / process")}
          <div className="grid grid-cols-2 gap-2">{inp("quantity", "Quantity", "number")}{inp("quantity_unit", "Unit (e.g. trees)")}</div>
          <div className="grid grid-cols-2 gap-2">{inp("costs", "Costs (KES)", "number")}{inp("revenue", "Revenue (KES)", "number")}</div>
          {inp("next_action", "Next action")}
          <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-xs" />
          <label className="text-xs text-muted-foreground flex gap-1 items-center"><input type="checkbox" checked={f.is_test === "1"} onChange={(e) => setF({ ...f, is_test: e.target.checked ? "1" : "" })} />Test record (excluded from metrics)</label>
          {err && <p role="alert" className="text-destructive text-sm">{err}</p>}
          <Button disabled={busy || !(f.title ?? "").trim()} onClick={save}>{busy ? "Saving…" : "Save entry"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ───────── People ───────── */
function People({ isAdmin, refresh, onOpen }: { isAdmin: boolean; refresh: number; onOpen: (f: Filter) => void }) {
  const [rows, setRows] = useState<OpsRecord[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [staff, setStaff] = useState<any[]>([]);
  const [grant, setGrant] = useState({ email: "", role: "reviewer" });
  const [q, setQ] = useState("");
  const loadStaff = () => db.rpc("ops_list_staff").then(({ data }: any) => setStaff(data ?? []));
  useEffect(() => {
    db.from("ops_records").select("id,submitter_user_id,responsible_person,organisation,status").eq("is_test", false).limit(2000).then(async ({ data }: any) => {
      setRows(data ?? []);
      const ids = [...new Set((data ?? []).map((r: any) => r.submitter_user_id).filter(Boolean))];
      if (ids.length) { const { data: n } = await db.rpc("ops_people_names", { p_ids: ids }); setNames(Object.fromEntries((n ?? []).map((x: any) => [x.user_id, x.display_name]))); }
    });
    loadStaff();
  }, [refresh]);
  const groups = useMemo(() => {
    const m = new Map<string, { name: string; org: string; ids: string[]; verified: number }>();
    for (const r of rows) {
      const name = r.responsible_person || (r.submitter_user_id ? names[r.submitter_user_id] : "") || "Anonymous";
      const org = r.organisation || "—";
      const k = `${name}|${org}`;
      const g = m.get(k) ?? { name, org, ids: [], verified: 0 };
      g.ids.push(r.id); if (r.status === "verified") g.verified++;
      m.set(k, g);
    }
    const s = q.toLowerCase();
    return [...m.values()].filter((g) => !s || g.name.toLowerCase().includes(s) || g.org.toLowerCase().includes(s)).sort((a, b) => b.ids.length - a.ids.length);
  }, [rows, names, q]);
  const doGrant = async () => {
    const { error } = await db.rpc("ops_grant_role_by_email", { p_email: grant.email, p_role: grant.role });
    if (error) toast.error(errText(error)); else { toast.success("Role granted"); setGrant({ ...grant, email: "" }); loadStaff(); }
  };
  const revoke = async (uid: string, role: string) => {
    const { error } = await db.from("ops_staff_roles").delete().eq("user_id", uid).eq("role", role);
    if (error) toast.error(errText(error)); else loadStaff();
  };
  return (
    <div className="space-y-4 pt-3">
      <Input placeholder="Search people or organisations" value={q} onChange={(e) => setQ(e.target.value)} className="h-9 sm:w-64" />
      {groups.length === 0 ? <p className="text-sm text-muted-foreground">0 people or organisations yet. They appear once records are submitted.</p> : (
        <div className="rounded-xl border border-border overflow-x-auto"><table className="w-full text-sm">
          <thead className="bg-muted text-xs text-muted-foreground"><tr><th className="text-left p-2">Person</th><th className="text-left p-2">Organisation</th><th className="text-right p-2">Records</th><th className="text-right p-2">Verified</th></tr></thead>
          <tbody>{groups.map((g) => <tr key={g.name + g.org} className="border-t border-border cursor-pointer hover:bg-muted/50" onClick={() => onOpen({ ids: g.ids, label: g.name })}>
            <td className="p-2">{g.name}</td><td className="p-2">{g.org}</td><td className="p-2 text-right">{g.ids.length}</td><td className="p-2 text-right">{g.verified}</td></tr>)}</tbody>
        </table></div>)}
      <section className="space-y-2"><h3 className="text-sm font-semibold">Staff roles</h3>
        {staff.length === 0 && <p className="text-xs text-muted-foreground">No staff roles granted yet (app admins count as administrators automatically).</p>}
        {staff.map((s) => <div key={s.user_id} className="flex flex-wrap items-center gap-1 text-sm"><span className="mr-2">{s.display_name ?? s.email ?? s.user_id.slice(0, 8)}</span>
          {s.roles.map((r: string) => <Badge key={r} variant="secondary" className="gap-1">{label(r)}{isAdmin && <button aria-label={`Remove ${r}`} onClick={() => revoke(s.user_id, r)}>×</button>}</Badge>)}</div>)}
        {isAdmin && <div className="flex flex-wrap gap-2"><Input className="h-9 sm:w-64" placeholder="User email" value={grant.email} onChange={(e) => setGrant({ ...grant, email: e.target.value })} />
          <Select value={grant.role} onChange={(v) => setGrant({ ...grant, role: v })} options={["administrator", "reviewer", "field_officer", "analyst"]} />
          <Button size="sm" disabled={!grant.email.includes("@")} onClick={doGrant}>Grant role</Button></div>}
      </section>
    </div>
  );
}

/* ───────── Opportunities ───────── */
function Opportunities({ canReview, refresh, onOpenRecord }: { canReview: boolean; refresh: number; onOpenRecord: (id: string) => void }) {
  const [rows, setRows] = useState<any[] | null>(null);
  const [status, setStatus] = useState("");
  const [n, setN] = useState(0);
  useEffect(() => {
    let q = db.from("ops_opportunities").select("*").eq("is_test", false).order("created_at", { ascending: false });
    if (status) q = q.eq("status", status);
    q.then(({ data }: any) => setRows(data ?? []));
  }, [status, refresh, n]);
  const setRef = async (o: any) => {
    const ref = window.prompt("Demand source URL or reference (required for traceable):", o.demand_source_reference ?? "");
    if (ref === null) return;
    const { error } = await db.from("ops_opportunities").update({ demand_source_reference: ref.trim() || null, status: ref.trim() ? "traceable" : "unverified_lead" }).eq("id", o.id);
    if (error) toast.error(errText(error)); else setN(n + 1);
  };
  return (
    <div className="space-y-3 pt-3">
      <Select value={status} onChange={setStatus} options={["unverified_lead", "traceable", "pursuing", "closed"]} all="All statuses" />
      {rows === null ? <p className="text-sm text-muted-foreground">Loading…</p> : rows.length === 0 ? <p className="text-sm text-muted-foreground">0 opportunities. Run an AI check on a record, or add a demand source reference to an AI lead to make it traceable.</p> :
        rows.map((o) => (
          <div key={o.id} className="rounded-xl border border-border bg-card p-3 text-sm space-y-1">
            <div className="flex items-center gap-2"><span className="font-medium flex-1">{o.title}</span><Badge variant={o.status === "traceable" ? "default" : "outline"}>{label(o.status)}</Badge></div>
            {o.description && <p className="text-muted-foreground">{o.description}</p>}
            <p className="text-xs">Demand source: {o.demand_source_reference ?? <i>none — unverified lead</i>}</p>
            {o.estimated_value != null && <p className="text-xs">Estimated value: {o.estimate_currency} {Number(o.estimated_value).toLocaleString()} <Badge variant="outline">estimate</Badge></p>}
            <p className="text-xs text-muted-foreground">Origin {o.origin}{o.confidence != null && ` · conf ${Math.round(o.confidence * 100)}%`} · {new Date(o.created_at).toLocaleDateString()}</p>
            <div className="flex gap-2">{o.record_ids?.[0] && <Button size="sm" variant="ghost" onClick={() => onOpenRecord(o.record_ids[0])}>Open record</Button>}
              {canReview && <Button size="sm" variant="outline" onClick={() => setRef(o)}>Set demand source</Button>}</div>
          </div>))}
    </div>
  );
}

/* ───────── Flags ───────── */
function Flags({ refresh, onOpenRecord }: { refresh: number; onOpenRecord: (id: string) => void }) {
  const [rows, setRows] = useState<any[] | null>(null);
  const [status, setStatus] = useState("open");
  const [sev, setSev] = useState("");
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    let q = db.from("ops_flags").select("*, ops_records!inner(title,is_test)").eq("ops_records.is_test", false).order("created_at", { ascending: false }).limit(500);
    if (status) q = q.eq("status", status); if (sev) q = q.eq("severity", sev); if (origin) q = q.eq("origin", origin);
    q.then(({ data }: any) => setRows(data ?? []));
  }, [status, sev, origin, refresh]);
  return (
    <div className="space-y-3 pt-3">
      <div className="flex flex-wrap gap-2"><Select value={status} onChange={setStatus} options={["open", "resolved", "dismissed"]} all="All" /><Select value={sev} onChange={setSev} options={SEVERITIES} all="All severities" /><Select value={origin} onChange={setOrigin} options={["ai", "reviewer", "rule"]} all="All origins" /></div>
      {rows === null ? <p className="text-sm text-muted-foreground">Loading…</p> : rows.length === 0 ? <p className="text-sm text-muted-foreground">0 flags. Open a record and use "Run AI check" or add a reviewer flag.</p> :
        rows.map((f) => (
          <button key={f.id} onClick={() => onOpenRecord(f.record_id)} className="w-full text-left rounded-xl border border-border bg-card p-3 text-sm hover:border-primary">
            <div className="flex flex-wrap gap-1 items-center"><Badge variant={sevVariant(f.severity)}>{f.severity}</Badge><Badge variant="outline">{label(f.kind)}</Badge><Badge variant="outline">{f.origin}</Badge><span className="ml-auto text-xs">{label(f.status)}</span></div>
            <p className="font-medium mt-1">{f.ops_records?.title}</p>
            <p className="text-xs text-muted-foreground line-clamp-2">{f.explanation}</p>
          </button>))}
    </div>
  );
}

/* ───────── Reports ───────── */
function Reports() {
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [test, setTest] = useState(false);
  const [busy, setBusy] = useState(false);
  const exp = async (what: "records" | "flags" | "events") => {
    setBusy(true);
    try {
      let q: any;
      if (what === "records") {
        q = db.from("ops_records").select("id,record_type,title,source,status,status_reason,assurance_level,responsible_person,organisation,event_date,county,location_text,lat,lng,quantity,quantity_unit,costs,revenue,follow_up_action,follow_up_due,is_test,created_at,updated_at");
        if (!test) q = q.eq("is_test", false); if (status) q = q.eq("status", status);
      } else if (what === "flags") {
        q = db.from("ops_flags").select("id,record_id,kind,severity,origin,status,confidence,explanation,resolution_reason,created_at,resolved_at,ops_records!inner(is_test)");
        if (!test) q = q.eq("ops_records.is_test", false);
      } else q = db.from("ops_events").select("id,created_at,actor,action,entity,record_id,reason,after_summary");
      if (from) q = q.gte("created_at", from); if (to) q = q.lte("created_at", to + "T23:59:59");
      const { data, error } = await q.order("created_at", { ascending: false }).limit(10000);
      if (error) throw error;
      const rows = (data ?? []).map(({ ops_records, ...r }: any) => r);
      if (!rows.length) { toast.info("No rows match these filters"); return; }
      downloadCsv(`eco-${what}-${today()}.csv`, rows);
    } catch (e) { toast.error(errText(e)); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-3 pt-3 text-sm">
      <div className="flex flex-wrap gap-2 items-center">
        <Select value={status} onChange={setStatus} options={STATUSES} all="All statuses" />
        <Input type="date" className="h-9 w-40" value={from} onChange={(e) => setFrom(e.target.value)} /><span>to</span>
        <Input type="date" className="h-9 w-40" value={to} onChange={(e) => setTo(e.target.value)} />
        <label className="text-xs flex gap-1 items-center"><input type="checkbox" checked={test} onChange={(e) => setTest(e.target.checked)} />Include test</label>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => exp("records")}><Download className="w-4 h-4 mr-1" />Records CSV</Button>
        <Button variant="outline" disabled={busy} onClick={() => exp("flags")}>Flags CSV</Button>
        <Button variant="outline" disabled={busy} onClick={() => exp("events")}>History CSV</Button>
      </div>
      <p className="text-xs text-muted-foreground">Exports contain only what your role can see. Contact details are excluded from record exports.</p>
    </div>
  );
}
