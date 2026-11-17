// Climate Opportunity Intelligence — decision brief generator.
// Calls a small open-weight model (see _shared/smallModel.ts) server-side and returns JSON.
import { callSmallModel, smallModelName, SmallModelError, type JsonSchema } from "../_shared/smallModel.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const MODEL = smallModelName();

const schema: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["opportunity", "recommended_option", "supporting_evidence", "financial_assumptions", "top_risks", "missing_evidence", "next_action", "hypothetical_notice"],
  properties: {
    opportunity: { type: "string" },
    recommended_option: {
      type: "object", additionalProperties: false, required: ["option_id", "reasoning"],
      properties: { option_id: { type: "string", enum: ["briquettes", "biochar", "bedding"] }, reasoning: { type: "string" } },
    },
    supporting_evidence: {
      type: "array",
      items: { type: "object", additionalProperties: false, required: ["evidence_id", "relevance"], properties: { evidence_id: { type: "string" }, relevance: { type: "string" } } },
    },
    financial_assumptions: { type: "array", items: { type: "string" } },
    top_risks: { type: "array", items: { type: "string" } },
    missing_evidence: { type: "array", items: { type: "string" } },
    next_action: { type: "string" },
    hypothetical_notice: { type: "string" },
  },
};

const SYSTEM = `You are a climate-finance analyst writing a concise decision brief for a smallholder cooperative.
Use ONLY the structured data provided. Do not invent buyers, prices, grants, partners or numbers. All figures are hypothetical sample data; say so in hypothetical_notice.
Cite evidence only by the provided evidence IDs (e.g. E5). Integrity indicators are "indicators requiring review", never fraud.
Do not claim carbon credits; biochar credits would need an approved methodology and independent verification.
Keep every string under 60 words; at most 5 items per list.`;

const json = (body: unknown, status = 200, extra: HeadersInit = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, ...extra, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!Deno.env.get("SMALL_MODEL_URL")) return json({ error: "AI is not configured: SMALL_MODEL_URL is missing." }, 500);

  const raw = await req.text();
  if (raw.length > 40_000) return json({ error: "Payload too large" }, 413);
  let payload: unknown;
  try { payload = JSON.parse(raw); } catch { return json({ error: "Invalid JSON" }, 400); }
  if (!payload || typeof payload !== "object" || !("scenario" in payload)) return json({ error: "Missing scenario" }, 400);

  try {
    const brief = await callSmallModel({
      system: SYSTEM, user: JSON.stringify(payload), schema, name: "decision_brief", maxTokens: 1500, signal: req.signal,
    });
    return json({ brief, model: MODEL });
  } catch (e) {
    if (req.signal.aborted) return new Response(null, { status: 499, headers: corsHeaders });
    const err = e as SmallModelError;
    const status = err.status ?? 502;
    return json({ error: err.message, status, retryable: status === 429 || status >= 500 }, status);
  }
});
