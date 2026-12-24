import { corsHeaders } from "../_shared/cors.ts";
import { isCronAuthorized, unauthorizedResponse } from "../_shared/cronAuth.ts";
import { oneSignalAuth } from "../_shared/onesignal.ts";

// deno-lint-ignore-file no-explicit-any
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ONESIGNAL_APP_ID = Deno.env.get("ONESIGNAL_APP_ID");
const ONESIGNAL_REST_API_KEY = Deno.env.get("ONESIGNAL_REST_API_KEY");

interface PendingPlanting {
  id: string;
  user_id: string;
  followup_due_at: string;
}

const sendOneSignalPush = async (userIds: string[], title: string, message: string, data: Record<string, unknown>) => {
  if (!ONESIGNAL_APP_ID || !ONESIGNAL_REST_API_KEY || userIds.length === 0) return;
  await fetch("https://onesignal.com/api/v1/notifications", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: oneSignalAuth(ONESIGNAL_REST_API_KEY),
    },
    body: JSON.stringify({
      app_id: ONESIGNAL_APP_ID,
      include_external_user_ids: userIds,
      headings: { en: title },
      contents: { en: message },
      data,
    }),
  });
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (!isCronAuthorized(req)) return unauthorizedResponse(corsHeaders);

  try {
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

    // Find pending plantings whose follow-up window has opened in the last 24h
    // and that haven't been notified yet (no notification_events with this planting_id).
    const dueRes = await supaFetch(
      `planting_records?select=id,user_id,followup_due_at&status=eq.pending&followup_due_at=lte.${encodeURIComponent(new Date().toISOString())}&followup_submitted_at=is.null&order=followup_due_at.asc&limit=500`
    );
    const due: PendingPlanting[] = await dueRes.json();
    if (!Array.isArray(due) || due.length === 0) {
      return new Response(JSON.stringify({ checked: 0, sent: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let sent = 0;
    for (const p of due) {
      // Skip if already notified
      const evRes = await supaFetch(
        `notification_events?select=id&user_id=eq.${p.user_id}&event_type=eq.tree_followup_due&meta->>planting_id=eq.${p.id}&limit=1`
      );
      const ev = await evRes.json();
      if (Array.isArray(ev) && ev.length > 0) continue;

      await sendOneSignalPush(
        [p.user_id],
        "🌱 Time to check on your tree",
        "30 days have passed! Take a follow-up photo at the same spot to unlock 400 ECOIN.",
        { type: "tree_followup", planting_id: p.id }
      );

      await supaFetch("notification_events", {
        method: "POST",
        body: JSON.stringify({
          user_id: p.user_id,
          event_type: "tree_followup_due",
          channel: "push",
          meta: { planting_id: p.id, followup_due_at: p.followup_due_at },
        }),
      });
      sent++;
    }

    return new Response(JSON.stringify({ checked: due.length, sent }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error('[TreeFollowup] Fatal error:', e);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
