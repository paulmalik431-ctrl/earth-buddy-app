/**
 * Cron / admin function authentication helper.
 *
 * Accepts either:
 *  - `x-cron-secret` header matching the CRON_SECRET env var, OR
 *  - `Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>` (used by pg_cron jobs
 *    that already pass the service role key as the bearer token).
 *
 * If CRON_SECRET is unset, only the service-role key is accepted.
 */
export function isCronAuthorized(req: Request): boolean {
  const cronSecret = Deno.env.get("CRON_SECRET");
  const provided = req.headers.get("x-cron-secret");
  if (cronSecret && provided && provided === cronSecret) return true;

  const auth = req.headers.get("Authorization") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (serviceKey && auth === `Bearer ${serviceKey}`) return true;

  return false;
}

export function unauthorizedResponse(corsHeaders: Record<string, string>) {
  return new Response(
    JSON.stringify({ error: "Unauthorized" }),
    { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}
