// Supabase Edge Function: cron-push
// Scheduled notification dispatcher: checks each user's local timezone & quiet hours,
// then invokes send-push for due nudges (morning plan, evening check-in, water alerts).
// Deploy: supabase functions deploy cron-push
// Schedule via pg_cron or external cron every 30-60 minutes.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

function localHourMin(tz: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz || "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date());
    const h = Number(parts.find((p) => p.type === "hour")?.value || 0);
    const m = Number(parts.find((p) => p.type === "minute")?.value || 0);
    return h * 60 + m;
  } catch {
    return 0;
  }
}

function toMin(hhmm: string, fallback: number) {
  const m = String(hhmm || "").match(/^(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : fallback;
}

function inQuiet(now: number, start: number, end: number) {
  if (start === end) return false;
  return start < end ? now >= start && now < end : now >= start || now < end;
}

Deno.serve(async () => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const admin = createClient(supabaseUrl, serviceRoleKey);

    const { data: profiles } = await admin.from("profiles").select("id,name,timezone");
    const { data: answers } = await admin.from("user_answers").select("user_id,data");
    const ansMap = Object.fromEntries((answers || []).map((a) => [a.user_id, a.data || {}]));

    let dispatched = 0;
    for (const p of profiles || []) {
      const a = ansMap[p.id] || {};
      const now = localHourMin(p.timezone || "Asia/Kolkata");
      const qf = toMin(a.notif_quiet_from, 22 * 60 + 30);
      const qt = toMin(a.notif_quiet_to, 5 * 60);
      if (inQuiet(now, qf, qt)) continue;

      let nudge: { title: string; body: string; url: string; tag: string } | null = null;
      if (a.notif_morning !== "Off" && now >= 450 && now < 495) {
        nudge = { title: "Qadam · Morning Plan", body: "Pick your Top 3 for today and stay steady.", url: "/?quick=today", tag: "qadam-morning" };
      } else if (a.notif_evening !== "Off" && now >= 1230 && now < 1275) {
        nudge = { title: "Qadam · Evening Check-in", body: "One minute to close your day and plan tomorrow.", url: "/?quick=checkin", tag: "qadam-evening" };
      } else if (a.notif_water !== "Off" && now >= 540 && now <= 1200) {
        nudge = { title: "Qadam · Water check", body: "Time for a glass of water (gentle pace).", url: "/?quick=today", tag: "qadam-water" };
      }

      if (nudge) {
        await admin.functions.invoke("send-push", { body: { user_id: p.id, ...nudge } });
        dispatched++;
      }
    }

    return new Response(JSON.stringify({ ok: true, dispatched }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
