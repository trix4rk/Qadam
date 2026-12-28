import { supabase, isCloudEnabled } from "./supabaseClient.js";

const ACTIVE_TABLES = [
  "areas", "goals", "milestones", "tasks", "habits", "challenges",
  "payments", "reviews", "timelog", "unfinished", "routines", "blocks",
  "special", "entries", "funds", "lists", "listrows", "checkins",
  "tight", "qada", "body",
];

export const cloudEnabled = () => isCloudEnabled();

export async function cloudGetSession() {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) return null;
  return data?.session || null;
}

export async function cloudSignUp(name, email, password) {
  if (!supabase) throw new Error("Cloud database not configured.");
  const { data, error } = await supabase.auth.signUp({
    email: String(email || "").trim().toLowerCase(),
    password,
    options: {
      data: { name: String(name || "").trim() },
      emailRedirectTo: window.location.origin,
    },
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function cloudSignIn(email, password) {
  if (!supabase) throw new Error("Cloud database not configured.");
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(email || "").trim().toLowerCase(),
    password,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function cloudVerifySignupCode(email, token) {
  if (!supabase) throw new Error("Cloud database not configured.");
  const { data, error } = await supabase.auth.verifyOtp({
    email: String(email || "").trim().toLowerCase(),
    token: String(token || "").trim(),
    type: "signup",
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function cloudResendSignupCode(email) {
  if (!supabase) throw new Error("Cloud database not configured.");
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: String(email || "").trim().toLowerCase(),
  });
  if (error) throw new Error(error.message);
}

export async function cloudSignOut() {
  if (!supabase) return;
  await supabase.auth.signOut().catch(() => {});
}

export async function cloudResetPassword(email) {
  if (!supabase) throw new Error("Cloud database not configured.");
  const { error } = await supabase.auth.resetPasswordForEmail(
    String(email || "").trim().toLowerCase(),
    { redirectTo: window.location.origin }
  );
  if (error) throw new Error(error.message);
}

export async function cloudUpdatePassword(newPassword) {
  if (!supabase) throw new Error("Cloud database not configured.");
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw new Error(error.message);
}

export async function cloudLogConsent(userId, purpose, noticeVersion, granted = true) {
  if (!supabase || !userId) return;
  try {
    await supabase.from("consent_logs").insert({
      user_id: userId,
      purpose,
      notice_version: noticeVersion,
      granted,
    });
  } catch {
    // Non-blocking audit log
  }
}

export async function cloudLoadUserData(userId) {
  if (!supabase || !userId) return null;

  const [profRes, ansRes, logsRes, recRes, cfgRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase.from("user_answers").select("data").eq("user_id", userId).maybeSingle(),
    supabase.from("daily_logs").select("log_date,data").eq("user_id", userId),
    supabase.from("qadam_records").select("table_name,id,data,deleted_at,created_at,updated_at").eq("user_id", userId),
    supabase.from("owner_config").select("key,data"),
  ]);

  if (profRes.error) throw new Error(profRes.error.message);

  const profile = profRes.data || null;
  const answers = (ansRes.data && ansRes.data.data) || {};
  const log = {};
  (logsRes.data || []).forEach((row) => {
    if (row.log_date) log[row.log_date] = row.data || {};
  });

  const rows = Object.fromEntries(ACTIVE_TABLES.map((t) => [t, []]));
  (recRes.data || []).forEach((r) => {
    if (!rows[r.table_name]) rows[r.table_name] = [];
    const obj = { ...(r.data || {}), id: r.id, user: userId };
    if (r.deleted_at) obj.deleted = r.deleted_at;
    if (r.created_at && !obj.created) obj.created = r.created_at;
    if (r.updated_at) obj.updated = r.updated_at;
    rows[r.table_name].push(obj);
  });

  const config = {};
  (cfgRes.data || []).forEach((c) => {
    config[c.key] = c.data;
  });

  return { profile, answers, log, rows, config };
}

export async function cloudSaveSnapshot(userId, db, me) {
  if (!supabase || !userId || !db || !me) return false;

  // 1. Save profile metadata
  const pRes = await supabase.from("profiles").update({
    name: me.name || "",
    setup: Boolean(me.setup),
    step: Number(me.step) || 1,
    steps_done: Array.isArray(me.stepsDone) ? me.stepsDone : [0],
    hidden: Array.isArray(me.hidden) ? me.hidden : [],
    backup_at: me.backup || null,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
  }).eq("id", userId);
  if (pRes.error) throw new Error(pRes.error.message);

  // 2. Save user answers
  const aRes = await supabase.from("user_answers").upsert({
    user_id: userId,
    data: db.answers?.[userId] || {},
  });
  if (aRes.error) throw new Error(aRes.error.message);

  // 3. Upsert daily logs (batch in chunks of 100)
  const userLogs = db.log?.[userId] || {};
  const logRows = Object.entries(userLogs).map(([log_date, data]) => ({
    user_id: userId,
    log_date,
    data: data || {},
  }));
  for (let i = 0; i < logRows.length; i += 100) {
    const lRes = await supabase.from("daily_logs").upsert(logRows.slice(i, i + 100));
    if (lRes.error) throw new Error(lRes.error.message);
  }

  // 4. Upsert active table records (batch in chunks of 100)
  const recordRows = [];
  for (const t of ACTIVE_TABLES) {
    const list = (db.rows?.[t] || []).filter((r) => r && r.user === userId && r.id);
    for (const r of list) {
      const { id, user, deleted, ...rest } = r;
      recordRows.push({
        user_id: userId,
        table_name: t,
        id: String(id),
        data: rest,
        gcal_event_id: rest.gcalEventId || null,
        deleted_at: deleted || null,
      });
    }
  }
  for (let i = 0; i < recordRows.length; i += 100) {
    const rRes = await supabase.from("qadam_records").upsert(recordRows.slice(i, i + 100));
    if (rRes.error) throw new Error(rRes.error.message);
  }

  // 5. Owners also sync global questions/starters config
  if (me.role === "owner") {
    const cRes = await supabase.from("owner_config").upsert([
      { key: "starters", data: db.starters || {} },
      { key: "questions", data: (db.questions || []).filter((q) => q.by === "all") },
    ]);
    if (cRes.error) throw new Error(cRes.error.message);
  }

  return true;
}

/**
 * Lightweight timestamp probe so clients detect remote changes even if a
 * WebSocket silently dropped on mobile/desktop.
 */
export async function cloudLatestStamp(userId) {
  if (!supabase || !userId) return "";
  try {
    const [r, l, a] = await Promise.all([
      supabase.from("qadam_records").select("updated_at").eq("user_id", userId).order("updated_at", { ascending: false }).limit(1),
      supabase.from("daily_logs").select("updated_at").eq("user_id", userId).order("updated_at", { ascending: false }).limit(1),
      supabase.from("user_answers").select("updated_at").eq("user_id", userId).maybeSingle(),
    ]);
    const stamps = [
      r.data?.[0]?.updated_at || "",
      l.data?.[0]?.updated_at || "",
      a.data?.updated_at || "",
    ].filter(Boolean);
    return stamps.sort().pop() || "";
  } catch {
    return "";
  }
}

export async function cloudDeleteUserData(userId) {
  if (!supabase || !userId) return;
  // 1. Wipe all user-owned application rows immediately under RLS
  await Promise.all([
    supabase.from("qadam_records").delete().eq("user_id", userId),
    supabase.from("user_answers").delete().eq("user_id", userId),
    supabase.from("daily_logs").delete().eq("user_id", userId),
    supabase.from("push_subscriptions").delete().eq("user_id", userId),
  ]);
  // 2. If the delete-account Edge Function is deployed, also delete the auth.users row
  try {
    const { error } = await supabase.functions.invoke("delete-account");
    if (error) {
      // Edge Function not deployed yet — user rows are already wiped cleanly
    }
  } catch {
    // Non-blocking fallback
  }
}

/**
 * Subscribe to live Postgres changes for this user across devices.
 * Returns an unsubscribe function.
 */
let _activeChannel = null;
let _pollTimer = null;
let _lastStamp = "";

export function setLastCloudStamp(stamp) {
  if (stamp && stamp > _lastStamp) _lastStamp = stamp;
}

export function cloudSubscribe(userId, onRemoteChange) {
  cloudUnsubscribe();
  if (!supabase || !userId) return () => {};
  let debounce = 0;
  const trigger = () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => {
      if (typeof onRemoteChange === "function") onRemoteChange("realtime");
    }, 300);
  };
  try {
    _activeChannel = supabase
      .channel(`qadam-sync-${userId}-${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "qadam_records", filter: `user_id=eq.${userId}` },
        trigger
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "daily_logs", filter: `user_id=eq.${userId}` },
        trigger
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "user_answers", filter: `user_id=eq.${userId}` },
        trigger
      )
      .subscribe();
  } catch {
    // Fallback poll below still keeps sync working
  }

  // Lightweight fallback check every 8s while tab is visible (catches dropped sockets)
  _pollTimer = setInterval(async () => {
    if (document.hidden) return;
    const latest = await cloudLatestStamp(userId);
    if (latest && latest !== _lastStamp) {
      _lastStamp = latest;
      if (typeof onRemoteChange === "function") onRemoteChange("poll");
    }
  }, 8000);

  return cloudUnsubscribe;
}

export function cloudUnsubscribe() {
  if (_pollTimer) {
    clearInterval(_pollTimer);
    _pollTimer = null;
  }
  if (supabase && _activeChannel) {
    try {
      supabase.removeChannel(_activeChannel);
    } catch {}
    _activeChannel = null;
  }
}

export async function cloudSavePushSub(userId, subJson, deviceLabel) {
  if (!supabase || !userId || !subJson || !subJson.endpoint) return false;
  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      user_id: userId,
      endpoint: subJson.endpoint,
      p256dh: subJson.keys?.p256dh || "",
      auth_key: subJson.keys?.auth || "",
      device_label: deviceLabel || navigator.userAgent.slice(0, 60),
    },
    { onConflict: "endpoint" }
  );
  if (error) throw new Error(error.message);
  return true;
}

export async function cloudRemovePushSub(userId, endpoint) {
  if (!supabase || !userId || !endpoint) return;
  await supabase.from("push_subscriptions").delete().eq("user_id", userId).eq("endpoint", endpoint);
}

export async function cloudDeleteRecord(userId, tableName, id) {
  if (!supabase || !userId || !tableName || !id) return;
  await supabase
    .from("qadam_records")
    .delete()
    .eq("user_id", userId)
    .eq("table_name", tableName)
    .eq("id", String(id));
}
