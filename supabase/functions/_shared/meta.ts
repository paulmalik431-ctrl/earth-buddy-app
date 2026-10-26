// Meta Model API client for edge functions (Deno).
// One place for the base URL, the key and the model list. Standard-mode models only:
// "-contributor" models are refused so user photos and text are never used for training.
import { collectSseText } from "./sam-parse.ts";

export const META_BASE = "https://api.meta.ai/v1";
export const MODELS = {
  spark: "muse-spark-1.3",
  sam: "sam-3.1",
  voice: "muse-voice-transcribe-1.0",
  image: "muse-image-1.0",
  wonder: "muse-wonder-1.0",
} as const;

export class MetaError extends Error {
  constructor(message: string, public status = 502) { super(message); }
}

function apiKey(): string {
  const k = Deno.env.get("MODEL_API_KEY");
  if (!k) throw new MetaError("Meta Model API is not configured (MODEL_API_KEY missing).", 503);
  return k;
}

function guard(model: string) {
  if (model.includes("-contributor")) throw new MetaError(`Refusing contributor model ${model}`, 500);
}

async function failure(res: Response, what: string): Promise<MetaError> {
  const body = await res.text().catch(() => "");
  let msg = body.slice(0, 300);
  try { const j = JSON.parse(body); msg = j?.error?.message ?? j?.message ?? msg; } catch { /* keep raw */ }
  const hint = res.status === 401 ? " (check MODEL_API_KEY)" : res.status === 402 ? " (billing: add a payment method or credits)" : res.status === 429 ? " (rate limited, retry shortly)" : "";
  return new MetaError(`${what} failed (${res.status})${hint}: ${msg}`, res.status);
}

type Content = string | Array<Record<string, unknown>>;

/** Chat Completions with schema-constrained JSON output. */
export async function chatJSON<T>(opts: {
  system: string;
  user: Content;
  schemaName: string;
  schema: Record<string, unknown>;
  model?: string;
}): Promise<{ data: T; model: string; latencyMs: number }> {
  const model = opts.model ?? MODELS.spark;
  guard(model);
  const t0 = Date.now();
  const res = await fetch(`${META_BASE}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [{ role: "system", content: opts.system }, { role: "user", content: opts.user }],
      response_format: { type: "json_schema", json_schema: { name: opts.schemaName, schema: opts.schema, strict: false } },
    }),
  }).catch(() => null);
  if (!res) throw new MetaError("Could not reach Meta Model API.");
  if (!res.ok) throw await failure(res, `${model} request`);
  const j = await res.json();
  const text: string = j?.choices?.[0]?.message?.content ?? "";
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try {
    return { data: JSON.parse(cleaned) as T, model, latencyMs: Date.now() - t0 };
  } catch {
    throw new MetaError(`${model} returned unreadable JSON.`);
  }
}

/** SAM 3.1 concept segmentation on one image. Returns the raw text lines (parse with sam-parse.ts). */
export async function samSegment(imageUrl: string, prompt: string): Promise<{ text: string; latencyMs: number }> {
  guard(MODELS.sam);
  const t0 = Date.now();
  const res = await fetch(`${META_BASE}/responses`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey()}`, "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify({
      model: MODELS.sam,
      input: [{ type: "message", role: "user", content: [
        { type: "input_text", text: prompt },
        { type: "input_image", image_url: imageUrl },
      ] }],
      stream: true,
      metadata: { include_confidence: "true", mask_encoding: "one_bit" },
    }),
  }).catch(() => null);
  if (!res) throw new MetaError("Could not reach Meta Model API.");
  if (!res.ok) throw await failure(res, "SAM 3.1 request");
  const raw = await res.text();
  let text: string;
  if ((res.headers.get("content-type") ?? "").includes("text/event-stream") || raw.startsWith("data:") || raw.startsWith("event:")) {
    text = collectSseText(raw);
  } else {
    const j = JSON.parse(raw);
    text = j.output_text ?? (j.output ?? []).flatMap((o: any) => o.content ?? []).filter((c: any) => c.type === "output_text").map((c: any) => c.text).join("");
  }
  return { text, latencyMs: Date.now() - t0 };
}
