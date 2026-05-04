import { corsHeaders } from "../_shared/cors.ts";
import { isCronAuthorized, unauthorizedResponse } from "../_shared/cronAuth.ts";

// deno-lint-ignore-file no-explicit-any
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// Conversion factors (kg CO2)
const CO2_PER_1000_STEPS = 0.12;            // walking vs car travel
const CO2_PER_TRANSPORT_JOURNEY = 0.8;      // 5km+ public transport
const CO2_PER_TREE_PER_MONTH = 1.75;        // 21 kg/year ÷ 12
const CO2_PER_KG_RECYCLING = 1.8;           // recycled plastic
const TONNE_KG = 1000;

interface DailyAction {
  user_id: string;
  date: string;
  action_type: string;
  value: number;
  verified: boolean;
}

interface PlantingRecord {
  user_id: string;
  status: string;
  planted_at: string;
  followup_submitted_at: string | null;
}

const supaFetch = (path: string, init?: RequestInit) =>
  fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      apikey: SERVICE_ROLE,
      Authorization: `Bearer ${SERVICE_ROLE}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
  });

function generateCertificateNumber(periodEnd: string, sequence: number): string {
  const yyyymm = periodEnd.replace(/-/g, "").substring(0, 6);
  return `ECO-CC-${yyyymm}-${String(sequence).padStart(4, "0")}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (!isCronAuthorized(req)) return unauthorizedResponse(corsHeaders);

  try {
    const periodEnd = new Date();
    const periodStart = new Date();
    periodStart.setDate(periodStart.getDate() - 30);
    const periodStartStr = periodStart.toISOString().split("T")[0];
    const periodEndStr = periodEnd.toISOString().split("T")[0];

    // 1. Pull verified daily green actions in window
    const actionsRes = await supaFetch(
      `daily_green_actions?select=user_id,date,action_type,value,verified&verified=eq.true&date=gte.${periodStartStr}&date=lte.${periodEndStr}&limit=10000`
    );
    const actions: DailyAction[] = await actionsRes.json();

    // 2. Pull verified tree plantings (followup submitted = verified)
    const plantingsRes = await supaFetch(
      `planting_records?select=user_id,status,planted_at,followup_submitted_at&status=eq.verified&limit=10000`
    );
    const plantings: PlantingRecord[] = await plantingsRes.json();

    // 3. Aggregate per user
    const userTotals = new Map<string, {
      steps_kg: number;
      transport_kg: number;
      trees_kg: number;
      recycling_kg: number;
      actions_count: number;
    }>();

    const ensure = (uid: string) => {
      if (!userTotals.has(uid)) {
        userTotals.set(uid, {
          steps_kg: 0, transport_kg: 0, trees_kg: 0, recycling_kg: 0, actions_count: 0,
        });
      }
      return userTotals.get(uid)!;
    };

    for (const a of Array.isArray(actions) ? actions : []) {
      const u = ensure(a.user_id);
      u.actions_count += 1;
      switch (a.action_type) {
        case "steps":
          u.steps_kg += (Number(a.value) / 1000) * CO2_PER_1000_STEPS;
          break;
        case "transport":
        case "public_transport":
          u.transport_kg += CO2_PER_TRANSPORT_JOURNEY;
          break;
        case "recycling":
          u.recycling_kg += Number(a.value) * CO2_PER_KG_RECYCLING;
          break;
      }
    }

    for (const p of Array.isArray(plantings) ? plantings : []) {
      const u = ensure(p.user_id);
      u.trees_kg += CO2_PER_TREE_PER_MONTH;
      u.actions_count += 1;
    }

    // 4. Upsert per-user contributions for this window
    let totalKg = 0;
    let usersProcessed = 0;
    let actionsProcessed = 0;
    const contributionRows: any[] = [];

    for (const [user_id, t] of userTotals.entries()) {
      const kg = t.steps_kg + t.transport_kg + t.trees_kg + t.recycling_kg;
      if (kg <= 0) continue;
      totalKg += kg;
      usersProcessed += 1;
      actionsProcessed += t.actions_count;
      contributionRows.push({
        user_id,
        period_start: periodStartStr,
        period_end: periodEndStr,
        kg_co2: Number(kg.toFixed(4)),
        steps_kg: Number(t.steps_kg.toFixed(4)),
        transport_kg: Number(t.transport_kg.toFixed(4)),
        trees_kg: Number(t.trees_kg.toFixed(4)),
        recycling_kg: Number(t.recycling_kg.toFixed(4)),
        actions_count: t.actions_count,
      });
    }

    if (contributionRows.length > 0) {
      await supaFetch("user_carbon_contributions?on_conflict=user_id,period_start,period_end", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify(contributionRows),
      });
    }

    // 5. Sum unbatched contributions (across history) and create batches per 1000 kg
    const pendingRes = await supaFetch(
      `user_carbon_contributions?select=id,user_id,kg_co2,actions_count,period_start,period_end&batch_id=is.null&order=created_at.asc&limit=10000`
    );
    const pending: any[] = await pendingRes.json();

    let runningKg = 0;
    let runningActions = 0;
    const userSet = new Set<string>();
    const batchBuckets: any[][] = [[]];

    for (const c of Array.isArray(pending) ? pending : []) {
      const ckg = Number(c.kg_co2);
      runningKg += ckg;
      runningActions += Number(c.actions_count || 0);
      userSet.add(c.user_id);
      batchBuckets[batchBuckets.length - 1].push(c);
      if (runningKg >= TONNE_KG) {
        batchBuckets.push([]);
      }
    }

    // Determine starting sequence for certificate numbering
    const seqRes = await supaFetch(`carbon_credit_batches?select=certificate_number&order=created_at.desc&limit=1`);
    const seqRows = await seqRes.json();
    let nextSeq = 1;
    if (Array.isArray(seqRows) && seqRows.length > 0) {
      const m = String(seqRows[0].certificate_number).match(/(\d+)$/);
      if (m) nextSeq = parseInt(m[1], 10) + 1;
    }

    let batchesCreated = 0;
    for (const bucket of batchBuckets) {
      if (bucket.length === 0) continue;
      const sumKg = bucket.reduce((s, b) => s + Number(b.kg_co2), 0);
      if (sumKg < TONNE_KG) continue; // only finalize full tonnes

      const users = new Set(bucket.map((b) => b.user_id));
      const actCount = bucket.reduce((s, b) => s + Number(b.actions_count || 0), 0);
      const cert = generateCertificateNumber(periodEndStr, nextSeq++);

      const batchInsert = await supaFetch("carbon_credit_batches", {
        method: "POST",
        body: JSON.stringify({
          certificate_number: cert,
          total_kg_co2: Number(sumKg.toFixed(4)),
          user_count: users.size,
          actions_count: actCount,
          status: "issued",
          period_start: periodStartStr,
          period_end: periodEndStr,
          issued_at: new Date().toISOString(),
        }),
      });
      const batchRows = await batchInsert.json();
      const batchId = Array.isArray(batchRows) ? batchRows[0]?.id : batchRows?.id;
      if (!batchId) continue;
      batchesCreated += 1;

      // Link contributions to this batch
      const ids = bucket.map((b) => b.id);
      await supaFetch(
        `user_carbon_contributions?id=in.(${ids.join(",")})`,
        { method: "PATCH", body: JSON.stringify({ batch_id: batchId }) }
      );
    }

    // 6. Log run
    await supaFetch("carbon_engine_runs", {
      method: "POST",
      body: JSON.stringify({
        period_start: periodStartStr,
        period_end: periodEndStr,
        total_kg_processed: Number(totalKg.toFixed(4)),
        batches_created: batchesCreated,
        users_processed: usersProcessed,
        actions_processed: actionsProcessed,
        status: "success",
      }),
    });

    return new Response(
      JSON.stringify({
        success: true,
        period: { start: periodStartStr, end: periodEndStr },
        total_kg_processed: Number(totalKg.toFixed(4)),
        users_processed: usersProcessed,
        actions_processed: actionsProcessed,
        batches_created: batchesCreated,
        unbatched_pending_kg: Number(runningKg.toFixed(4)),
        contributing_users_in_pending: userSet.size,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    // Log failed run (best-effort)
    try {
      await supaFetch("carbon_engine_runs", {
        method: "POST",
        body: JSON.stringify({
          period_start: new Date().toISOString().split("T")[0],
          period_end: new Date().toISOString().split("T")[0],
          status: "error",
          error_message: (e as Error).message,
        }),
      });
    } catch (_) { /* ignore */ }

    console.error('[CarbonCredits] Fatal error:', e);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
