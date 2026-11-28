import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, backendReady } from "../config";

let client: SupabaseClient | null = null;
/** Anonymous server-side client for public, published content (RLS enforced). */
export function supabasePublic(): SupabaseClient | null {
  if (!backendReady) return null;
  if (!client) client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  return client;
}
