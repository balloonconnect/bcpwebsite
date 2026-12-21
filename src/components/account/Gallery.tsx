"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import QRCode from "qrcode";
import { ArrowDown, ArrowUp, ChevronDown, ChevronLeft, ChevronRight, Download, Heart, LayoutGrid, Link2, Loader2, Mail, MessageCircle, Monitor, Phone, Send, Share2, UserPlus, X } from "lucide-react";
import { site, telLink, waLink } from "@/data/catalog";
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

type Dlg = "" | "contact" | "share" | "download" | "review";
const SOCIAL = 2048; // "for social media" size (longest edge, px)

function Dialog({ label, eyebrow, title, sub, onClose, children, testid }: { label: string; eyebrow: string; title: string; sub?: string; onClose: () => void; children: React.ReactNode; testid: string }) {
  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-ink/45 p-3 sm:items-center sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }} data-testid={`${testid}-scrim`}>
      <div role="dialog" aria-modal="true" aria-label={label} className="relative max-h-[92vh] w-full max-w-[580px] overflow-y-auto rounded-[22px] bg-white p-6 shadow-[0_24px_60px_rgba(17,17,17,0.22)] sm:p-8" data-testid={testid}>
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-blush/25 text-clay" data-testid={`${testid}-close`}><X className="h-[18px] w-[18px]" aria-hidden /></button>
        <p className="pr-12 text-[11px] font-semibold uppercase tracking-[0.2em] text-clay">{eyebrow}</p>
        <h2 className="mt-2 pr-12 font-display text-[2rem] leading-[1.1] text-ink sm:text-[2.4rem]">{title}</h2>
        {sub && <p className="mt-2 text-[15px] text-mute">{sub}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
const btnLight = "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[9px] border border-line bg-white px-4 text-[14px] font-semibold text-clay transition-colors hover:border-clay disabled:opacity-50";
const btnDark = "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[9px] bg-clay px-4 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50";

export default function Gallery({ token, title, eventType = "", onClose }: { token: string; title: string; eventType?: string; onClose: () => void }) {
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
  const [dlg, setDlg] = useState<Dlg>("");
  const [dlSize, setDlSize] = useState<"original" | "social">("original");
  const [dlScope, setDlScope] = useState<"all" | "picks">("all");
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/account/` : site.url + "/account/";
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
    try { const r = await saveGallery(token, picks, true); dirty.current = false; setSentAt(r.sentAt); setDlg(""); setNote(tr("Sent to the studio. You can still change your selection and send it again.")); }
    catch (e) { setNote((e as Error).message); } finally { setSending(false); }
  };

  const saveOne = async (f: GalleryFile) => {
    setBusy(f.id);
    try { downloadBlob(new Blob([await fetchBytes(photoUrl(f, "full")) as BlobPart], { type: "image/jpeg" }), safeName(f.name)); }
    catch { window.open(photoUrl(f, "full"), "_blank", "noopener"); }
    setBusy("");
  };

  const zipParts = async (list: GalleryFile[], label: string, size: number | "full" = "full") => {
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
          entries[name] = await fetchBytes(photoUrl(f, size));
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
      if (e.key === "Escape") { if (dlg) setDlg(""); else if (open >= 0) setOpen(-1); else onClose(); }
      if (open >= 0 && e.key === "ArrowRight") setOpen((i) => Math.min(shown.length - 1, i + 1));
      if (open >= 0 && e.key === "ArrowLeft") setOpen((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, dlg, shown.length, onClose]);

  const cur = open >= 0 ? shown[open] : null;
  const selected = (files || []).filter((f) => pickSet.has(f.id));
  const hero = (files || []).find((f) => f.t);
  const eventWord = eventType.trim();

  useEffect(() => { if (dlg !== "share") return; QRCode.toDataURL(shareUrl, { margin: 1, width: 240, color: { dark: "#111111", light: "#ffffff" } }).then(setQr).catch(() => setQr("")); }, [dlg, shareUrl]);

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(shareUrl); } catch { const i = document.createElement("input"); i.value = shareUrl; document.body.appendChild(i); i.select(); document.execCommand("copy"); i.remove(); }
    setCopied(true); window.setTimeout(() => setCopied(false), 2000);
  };
  const saveContact = () => {
    const v = ["BEGIN:VCARD", "VERSION:3.0", `FN:${site.artist}`, `ORG:${site.artist}`, "TITLE:Photography", `TEL;TYPE=CELL:${site.phone.replace(/\s/g, "")}`, `EMAIL:${site.email}`, `URL:${site.instagram}`, "END:VCARD"].join("\r\n");
    downloadBlob(new Blob([v], { type: "text/vcard" }), "Balloon-Connect-Photography.vcf");
  };
  const startDownload = async () => {
    const list = dlScope === "picks" ? selected : shown;
    setDlg("");
    await zipParts(list, dlScope === "picks" ? tr("Selected photos") : tr("All photos"), dlSize === "social" ? SOCIAL : "full");
  };
  const shareText = `${title} — ${site.artist}`;
  const channels = [
    { label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}` },
    { label: "Telegram", href: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}` },
    { label: "Viber", href: `viber://forward?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}` },
  ];
  const logo = <Image src="/brand/bcp-logo-96.png" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-[12px]" />;

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto overscroll-contain bg-bone text-ink" role="dialog" aria-modal="true" aria-label={tr("Your photo gallery")} data-testid="gallery">
      <div ref={top} />
      <header className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-5 py-5 sm:px-10 lg:px-20">
        <div className="flex min-w-0 items-center gap-3">
          {logo}
          <div className="min-w-0">
            <p className="truncate font-display text-[1.25rem] leading-tight sm:text-[1.45rem]">{site.artist}</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-mute">{tr("Photography")}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" className={`${btnLight} hidden sm:inline-flex`} onClick={() => setDlg("contact")} data-testid="gallery-contact"><MessageCircle className="h-[18px] w-[18px]" aria-hidden /> {tr("Contact studio")}</button>
          <button type="button" onClick={onClose} aria-label={tr("Close gallery")} className="grid h-11 w-11 place-items-center rounded-full border border-line bg-white" data-testid="gallery-close"><X className="h-5 w-5" aria-hidden /></button>
        </div>
      </header>

      {error && <p role="alert" className="mx-auto max-w-[1440px] px-5 py-6 text-[14px] text-flame-strong sm:px-10 lg:px-20" data-testid="gallery-error">{error}</p>}
      {!files && !error && <p className="mx-auto flex max-w-[1440px] items-center gap-3 px-5 py-8 text-mute sm:px-10 lg:px-20"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {tr("Loading your photos…")}</p>}

      {files && (
        <>
          <section className="mx-auto max-w-[1440px] px-5 sm:px-10 lg:px-20" aria-label={title}>
            <div className="grid overflow-hidden rounded-[20px] bg-clay lg:grid-cols-[548px_1fr]">
              <div className="order-2 flex flex-col items-start justify-center gap-5 px-7 py-9 sm:px-[52px] sm:py-[50px] lg:order-1 lg:min-h-[420px]">
                <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-blush">{eventWord ? `${eventWord} ${tr("gallery")}` : tr("Your gallery")}</p>
                <h1 className="font-display text-[2.6rem] leading-[0.99] tracking-[-0.03em] text-white sm:text-[4rem] lg:text-[5.6rem]">{title}</h1>
                <button type="button" className="inline-flex min-h-[44px] items-center gap-2 rounded-[9px] bg-blush/30 px-4 text-[14px] font-semibold text-white transition-colors hover:bg-blush/45" onClick={() => grid.current?.scrollIntoView({ behavior: "smooth", block: "start" })} data-testid="gallery-view"><ArrowDown className="h-[18px] w-[18px]" aria-hidden /> {tr("View gallery")}</button>
              </div>
              <div className="relative order-1 h-[240px] bg-ink/30 sm:h-[360px] lg:order-2 lg:h-auto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {hero && <img src={photoUrl(hero, 1600)} alt="" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover object-bottom" data-testid="gallery-hero" />}
              </div>
            </div>
          </section>

          <section ref={grid} className="mx-auto max-w-[1440px] px-5 pb-12 pt-10 sm:px-10 lg:px-20" aria-label={tr("Photos")}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-clay">{tr("The collection")}</p>
                <h2 className="mt-1 font-display text-[2rem] leading-[1.1] sm:text-[2.7rem]">{eventWord ? `${eventWord} ${tr("photos")}` : tr("Photos")}</h2>
              </div>
              <div className="flex flex-wrap gap-2.5" data-testid="gallery-actions">
                <button type="button" aria-pressed={only} onClick={() => setOnly((v) => !v)} className={`${btnLight} ${only ? "!border-clay !bg-blush/20" : ""}`} data-testid="gallery-only"><Heart className={`h-[18px] w-[18px] ${only ? "fill-flame-strong text-flame-strong" : ""}`} aria-hidden /> {tr("Favorites")} <span className="font-normal text-mute">{picks.length}</span></button>
                <button type="button" className={btnLight} onClick={() => setDlg("share")} data-testid="gallery-share"><Share2 className="h-[18px] w-[18px]" aria-hidden /> {tr("Share")}</button>
                <button type="button" className={btnLight} onClick={() => setDlg("review")} data-testid="gallery-review"><MessageCircle className="h-[18px] w-[18px]" aria-hidden /> {tr("Review")}</button>
                <button type="button" className={btnDark} onClick={() => setDlg("download")} disabled={!!busy} data-testid="gallery-download"><Download className="h-[18px] w-[18px]" aria-hidden /> {tr("Download files")} <ChevronDown className="h-3.5 w-3.5" aria-hidden /></button>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[14px]">
              <p className="flex items-center gap-2 font-semibold text-clay"><LayoutGrid className="h-4 w-4" aria-hidden /> <span data-testid="gallery-count">{files.length} {tr("photos")}{saveState === "saving" ? ` · ${tr("Saving…")}` : saveState === "saved" ? ` · ${tr("Selection saved")}` : saveState === "error" ? ` · ${tr("Could not save")}` : ""}</span></p>
              <p className="font-medium text-mute" data-testid="gallery-selected">{picks.length} {tr("selected")}{sentAt ? <span className="ml-2 text-[12px]">· {tr("Last sent")} {fmtDateTime(sentAt)}</span> : null}</p>
            </div>
            {(note || busy) && <p role="status" className="mt-3 rounded-[9px] bg-blush/20 px-4 py-3 text-[13px] text-clay" data-testid="gallery-note">{busy || note}</p>}

            {sets.length > 1 && (
              <div className="mt-5 flex flex-wrap gap-2 text-[12px] uppercase tracking-label">
                {[["", tr("All")], ...sets.filter(Boolean).map((x) => [x, x])].map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={set === id} onClick={() => setSet(id)} className={`rounded-full border px-3.5 py-2 ${set === id ? "border-clay bg-clay text-white" : "border-line bg-white"}`}>{label}</button>
                ))}
              </div>
            )}

            <div className="mt-6" data-testid="gallery-grid">
              {shown.length === 0 ? <p className="py-10 text-center text-mute">{only ? tr("You haven't selected any photos yet. Tap the heart on a photo to select it.") : tr("No photos here yet.")}</p> : (
                <ul className="flex flex-wrap gap-2 after:[flex-grow:1000000] after:content-[''] sm:gap-4">
                  {shown.map((f, i) => {
                    const ar = f.w && f.h ? f.w / f.h : 1.5;
                    return (
                      <li key={f.id} className="group relative overflow-hidden rounded-[12px] bg-ink/[0.06]" style={{ flexGrow: ar * 100, flexBasis: `${ar * 200}px`, aspectRatio: `${ar}`, maxWidth: "100%" }}>
                        <button type="button" onClick={() => setOpen(i)} className="block h-full w-full" aria-label={`${tr("Open photo")} ${f.name}`} data-testid="gallery-photo">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {f.t && <img src={photoUrl(f, 640)} alt={f.name} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />}
                        </button>
                        <button type="button" onClick={() => toggle(f.id)} aria-pressed={pickSet.has(f.id)} aria-label={`${pickSet.has(f.id) ? tr("Remove from selection") : tr("Select")} ${f.name}`} className={`absolute right-2 top-2 grid h-10 w-10 place-items-center rounded-full bg-white/90 shadow transition-opacity ${pickSet.has(f.id) ? "opacity-100" : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"}`} data-testid="gallery-heart">
                          <Heart className={`h-5 w-5 ${pickSet.has(f.id) ? "fill-flame-strong text-flame-strong" : "text-ink"}`} aria-hidden />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          <footer className="bg-blush/20">
            <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-5 py-6 sm:px-10 lg:px-20">
              <div className="flex min-w-0 items-center gap-3">
                <Image src="/brand/bcp-logo-96.png" alt="" width={28} height={28} className="h-7 w-7 rounded-[8px]" />
                <p className="truncate font-display text-[1.2rem] text-clay">{site.artist}</p>
              </div>
              <button type="button" className={btnLight} onClick={() => top.current?.scrollIntoView({ behavior: "smooth" })}><ArrowUp className="h-[18px] w-[18px]" aria-hidden /> <span className="hidden sm:inline">{tr("Back to top")}</span><span className="sm:hidden">{tr("Top")}</span></button>
            </div>
            <div className="mx-auto max-w-[1440px] px-5 pb-6 sm:px-10 sm:hidden"><button type="button" className={`${btnLight} w-full`} onClick={() => setDlg("contact")} data-testid="gallery-contact-m"><MessageCircle className="h-[18px] w-[18px]" aria-hidden /> {tr("Contact studio")}</button></div>
          </footer>
        </>
      )}

      {dlg === "contact" && (
        <Dialog testid="gallery-dlg-contact" label={tr("Contact studio")} eyebrow={tr("Contact the studio")} title={site.artist} sub={tr("Photography by Vignesh Kannan")} onClose={() => setDlg("")}>
          <div className="grid gap-3 rounded-[14px] bg-blush/20 p-4 text-[15px]">
            <a className="flex items-center gap-3" href={telLink}><Phone className="h-[17px] w-[17px] text-clay" aria-hidden /> {site.phone}</a>
            <a className="flex items-center gap-3 break-all" href={`mailto:${site.email}`}><Mail className="h-[17px] w-[17px] shrink-0 text-clay" aria-hidden /> {site.email}</a>
          </div>
          <p className="mb-3 mt-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-clay">{tr("Message the studio")}</p>
          <div className="grid grid-cols-2 gap-2.5">
            <a className={btnLight} href={waLink(`Hi Balloon Connect Photography, about our gallery: ${title}`)} target="_blank" rel="noreferrer"><MessageCircle className="h-[17px] w-[17px]" aria-hidden /> WhatsApp</a>
            <a className={btnLight} href={site.instagram} target="_blank" rel="noreferrer"><Send className="h-[17px] w-[17px]" aria-hidden /> Instagram</a>
          </div>
          <button type="button" className={`${btnDark} mt-6 w-full`} onClick={saveContact}><UserPlus className="h-[17px] w-[17px]" aria-hidden /> {tr("Save contact")}</button>
        </Dialog>
      )}

      {dlg === "share" && (
        <Dialog testid="gallery-dlg-share" label={tr("Share gallery")} eyebrow={title} title={tr("Share gallery")} sub={tr("Send the gallery link or open it on another device. They sign in with the booking reference and mobile number.")} onClose={() => setDlg("")}>
          <button type="button" className={`${btnDark} w-full`} onClick={copyLink} data-testid="gallery-copy-link"><Link2 className="h-[17px] w-[17px]" aria-hidden /> {copied ? tr("Link copied") : tr("Copy link")}</button>
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {channels.map((c) => <a key={c.label} className={`${btnLight} !px-2`} href={c.href} target="_blank" rel="noreferrer">{c.label}</a>)}
          </div>
          <div className="mt-5 flex items-center gap-5 rounded-[14px] bg-blush/20 p-4">
            <div className="grid h-[132px] w-[132px] shrink-0 place-items-center rounded-[10px] bg-white">{qr && /* eslint-disable-next-line @next/next/no-img-element */ <img src={qr} alt={tr("QR code for the gallery link")} className="h-[112px] w-[112px]" data-testid="gallery-qr" />}</div>
            <div><p className="font-semibold">{tr("Open on another device")}</p><p className="mt-1 text-[14px] text-mute">{tr("Scan with your phone camera.")}</p></div>
          </div>
        </Dialog>
      )}

      {dlg === "download" && (
        <Dialog testid="gallery-dlg-download" label={tr("Download files")} eyebrow={title} title={tr("Download files")} sub={tr("Choose a size for your photos.")} onClose={() => setDlg("")}>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-clay">{tr("Select size")}</p>
          <div role="radiogroup" aria-label={tr("Select size")} className="grid gap-2.5">
            {([["original", tr("Original size"), tr("Full quality")], ["social", tr("For social media"), `${SOCIAL}px`]] as const).map(([id, label, hint]) => (
              <button key={id} type="button" role="radio" aria-checked={dlSize === id} onClick={() => setDlSize(id)} className={`flex items-center gap-3 rounded-[12px] border px-4 py-4 text-left ${dlSize === id ? "border-clay bg-blush/20" : "border-line bg-white"}`} data-testid={`gallery-size-${id}`}>
                <span className={`grid h-[19px] w-[19px] place-items-center rounded-full border-2 ${dlSize === id ? "border-clay" : "border-mute"}`}>{dlSize === id && <span className="h-[9px] w-[9px] rounded-full bg-clay" />}</span>
                <span className="font-semibold">{label}</span><span className="ml-auto text-[13px] text-mute">{hint}</span>
              </button>
            ))}
          </div>
          <p className="mb-2 mt-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-clay">{tr("Which photos")}</p>
          <div role="radiogroup" aria-label={tr("Which photos")} className="grid gap-2.5 sm:grid-cols-2">
            <button type="button" role="radio" aria-checked={dlScope === "all"} onClick={() => setDlScope("all")} className={`rounded-[12px] border px-4 py-3 text-left ${dlScope === "all" ? "border-clay bg-blush/20" : "border-line bg-white"}`} data-testid="gallery-download-all"><span className="font-semibold">{tr("All photos")}</span><span className="block text-[13px] text-mute">{shown.length} {tr("files")}</span></button>
            <button type="button" role="radio" aria-checked={dlScope === "picks"} disabled={!picks.length} onClick={() => setDlScope("picks")} className={`rounded-[12px] border px-4 py-3 text-left disabled:opacity-50 ${dlScope === "picks" ? "border-clay bg-blush/20" : "border-line bg-white"}`} data-testid="gallery-download-selected"><span className="font-semibold">{tr("Download selected")}</span><span className="block text-[13px] text-mute">{picks.length} {tr("files")}</span></button>
          </div>
          <hr className="my-6 border-line" />
          <button type="button" className={`${btnDark} w-full`} disabled={!!busy || (dlScope === "picks" && !picks.length)} onClick={startDownload} data-testid="gallery-download-go"><Monitor className="h-[17px] w-[17px]" aria-hidden /> {tr("Download to my device")}</button>
        </Dialog>
      )}

      {dlg === "review" && (
        <Dialog testid="gallery-dlg-review" label={tr("Review your selection")} eyebrow={title} title={tr("Review your selection")} sub={`${picks.length} ${tr("selected")}${sentAt ? ` · ${tr("Last sent")} ${fmtDateTime(sentAt)}` : ""}`} onClose={() => setDlg("")}>
          <p className="text-[15px] text-mute">{tr("Tap the heart on the photos you love. When you are ready, send your selection to the studio — you can change it and send again.")}</p>
          {selected.length > 0 && (
            <ul className="mt-4 flex gap-2 overflow-x-auto pb-1">
              {selected.slice(0, 12).map((f) => <li key={f.id} className="h-16 w-16 shrink-0 overflow-hidden rounded-[8px] bg-ink/[0.06]">{/* eslint-disable-next-line @next/next/no-img-element */}{f.t && <img src={photoUrl(f, 160)} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />}</li>)}
            </ul>
          )}
          <button type="button" className={`${btnDark} mt-6 w-full`} disabled={!picks.length || sending} onClick={sendSelection} data-testid="gallery-send">{sending ? tr("Sending…") : sentAt ? tr("Send again") : tr("Send selection to studio")}</button>
          {!picks.length && <p className="mt-3 text-[13px] text-mute">{tr("You haven't selected any photos yet. Tap the heart on a photo to select it.")}</p>}
          {note && <p role="alert" className="mt-3 text-[13px] text-flame-strong">{note}</p>}
        </Dialog>
      )}

      {cur && (
        <div className="fixed inset-0 z-30 flex flex-col bg-black text-white" role="dialog" aria-modal="true" aria-label={cur.name} data-testid="gallery-viewer"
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
