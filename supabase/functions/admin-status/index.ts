import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("admin-status: Missing SUPABASE_URL or SUPABASE_ANON_KEY");
      return jsonResponse({ error: "Server misconfigured" }, 500);
    }

    const authHeader = req.headers.get("Authorization") ?? "";

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: authHeader,
        },
      },
    });

    const { data: userResult, error: userError } = await supabase.auth.getUser();

    if (userError) {
      console.warn("admin-status: auth.getUser error", userError.message);
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const user = userResult.user;
    if (!user) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const { data: isAdmin, error: roleError } = await supabase.rpc("has_role", {
      _user_id: user.id,
      _role: "admin",
    });

    if (roleError) {
      console.error("admin-status: has_role rpc error", roleError.message);
      return jsonResponse({ error: "Unable to verify role" }, 500);
    }

    return jsonResponse({ isAdmin: isAdmin === true });
  } catch (err) {
    console.error("admin-status: unhandled error", err);
    return jsonResponse({ error: "Server error" }, 500);
  }
});
