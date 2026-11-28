export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
/** True once the Supabase project is connected via environment variables. */
export const backendReady = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://bcpwebsite-two.vercel.app").replace(/\/$/, "");
export const GALLERY_FN_URL = SUPABASE_URL ? `${SUPABASE_URL}/functions/v1/client-gallery` : "";
