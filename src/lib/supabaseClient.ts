import { createClient } from "@supabase/supabase-js";

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? "";
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  "";

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    "[Supabase] Manca l’URL o la chiave pubblica Supabase. " +
      "La lettura pubblica usa i contenuti demo; accesso e pubblicazione richiedono il backend.",
  );
}

export const supabase = createClient(
  supabaseUrl || "https://unconfigured.invalid",
  supabaseAnonKey || "unconfigured",
  {
    auth: {
      persistSession: !import.meta.env.SSR,
      autoRefreshToken: !import.meta.env.SSR,
    },
  },
);
export const isBackendConfigured = Boolean(supabaseUrl && supabaseAnonKey);
