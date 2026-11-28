// Client Gallery API — the only way customers reach their photos.
// Customers authenticate with their gallery reference + password; we return a short-lived
// HMAC token scoped to ONE gallery. Every later call is checked against that token, and photos
// are served as short-lived signed URLs from the private "galleries" bucket.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

const TOKEN_TTL_S = 12 * 60 * 60; // 12 hours
const URL_TTL_S = 60 * 60; // signed image URLs last 1 hour

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// ── tokens ─────────────────────────────────────────────────────
const enc = new TextEncoder();
const keyP = crypto.subtle.importKey("raw", enc.encode("client-gallery:" + SERVICE_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
const b64u = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function sign(galleryId: string) {
  const exp = Math.floor(Date.now() / 1000) + TOKEN_TTL_S;
  const payload = `${galleryId}.${exp}`;
  const sig = await crypto.subtle.sign("HMAC", await keyP, enc.encode(payload));
  return `${payload}.${b64u(sig)}`;
}
async function verify(token: unknown): Promise<string | null> {
  if (typeof token !== "string") return null;
  const [id, exp, sig] = token.split(".");
  if (!id || !exp || !sig || Number(exp) < Date.now() / 1000) return null;
  const ok = await crypto.subtle.verify("HMAC", await keyP, fromB64u(sig), enc.encode(`${id}.${exp}`));
  return ok ? id : null;
}

async function galleryPayload(id: string) {
  const { data: g, error } = await db
    .from("galleries")
    .select("id, access_ref, title, status, allow_download, watermark_previews, album_limit, expires_at")
    .eq("id", id)
    .single();
  if (error || !g) return null;
  if (g.expires_at && new Date(g.expires_at) < new Date()) return null;

  const { data: imgs } = await db.from("gallery_images").select("id, path, preview_path, filename, width, height, sort").eq("gallery_id", id).order("sort").order("created_at");
  const { data: sel } = await db.from("gallery_selections").select("image_id, kind").eq("gallery_id", id);
  const images = imgs ?? [];

  // previews: watermarked copy when it exists (and watermarking is on), otherwise the original
  const previewPaths = images.map((i) => (g.watermark_previews && i.preview_path ? i.preview_path : i.preview_path ?? i.path));
  const canDownload = g.allow_download && g.status === "delivered";
  const { data: previews } = previewPaths.length ? await db.storage.from("galleries").createSignedUrls(previewPaths, URL_TTL_S) : { data: [] };
  let downloads: { signedUrl: string | null }[] = [];
  if (canDownload && images.length) {
    const res = await Promise.all(images.map((i) => db.storage.from("galleries").createSignedUrl(i.path, URL_TTL_S, { download: i.filename ?? true })));
    downloads = res.map((r) => ({ signedUrl: r.data?.signedUrl ?? null }));
  }

  return {
    gallery: { ref: g.access_ref, title: g.title, status: g.status, canDownload, albumLimit: g.album_limit, watermarked: g.watermark_previews },
    images: images.map((i, k) => ({
      id: i.id,
      name: i.filename,
      width: i.width,
      height: i.height,
      preview: previews?.[k]?.signedUrl ?? null,
      download: canDownload ? downloads[k]?.signedUrl ?? null : null,
    })),
    selections: sel ?? [],
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "bad_request" }, 400);
  }

  try {
    switch (body.action) {
      case "login": {
        const ref = String(body.ref ?? "").trim().toUpperCase().slice(0, 40);
        const password = String(body.password ?? "").slice(0, 200);
        if (!ref || !password) return json({ error: "missing_fields" }, 400);
        const { data: id, error } = await db.rpc("verify_gallery", { p_ref: ref, p_password: password });
        if (error?.message?.includes("locked")) return json({ error: "locked" }, 429);
        if (error) throw error;
        if (!id) return json({ error: "invalid_credentials" }, 401);
        return json({ token: await sign(id) });
      }

      case "gallery": {
        const id = await verify(body.token);
        if (!id) return json({ error: "unauthorized" }, 401);
        const payload = await galleryPayload(id);
        return payload ? json(payload) : json({ error: "not_found" }, 404);
      }

      case "select": {
        const id = await verify(body.token);
        if (!id) return json({ error: "unauthorized" }, 401);
        const imageId = String(body.imageId ?? "");
        const kind = body.kind === "album" ? "album" : body.kind === "favourite" ? "favourite" : null;
        if (!kind) return json({ error: "bad_kind" }, 400);
        const { data: g } = await db.from("galleries").select("status, album_limit").eq("id", id).single();
        if (!g) return json({ error: "not_found" }, 404);
        if (kind === "album" && g.status !== "ready_for_selection") return json({ error: "selection_closed" }, 409);
        // the image must belong to THIS gallery
        const { data: img } = await db.from("gallery_images").select("id").eq("id", imageId).eq("gallery_id", id).maybeSingle();
        if (!img) return json({ error: "not_found" }, 404);

        if (body.on) {
          if (kind === "album" && g.album_limit) {
            const { count } = await db.from("gallery_selections").select("*", { count: "exact", head: true }).eq("gallery_id", id).eq("kind", "album");
            if ((count ?? 0) >= g.album_limit) return json({ error: "album_limit_reached", limit: g.album_limit }, 409);
          }
          const { error } = await db.from("gallery_selections").upsert({ gallery_id: id, image_id: imageId, kind });
          if (error) throw error;
        } else {
          const { error } = await db.from("gallery_selections").delete().eq("image_id", imageId).eq("kind", kind).eq("gallery_id", id);
          if (error) throw error;
        }
        return json({ ok: true });
      }

      case "submit_selection": {
        const id = await verify(body.token);
        if (!id) return json({ error: "unauthorized" }, 401);
        const { data, error } = await db.from("galleries").update({ status: "selection_submitted" }).eq("id", id).eq("status", "ready_for_selection").select("id");
        if (error) throw error;
        if (!data?.length) return json({ error: "selection_closed" }, 409);
        return json({ ok: true });
      }

      default:
        return json({ error: "unknown_action" }, 400);
    }
  } catch (e) {
    console.error(e);
    return json({ error: "server_error" }, 500);
  }
});
