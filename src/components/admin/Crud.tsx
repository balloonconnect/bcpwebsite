"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { FieldInput, slugify, type Field } from "./fields";

type Row = Record<string, unknown>;

export type CrudProps = {
  table: string;
  title: string;
  pk?: string;
  select?: string;
  fields: Field[];
  columns: { key: string; label: string; render?: (r: Row) => React.ReactNode }[];
  order?: { key: string; asc?: boolean }[];
  canWrite: boolean;
  defaults?: Row;
  searchKeys?: string[];
  /** extra UI for an existing row (e.g. image manager) */
  extra?: (row: Row, reload: () => void) => React.ReactNode;
  /** derive slug from title on create */
  slugFrom?: string;
  /** strip computed/joined keys before saving */
  omitOnSave?: string[];
  emptyText?: string;
  onSaved?: () => void;
};

export function useToast() {
  const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg(null), 3200);
    return () => clearTimeout(id);
  }, [msg]);
  const node = msg ? <p role="status" className={`fixed bottom-5 right-5 z-[200] rounded-md px-4 py-3 text-sm text-white shadow-lg ${msg.bad ? "bg-[#9B2C2C]" : "bg-ink"}`}>{msg.t}</p> : null;
  return { show: (t: string, bad = false) => setMsg({ t, bad }), node };
}

export const friendlyError = (e: unknown) => {
  const m = (e as { message?: string })?.message ?? String(e);
  if (/duplicate key/.test(m)) return "That slug / reference is already used — choose another.";
  if (/row-level security|permission denied|forbidden/i.test(m)) return "Your role doesn't allow this change.";
  if (/violates foreign key/.test(m)) return "This item is linked to other records and can't be removed yet.";
  if (/check constraint/.test(m)) return "One of the values isn't allowed — please check the form.";
  return m;
};

export default function Crud(p: CrudProps) {
  const db = supabaseBrowser()!;
  const pk = p.pk ?? "id";
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [edit, setEdit] = useState<Row | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState("");
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    let r = db.from(p.table).select(p.select ?? "*");
    for (const o of p.order ?? [{ key: "sort", asc: true }]) r = r.order(o.key, { ascending: o.asc ?? true });
    const { data, error } = await r.limit(1000);
    if (error) setErr(friendlyError(error));
    else { setRows((data as unknown as Row[]) ?? []); setErr(""); }
    setLoading(false);
  }, [db, p.table, p.select, p.order]);

  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => {
    if (!q.trim()) return rows;
    const s = q.toLowerCase();
    return rows.filter((r) => (p.searchKeys ?? p.columns.map((c) => c.key)).some((k) => String(r[k] ?? "").toLowerCase().includes(s)));
  }, [rows, q, p.searchKeys, p.columns]);

  const save = async () => {
    if (!edit) return;
    for (const f of p.fields) {
      const v = edit[f.key];
      if (f.required && (v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length))) return toast.show(`${f.label} is required.`, true);
    }
    setSaving(true);
    const body: Row = {};
    for (const f of p.fields) if (!f.readOnly) body[f.key] = edit[f.key] === "" ? null : edit[f.key];
    for (const k of p.omitOnSave ?? []) delete body[k];
    const res = isNew ? await db.from(p.table).insert(body).select(p.select ?? "*").single() : await db.from(p.table).update(body).eq(pk, edit[pk] as string).select(p.select ?? "*").single();
    setSaving(false);
    if (res.error) return toast.show(friendlyError(res.error), true);
    toast.show("Saved.");
    p.onSaved?.();
    await load();
    if (isNew) { setIsNew(false); setEdit(res.data as unknown as Row); } else setEdit(null);
  };

  const remove = async (r: Row) => {
    if (!confirm(`Delete "${r.title ?? r.name ?? r.ref ?? r[pk]}"? This can't be undone.`)) return;
    const { error } = await db.from(p.table).delete().eq(pk, r[pk] as string);
    if (error) return toast.show(friendlyError(error), true);
    toast.show("Deleted.");
    setEdit(null);
    load();
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl">{p.title}</h1>
        <div className="flex items-center gap-2">
          <label className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-mute" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="adm-input !w-48 !pl-8" aria-label={`Search ${p.title}`} />
          </label>
          {p.canWrite && (
            <button className="adm-btn adm-btn-dark" onClick={() => { setIsNew(true); setEdit({ ...(p.defaults ?? {}) }); }} data-testid="crud-new">
              <Plus size={14} /> New
            </button>
          )}
        </div>
      </div>

      {err && <p className="mb-4 rounded bg-[#FDECEC] p-3 text-sm text-[#9B2C2C]">{err}</p>}
      <div className="overflow-x-auto rounded-md border border-line bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-bone/60 text-left text-[11px] uppercase tracking-label text-mute">
            <tr>{p.columns.map((c) => <th key={c.key} className="px-4 py-3 font-normal">{c.label}</th>)}<th className="w-24" /></tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={p.columns.length + 1} className="p-8 text-center text-mute"><Loader2 className="mx-auto animate-spin" size={18} /></td></tr>
            ) : shown.length === 0 ? (
              <tr><td colSpan={p.columns.length + 1} className="p-8 text-center text-mute">{p.emptyText ?? "Nothing here yet."}</td></tr>
            ) : (
              shown.map((r) => (
                <tr key={String(r[pk])} className="border-t border-line hover:bg-bone/40">
                  {p.columns.map((c) => <td key={c.key} className="px-4 py-3 align-top">{c.render ? c.render(r) : String(r[c.key] ?? "—")}</td>)}
                  <td className="px-2 py-2 text-right">
                    <button className="adm-icon" onClick={() => { setIsNew(false); setEdit({ ...r }); }} aria-label="Edit"><Pencil size={14} /></button>
                    {p.canWrite && <button className="adm-icon" onClick={() => remove(r)} aria-label="Delete"><Trash2 size={14} /></button>}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {edit && (
        <div className="fixed inset-0 z-[150] flex justify-end bg-ink/30" onClick={() => setEdit(null)}>
          <aside className="flex h-full w-full max-w-[760px] flex-col bg-paper shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={isNew ? `New ${p.title}` : `Edit ${p.title}`}>
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="font-display text-2xl">{isNew ? "New" : "Edit"} · {p.title}</h2>
              <button className="adm-icon" onClick={() => setEdit(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-6">
              <div className="grid gap-5 sm:grid-cols-2">
                {p.fields.map((f) => (
                  <div key={f.key} className={f.full || ["textarea", "faqs", "list", "image"].includes(f.type ?? "") ? "sm:col-span-2" : ""}>
                    <label className="mb-1.5 block text-[11px] uppercase tracking-label text-mute">{f.label}{f.required && " *"}</label>
                    <FieldInput
                      f={f}
                      value={edit[f.key]}
                      disabled={!p.canWrite}
                      onChange={(v) => setEdit((e) => {
                        const n = { ...e!, [f.key]: v };
                        if (isNew && p.slugFrom && f.key === p.slugFrom && (!e!.slug || e!.slug === slugify(String(e![p.slugFrom] ?? "")))) n.slug = slugify(String(v ?? ""));
                        return n;
                      })}
                    />
                    {f.hint && f.type !== "bool" && <p className="mt-1 text-xs text-mute">{f.hint}</p>}
                  </div>
                ))}
              </div>
              {!isNew && p.extra && <div className="mt-8 border-t border-line pt-6">{p.extra(edit, load)}</div>}
            </div>
            {p.canWrite && (
              <div className="flex justify-between gap-3 border-t border-line px-6 py-4">
                {!isNew ? <button className="adm-btn text-[#9B2C2C]" onClick={() => remove(edit)}><Trash2 size={14} /> Delete</button> : <span />}
                <div className="flex gap-2">
                  <button className="adm-btn" onClick={() => setEdit(null)}>Cancel</button>
                  <button className="adm-btn adm-btn-dark" onClick={save} disabled={saving} data-testid="crud-save">{saving && <Loader2 size={14} className="animate-spin" />} Save</button>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
      {toast.node}
    </div>
  );
}
