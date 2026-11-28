"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookImage, Check, ChevronLeft, ChevronRight, Download, Heart, Loader2, LogOut, Lock, X } from "lucide-react";
import { GALLERY_FN_URL, SUPABASE_ANON_KEY, backendReady } from "@/lib/config";
import { GALLERY_STATUSES, waLink } from "@/lib/site";
import { WhatsAppIcon } from "./Social";

type Img = { id: string; name: string | null; width: number | null; height: number | null; preview: string | null; download: string | null };
type Data = {
  gallery: { ref: string; title: string; status: string; canDownload: boolean; albumLimit: number | null; watermarked: boolean };
  images: Img[];
  selections: { image_id: string; kind: "favourite" | "album" }[];
};
const KEY = "bcp-gallery-token";

async function call(body: Record<string, unknown>) {
  const r = await fetch(GALLERY_FN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data };
}

const ERRORS: Record<string, string> = {
  invalid_credentials: "That gallery reference and password don't match. Check the details BCP sent you.",
  locked: "Too many attempts. Please wait 15 minutes and try again, or contact BCP.",
  missing_fields: "Please enter your gallery reference and password.",
};

export default function ClientGallery() {
  const [token, setToken] = useState<string | null>(null);
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [ref, setRef] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<"all" | "favourite" | "album">("all");
  const [view, setView] = useState<number | null>(null);
  const [toast, setToast] = useState("");

  const load = useCallback(async (t: string) => {
    setLoading(true);
    const r = await call({ action: "gallery", token: t });
    if (r.ok) {
      setData(r.data);
      setToken(t);
    } else {
      sessionStorage.removeItem(KEY);
      setToken(null);
      setData(null);
      if (r.status !== 401) setErr("We couldn't open your gallery. Please try again.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!backendReady) return setLoading(false);
    const t = sessionStorage.getItem(KEY);
    if (t) load(t);
    else setLoading(false);
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    if (!ref.trim() || !pw) return setErr(ERRORS.missing_fields);
    setBusy(true);
    const r = await call({ action: "login", ref, password: pw });
    setBusy(false);
    if (!r.ok) return setErr(ERRORS[r.data?.error] || "Something went wrong. Please try again.");
    sessionStorage.setItem(KEY, r.data.token);
    setPw("");
    load(r.data.token);
  };

  const logout = () => {
    sessionStorage.removeItem(KEY);
    setToken(null);
    setData(null);
  };

  const sel = useMemo(() => {
    const m = { favourite: new Set<string>(), album: new Set<string>() };
    data?.selections.forEach((s) => m[s.kind].add(s.image_id));
    return m;
  }, [data]);

  const toggle = async (imageId: string, kind: "favourite" | "album") => {
    if (!token || !data) return;
    const on = !sel[kind].has(imageId);
    // optimistic update, rolled back if the server refuses
    const prev = data.selections;
    setData({ ...data, selections: on ? [...prev, { image_id: imageId, kind }] : prev.filter((s) => !(s.image_id === imageId && s.kind === kind)) });
    const r = await call({ action: "select", token, imageId, kind, on });
    if (!r.ok) {
      setData((d) => (d ? { ...d, selections: prev } : d));
      setToast(r.data?.error === "album_limit_reached" ? `Your package includes ${r.data.limit} album photos.` : r.data?.error === "selection_closed" ? "Album selection is closed for this gallery." : r.status === 401 ? "Your session expired — please sign in again." : "Couldn't save. Please try again.");
      if (r.status === 401) logout();
    }
  };

  const submitSelection = async () => {
    if (!token || !data) return;
    if (!confirmSubmit) return setConfirmSubmit(true);
    setBusy(true);
    const r = await call({ action: "submit_selection", token });
    setBusy(false);
    setConfirmSubmit(false);
    if (r.ok) {
      setToast("Selection sent to BCP. Thank you!");
      load(token);
    } else setToast("Couldn't submit — please try again.");
  };
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  const images = useMemo(() => (data ? (filter === "all" ? data.images : data.images.filter((i) => sel[filter].has(i.id))) : []), [data, filter, sel]);
  const go = (d: number) => setView((v) => (v === null ? v : (v + d + images.length) % images.length));

  useEffect(() => {
    if (view === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setView(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  // ── Not connected / loading / sign in ────────────────────────
  if (!backendReady) {
    return (
      <Shell>
        <div className="card mx-auto max-w-md p-8 text-center" data-testid="gallery-unavailable">
          <Lock className="mx-auto" />
          <h1 className="mt-4 font-display text-3xl">Client Gallery</h1>
          <p className="mt-3 text-sm text-mute">Online galleries are being set up. To get your photos now, please contact BCP.</p>
          <a href={waLink("Hi BCP, I'd like to access my photo gallery.")} target="_blank" rel="noreferrer" className="btn-primary mt-6 !border-[#1F8F4E] !bg-[#1F8F4E]"><WhatsAppIcon /> WhatsApp BCP</a>
        </div>
      </Shell>
    );
  }
  if (loading) return <Shell><div className="grid place-items-center py-24 text-mute"><Loader2 className="animate-spin" /></div></Shell>;

  if (!data) {
    return (
      <Shell>
        <div className="mx-auto max-w-md">
          <p className="eyebrow">Private</p>
          <h1 className="display-m mt-3 font-display">Client Gallery</h1>
          <p className="mt-3 text-[15px] text-mute">Enter the gallery reference and password BCP sent you. Only you can see your photos.</p>
          <form onSubmit={login} noValidate className="mt-8 space-y-6" data-testid="gallery-login">
            <div>
              <label htmlFor="g-ref" className="label">Gallery reference</label>
              <input id="g-ref" value={ref} onChange={(e) => setRef(e.target.value.toUpperCase())} className="field uppercase tracking-wide" placeholder="e.g. BCP-B260012" autoComplete="username" autoCapitalize="characters" />
            </div>
            <div>
              <label htmlFor="g-pw" className="label">Password</label>
              <input id="g-pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} className="field" autoComplete="current-password" />
            </div>
            {err && <p className="text-sm text-accent" role="alert" data-testid="gallery-error">{err}</p>}
            <button className="btn-primary w-full !min-h-[52px]" disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Lock size={15} />} Open my gallery</button>
          </form>
          <p className="mt-6 text-xs text-mute">Lost your details? <a className="underline" href={waLink("Hi BCP, I need my gallery reference and password.")} target="_blank" rel="noreferrer">Ask BCP on WhatsApp</a>.</p>
        </div>
      </Shell>
    );
  }

  // ── Gallery ──────────────────────────────────────────────────
  const g = data.gallery;
  const stepIndex = GALLERY_STATUSES.findIndex(([k]) => k === g.status);
  const albumCount = sel.album.size;
  const cur = view !== null ? images[view] : null;

  return (
    <Shell wide>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">Gallery · {g.ref}</p>
          <h1 className="display-m mt-2 font-display">{g.title}</h1>
        </div>
        <button onClick={logout} className="btn-ghost !min-h-[40px]"><LogOut size={14} /> Sign out</button>
      </div>

      {/* delivery status */}
      <ol className="mt-8 grid grid-cols-5 gap-1 text-[10px] uppercase tracking-label sm:text-[11px]" aria-label="Delivery status" data-testid="gallery-status">
        {GALLERY_STATUSES.map(([k, label], i) => (
          <li key={k} className={i <= stepIndex ? "text-ink" : "text-mute/60"} aria-current={i === stepIndex ? "step" : undefined}>
            <span className={`mb-2 block h-1 rounded-full ${i <= stepIndex ? "bg-flame" : "bg-line"}`} />
            {label}
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">
        <div className="flex gap-2" role="tablist" aria-label="Show">
          {([["all", `All (${data.images.length})`], ["favourite", `Favourites (${sel.favourite.size})`], ["album", `Album (${albumCount}${g.albumLimit ? `/${g.albumLimit}` : ""})`]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)} className={`rounded-full px-3.5 py-1.5 text-[12px] uppercase tracking-label ${filter === k ? "bg-ink text-paper" : "text-mute hover:text-ink"}`}>{l}</button>
          ))}
        </div>
        {g.status === "ready_for_selection" && (
          <button onClick={submitSelection} disabled={busy || albumCount === 0} className="btn-primary !min-h-[42px]" data-testid="submit-selection">
            {confirmSubmit ? `Confirm: send ${albumCount} album photos?` : "Submit album selection"}
          </button>
        )}
        {g.canDownload && <p className="text-xs text-mute">Downloads are available for each photo.</p>}
      </div>

      {images.length === 0 ? (
        <p className="py-20 text-center text-mute" data-testid="gallery-empty">{data.images.length ? "No photos in this view yet." : "Your photos are being prepared. We'll let you know when they're ready."}</p>
      ) : (
        <div className="mt-6 columns-2 gap-3 md:columns-3 lg:columns-4" data-testid="gallery-grid">
          {images.map((img, i) => (
            <figure key={img.id} className="group relative mb-3 break-inside-avoid overflow-hidden rounded-[3px] bg-bone" onContextMenu={(e) => !g.canDownload && e.preventDefault()}>
              <button onClick={() => setView(i)} className="block w-full" aria-label={`View ${img.name ?? `photo ${i + 1}`}`}>
                {img.preview ? (
                  // signed, short-lived URLs from private storage — plain <img> so they aren't cached by the image optimiser
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={img.preview} alt={img.name ?? `Photo ${i + 1}`} loading="lazy" draggable={false} className="w-full select-none" style={img.width && img.height ? { aspectRatio: `${img.width}/${img.height}` } : undefined} />
                ) : <div className="aspect-[4/5]" />}
              </button>
              <div className="absolute right-2 top-2 flex gap-1.5">
                <button onClick={() => toggle(img.id, "favourite")} aria-pressed={sel.favourite.has(img.id)} aria-label="Favourite" className={`grid h-9 w-9 place-items-center rounded-full backdrop-blur ${sel.favourite.has(img.id) ? "bg-flame text-paper" : "bg-paper/80 text-ink"}`} data-testid="fav-toggle">
                  <Heart size={15} fill={sel.favourite.has(img.id) ? "currentColor" : "none"} />
                </button>
                {g.status === "ready_for_selection" && (
                  <button onClick={() => toggle(img.id, "album")} aria-pressed={sel.album.has(img.id)} aria-label="Select for album" className={`grid h-9 w-9 place-items-center rounded-full backdrop-blur ${sel.album.has(img.id) ? "bg-ink text-paper" : "bg-paper/80 text-ink"}`}>
                    {sel.album.has(img.id) ? <Check size={15} /> : <BookImage size={15} />}
                  </button>
                )}
              </div>
              {img.download && (
                <a href={img.download} className="absolute bottom-2 right-2 grid h-9 w-9 place-items-center rounded-full bg-paper/85 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100" aria-label="Download"><Download size={15} /></a>
              )}
            </figure>
          ))}
        </div>
      )}

      <AnimatePresence>
        {cur && (
          <motion.div role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-[90] flex flex-col bg-ink/95 text-paper" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-sm text-paper/70">{(view ?? 0) + 1} / {images.length}</span>
              <div className="flex items-center gap-2">
                <button onClick={() => toggle(cur.id, "favourite")} aria-label="Favourite" className="grid h-11 w-11 place-items-center rounded-full hover:bg-paper/10"><Heart size={20} fill={sel.favourite.has(cur.id) ? "currentColor" : "none"} /></button>
                {cur.download && <a href={cur.download} aria-label="Download" className="grid h-11 w-11 place-items-center rounded-full hover:bg-paper/10"><Download size={20} /></a>}
                <button onClick={() => setView(null)} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full hover:bg-paper/10"><X size={22} /></button>
              </div>
            </div>
            <div className="relative flex-1" onContextMenu={(e) => !g.canDownload && e.preventDefault()}>
              {cur.preview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cur.preview} alt={cur.name ?? ""} draggable={false} className="absolute inset-0 m-auto max-h-full max-w-full select-none object-contain p-4" />
              )}
              <button onClick={() => go(-1)} aria-label="Previous" className="absolute left-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-ink/40"><ChevronLeft /></button>
              <button onClick={() => go(1)} aria-label="Next" className="absolute right-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-ink/40"><ChevronRight /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="fixed bottom-6 left-1/2 z-[95] -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-sm text-paper" role="status">
            {toast}
          </motion.p>
        )}
      </AnimatePresence>
    </Shell>
  );
}

function Shell({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <section className="min-h-[80vh] px-[var(--gutter)] pb-24 pt-[calc(var(--header-h)+3rem)]">
      <div className={wide ? "wrap" : "mx-auto max-w-[1100px]"}>{children}</div>
    </section>
  );
}
