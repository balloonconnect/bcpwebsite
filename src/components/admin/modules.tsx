"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ClipboardCopy, ImagePlus, KeyRound, Loader2, Star, Trash2, UserPlus, X } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { BOOKING_STATUSES, ENQUIRY_STATUSES, GALLERY_STATUSES, fmtDate, inr, waLink } from "@/lib/site";
import { POLICY_DEFAULTS } from "@/data/policies";
import seed from "@/data/seed.json";
import Crud, { friendlyError, useToast } from "./Crud";
import { FieldInput, compressImage, uploadPublic, type Field } from "./fields";

type Row = Record<string, unknown>;
const label = (list: readonly (readonly [string, string])[], v: unknown) => list.find(([k]) => k === v)?.[1] ?? String(v ?? "—");
const Badge = ({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "new" | "ok" | "warn" }) => (
  <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] ${tone === "new" ? "bg-flame/15 text-accent" : tone === "ok" ? "bg-[#E4F3EA] text-[#1F6B3E]" : tone === "warn" ? "bg-[#FFF4DB] text-[#8A5A00]" : "bg-bone text-mute"}`}>{children}</span>
);

// ════════════════════════════════════════════════════════════════
// Overview
// ════════════════════════════════════════════════════════════════
export function Overview({ go }: { go: (m: string) => void }) {
  const db = supabaseBrowser()!;
  const [s, setS] = useState<Record<string, number | null>>({});
  const [recent, setRecent] = useState<Row[]>([]);
  const [upcoming, setUpcoming] = useState<Row[]>([]);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    const monthStart = today.slice(0, 8) + "01";
    (async () => {
      const [ne, ae, ub, gs, pm, rc, up] = await Promise.all([
        db.from("enquiries").select("*", { count: "exact", head: true }).eq("status", "new"),
        db.from("enquiries").select("*", { count: "exact", head: true }).not("status", "in", "(closed,delivered)"),
        db.from("bookings").select("*", { count: "exact", head: true }).gte("event_date", today).neq("status", "cancelled"),
        db.from("galleries").select("id", { count: "exact", head: true }).eq("status", "selection_submitted"),
        db.from("payments").select("amount").gte("paid_on", monthStart),
        db.from("enquiries").select("id, ref, name, shoot_type, event_date, status, created_at").order("created_at", { ascending: false }).limit(6),
        db.from("bookings").select("id, ref, shoot_type, event_date, location, status, customer:customers(name)").gte("event_date", today).neq("status", "cancelled").order("event_date").limit(6),
      ]);
      setS({
        newEnq: ne.count ?? null, openEnq: ae.count ?? null, upcoming: ub.count ?? null, selections: gs.count ?? null,
        month: ((pm.data as { amount: number }[] | null) ?? []).reduce((a, b) => a + Number(b.amount), 0),
      });
      setRecent((rc.data as Row[]) ?? []);
      setUpcoming((up.data as Row[]) ?? []);
    })();
  }, [db]);

  const cards: [string, string, string][] = [
    ["New enquiries", String(s.newEnq ?? "—"), "enquiries"],
    ["Open enquiries", String(s.openEnq ?? "—"), "enquiries"],
    ["Upcoming shoots", String(s.upcoming ?? "—"), "bookings"],
    ["Selections to review", String(s.selections ?? "—"), "galleries"],
    ["Received this month", s.month != null ? inr(s.month) : "—", "payments"],
  ];
  return (
    <div>
      <h1 className="font-display text-3xl">Overview</h1>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(([l, v, m]) => (
          <button key={l} onClick={() => go(m)} className="rounded-md border border-line bg-white p-5 text-left hover:border-ink">
            <p className="text-[11px] uppercase tracking-label text-mute">{l}</p>
            <p className="mt-2 font-display text-3xl" data-testid={`stat-${m}`}>{v}</p>
          </button>
        ))}
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-md border border-line bg-white p-5">
          <h2 className="font-display text-xl">Latest enquiries</h2>
          <ul className="mt-3 divide-y divide-line text-sm">
            {recent.length === 0 && <li className="py-3 text-mute">No enquiries yet.</li>}
            {recent.map((r) => (
              <li key={String(r.id)} className="flex items-center justify-between gap-3 py-2.5">
                <span><b className="font-medium">{String(r.name)}</b> · {String(r.shoot_type)} <span className="text-mute">· {fmtDate(r.event_date as string)}</span></span>
                <Badge tone={r.status === "new" ? "new" : "neutral"}>{label(ENQUIRY_STATUSES, r.status)}</Badge>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-md border border-line bg-white p-5">
          <h2 className="font-display text-xl">Upcoming shoots</h2>
          <ul className="mt-3 divide-y divide-line text-sm">
            {upcoming.length === 0 && <li className="py-3 text-mute">No upcoming bookings.</li>}
            {upcoming.map((r) => (
              <li key={String(r.id)} className="flex items-center justify-between gap-3 py-2.5">
                <span><b className="font-medium">{fmtDate(r.event_date as string)}</b> · {String((r.customer as Row)?.name ?? "—")} · {String(r.shoot_type ?? "")}</span>
                <Badge tone={r.status === "pending_approval" ? "warn" : "ok"}>{label(BOOKING_STATUSES, r.status)}</Badge>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// Enquiries (status pipeline + convert to customer/booking)
// ════════════════════════════════════════════════════════════════
export function Enquiries({ canWrite, onChanged }: { canWrite: boolean; onChanged: () => void }) {
  const db = supabaseBrowser()!;
  const [rows, setRows] = useState<Row[]>([]);
  const [status, setStatus] = useState("open");
  const [open, setOpen] = useState<Row | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    let r = db.from("enquiries").select("*").order("created_at", { ascending: false }).limit(500);
    if (status === "open") r = r.not("status", "in", "(closed,delivered)");
    else if (status !== "all") r = r.eq("status", status);
    const { data, error } = await r;
    if (error) toast.show(friendlyError(error), true);
    setRows((data as Row[]) ?? []);
    setLoading(false);
  }, [db, status]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  const shown = rows.filter((r) => !q || [r.ref, r.name, r.phone, r.email, r.shoot_type, r.event_location].some((v) => String(v ?? "").toLowerCase().includes(q.toLowerCase())));

  const update = async (patch: Row) => {
    if (!open) return;
    const { data, error } = await db.from("enquiries").update(patch).eq("id", open.id as string).select("*").single();
    if (error) return toast.show(friendlyError(error), true);
    setOpen(data as Row);
    toast.show("Updated.");
    load();
    onChanged();
  };

  const convert = async () => {
    if (!open) return;
    let customerId = open.customer_id as string | null;
    if (!customerId) {
      const c = await db.from("customers").insert({ name: open.name, phone: open.phone, email: open.email, city: open.event_location }).select("id").single();
      if (c.error) return toast.show(friendlyError(c.error), true);
      customerId = (c.data as Row).id as string;
    }
    const b = await db.from("bookings").insert({ customer_id: customerId, enquiry_id: open.id, shoot_type: open.shoot_type, event_date: open.event_date, location: open.event_location, status: "pending_approval" }).select("ref").single();
    if (b.error) return toast.show(friendlyError(b.error), true);
    await update({ customer_id: customerId });
    toast.show(`Booking ${(b.data as Row).ref} created (pending approval). Confirm it in Bookings.`);
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl">Enquiries</h1>
        <div className="flex flex-wrap gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, ID" className="adm-input !w-52" aria-label="Search enquiries" />
          <select className="adm-input !w-48" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status filter">
            <option value="open">Open</option>
            <option value="all">All</option>
            {ENQUIRY_STATUSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
      </div>
      <div className="overflow-x-auto rounded-md border border-line bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-bone/60 text-left text-[11px] uppercase tracking-label text-mute">
            <tr><th className="px-4 py-3 font-normal">ID</th><th className="px-4 py-3 font-normal">Name</th><th className="px-4 py-3 font-normal">Type</th><th className="px-4 py-3 font-normal">Event</th><th className="px-4 py-3 font-normal">Received</th><th className="px-4 py-3 font-normal">Status</th></tr>
          </thead>
          <tbody>
            {loading ? <tr><td colSpan={6} className="p-8 text-center"><Loader2 className="mx-auto animate-spin" size={18} /></td></tr>
              : shown.length === 0 ? <tr><td colSpan={6} className="p-8 text-center text-mute">No enquiries in this view.</td></tr>
              : shown.map((r) => (
                <tr key={String(r.id)} onClick={() => setOpen(r)} className="cursor-pointer border-t border-line hover:bg-bone/40">
                  <td className="px-4 py-3 font-mono text-xs">{String(r.ref)}</td>
                  <td className="px-4 py-3">{String(r.name)}<div className="text-xs text-mute">{String(r.phone)}</div></td>
                  <td className="px-4 py-3">{String(r.shoot_type)}</td>
                  <td className="px-4 py-3">{fmtDate(r.event_date as string)}<div className="text-xs text-mute">{String(r.event_location ?? "")}</div></td>
                  <td className="px-4 py-3 text-mute">{fmtDate(r.created_at as string)}</td>
                  <td className="px-4 py-3"><Badge tone={r.status === "new" ? "new" : r.status === "booking_confirmed" ? "ok" : "neutral"}>{label(ENQUIRY_STATUSES, r.status)}</Badge></td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-[150] flex justify-end bg-ink/30" onClick={() => setOpen(null)}>
          <aside className="flex h-full w-full max-w-[620px] flex-col overflow-y-auto bg-paper p-6 shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Enquiry">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs text-mute">{String(open.ref)}</p>
                <h2 className="mt-1 font-display text-3xl">{String(open.name)}</h2>
              </div>
              <button className="adm-icon" onClick={() => setOpen(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              {([["Mobile", open.phone], ["Email", open.email], ["Photography", open.shoot_type], ["Event date", fmtDate(open.event_date as string)], ["Location", open.event_location], ["Preferred shoot", fmtDate(open.preferred_date as string)], ["Budget", open.budget], ["Received", fmtDate(open.created_at as string)]] as [string, unknown][]).map(([k, v]) => (
                <div key={k}><dt className="text-[11px] uppercase tracking-label text-mute">{k}</dt><dd className="mt-0.5 break-words">{String(v || "—")}</dd></div>
              ))}
            </dl>
            {open.message ? <div className="mt-5 rounded bg-white p-4 text-sm"><p className="mb-1 text-[11px] uppercase tracking-label text-mute">Requirements</p><p className="whitespace-pre-line">{String(open.message)}</p></div> : null}

            <div className="mt-6 flex flex-wrap gap-2">
              <a className="adm-btn" href={waLink(`Hi ${String(open.name).split(" ")[0]}, this is Balloon Connect Photography about your enquiry ${String(open.ref)}.`, String(open.phone))} target="_blank" rel="noreferrer">WhatsApp customer</a>
              <a className="adm-btn" href={`tel:${String(open.phone)}`}>Call</a>
              {open.email ? <a className="adm-btn" href={`mailto:${String(open.email)}?subject=${encodeURIComponent(`Your enquiry ${String(open.ref)} — Balloon Connect Photography`)}`}>Email</a> : null}
            </div>

            <div className="mt-8 grid gap-4">
              <label className="text-[11px] uppercase tracking-label text-mute">Status
                <select className="adm-input mt-1.5" value={String(open.status)} disabled={!canWrite} onChange={(e) => update({ status: e.target.value })} data-testid="enquiry-status">
                  {ENQUIRY_STATUSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              </label>
              <label className="text-[11px] uppercase tracking-label text-mute">Internal notes
                <NotesBox initial={String(open.notes ?? "")} disabled={!canWrite} onSave={(notes) => update({ notes })} />
              </label>
              {canWrite && (
                <button className="adm-btn adm-btn-dark justify-center" onClick={convert}>
                  <UserPlus size={14} /> {open.customer_id ? "Create another booking" : "Create customer & booking"}
                </button>
              )}
              <p className="text-xs text-mute">Bookings start as “Pending approval”. The customer should only be told their date is confirmed after you approve it in Bookings.</p>
            </div>
          </aside>
        </div>
      )}
      {toast.node}
    </div>
  );
}

function NotesBox({ initial, onSave, disabled }: { initial: string; onSave: (v: string) => void; disabled?: boolean }) {
  const [v, setV] = useState(initial);
  useEffect(() => setV(initial), [initial]);
  return (
    <div className="mt-1.5">
      <textarea className="adm-input normal-case tracking-normal text-ink" rows={4} value={v} onChange={(e) => setV(e.target.value)} disabled={disabled} />
      {!disabled && v !== initial && <button className="adm-btn mt-2" onClick={() => onSave(v)}>Save notes</button>}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// Portfolio project images (upload many, captions, reorder, cover)
// ════════════════════════════════════════════════════════════════
export function ProjectImages({ project, canWrite, onCover }: { project: Row; canWrite: boolean; onCover: () => void }) {
  const db = supabaseBrowser()!;
  const [imgs, setImgs] = useState<Row[]>([]);
  const [busy, setBusy] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const load = useCallback(async () => {
    const { data } = await db.from("project_images").select("*").eq("project_id", project.id as string).order("sort");
    setImgs((data as Row[]) ?? []);
  }, [db, project.id]);
  useEffect(() => { load(); }, [load]);

  const upload = async (files: FileList) => {
    const list = Array.from(files);
    let sort = imgs.length;
    for (let i = 0; i < list.length; i++) {
      setBusy(`Uploading ${i + 1} of ${list.length}…`);
      try {
        const { url, width, height } = await uploadPublic(list[i], `projects/${project.slug}`);
        const { error } = await db.from("project_images").insert({ project_id: project.id, url, width, height, sort: sort++, alt: `${project.title}` });
        if (error) throw error;
      } catch (e) { toast.show(`${list[i].name}: ${friendlyError(e)}`, true); }
    }
    setBusy("");
    load();
  };
  const patch = async (id: string, p: Row) => { const { error } = await db.from("project_images").update(p).eq("id", id); if (error) toast.show(friendlyError(error), true); };
  const move = async (i: number, d: number) => {
    const n = [...imgs]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x);
    setImgs(n);
    await Promise.all(n.map((im, k) => patch(im.id as string, { sort: k })));
  };
  const del = async (im: Row) => {
    if (!confirm("Delete this image?")) return;
    const path = String(im.url).split("/storage/v1/object/public/portfolio/")[1];
    if (path) await db.storage.from("portfolio").remove([path]);
    await db.from("project_images").delete().eq("id", im.id as string);
    load();
  };
  const cover = async (im: Row) => {
    const { error } = await db.from("projects").update({ cover_url: im.url }).eq("id", project.id as string);
    if (error) return toast.show(friendlyError(error), true);
    toast.show("Cover updated."); onCover();
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl">Images ({imgs.length})</h3>
        {canWrite && <button className="adm-btn" disabled={!!busy} onClick={() => file.current?.click()}>{busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} {busy || "Upload images"}</button>}
        <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files?.length) upload(e.target.files); e.target.value = ""; }} />
      </div>
      <p className="mt-1 text-xs text-mute">Images are resized to 2400px and converted to WebP before upload; the site then serves AVIF/WebP at the right size for each device.</p>
      <ul className="mt-4 space-y-3">
        {imgs.map((im, i) => (
          <li key={String(im.id)} className="flex gap-3 rounded border border-line bg-white p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={String(im.url)} alt="" className="h-20 w-20 shrink-0 rounded object-cover" />
            <div className="flex-1 space-y-1.5">
              <input className="adm-input" placeholder="Caption" defaultValue={String(im.caption ?? "")} disabled={!canWrite} onBlur={(e) => patch(im.id as string, { caption: e.target.value || null })} />
              <input className="adm-input" placeholder="Alt text (describe the photo)" defaultValue={String(im.alt ?? "")} disabled={!canWrite} onBlur={(e) => patch(im.id as string, { alt: e.target.value || null })} />
            </div>
            {canWrite && (
              <div className="flex flex-col gap-1">
                <button className="adm-icon" onClick={() => cover(im)} title="Use as cover" aria-label="Use as cover"><Star size={13} fill={project.cover_url === im.url ? "currentColor" : "none"} /></button>
                <button className="adm-icon" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp size={13} /></button>
                <button className="adm-icon" disabled={i === imgs.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown size={13} /></button>
                <button className="adm-icon" onClick={() => del(im)} aria-label="Delete"><Trash2 size={13} /></button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {toast.node}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// Client galleries (private uploads, watermarked previews, passwords)
// ════════════════════════════════════════════════════════════════
async function watermark(file: File): Promise<{ orig: Blob; preview: Blob; width: number; height: number }> {
  const { blob: orig, width, height } = await compressImage(file, 4000, 0.92);
  const bmp = await createImageBitmap(orig);
  const scale = Math.min(1, 1600 / Math.max(width, height));
  const w = Math.round(width * scale), h = Math.round(height * scale);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  g.drawImage(bmp, 0, 0, w, h);
  // diagonal tiled watermark baked into the preview pixels
  const size = Math.max(18, Math.round(w / 22));
  g.font = `500 ${size}px Inter, Arial, sans-serif`;
  g.fillStyle = "rgba(255,255,255,0.32)";
  g.strokeStyle = "rgba(0,0,0,0.12)";
  g.lineWidth = 1;
  g.translate(w / 2, h / 2);
  g.rotate(-Math.PI / 6);
  const text = "BALLOON CONNECT · PREVIEW";
  const step = size * 5;
  for (let y = -h; y < h; y += step) for (let x = -w; x < w; x += g.measureText(text).width + size * 2) { g.fillText(text, x, y); g.strokeText(text, x, y); }
  const preview = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("encode_failed"))), "image/jpeg", 0.82));
  return { orig, preview, width, height };
}

const GALLERY_COLS = "id, booking_id, access_ref, title, status, allow_download, watermark_previews, album_limit, expires_at, created_at";

export function Galleries({ canWrite, bookings }: { canWrite: boolean; bookings: { value: string; label: string; ref: string }[] }) {
  return (
    <div>
      <Crud
        table="galleries"
        title="Client Galleries"
        select={GALLERY_COLS}
        order={[{ key: "created_at", asc: false }]}
        canWrite={canWrite}
        defaults={{ status: "preparing", allow_download: false, watermark_previews: true, access_ref: "BCP-G" + Math.random().toString(36).slice(2, 8).toUpperCase() }}
        fields={[
          { key: "title", label: "Gallery title", required: true, hint: "e.g. Priya & Arun — Wedding" },
          { key: "access_ref", label: "Gallery reference (customer enters this)", required: true, hint: "Use the booking reference or keep the generated one. Letters, numbers and dashes." },
          { key: "booking_id", label: "Booking", type: "select", options: bookings },
          { key: "status", label: "Delivery status", type: "select", required: true, options: GALLERY_STATUSES.map(([value, label]) => ({ value, label })) },
          { key: "album_limit", label: "Album photo limit", type: "number", hint: "Optional — from the package" },
          { key: "expires_at", label: "Access expires", type: "datetime" },
          { key: "watermark_previews", label: "Watermarked previews", type: "bool", hint: "Show watermarked previews to the customer" },
          { key: "allow_download", label: "Allow downloads", type: "bool", hint: "Originals downloadable once status is Delivered" },
        ]}
        columns={[
          { key: "access_ref", label: "Reference", render: (r) => <span className="font-mono text-xs">{String(r.access_ref)}</span> },
          { key: "title", label: "Title" },
          { key: "status", label: "Status", render: (r) => <Badge tone={r.status === "selection_submitted" ? "new" : r.status === "delivered" ? "ok" : "neutral"}>{label(GALLERY_STATUSES, r.status)}</Badge> },
          { key: "allow_download", label: "Downloads", render: (r) => (r.allow_download ? "Allowed" : "Off") },
        ]}
        omitOnSave={[]}
        extra={(row) => <GalleryManager key={String(row.id)} gallery={row} canWrite={canWrite} />}
      />
      <p className="mt-4 text-xs text-mute">Customers open their gallery at <b>/client-gallery</b> with the reference and the password you set. Photos are stored privately; customers only ever receive short-lived signed links to their own gallery.</p>
    </div>
  );
}

function GalleryManager({ gallery, canWrite }: { gallery: Row; canWrite: boolean }) {
  const db = supabaseBrowser()!;
  const [imgs, setImgs] = useState<Row[]>([]);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [sel, setSel] = useState<Row[]>([]);
  const [busy, setBusy] = useState("");
  const [pw, setPw] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const gid = gallery.id as string;

  const load = useCallback(async () => {
    const [{ data: im }, { data: s }] = await Promise.all([
      db.from("gallery_images").select("*").eq("gallery_id", gid).order("sort").order("created_at"),
      db.from("gallery_selections").select("image_id, kind").eq("gallery_id", gid),
    ]);
    const list = (im as Row[]) ?? [];
    setImgs(list);
    setSel((s as Row[]) ?? []);
    const paths = list.map((i) => String(i.preview_path ?? i.path));
    if (paths.length) {
      const { data } = await db.storage.from("galleries").createSignedUrls(paths, 600);
      setThumbs(Object.fromEntries(list.map((i, k) => [String(i.id), data?.[k]?.signedUrl ?? ""])));
    }
  }, [db, gid]);
  useEffect(() => { load(); }, [load]);

  const upload = async (files: FileList) => {
    const list = Array.from(files);
    let sort = imgs.length;
    for (let i = 0; i < list.length; i++) {
      setBusy(`Processing ${i + 1} of ${list.length}…`);
      try {
        const { orig, preview, width, height } = await watermark(list[i]);
        const id = crypto.randomUUID();
        const path = `${gid}/original/${id}.webp`;
        const preview_path = `${gid}/preview/${id}.jpg`;
        const a = await db.storage.from("galleries").upload(path, orig, { contentType: "image/webp" });
        if (a.error) throw a.error;
        const b = await db.storage.from("galleries").upload(preview_path, preview, { contentType: "image/jpeg" });
        if (b.error) throw b.error;
        const base = list[i].name.replace(/\.[^.]+$/, "");
        const { error } = await db.from("gallery_images").insert({ gallery_id: gid, path, preview_path, filename: `${base}.webp`, width, height, sort: sort++ });
        if (error) throw error;
      } catch (e) { toast.show(`${list[i].name}: ${friendlyError(e)}`, true); }
    }
    setBusy("");
    load();
  };

  const del = async (im: Row) => {
    if (!confirm("Delete this photo from the gallery?")) return;
    await db.storage.from("galleries").remove([String(im.path), String(im.preview_path)].filter(Boolean));
    const { error } = await db.from("gallery_images").delete().eq("id", im.id as string);
    if (error) toast.show(friendlyError(error), true);
    load();
  };

  const setPassword = async () => {
    if (pw.length < 8) return toast.show("Use at least 8 characters.", true);
    const { error } = await db.rpc("set_gallery_password", { p_gallery: gid, p_password: pw });
    if (error) return toast.show(friendlyError(error), true);
    toast.show("Password set. Share it with the customer privately.");
  };
  const genPw = () => setPw(Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join(""));

  const favs = new Set(sel.filter((s) => s.kind === "favourite").map((s) => s.image_id));
  const album = new Set(sel.filter((s) => s.kind === "album").map((s) => s.image_id));
  const albumNames = imgs.filter((i) => album.has(i.id)).map((i) => String(i.filename));

  return (
    <div className="space-y-8">
      {canWrite && (
        <section>
          <h3 className="font-display text-xl">Access password</h3>
          <p className="mt-1 text-xs text-mute">Stored encrypted (bcrypt). It can't be viewed later — only reset.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input className="adm-input !w-64 font-mono" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password (8+ characters)" aria-label="Gallery password" />
            <button className="adm-btn" onClick={genPw}><KeyRound size={14} /> Generate</button>
            <button className="adm-btn adm-btn-dark" onClick={setPassword} disabled={!pw}>Set password</button>
            {pw && <button className="adm-btn" onClick={() => { navigator.clipboard.writeText(`Your BCP gallery: ${location.origin}/client-gallery/\nReference: ${gallery.access_ref}\nPassword: ${pw}`); toast.show("Copied login details."); }}><ClipboardCopy size={14} /> Copy details</button>}
          </div>
        </section>
      )}

      <section>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl">Photos ({imgs.length})</h3>
          {canWrite && <button className="adm-btn" disabled={!!busy} onClick={() => file.current?.click()}>{busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} {busy || "Upload photos"}</button>}
          <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { if (e.target.files?.length) upload(e.target.files); e.target.value = ""; }} />
        </div>
        <p className="mt-1 text-xs text-mute">Each upload stores a private original and a watermarked 1600px preview (made in your browser). Keep this tab open while uploading.</p>
        <p className="mt-3 text-sm">Favourites: <b>{favs.size}</b> · Album selections: <b>{album.size}</b>{gallery.album_limit ? ` / ${gallery.album_limit}` : ""}</p>
        {albumNames.length > 0 && (
          <button className="adm-btn mt-2" onClick={() => { navigator.clipboard.writeText(albumNames.join("\n")); toast.show("Album file names copied."); }}><ClipboardCopy size={14} /> Copy album file names</button>
        )}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {imgs.map((im) => (
            <div key={String(im.id)} className="group relative aspect-square overflow-hidden rounded bg-bone">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {thumbs[String(im.id)] && <img src={thumbs[String(im.id)]} alt={String(im.filename)} className="h-full w-full object-cover" />}
              <div className="absolute left-1 top-1 flex gap-1 text-[10px]">
                {favs.has(im.id) && <span className="rounded bg-flame px-1.5 text-white">♥</span>}
                {album.has(im.id) && <span className="rounded bg-ink px-1.5 text-white">Album</span>}
              </div>
              {canWrite && <button className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-white/90 opacity-0 group-hover:opacity-100" onClick={() => del(im)} aria-label="Delete photo"><Trash2 size={12} /></button>}
            </div>
          ))}
        </div>
      </section>
      {toast.node}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// Website settings (key/value content + policies + Instagram tiles)
// ════════════════════════════════════════════════════════════════
const SETTING_FIELDS: Field[] = [
  { key: "hero_title", label: "Home hero headline" },
  { key: "hero_text", label: "Home hero description", type: "textarea" },
  { key: "hero_image", label: "Home hero photograph", type: "image" },
  { key: "about_title", label: "About headline" },
  { key: "about_text", label: "About text", type: "textarea" },
  { key: "booking_cta_title", label: "Booking call-to-action headline" },
  { key: "tagline", label: "Tagline" },
  { key: "description", label: "Business description (SEO)", type: "textarea" },
  ...Object.entries(POLICY_DEFAULTS).map(([k, v]) => ({ key: `policy_${k.replace(/-/g, "_")}`, label: `${v.title} (leave empty to use the default text)`, type: "textarea" as const })),
];

export function SettingsEditor({ canWrite }: { canWrite: boolean }) {
  const db = supabaseBrowser()!;
  const [vals, setVals] = useState<Record<string, unknown>>({});
  const [orig, setOrig] = useState<Record<string, unknown>>({});
  const [ig, setIg] = useState<{ url: string; link?: string; alt?: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    db.from("settings").select("key, value").then(({ data }) => {
      const m = Object.fromEntries(((data as Row[]) ?? []).map((r) => [r.key, r.value]));
      setVals(m); setOrig(m);
      setIg(Array.isArray(m.instagram_images) ? (m.instagram_images as typeof ig) : []);
    });
  }, [db]);

  const dirty = useMemo(() => SETTING_FIELDS.filter((f) => JSON.stringify(vals[f.key] ?? null) !== JSON.stringify(orig[f.key] ?? null)).map((f) => f.key), [vals, orig]);
  const igDirty = JSON.stringify(ig) !== JSON.stringify(orig.instagram_images ?? []);

  const save = async () => {
    setSaving(true);
    const rows = dirty.map((k) => ({ key: k, value: vals[k] ?? null }));
    if (igDirty) rows.push({ key: "instagram_images", value: ig });
    const { error } = await db.from("settings").upsert(rows.map((r) => ({ ...r, value: r.value === null ? "" : r.value })));
    setSaving(false);
    if (error) return toast.show(friendlyError(error), true);
    setOrig({ ...vals, instagram_images: ig });
    toast.show("Saved — the website updates within a minute.");
  };

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h1 className="font-display text-3xl">Website Settings</h1>
        {canWrite && <button className="adm-btn adm-btn-dark" disabled={saving || (!dirty.length && !igDirty)} onClick={save}>{saving && <Loader2 size={14} className="animate-spin" />} Save changes</button>}
      </div>
      <div className="grid gap-6 rounded-md border border-line bg-white p-6 sm:grid-cols-2">
        {SETTING_FIELDS.map((f) => (
          <div key={f.key} className={f.type === "textarea" || f.type === "image" ? "sm:col-span-2" : ""}>
            <label className="mb-1.5 block text-[11px] uppercase tracking-label text-mute">{f.label}</label>
            <FieldInput f={f} value={vals[f.key] ?? (f.key.startsWith("policy_") ? "" : (seed.settings as Record<string, unknown>)[f.key])} disabled={!canWrite} onChange={(v) => setVals((p) => ({ ...p, [f.key]: v }))} />
          </div>
        ))}
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-[11px] uppercase tracking-label text-mute">Instagram gallery tiles (up to 6)</label>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {ig.map((t, i) => (
              <div key={i} className="space-y-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.url} alt="" className="aspect-square w-full rounded object-cover" />
                <input className="adm-input !text-xs" placeholder="Post link" value={t.link ?? ""} disabled={!canWrite} onChange={(e) => setIg(ig.map((x, j) => (j === i ? { ...x, link: e.target.value } : x)))} />
                {canWrite && <button className="adm-btn !py-1 !text-xs" onClick={() => setIg(ig.filter((_, j) => j !== i))}>Remove</button>}
              </div>
            ))}
            {canWrite && ig.length < 6 && (
              <label className="grid aspect-square cursor-pointer place-items-center rounded border border-dashed border-line text-xs text-mute hover:border-ink">
                + Add
                <input type="file" accept="image/*" hidden onChange={async (e) => {
                  const f = e.target.files?.[0]; e.target.value = "";
                  if (!f) return;
                  try { const { url } = await uploadPublic(f, "instagram"); setIg((x) => [...x, { url, link: "", alt: "Instagram post" }]); } catch (x) { toast.show(friendlyError(x), true); }
                }} />
              </label>
            )}
          </div>
        </div>
      </div>
      {toast.node}
    </div>
  );
}
