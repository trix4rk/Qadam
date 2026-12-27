// Supabase Edge Function: cron-cleanup
// Scheduled cleanup job: purges soft-deleted qadam_records older than 30 days.
// Deploy: supabase functions deploy cron-cleanup
// Schedule in Supabase Dashboard -> Edge Functions / pg_cron (daily at 03:00 UTC).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async () => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const admin = createClient(supabaseUrl, serviceRoleKey);

    const cutoff = new Date(Date.now() - 30 * 86400 * 1000).toISOString();
    const { data, error } = await admin
      .from("qadam_records")
      .delete()
      .not("deleted_at", "is", null)
      .lt("deleted_at", cutoff)
      .select("id");

    if (error) throw new Error(error.message);
    return new Response(
      JSON.stringify({ ok: true, purged: (data || []).length, cutoff }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
