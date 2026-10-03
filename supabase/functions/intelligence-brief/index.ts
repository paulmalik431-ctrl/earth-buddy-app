// Climate Opportunity Intelligence — decision brief generator.
// Calls Lovable AI (server-side only) with structured scenario data and returns JSON.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Expose-Headers": "X-Lovable-AIG-Run-ID",
};

const MODEL = "openai/gpt-6-astra";
const GATEWAY = "https://ai.gateway.lovable.dev/v1/responses";

const schema = {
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

  const apiKey = Deno.env.get("LOVABLE_API_KEY");
  if (!apiKey) return json({ error: "AI is not configured: LOVABLE_API_KEY is missing." }, 500);

  const raw = await req.text();
  if (raw.length > 40_000) return json({ error: "Payload too large" }, 413);
  let payload: unknown;
  try { payload = JSON.parse(raw); } catch { return json({ error: "Invalid JSON" }, 400); }
  if (!payload || typeof payload !== "object" || !("scenario" in payload)) return json({ error: "Missing scenario" }, 400);

  let upstream: Response;
  try {
    upstream = await fetch(GATEWAY, {
      method: "POST",
      signal: req.signal,
      headers: { "Content-Type": "application/json", "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "fetch" },
      body: JSON.stringify({
        model: MODEL,
        stream: true,
        store: false,
        reasoning: { effort: "low" },
        input: [
          { role: "system", content: SYSTEM },
          { role: "user", content: JSON.stringify(payload) },
        ],
        text: { format: { type: "json_schema", name: "decision_brief", strict: true, schema } },
      }),
    });
  } catch (e) {
    if (req.signal.aborted) return new Response(null, { status: 499, headers: corsHeaders });
    console.error("gateway fetch failed", e);
    return json({ error: "Could not reach the AI service." }, 502);
  }

  const runId = upstream.headers.get("X-Lovable-AIG-Run-ID");
  const extra: HeadersInit = runId ? { "X-Lovable-AIG-Run-ID": runId } : {};

  if (!upstream.ok || !upstream.body) {
    const t = await upstream.text().catch(() => "");
    console.error("gateway error", upstream.status, t.slice(0, 500));
    let message = "AI request failed.";
    try { message = JSON.parse(t)?.error?.message ?? JSON.parse(t)?.message ?? message; } catch { /* ignore */ }
    if (upstream.status === 402) message = "AI credits exhausted. Add credits in Settings → Plans & credits.";
    if (upstream.status === 429) message = "AI is rate limited. Please wait a moment and retry.";
    return json({ error: message, status: upstream.status, retryable: upstream.status === 429 || upstream.status >= 500 }, upstream.status, extra);
  }

  // Consume SSE server-side, accumulate output text.
  const reader = upstream.body.getReader();
  const dec = new TextDecoder();
  let buf = "", text = "", failure: string | null = null;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let idx;
    while ((idx = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      try {
        const ev = JSON.parse(data);
        if (ev.type === "response.output_text.delta") text += ev.delta ?? "";
        else if (ev.type === "response.refusal.delta") failure = "The AI declined to produce a brief.";
        else if (ev.type === "response.failed" || ev.type === "error") failure = ev.response?.error?.message ?? ev.message ?? "AI response failed.";
      } catch { /* partial */ }
    }
  }

  if (failure) return json({ error: failure, retryable: false }, 502, extra);
  try {
    const brief = JSON.parse(text);
    return json({ brief, model: MODEL }, 200, extra);
  } catch {
    console.error("unparseable output", text.slice(0, 300));
    return json({ error: "The AI returned an unreadable brief.", retryable: true }, 502, extra);
  }
});
