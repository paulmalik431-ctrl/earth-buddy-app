// Small open model client for ECO's optional AI assistance.
//
// ECO's verification decisions are made by database rules and a human reviewer; AI only
// writes advisory flags and summaries. This client calls a small open-weight model
// (default: Qwen2.5-7B-Instruct, Apache-2.0, ~7.6B parameters) through any
// OpenAI-compatible endpoint: llama.cpp `llama-server`, Ollama, vLLM, or a hosted provider.
//
// Configure with Supabase secrets:
//   SMALL_MODEL_URL   base URL ending in /v1, e.g. http://10.0.0.5:8080/v1
//   SMALL_MODEL_NAME  model id the server expects, e.g. qwen2.5-7b-instruct
//   SMALL_MODEL_KEY   optional bearer token for the server

export type JsonSchema = {
  type?: string | string[];
  enum?: unknown[];
  properties?: Record<string, JsonSchema>;
  required?: string[];
  items?: JsonSchema;
  additionalProperties?: boolean;
};

export const smallModelName = () => Deno.env.get("SMALL_MODEL_NAME") ?? "qwen2.5-7b-instruct";

/** Pull the first JSON object out of model text (tolerates ``` fences and chatter). */
export function extractJson(text: string): unknown {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try { return JSON.parse(t); } catch { /* fall through */ }
  const start = t.indexOf("{");
  if (start < 0) throw new Error("no JSON object in model output");
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < t.length; i++) {
    const c = t[i];
    if (inStr) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return JSON.parse(t.slice(start, i + 1));
  }
  throw new Error("unterminated JSON object in model output");
}

/** Check a value against the subset of JSON Schema ECO uses. Returns a list of problems. */
export function validate(v: unknown, s: JsonSchema, path = "$"): string[] {
  const errs: string[] = [];
  const types = s.type === undefined ? [] : Array.isArray(s.type) ? s.type : [s.type];
  const typeOf = (x: unknown) => x === null ? "null" : Array.isArray(x) ? "array" : typeof x;
  if (types.length && !types.includes(typeOf(v)) && !(types.includes("integer") && Number.isInteger(v))) {
    return [`${path}: expected ${types.join("|")}, got ${typeOf(v)}`];
  }
  if (s.enum && !s.enum.includes(v)) errs.push(`${path}: ${JSON.stringify(v)} not in ${JSON.stringify(s.enum)}`);
  if (typeOf(v) === "object" && s.properties) {
    const o = v as Record<string, unknown>;
    for (const k of s.required ?? []) if (!(k in o)) errs.push(`${path}.${k}: missing`);
    for (const [k, sub] of Object.entries(s.properties)) if (k in o) errs.push(...validate(o[k], sub, `${path}.${k}`));
  }
  if (Array.isArray(v) && s.items) v.forEach((x, i) => errs.push(...validate(x, s.items!, `${path}[${i}]`)));
  return errs;
}

export class SmallModelError extends Error {
  constructor(message: string, public status = 502) { super(message); }
}

/** Ask the small model for one JSON object matching `schema`. Retries once on malformed output. */
export async function callSmallModel(opts: {
  system: string; user: string; schema: JsonSchema; name: string; maxTokens?: number; signal?: AbortSignal;
}): Promise<Record<string, unknown>> {
  const base = Deno.env.get("SMALL_MODEL_URL");
  if (!base) throw new SmallModelError("AI is not configured (SMALL_MODEL_URL missing).", 500);
  const key = Deno.env.get("SMALL_MODEL_KEY");
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (key) headers.Authorization = `Bearer ${key}`;

  const messages = [
    { role: "system", content: `${opts.system}\nReply with ONE JSON object only, matching this JSON Schema:\n${JSON.stringify(opts.schema)}` },
    { role: "user", content: opts.user },
  ];

  let lastProblem = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(`${base.replace(/\/$/, "")}/chat/completions`, {
      method: "POST", headers, signal: opts.signal,
      body: JSON.stringify({
        model: smallModelName(), temperature: 0, max_tokens: opts.maxTokens ?? 1200, stream: false,
        // Grammar-constrained decoding where the server supports it (llama-server, Ollama, vLLM).
        response_format: { type: "json_schema", json_schema: { name: opts.name, strict: true, schema: opts.schema } },
        messages: attempt === 0 ? messages
          : [...messages, { role: "user", content: `Your last reply was not valid (${lastProblem}). Return only the corrected JSON object.` }],
      }),
    }).catch(() => null);
    if (!res) throw new SmallModelError("Could not reach the AI service.");
    if (!res.ok) {
      const t = await res.text().catch(() => "");
      console.error("small model", res.status, t.slice(0, 400));
      throw new SmallModelError(res.status === 429 ? "AI is busy, retry shortly." : "AI request failed.", res.status);
    }
    const body = await res.json();
    const text: string = body?.choices?.[0]?.message?.content ?? "";
    try {
      const out = extractJson(text);
      const problems = validate(out, opts.schema);
      if (problems.length === 0) return out as Record<string, unknown>;
      lastProblem = problems.slice(0, 3).join("; ");
    } catch (e) {
      lastProblem = (e as Error).message;
    }
  }
  throw new SmallModelError("The AI returned an unreadable result.");
}
