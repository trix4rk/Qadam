// Supabase Edge Function: send-push
// Sends Web Push alerts to all saved push_subscriptions for a user (or scheduled run).
// Required Supabase Secrets:
//   supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:support@yourdomain.com
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  try {
    const vapidPublic = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
    const vapidPrivate = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
    const vapidSubject = Deno.env.get("VAPID_SUBJECT") ?? "mailto:support@qadam.app";
    if (!vapidPublic || !vapidPrivate) {
      return new Response(JSON.stringify({ error: "VAPID secrets not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const admin = createClient(supabaseUrl, serviceRoleKey);

    const body = await req.json().catch(() => ({}));
    const userId = body.user_id || null;
    const payload = JSON.stringify({
      title: body.title || "Qadam",
      body: body.body || "Time for your next step.",
      url: body.url || "/",
      tag: body.tag || "qadam-nudge",
    });

    let q = admin.from("push_subscriptions").select("id,user_id,endpoint,p256dh,auth_key");
    if (userId) q = q.eq("user_id", userId);
    const { data: subs, error } = await q;
    if (error) throw new Error(error.message);

    let sent = 0;
    let removed = 0;
    for (const s of subs || []) {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth_key } },
          payload
        );
        sent++;
      } catch (err) {
        // Automatically prune expired / unsubscribed endpoints (410 Gone / 404)
        const code = err?.statusCode;
        if (code === 410 || code === 404) {
          await admin.from("push_subscriptions").delete().eq("id", s.id);
          removed++;
        }
      }
    }

    return new Response(JSON.stringify({ sent, removed, total: (subs || []).length }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
