"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/browser";

export type Option = { value: string; label: string };
export type Field = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "bool" | "select" | "date" | "datetime" | "list" | "faqs" | "image" | "slug" | "email";
  options?: Option[] | (() => Option[]);
  required?: boolean;
  hint?: string;
  full?: boolean; // span both columns
  readOnly?: boolean;
};

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

/** Downscale + re-encode to WebP before upload (keeps the portfolio fast). */
export async function compressImage(file: File, max = 2400, quality = 0.86): Promise<{ blob: Blob; width: number; height: number }> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  c.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("encode_failed"))), "image/webp", quality));
  return { blob, width: w, height: h };
}

export async function uploadPublic(file: File, folder = "uploads") {
  const db = supabaseBrowser()!;
  const { blob, width, height } = await compressImage(file);
  const path = `${folder}/${crypto.randomUUID()}.webp`;
  const { error } = await db.storage.from("portfolio").upload(path, blob, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
  if (error) throw error;
  return { url: db.storage.from("portfolio").getPublicUrl(path).data.publicUrl, width, height };
}

function ImageInput({ value, onChange, disabled }: { value: string | null; onChange: (v: string | null) => void; disabled?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-20 w-28 overflow-hidden rounded border border-line bg-bone">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value && <img src={value} alt="" className="h-full w-full object-cover" />}
      </div>
      <div className="space-y-1">
        <div className="flex gap-2">
          <button type="button" disabled={busy || disabled} onClick={() => ref.current?.click()} className="adm-btn">{busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} {value ? "Replace" : "Upload"}</button>
          {value && !disabled && <button type="button" onClick={() => onChange(null)} className="adm-btn"><X size={14} /> Remove</button>}
        </div>
        {err && <p className="text-xs text-accent">{err}</p>}
      </div>
      <input ref={ref} type="file" accept="image/*" hidden onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        setBusy(true); setErr("");
        try { onChange((await uploadPublic(f)).url); } catch (x) { setErr((x as Error).message || "Upload failed"); }
        setBusy(false);
      }} />
    </div>
  );
}

function FaqInput({ value, onChange, disabled }: { value: { q: string; a: string }[]; onChange: (v: { q: string; a: string }[]) => void; disabled?: boolean }) {
  const list = Array.isArray(value) ? value : [];
  const upd = (i: number, k: "q" | "a", v: string) => onChange(list.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const move = (i: number, d: number) => { const n = [...list]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); onChange(n); };
  return (
    <div className="space-y-3">
      {list.map((f, i) => (
        <div key={i} className="rounded border border-line p-3">
          <input className="adm-input" placeholder="Question" value={f.q} onChange={(e) => upd(i, "q", e.target.value)} disabled={disabled} />
          <textarea className="adm-input mt-2" rows={2} placeholder="Answer" value={f.a} onChange={(e) => upd(i, "a", e.target.value)} disabled={disabled} />
          {!disabled && (
            <div className="mt-2 flex gap-1">
              <button type="button" className="adm-icon" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp size={13} /></button>
              <button type="button" className="adm-icon" disabled={i === list.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown size={13} /></button>
              <button type="button" className="adm-icon" onClick={() => onChange(list.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 size={13} /></button>
            </div>
          )}
        </div>
      ))}
      {!disabled && <button type="button" className="adm-btn" onClick={() => onChange([...list, { q: "", a: "" }])}><Plus size={14} /> Add question</button>}
    </div>
  );
}

export function FieldInput({ f, value, onChange, disabled }: { f: Field; value: unknown; onChange: (v: unknown) => void; disabled?: boolean }) {
  const ro = disabled || f.readOnly;
  const opts = typeof f.options === "function" ? f.options() : f.options ?? [];
  switch (f.type) {
    case "textarea":
      return <textarea className="adm-input" rows={f.key === "body" || f.key.startsWith("policy") ? 14 : 4} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} disabled={ro} />;
    case "number":
      return <input type="number" step="any" min={0} className="adm-input" value={value === null || value === undefined ? "" : String(value)} onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))} disabled={ro} />;
    case "bool":
      return (
        <label className="inline-flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} disabled={ro} className="h-4 w-4 accent-[#B4520F]" /> {f.hint ?? "Yes"}
        </label>
      );
    case "select":
      return (
        <select className="adm-input" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value || null)} disabled={ro}>
          {!f.required && <option value="">—</option>}
          {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
    case "date":
      return <input type="date" className="adm-input" value={(value as string)?.slice(0, 10) ?? ""} onChange={(e) => onChange(e.target.value || null)} disabled={ro} />;
    case "datetime":
      return <input type="datetime-local" className="adm-input" value={value ? new Date(value as string).toISOString().slice(0, 16) : ""} onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : null)} disabled={ro} />;
    case "list":
      return <textarea className="adm-input" rows={4} placeholder="One per line" value={Array.isArray(value) ? (value as string[]).join("\n") : ""} onChange={(e) => onChange(e.target.value.split("\n").map((x) => x.trim()).filter(Boolean))} disabled={ro} />;
    case "faqs":
      return <FaqInput value={value as { q: string; a: string }[]} onChange={onChange} disabled={ro} />;
    case "image":
      return <ImageInput value={(value as string) ?? null} onChange={onChange} disabled={ro} />;
    case "slug":
      return <input className="adm-input font-mono" value={(value as string) ?? ""} onChange={(e) => onChange(slugify(e.target.value))} disabled={ro} />;
    default:
      return <input type={f.type === "email" ? "email" : "text"} className="adm-input" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} disabled={ro} />;
  }
}
