"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, backendReady } from "../config";

let client: SupabaseClient | null = null;
/** Browser client with the signed-in user's session (used by the admin panel). */
export function supabaseBrowser(): SupabaseClient | null {
  if (!backendReady) return null;
  if (!client) client = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return client;
}
