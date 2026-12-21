"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Heart, Loader2, X } from "lucide-react";
import { ApiError, fetchGallery, fmtDateTime, photoUrl, saveGallery, type GalleryFile } from "@/lib/account/api";
import { downloadBlob } from "@/lib/account/documents";
import { useLang } from "@/lib/i18n";

const PART = 25; // photos per downloaded zip, so a phone never holds more than a few hundred MB at once

async function fetchBytes(url: string): Promise<Uint8Array> {
  const r = await fetch(url, { credentials: "omit" });
  if (!r.ok) throw new Error("download");
  return new Uint8Array(await r.arrayBuffer());
}
const safeName = (n: string) => n.replace(/[\\/:*?"<>|]+/g, "_") || "photo.jpg";

export default function Gallery({ token, title, onClose }: { token: string; title: string; onClose: () => void }) {
  const { t: tr } = useLang();
  const [files, setFiles] = useState<GalleryFile[] | null>(null);
  const [error, setError] = useState("");
  const [picks, setPicks] = useState<string[]>([]);
  const [sentAt, setSentAt] = useState("");
  const [saveState, setSaveState] = useState<"" | "saving" | "saved" | "error">("");
  const [set, setSet] = useState("");
  const [only, setOnly] = useState(false);
  const [open, setOpen] = useState(-1);
  const [busy, setBusy] = useState("");
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState("");
  const loaded = useRef(false);
  const dirty = useRef(false);

  useEffect(() => {
    let live = true;
    fetchGallery(token)
      .then((d) => { if (!live) return; setFiles(d.files); setPicks(d.picks); setSentAt(d.sentAt); loaded.current = true; })
      .catch((e) => { if (live) setError((e as ApiError).message); });
    return () => { live = false; };
  }, [token]);

  // lock page scroll behind the gallery
  useEffect(() => { const prev = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = prev; }; }, []);

  // favourites are saved automatically a moment after each change
  useEffect(() => {
    if (!loaded.current || !dirty.current) return;
    setSaveState("saving");
    const id = window.setTimeout(() => { saveGallery(token, picks).then(() => { dirty.current = false; setSaveState("saved"); }).catch(() => setSaveState("error")); }, 700);
    return () => window.clearTimeout(id);
  }, [picks, token]);

  const pickSet = useMemo(() => new Set(picks), [picks]);
  const sets = useMemo(() => Array.from(new Set((files || []).map((f) => f.set))), [files]);
  const shown = useMemo(() => (files || []).filter((f) => (!set || f.set === set) && (!only || pickSet.has(f.id))), [files, set, only, pickSet]);
  const toggle = useCallback((id: string) => { dirty.current = true; setNote(""); setPicks((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])); }, []);

  const sendSelection = async () => {
    setSending(true); setNote("");
    try { const r = await saveGallery(token, picks, true); dirty.current = false; setSentAt(r.sentAt); setNote(tr("Sent to the studio. You can still change your selection and send it again.")); }
    catch (e) { setNote((e as Error).message); } finally { setSending(false); }
  };

  const saveOne = async (f: GalleryFile) => {
    setBusy(f.id);
    try { downloadBlob(new Blob([await fetchBytes(photoUrl(f, "full")) as BlobPart], { type: "image/jpeg" }), safeName(f.name)); }
    catch { window.open(photoUrl(f, "full"), "_blank", "noopener"); }
    setBusy("");
  };

  const zipParts = async (list: GalleryFile[], label: string) => {
    const { zipSync } = await import("fflate");
    const parts = Math.ceil(list.length / PART);
    try {
      for (let p = 0; p < parts; p++) {
        const chunk = list.slice(p * PART, (p + 1) * PART);
        const entries: Record<string, Uint8Array> = {};
        let n = 0;
        for (const f of chunk) {
          setBusy(`${tr("Preparing")} ${label} ${parts > 1 ? `(${p + 1}/${parts}) ` : ""}${++n}/${chunk.length}`);
          let name = safeName(f.name); if (entries[name]) name = `${f.id.slice(0, 4)}-${name}`;
          entries[name] = await fetchBytes(photoUrl(f, "full"));
        }
        downloadBlob(new Blob([zipSync(entries, { level: 0 }) as BlobPart], { type: "application/zip" }), `${label.replace(/\s+/g, "-")}${parts > 1 ? `-part-${p + 1}` : ""}.zip`);
        await new Promise((r) => setTimeout(r, 400));
      }
      setNote(parts > 1 ? tr("Your photos are downloading in several parts — allow multiple downloads if your phone asks.") : tr("Your photos are downloading."));
    } catch { setNote(tr("A download failed. Please check your connection and try again, or save photos one by one.")); }
    setBusy("");
  };

  // keyboard + swipe in the viewer
  const touchX = useRef(0);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { if (open >= 0) setOpen(-1); else onClose(); }
      if (open >= 0 && e.key === "ArrowRight") setOpen((i) => Math.min(shown.length - 1, i + 1));
      if (open >= 0 && e.key === "ArrowLeft") setOpen((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, shown.length, onClose]);

  const cur = open >= 0 ? shown[open] : null;
  const selected = (files || []).filter((f) => pickSet.has(f.id));

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-paper" role="dialog" aria-modal="true" aria-label={tr("Your photo gallery")} data-testid="gallery">
      <div className="flex items-center justify-between gap-3 border-b border-line px-[var(--gutter)] py-3">
        <div className="min-w-0">
          <p className="truncate font-display text-[1.25rem] leading-tight">{title}</p>
          <p className="text-[12px] text-mute" data-testid="gallery-count">{files ? `${files.length} ${tr("photos")}` : ""}{saveState === "saving" ? ` · ${tr("Saving…")}` : saveState === "saved" ? ` · ${tr("Selection saved")}` : saveState === "error" ? ` · ${tr("Could not save")}` : ""}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={tr("Close gallery")} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line" data-testid="gallery-close"><X className="h-5 w-5" aria-hidden /></button>
      </div>

      {error && <p role="alert" className="px-[var(--gutter)] py-6 text-[14px] text-flame-strong" data-testid="gallery-error">{error}</p>}
      {!files && !error && <p className="flex items-center gap-3 px-[var(--gutter)] py-8 text-mute"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {tr("Loading your photos…")}</p>}

      {files && (
        <>
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-[var(--gutter)] py-3 text-[12px] uppercase tracking-label">
            {sets.length > 1 && [["", tr("All")], ...sets.filter(Boolean).map((x) => [x, x])].map(([id, label]) => (
              <button key={id} type="button" aria-pressed={set === id} onClick={() => setSet(id)} className={`rounded-full border px-3 py-1.5 ${set === id ? "border-ink bg-ink text-paper" : "border-line"}`}>{label}</button>
            ))}
            <button type="button" aria-pressed={only} onClick={() => setOnly((v) => !v)} className={`rounded-full border px-3 py-1.5 ${only ? "border-ink bg-ink text-paper" : "border-line"}`} data-testid="gallery-only">♥ {tr("Selected")} {picks.length}</button>
            <button type="button" disabled={!!busy} onClick={() => zipParts(shown, tr("All photos"))} className="ml-auto rounded-full border border-line px-3 py-1.5 disabled:opacity-50" data-testid="gallery-download-all">{tr("Download all")}</button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-[var(--gutter)] py-4" data-testid="gallery-grid">
            {shown.length === 0 ? <p className="py-10 text-center text-mute">{only ? tr("You haven't selected any photos yet. Tap the heart on a photo to select it.") : tr("No photos here yet.")}</p> : (
              <ul className="columns-2 gap-2 sm:columns-3 lg:columns-4 xl:columns-5 [&>li]:mb-2">
                {shown.map((f, i) => (
                  <li key={f.id} className="relative break-inside-avoid overflow-hidden rounded-[3px] bg-ink/[0.04]" style={{ aspectRatio: f.w && f.h ? `${f.w} / ${f.h}` : "3 / 2" }}>
                    <button type="button" onClick={() => setOpen(i)} className="block h-full w-full" aria-label={`${tr("Open photo")} ${f.name}`} data-testid="gallery-photo">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {f.t && <img src={photoUrl(f, 480)} alt={f.name} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="h-full w-full object-cover" />}
                    </button>
                    <button type="button" onClick={() => toggle(f.id)} aria-pressed={pickSet.has(f.id)} aria-label={`${pickSet.has(f.id) ? tr("Remove from selection") : tr("Select")} ${f.name}`} className="absolute right-1.5 top-1.5 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 shadow" data-testid="gallery-heart">
                      <Heart className={`h-5 w-5 ${pickSet.has(f.id) ? "fill-flame-strong text-flame-strong" : "text-ink"}`} aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-line bg-paper px-[var(--gutter)] py-3" data-testid="gallery-bar">
            {(note || busy) && <p role="status" className="mb-2 text-[13px] text-mute" data-testid="gallery-note">{busy || note}</p>}
            <div className="flex flex-wrap items-center gap-2">
              <p className="mr-auto text-[14px]" data-testid="gallery-selected">{picks.length} {tr("selected")}{sentAt ? <span className="block text-[12px] text-mute">{tr("Last sent")} {fmtDateTime(sentAt)}</span> : null}</p>
              <button type="button" className="btn-ghost !min-h-[44px] !px-4 disabled:opacity-50" disabled={!picks.length || !!busy} onClick={() => zipParts(selected, tr("Selected photos"))} data-testid="gallery-download-selected">{tr("Download selected")}</button>
              <button type="button" className="btn-primary !min-h-[44px] !px-4 disabled:opacity-50" disabled={!picks.length || sending} onClick={sendSelection} data-testid="gallery-send">{sending ? tr("Sending…") : sentAt ? tr("Send again") : tr("Send selection to studio")}</button>
            </div>
          </div>
        </>
      )}

      {cur && (
        <div className="absolute inset-0 z-10 flex flex-col bg-black text-white" role="dialog" aria-modal="true" aria-label={cur.name} data-testid="gallery-viewer"
          onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - touchX.current; if (Math.abs(dx) > 60) setOpen((i) => Math.max(0, Math.min(shown.length - 1, i + (dx < 0 ? 1 : -1)))); }}>
          <div className="flex items-center justify-between gap-3 px-4 py-3 text-[13px]">
            <span className="truncate" data-testid="gallery-viewer-title">{cur.name} · {open + 1} / {shown.length}</span>
            <button type="button" onClick={() => setOpen(-1)} aria-label={tr("Close photo")} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10" data-testid="gallery-viewer-close"><X className="h-5 w-5" aria-hidden /></button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={cur.id} src={photoUrl(cur, 1600)} alt={cur.name} referrerPolicy="no-referrer" className="max-h-full max-w-full object-contain" data-testid="gallery-viewer-img" />
            {open > 0 && <button type="button" onClick={() => setOpen(open - 1)} aria-label={tr("Previous photo")} className="absolute left-2 flex h-12 w-12 items-center justify-center rounded-full bg-white/15"><ChevronLeft className="h-6 w-6" aria-hidden /></button>}
            {open < shown.length - 1 && <button type="button" onClick={() => setOpen(open + 1)} aria-label={tr("Next photo")} className="absolute right-2 flex h-12 w-12 items-center justify-center rounded-full bg-white/15" data-testid="gallery-next"><ChevronRight className="h-6 w-6" aria-hidden /></button>}
          </div>
          <div className="flex items-center justify-center gap-4 px-4 py-4">
            <button type="button" onClick={() => toggle(cur.id)} aria-pressed={pickSet.has(cur.id)} className="flex h-12 items-center gap-2 rounded-full bg-white/10 px-5 text-[14px]" data-testid="gallery-viewer-heart">
              <Heart className={`h-5 w-5 ${pickSet.has(cur.id) ? "fill-flame-strong text-flame-strong" : ""}`} aria-hidden /> {pickSet.has(cur.id) ? tr("Selected") : tr("Select")}
            </button>
            <button type="button" disabled={busy === cur.id} onClick={() => saveOne(cur)} className="flex h-12 items-center gap-2 rounded-full bg-white/10 px-5 text-[14px]" data-testid="gallery-viewer-download">
              {busy === cur.id ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Download className="h-5 w-5" aria-hidden />} {tr("Download")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
