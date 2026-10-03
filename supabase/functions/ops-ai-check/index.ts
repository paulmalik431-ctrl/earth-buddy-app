// ECO Admin — "Run AI check" on one ops_records row.
// Runs as the calling reviewer (their JWT, so RLS applies). AI output is stored only as
// ops_flags / ops_opportunities rows. This function never changes a record's status.
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const MODEL = "openai/gpt-6-astra";
const GATEWAY = "https://ai.gateway.lovable.dev/v1/responses";

const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE = /(\+?\d[\d\s().-]{7,}\d)/g;
export const scrub = (v: unknown): unknown => {
  if (typeof v === "string") return v.replace(EMAIL, "[email removed]").replace(PHONE, (m) => (m.replace(/\D/g, "").length >= 9 ? "[phone removed]" : m));
  if (Array.isArray(v)) return v.map(scrub);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, scrub(x)]));
  return v;
};

const FIELDS = ["id", "record_type", "title", "responsible_person", "organisation", "description", "event_date", "location_text", "county", "lat", "lng", "purpose", "process", "costs", "revenue", "quantity", "quantity_unit", "next_action", "source", "status", "created_at"];
const pick = (r: Record<string, unknown>) => Object.fromEntries(FIELDS.map((f) => [f, r[f] ?? null]));

const schema = {
  type: "object", additionalProperties: false,
  required: ["summary", "suggested_next_action", "flags", "opportunity"],
  properties: {
    summary: { type: "string" },
    suggested_next_action: { type: "string" },
    flags: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        required: ["kind", "severity", "explanation", "source_record_ids", "confidence"],
        properties: {
          kind: { type: "string", enum: ["duplicate", "inconsistency", "missing_evidence", "contradiction", "other"] },
          severity: { type: "string", enum: ["low", "medium", "high", "critical"] },
          explanation: { type: "string" },
          source_record_ids: { type: "array", items: { type: "string" } },
          confidence: { type: "number" },
        },
      },
    },
    opportunity: {
      type: "object", additionalProperties: false,
      required: ["present", "title", "description", "demand_source_reference", "estimated_value_kes", "confidence"],
      properties: {
        present: { type: "boolean" },
        title: { type: "string" },
        description: { type: "string" },
        demand_source_reference: { type: ["string", "null"] },
        estimated_value_kes: { type: ["number", "null"] },
        confidence: { type: "number" },
      },
    },
  },
};

const SYSTEM = `You review one climate-activity record for an NGO operations team.
Use ONLY the data given. Never invent people, buyers, prices, URLs or numbers.
Check: possible duplicates among "other_records" (cite their ids), date/count/location inconsistencies, missing evidence (evidence_files lists what exists), contradictions.
Flags are "indicators requiring human review", never accusations. Use "critical" only for clear contradictions that make the record unreliable.
Opportunity: only if the record itself suggests possible income. demand_source_reference must be copied verbatim from the record text if a real buyer/source reference is present, otherwise null. estimated_value_kes null unless derivable from given figures.
Confidence is 0..1. Keep each string under 60 words; at most 6 flags.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const apiKey = Deno.env.get("LOVABLE_API_KEY");
  if (!apiKey) return json({ error: "AI is not configured (LOVABLE_API_KEY missing)." }, 500);

  const auth = req.headers.get("Authorization") ?? "";
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: u } = await sb.auth.getUser();
  if (!u?.user) return json({ error: "Sign in required" }, 401);
  const { data: canReview } = await sb.rpc("ops_can_review", { _uid: u.user.id });
  if (canReview !== true) return json({ error: "Reviewer or administrator role required" }, 403);

  let body: { record_id?: string };
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const rid = body.record_id;
  if (!rid || !/^[0-9a-f-]{36}$/i.test(rid)) return json({ error: "record_id required" }, 400);

  const { data: rec, error: rErr } = await sb.from("ops_records").select("*").eq("id", rid).maybeSingle();
  if (rErr || !rec) return json({ error: "Record not found" }, 404);
  const { data: ev } = await sb.from("ops_evidence").select("file_name,mime,size_bytes,created_at").eq("record_id", rid);
  let q = sb.from("ops_records").select(FIELDS.join(",")).neq("id", rid).eq("is_test", rec.is_test).eq("record_type", rec.record_type).order("created_at", { ascending: false }).limit(40);
  if (rec.county) q = q.eq("county", rec.county);
  const { data: others } = await q;

  const payload = scrub({ record: pick(rec), evidence_files: ev ?? [], other_records: (others ?? []).map((o: Record<string, unknown>) => pick(o)), today: new Date().toISOString().slice(0, 10) });

  const up = await fetch(GATEWAY, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "fetch" },
    body: JSON.stringify({
      model: MODEL, stream: false, store: false, reasoning: { effort: "low" },
      input: [{ role: "system", content: SYSTEM }, { role: "user", content: JSON.stringify(payload) }],
      text: { format: { type: "json_schema", name: "ops_ai_check", strict: true, schema } },
    }),
  }).catch(() => null);
  if (!up) return json({ error: "Could not reach the AI service." }, 502);
  if (!up.ok) {
    const t = await up.text().catch(() => "");
    console.error("gateway", up.status, t.slice(0, 400));
    const msg = up.status === 402 ? "AI credits exhausted." : up.status === 429 ? "AI is rate limited, retry shortly." : "AI request failed.";
    return json({ error: msg }, up.status);
  }
  const resp = await up.json();
  const text: string = resp.output_text ?? (resp.output ?? []).flatMap((o: any) => o.content ?? []).filter((c: any) => c.type === "output_text").map((c: any) => c.text).join("");
  let out: any;
  try { out = JSON.parse(text); } catch { return json({ error: "The AI returned an unreadable result." }, 502); }

  const otherIds = new Set((others ?? []).map((o: any) => o.id));
  const clamp = (n: unknown) => Math.max(0, Math.min(1, Number(n) || 0));
  const rows = [
    { record_id: rid, kind: "other", severity: "low", origin: "ai", confidence: 1,
      explanation: `AI summary (${MODEL}, ${new Date().toISOString()}): ${out.summary}\nSuggested next action: ${out.suggested_next_action}`.slice(0, 3900), source_record_ids: [] },
    ...(out.flags ?? []).slice(0, 6).map((f: any) => ({
      record_id: rid, kind: f.kind, severity: f.severity, origin: "ai", confidence: clamp(f.confidence),
      explanation: String(f.explanation).slice(0, 3900),
      source_record_ids: (f.source_record_ids ?? []).filter((x: string) => otherIds.has(x)),
    })),
  ];
  const { error: fErr } = await sb.from("ops_flags").insert(rows);
  if (fErr) return json({ error: "Could not save AI flags: " + fErr.message }, 500);

  let opportunity = null;
  if (out.opportunity?.present) {
    const recText = JSON.stringify(rec);
    const ref = out.opportunity.demand_source_reference;
    const traceable = typeof ref === "string" && ref.trim().length > 3 && recText.includes(ref.trim());
    const { data: opp } = await sb.from("ops_opportunities").insert({
      record_ids: [rid], title: String(out.opportunity.title).slice(0, 200), description: String(out.opportunity.description).slice(0, 3900),
      demand_source_reference: traceable ? ref.trim() : null, estimated_value: out.opportunity.estimated_value_kes,
      origin: "ai", confidence: clamp(out.opportunity.confidence), status: traceable ? "traceable" : "unverified_lead", is_test: rec.is_test,
    }).select().maybeSingle();
    opportunity = opp;
  }
  if (rec.assurance_level === "self_reported" && rows.length > 1) {
    await sb.from("ops_records").update({ assurance_level: "ai_flagged" }).eq("id", rid);
  }
  return json({ summary: out.summary, suggested_next_action: out.suggested_next_action, flags_saved: rows.length, opportunity, model: MODEL });
});
