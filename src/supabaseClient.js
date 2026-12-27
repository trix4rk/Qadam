import { createClient } from "@supabase/supabase-js";

function normalizeSupabaseUrl(raw) {
  if (!raw) return "";
  try {
    return new URL(String(raw).trim()).origin;
  } catch {
    return String(raw).trim().replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
  }
}

const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();

/**
 * Returns the configured Supabase client, or null if env vars are not set yet.
 * When null, Qadam runs seamlessly in localStorage preview mode.
 */
export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;

export const isCloudEnabled = () => Boolean(supabase);
