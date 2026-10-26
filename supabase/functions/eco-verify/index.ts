// ECO Verify — checks one tree planting with Meta's models.
//   SAM 3.1 finds and counts saplings in the planting photo and the 30-day follow-up photo.
//   Muse Spark 1.3 looks at both photos and answers fixed questions (same site? alive? edited?).
//   Pure rules (verify-rules.ts) turn those observations into a recommendation.
// Runs as the calling reviewer (their JWT, so RLS applies). It only appends a verify_results row:
// it never changes the planting's status or anyone's balance — a human reviewer decides.
import { createClient } from "npm:@supabase/supabase-js@2";
import { chatJSON, MetaError, MODELS, samSegment } from "../_shared/meta.ts";
import { countObjects, parseSamOutput, type SamFrame } from "../_shared/sam-parse.ts";
import { daysBetween, decide, type SparkObservation } from "../_shared/verify-rules.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const SAM_PROMPT = "sapling";

const TRI = { type: "string", enum: ["yes", "no", "unclear"] };
const TRI_OR_NULL = { anyOf: [TRI, { type: "null" }] };
const sparkSchema = {
  type: "object",
  additionalProperties: false,
  required: ["sapling_in_planting_photo", "sapling_in_followup_photo", "same_site", "tree_alive_at_followup", "possibly_ai_generated_or_edited", "confidence", "notes"],
  properties: {
    sapling_in_planting_photo: TRI,
    sapling_in_followup_photo: TRI_OR_NULL,
    same_site: TRI_OR_NULL,
    tree_alive_at_followup: TRI_OR_NULL,
    possibly_ai_generated_or_edited: { type: "boolean" },
    confidence: { type: "number" },
    notes: { type: "string" },
  },
};

const SYSTEM = `You inspect evidence for a tree-planting reward. You are given a planting photo and, if it exists, a follow-up photo taken about 30 days later at the same GPS point.
Answer ONLY from what is visible. Use "unclear" whenever you are not sure — never guess.
- sapling_in_planting_photo: is a young tree or sapling clearly visible?
- sapling_in_followup_photo, same_site, tree_alive_at_followup: null if there is no follow-up photo. same_site compares surroundings (ground, fences, buildings, other plants), not just the tree.
- possibly_ai_generated_or_edited: true only for clear signs (impossible lighting, warped objects, pasted elements).
- confidence: your overall confidence 0..1 in these answers.
- notes: at most 60 words, plain language, describing what you saw. No accusations.`;

const box = (f: SamFrame[]) => (f.find((x) => x.frame === 0) ?? f[0])?.boxes ?? [];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const auth = req.headers.get("Authorization") ?? "";
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: u } = await sb.auth.getUser();
  if (!u?.user) return json({ error: "Sign in required" }, 401);
  const { data: canReview } = await sb.rpc("ops_can_review", { _uid: u.user.id });
  if (canReview !== true) return json({ error: "Reviewer or administrator role required" }, 403);

  let body: { planting_id?: string };
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const pid = body.planting_id;
  if (!pid || !/^[0-9a-f-]{36}$/i.test(pid)) return json({ error: "planting_id required" }, 400);

  const { data: list, error: lErr } = await sb.rpc("ops_list_tree_plantings", { p_limit: 2000 });
  if (lErr) return json({ error: "Could not load plantings: " + lErr.message }, 500);
  const t = (list ?? []).find((r: any) => r.id === pid);
  if (!t) return json({ error: "Planting not found" }, 404);

  // Photos are usually long-lived signed URLs; older rows may hold a bare storage path.
  const resolve = async (p: string | null): Promise<string | null> => {
    if (!p) return null;
    if (/^https?:/.test(p)) return p;
    const { data, error } = await sb.storage.from("tree-plantings").createSignedUrl(p, 600);
    if (error) throw new MetaError("Could not open the photo: " + error.message, 500);
    return data.signedUrl;
  };

  try {
    t.photo_url = await resolve(t.photo_url);
    t.followup_photo_url = await resolve(t.followup_photo_url);
    if (!t.photo_url) return json({ error: "This planting has no photo" }, 422);
    const hasFollowup = Boolean(t.followup_photo_url);
    const [samA, samB] = await Promise.all([
      samSegment(t.photo_url, SAM_PROMPT),
      hasFollowup ? samSegment(t.followup_photo_url, SAM_PROMPT) : Promise.resolve(null),
    ]);
    const framesA = parseSamOutput(samA.text);
    const framesB = samB ? parseSamOutput(samB.text) : null;
    const days = daysBetween(t.planted_at, t.followup_submitted_at);

    const userContent: Array<Record<string, unknown>> = [
      { type: "text", text: `Planting photo (taken ${String(t.planted_at).slice(0, 10)}):` },
      { type: "image_url", image_url: { url: t.photo_url } },
    ];
    if (hasFollowup) {
      userContent.push(
        { type: "text", text: `Follow-up photo (taken ${String(t.followup_submitted_at).slice(0, 10)}, ${days} days later, same GPS point):` },
        { type: "image_url", image_url: { url: t.followup_photo_url } },
      );
    } else {
      userContent.push({ type: "text", text: "There is no follow-up photo yet." });
    }
    const spark = await chatJSON<SparkObservation>({ system: SYSTEM, user: userContent, schemaName: "eco_verify_observation", schema: sparkSchema });
    spark.data.confidence = Math.max(0, Math.min(1, Number(spark.data.confidence) || 0));

    const outcome = decide({
      samCountPlanting: countObjects(framesA),
      samCountFollowup: framesB ? countObjects(framesB) : null,
      daysBetweenPhotos: days,
      spark: spark.data,
    });

    const row = {
      planting_id: pid,
      run_by: u.user.id,
      recommendation: outcome.recommendation,
      reasons: outcome.reasons,
      sam_prompt: SAM_PROMPT,
      sam_planting: { count: countObjects(framesA), boxes: box(framesA), latency_ms: samA.latencyMs },
      sam_followup: framesB ? { count: countObjects(framesB), boxes: box(framesB), latency_ms: samB!.latencyMs } : null,
      spark: { ...spark.data, latency_ms: spark.latencyMs },
      models: { segmentation: MODELS.sam, reasoning: spark.model },
    };
    const { data: saved, error: sErr } = await sb.from("verify_results").insert(row).select().maybeSingle();
    if (sErr) return json({ error: "Could not save the result: " + sErr.message }, 500);
    return json({ result: saved ?? row });
  } catch (e) {
    const err = e as MetaError;
    console.error("eco-verify", err?.message);
    return json({ error: err?.message ?? "Verification failed" }, err instanceof MetaError ? err.status : 500);
  }
});
