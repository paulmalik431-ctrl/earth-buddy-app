import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import "@/features/intelligence/intelligence.css";
import {
  evaluateOption, pickRecommended, runIntegrityChecks,
  type OptionAssumptions, type OptionId, type OptionResult, type SharedAssumptions,
} from "@/features/intelligence/calc";
import { CLAIMS, EVIDENCE, OPTION_IDS, OPTION_META, SCENARIO, SECTIONS, type Provenance } from "@/features/intelligence/scenario";
import { clearState, loadState, saveState, type DemoState, type OutcomeEntry, type Verification } from "@/features/intelligence/storage";

type Tab = "evidence" | "options" | "integrity" | "brief" | "outcomes";
const TABS: { key: Tab; label: string }[] = [
  { key: "evidence", label: "Evidence" },
  { key: "options", label: "Options" },
  { key: "integrity", label: "Integrity" },
  { key: "brief", label: "AI brief" },
  { key: "outcomes", label: "Outcomes" },
];

interface Brief {
  opportunity: string;
  recommended_option: { option_id: OptionId; reasoning: string };
  supporting_evidence: { evidence_id: string; relevance: string }[];
  financial_assumptions: string[];
  top_risks: string[];
  missing_evidence: string[];
  next_action: string;
  hypothetical_notice: string;
}

const kes = (n: number) => `KES ${Math.round(n).toLocaleString()}`;
const yrs = (n: number | null) => (n === null ? "n/a" : `${n.toFixed(1)} yrs`);

const Tag = ({ t }: { t: Provenance }) => <span className={`ci-tag ci-tag-${t}`}>{t}</span>;

function jumpTo(id: string, setTab: (t: Tab) => void) {
  setTab("evidence");
  setTimeout(() => {
    const el = document.getElementById(`ev-${id}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.remove("ci-flash");
    void el.offsetWidth;
    el.classList.add("ci-flash");
  }, 50);
}

const EvLink = ({ id, setTab }: { id: string; setTab: (t: Tab) => void }) => (
  <button type="button" onClick={() => jumpTo(id, setTab)} className="ci-accent underline font-mono text-xs mr-1">
    {id}
  </button>
);

export default function Intelligence() {
  const [state, setState] = useState<DemoState>(() => loadState());
  const [tab, setTab] = useState<Tab>("evidence");
  useEffect(() => { saveState(state); }, [state]);
  useEffect(() => { document.title = "Climate Opportunity Intelligence – Eco App"; }, []);

  const results = useMemo(
    () => Object.fromEntries(OPTION_IDS.map((id) => [id, evaluateOption(state.shared, state.options[id])])) as Record<OptionId, OptionResult>,
    [state.shared, state.options],
  );
  const recommended = pickRecommended(results);
  const indicators = useMemo(() => runIntegrityChecks({
    declaredMembers: SCENARIO.declaredMembers,
    registerMembers: SCENARIO.registerMembers,
    documents: EVIDENCE.filter((e) => e.documentContent).map((e) => ({ id: e.id, title: e.title, content: e.documentContent! })),
    claims: CLAIMS,
  }), []);

  return (
    <div className="ci-root flex-1 overflow-y-auto overflow-x-hidden">
      <div className="ci-banner text-xs font-semibold px-4 py-2 text-center" role="note">
        SAMPLE DEMO DATA — NOT A REAL COOPERATIVE. All figures are hypothetical.
      </div>
      <header className="px-4 pt-4 pb-3 max-w-3xl mx-auto">
        <p className="text-xs ci-accent font-semibold tracking-wider">ECO · CLIMATE OPPORTUNITY INTELLIGENCE</p>
        <h1 className="text-xl font-bold mt-1">{SCENARIO.title}</h1>
        <p className="text-sm ci-muted">{SCENARIO.subtitle}</p>
      </header>

      <nav className="sticky top-0 z-10 px-2 py-2 border-y" style={{ background: "rgb(var(--ci-navy))", borderColor: "rgb(var(--ci-line))" }} aria-label="Sections">
        <div className="flex gap-1 overflow-x-auto max-w-3xl mx-auto" role="tablist">
          {TABS.map((t) => (
            <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
              className={`px-3 py-2 rounded-lg text-sm whitespace-nowrap touch-manipulation active:scale-[0.97] ${tab === t.key ? "ci-btn" : "ci-muted"}`}>
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      <main className="px-4 py-4 max-w-3xl mx-auto space-y-4 pb-24">
        {tab === "evidence" && <EvidenceTab state={state} />}
        {tab === "options" && <OptionsTab state={state} setState={setState} results={results} recommended={recommended} setTab={setTab} />}
        {tab === "integrity" && <IntegrityTab indicators={indicators} setTab={setTab} />}
        {tab === "brief" && <BriefTab state={state} setState={setState} results={results} recommended={recommended} indicators={indicators} setTab={setTab} />}
        {tab === "outcomes" && <OutcomesTab state={state} setState={setState} />}

        <footer className="pt-6 text-xs ci-muted space-y-2">
          <p>Stored on this device for the demo. Nothing is sent to the Eco App database.</p>
          <button className="ci-btn-ghost" onClick={() => { if (confirm("Reset all demo data on this device?")) { clearState(); setState(loadState()); } }}>
            Reset demo
          </button>
        </footer>
      </main>
    </div>
  );
}

/* ---------------- Evidence ---------------- */
function EvidenceTab({ state }: { state: DemoState }) {
  const husk = state.shared.paddyTonnesPerYear * state.shared.huskRatio;
  const straw = state.shared.paddyTonnesPerYear * state.shared.strawRatio;
  return (
    <>
      <div className="flex flex-wrap gap-2 text-xs ci-muted items-center">
        Legend: <Tag t="VERIFIED" /> <Tag t="REPORTED" /> <Tag t="ESTIMATED" /> <Tag t="HYPOTHETICAL" />
      </div>
      {SECTIONS.map((s) => (
        <section key={s.key} className="ci-card p-4" aria-labelledby={`sec-${s.key}`}>
          <h2 id={`sec-${s.key}`} className="font-semibold mb-2">{s.label}</h2>
          <ul className="space-y-3">
            {EVIDENCE.filter((e) => e.section === s.key).map((e) => (
              <li key={e.id} id={`ev-${e.id}`} className="rounded-lg p-2 -m-2">
                <div className="flex items-start gap-2 flex-wrap">
                  <span className="font-mono text-xs ci-accent">{e.id}</span>
                  <span className="font-medium text-sm flex-1 min-w-[10rem]">{e.title}</span>
                  <Tag t={e.tag} />
                </div>
                <p className="text-sm mt-1">{e.detail}</p>
                {e.id === "E2" && (
                  <p className="text-sm mt-1">Husk ≈ {Math.round(husk).toLocaleString()} t/yr · Straw ≈ {Math.round(straw).toLocaleString()} t/yr (before {Math.round(state.shared.collectionRate * 100)}% collection rate)</p>
                )}
                {e.formula && <p className="text-xs mt-1 font-mono ci-muted">Formula: {e.formula}</p>}
                <p className="text-xs ci-muted mt-1">Source: {e.source} · {e.date}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

/* ---------------- Options ---------------- */
function NumField({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (n: number) => void; step?: number }) {
  return (
    <label className="text-xs ci-muted block">
      {label}
      <input type="number" inputMode="decimal" step={step} className="ci-input mt-1" value={value}
        onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))} />
    </label>
  );
}

function OptionsTab({ state, setState, results, recommended, setTab }: {
  state: DemoState; setState: React.Dispatch<React.SetStateAction<DemoState>>;
  results: Record<OptionId, OptionResult>; recommended: OptionId | null; setTab: (t: Tab) => void;
}) {
  const setShared = (k: keyof SharedAssumptions, v: number) => setState((s) => ({ ...s, shared: { ...s.shared, [k]: v } }));
  const setOpt = (id: OptionId, k: keyof OptionAssumptions, v: number | string) =>
    setState((s) => ({ ...s, options: { ...s.options, [id]: { ...s.options[id], [k]: v } } }));
  return (
    <>
      <section className="ci-card p-4">
        <h2 className="font-semibold">Shared assumptions <Tag t="HYPOTHETICAL" /></h2>
        <p className="text-xs ci-muted mb-3">Ratios are literature ranges; verify locally. Edit any value to recalculate.</p>
        <div className="grid grid-cols-2 gap-3">
          <NumField label="Paddy (t/yr)" value={state.shared.paddyTonnesPerYear} onChange={(v) => setShared("paddyTonnesPerYear", v)} />
          <NumField label="Collection rate (0–1)" step={0.05} value={state.shared.collectionRate} onChange={(v) => setShared("collectionRate", v)} />
          <NumField label="Husk ratio" step={0.01} value={state.shared.huskRatio} onChange={(v) => setShared("huskRatio", v)} />
          <NumField label="Straw ratio" step={0.05} value={state.shared.strawRatio} onChange={(v) => setShared("strawRatio", v)} />
        </div>
      </section>

      {OPTION_IDS.map((id) => {
        const m = OPTION_META[id], r = results[id], o = state.options[id];
        const isRec = id === recommended;
        return (
          <section key={id} className={`ci-card p-4 ${isRec ? "ci-teal-bg" : ""}`}>
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <h2 className="font-semibold">{m.label}</h2>
              {isRec && <span className="ci-tag ci-tag-VERIFIED">RECOMMENDED · SHORTEST PAYBACK</span>}
            </div>
            <p className="text-sm mt-1">Confidence: <strong className={m.confidence === "low" ? "ci-warn" : ""}>{m.confidence}</strong> — <span className="ci-muted">{m.confidenceReason}</span></p>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm mt-3">
              <dt className="ci-muted">Feedstock</dt><dd>{Math.round(r.feedstockTonnes).toLocaleString()} t ({o.feedstock})</dd>
              <dt className="ci-muted">Output</dt><dd>{Math.round(r.outputTonnes).toLocaleString()} t/yr</dd>
              <dt className="ci-muted">Revenue</dt><dd>{kes(r.revenue)}</dd>
              <dt className="ci-muted">Operating cost</dt><dd>{kes(r.opex)}</dd>
              <dt className="ci-muted">Transport</dt><dd>{kes(r.transport)}</dd>
              <dt className="ci-muted">Net / year</dt><dd className={r.netAnnual <= 0 ? "ci-err" : "ci-accent"}>{kes(r.netAnnual)}</dd>
              <dt className="ci-muted">Simple payback</dt>
              <dd>{yrs(r.paybackYears)} <span className="ci-muted text-xs">(range {yrs(r.paybackLow)}–{yrs(r.paybackHigh)} at price ±20%)</span></dd>
            </dl>
            <p className="text-xs ci-muted mt-1"><Tag t="ESTIMATED" /> payback = capex ÷ (revenue − opex − transport)</p>

            <details className="mt-3">
              <summary className="text-sm cursor-pointer ci-accent">Edit assumptions</summary>
              <div className="grid grid-cols-2 gap-3 mt-3">
                <label className="text-xs ci-muted block">Feedstock
                  <select className="ci-input mt-1" value={o.feedstock} onChange={(e) => setOpt(id, "feedstock", e.target.value)}>
                    <option value="husk">Husk</option><option value="straw">Straw</option><option value="both">Both</option>
                  </select>
                </label>
                <NumField label="Yield (t out / t in)" step={0.05} value={o.conversionYield} onChange={(v) => setOpt(id, "conversionYield", v)} />
                <NumField label="Price (KES/t)" step={500} value={o.pricePerTonne} onChange={(v) => setOpt(id, "pricePerTonne", v)} />
                <NumField label="Opex (KES/t)" step={500} value={o.opexPerTonne} onChange={(v) => setOpt(id, "opexPerTonne", v)} />
                <NumField label="Transport km" value={o.transportKm} onChange={(v) => setOpt(id, "transportKm", v)} />
                <NumField label="KES per t-km" value={o.transportCostPerTonneKm} onChange={(v) => setOpt(id, "transportCostPerTonneKm", v)} />
                <NumField label="Capex (KES)" step={100000} value={o.capex} onChange={(v) => setOpt(id, "capex", v)} />
              </div>
            </details>

            <div className="mt-3 text-sm">
              <p className="font-medium">Feasibility</p>
              <ul className="list-disc pl-5 ci-muted">{m.feasibility.map((f) => <li key={f}>{f}</li>)}</ul>
              <p className="font-medium mt-2">Missing evidence</p>
              <ul className="list-disc pl-5 ci-muted">{m.missing.map((f) => <li key={f}>{f}</li>)}</ul>
              <p className="mt-2 text-xs">Evidence: {m.evidence.map((e) => <EvLink key={e} id={e} setTab={setTab} />)}</p>
            </div>
          </section>
        );
      })}
      {recommended === null && <p className="ci-warn text-sm">No option has a positive net margin with current assumptions.</p>}
    </>
  );
}

/* ---------------- Integrity ---------------- */
function IntegrityTab({ indicators, setTab }: { indicators: ReturnType<typeof runIntegrityChecks>; setTab: (t: Tab) => void }) {
  return (
    <section className="ci-card p-4">
      <h2 className="font-semibold">Indicators requiring review</h2>
      <p className="text-xs ci-muted mb-3">Automated, rule-based checks. These are prompts for follow-up, not findings of wrongdoing.</p>
      <ul className="space-y-3">
        {indicators.map((i) => (
          <li key={i.id} className="border-l-2 pl-3" style={{ borderColor: "rgb(var(--ci-amber))" }}>
            <p className="font-medium text-sm ci-warn">{i.title}</p>
            <p className="text-sm">{i.detail}</p>
            {i.relatedIds.length > 0 && <p className="text-xs mt-1">Related: {i.relatedIds.map((r) => <EvLink key={r} id={r} setTab={setTab} />)}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------- AI brief ---------------- */
function BriefTab({ state, setState, results, recommended, indicators, setTab }: {
  state: DemoState; setState: React.Dispatch<React.SetStateAction<DemoState>>;
  results: Record<OptionId, OptionResult>; recommended: OptionId | null;
  indicators: ReturnType<typeof runIntegrityChecks>; setTab: (t: Tab) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const brief = state.brief as Brief | null;
  const validIds = new Set(EVIDENCE.map((e) => e.id));

  const generate = async () => {
    setLoading(true); setError(null);
    try {
      const scenario = {
        notice: "All data is hypothetical sample data, not a real cooperative.",
        cooperative: SCENARIO,
        evidence: EVIDENCE.map(({ documentContent: _d, ...e }) => e),
        shared_assumptions: state.shared,
        options: OPTION_IDS.map((id) => ({ option_id: id, label: OPTION_META[id].label, assumptions: state.options[id], results: results[id], confidence: OPTION_META[id].confidence, confidence_reason: OPTION_META[id].confidenceReason, missing_evidence: OPTION_META[id].missing, evidence_ids: OPTION_META[id].evidence })),
        calculated_recommendation: recommended,
        integrity_indicators: indicators,
      };
      const { data, error: fnErr } = await supabase.functions.invoke("intelligence-brief", { body: { scenario } });
      if (fnErr) {
        let msg = fnErr.message;
        try { const ctx = (fnErr as any).context; if (ctx?.json) { const j = await ctx.json(); msg = j?.error ?? msg; } } catch { /* ignore */ }
        throw new Error(msg);
      }
      if (!data?.brief) throw new Error(data?.error ?? "No brief returned.");
      setState((s) => ({ ...s, brief: data.brief }));
    } catch (e: any) {
      setError(e?.message ?? "AI request failed.");
    } finally {
      setLoading(false);
    }
  };

  const List = ({ title, items }: { title: string; items: string[] }) => (
    <div><p className="font-medium text-sm mt-3">{title}</p><ul className="list-disc pl-5 text-sm">{items.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
  );

  return (
    <section className="ci-card p-4" aria-live="polite">
      <h2 className="font-semibold">Decision brief</h2>
      <p className="text-xs ci-muted mb-3">Generated by Lovable AI from the structured data above. Calculations are deterministic; the AI only writes the narrative.</p>
      <button className="ci-btn active:scale-[0.97]" disabled={loading} onClick={generate}>
        {loading ? "Generating brief…" : brief ? "Regenerate brief" : "Generate brief"}
      </button>
      {error && <p role="alert" className="ci-err text-sm mt-3">Could not generate brief: {error}</p>}
      {brief && (
        <div className="mt-4">
          <p className="ci-warn text-xs font-semibold">{brief.hypothetical_notice}</p>
          <p className="font-medium text-sm mt-3">Opportunity</p><p className="text-sm">{brief.opportunity}</p>
          <p className="font-medium text-sm mt-3">Recommended option: <span className="ci-accent">{OPTION_META[brief.recommended_option.option_id]?.label ?? brief.recommended_option.option_id}</span></p>
          <p className="text-sm">{brief.recommended_option.reasoning}</p>
          <p className="font-medium text-sm mt-3">Supporting evidence</p>
          <ul className="text-sm space-y-1">
            {brief.supporting_evidence.map((s, i) => (
              <li key={i}>{validIds.has(s.evidence_id) ? <EvLink id={s.evidence_id} setTab={setTab} /> : <span className="ci-err font-mono text-xs mr-1">{s.evidence_id}?</span>}{s.relevance}</li>
            ))}
          </ul>
          <List title="Financial assumptions" items={brief.financial_assumptions} />
          <List title="Top risks" items={brief.top_risks} />
          <List title="Missing evidence" items={brief.missing_evidence} />
          <p className="font-medium text-sm mt-3">Next action</p><p className="text-sm">{brief.next_action}</p>
        </div>
      )}
    </section>
  );
}

/* ---------------- Outcomes ---------------- */
function OutcomesTab({ state, setState }: { state: DemoState; setState: React.Dispatch<React.SetStateAction<DemoState>> }) {
  const today = new Date().toISOString().slice(0, 10);
  const [dOpt, setDOpt] = useState<OptionId>(state.decision?.option ?? "briquettes");
  const [dBy, setDBy] = useState(state.decision?.by ?? "");
  const [dDate, setDDate] = useState(state.decision?.date ?? today);
  const [e, setE] = useState<Omit<OutcomeEntry, "id">>({ kind: "transaction", date: today, description: "", verification: "SELF-REPORTED", verifier: "", reference: "" });
  const [err, setErr] = useState<string | null>(null);

  const addEntry = () => {
    if (!e.description.trim()) return setErr("Add a description.");
    if (e.verification === "INDEPENDENTLY VERIFIED" && (!e.verifier?.trim() || !e.reference?.trim()))
      return setErr("Independent verification needs a verifier and a reference.");
    setErr(null);
    setState((s) => ({ ...s, entries: [...s.entries, { ...e, id: crypto.randomUUID() }] }));
    setE({ ...e, description: "", verifier: "", reference: "" });
  };

  const timeline = [
    ...(state.decision ? [{ id: "decision", date: state.decision.date, label: `Decision: ${OPTION_META[state.decision.option].short}`, sub: `Recorded by ${state.decision.by}`, v: null as Verification | null }] : []),
    ...state.entries.map((x) => ({ id: x.id, date: x.date, label: `${x.kind === "transaction" ? "Transaction" : "Outcome"}: ${x.description}`, sub: x.verification === "INDEPENDENTLY VERIFIED" ? `Verified by ${x.verifier} · ref ${x.reference}` : "", v: x.verification })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <>
      <section className="ci-card p-4">
        <h2 className="font-semibold">Record decision</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
          <label className="text-xs ci-muted">Option
            <select className="ci-input mt-1" value={dOpt} onChange={(ev) => setDOpt(ev.target.value as OptionId)}>
              {OPTION_IDS.map((id) => <option key={id} value={id}>{OPTION_META[id].short}</option>)}
            </select>
          </label>
          <label className="text-xs ci-muted">Decided by<input className="ci-input mt-1" value={dBy} onChange={(ev) => setDBy(ev.target.value)} placeholder="e.g. Cooperative board" /></label>
          <label className="text-xs ci-muted">Date<input type="date" className="ci-input mt-1" value={dDate} onChange={(ev) => setDDate(ev.target.value)} /></label>
        </div>
        <button className="ci-btn mt-3 active:scale-[0.97]" disabled={!dBy.trim()} onClick={() => setState((s) => ({ ...s, decision: { option: dOpt, by: dBy.trim(), date: dDate } }))}>
          Save decision
        </button>
      </section>

      <section className="ci-card p-4">
        <h2 className="font-semibold">Add transaction or outcome</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
          <label className="text-xs ci-muted">Type
            <select className="ci-input mt-1" value={e.kind} onChange={(ev) => setE({ ...e, kind: ev.target.value as OutcomeEntry["kind"] })}>
              <option value="transaction">Transaction</option><option value="outcome">Outcome</option>
            </select>
          </label>
          <label className="text-xs ci-muted">Date<input type="date" className="ci-input mt-1" value={e.date} onChange={(ev) => setE({ ...e, date: ev.target.value })} /></label>
          <label className="text-xs ci-muted sm:col-span-2">Description<input className="ci-input mt-1" value={e.description} onChange={(ev) => setE({ ...e, description: ev.target.value })} placeholder="e.g. First 20 t briquettes sold to school" /></label>
          <label className="text-xs ci-muted">Verification
            <select className="ci-input mt-1" value={e.verification} onChange={(ev) => setE({ ...e, verification: ev.target.value as Verification })}>
              <option>SELF-REPORTED</option><option>INDEPENDENTLY VERIFIED</option>
            </select>
          </label>
          {e.verification === "INDEPENDENTLY VERIFIED" && (
            <>
              <label className="text-xs ci-muted">Verifier<input className="ci-input mt-1" value={e.verifier} onChange={(ev) => setE({ ...e, verifier: ev.target.value })} /></label>
              <label className="text-xs ci-muted sm:col-span-2">Reference<input className="ci-input mt-1" value={e.reference} onChange={(ev) => setE({ ...e, reference: ev.target.value })} placeholder="Receipt, audit or report number" /></label>
            </>
          )}
        </div>
        {err && <p role="alert" className="ci-err text-sm mt-2">{err}</p>}
        <button className="ci-btn mt-3 active:scale-[0.97]" onClick={addEntry}>Add entry</button>
      </section>

      <section className="ci-card p-4">
        <h2 className="font-semibold">Timeline</h2>
        {timeline.length === 0 ? <p className="text-sm ci-muted mt-2">No records yet.</p> : (
          <ol className="mt-3 space-y-3 border-l pl-4" style={{ borderColor: "rgb(var(--ci-line))" }}>
            {timeline.map((t) => (
              <li key={t.id}>
                <p className="text-xs ci-muted">{t.date}</p>
                <p className="text-sm font-medium">{t.label}</p>
                {t.v && <span className={`ci-tag ${t.v === "INDEPENDENTLY VERIFIED" ? "ci-tag-VERIFIED" : "ci-tag-REPORTED"}`}>{t.v}</span>}
                {t.sub && <p className="text-xs ci-muted mt-1">{t.sub}</p>}
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
