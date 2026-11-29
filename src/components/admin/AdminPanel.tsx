"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { SplitText } from "../AnimationWrapper";
import { inr } from "@/lib/account/api";
import { buildOrderPdf, docFileName, downloadBlob, whatsappLink, whatsappMessage, type DocKind } from "@/lib/account/documents";
import { GOOGLE_CLIENT_ID, STATUS_TEXT, decide, getProof, listOrders, saveOrder, setStage, type AdminOrder, type OrderForm } from "@/lib/admin/api";

const KEY = "bcp-admin-idtoken";
const store = {
  get: () => { try { return sessionStorage.getItem(KEY); } catch { return null; } },
  set: (v: string) => { try { sessionStorage.setItem(KEY, v); } catch { /* private mode */ } },
  del: () => { try { sessionStorage.removeItem(KEY); } catch { /* private mode */ } },
};

type G = { accounts: { id: { initialize: (o: unknown) => void; renderButton: (el: HTMLElement, o: unknown) => void; disableAutoSelect: () => void } } };
declare global { interface Window { google?: G } }

const FILTERS = [
  { id: "all", label: "All" },
  { id: "PENDING", label: "Needs review" },
  { id: "NEEDS_CORRECTION", label: "Needs correction" },
  { id: "PARTIALLY_PAID", label: "Part paid" },
  { id: "NOT_SUBMITTED", label: "Unpaid" },
  { id: "APPROVED", label: "Paid" },
] as const;

const EMPTY: OrderForm = { existing: false, reference: "", customerName: "", phone: "", email: "", eventType: "", eventDate: "", packageName: "", packageDetails: "", packageTotal: "", items: [], paid: "0", stage: "", driveUrl: "" };

export default function AdminPanel() {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [stages, setStages] = useState<string[]>([]);
  const [nextRef, setNextRef] = useState("");
  const [admin, setAdmin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [form, setForm] = useState<OrderForm | null>(null);

  const signOut = useCallback(() => {
    store.del();
    setToken(null);
    setOrders([]);
    window.google?.accounts.id.disableAutoSelect();
  }, []);

  const load = useCallback(async (t: string) => {
    setLoading(true);
    setError("");
    try {
      const d = await listOrders(t);
      setOrders(d.orders);
      setStages(d.stages);
      setNextRef(d.nextRef || "");
      setAdmin(d.admin);
    } catch (e) {
      const err = e as Error & { code?: string };
      if (err.code === "unauthorized" || err.code === "forbidden") {
        store.del();
        setToken(null);
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = store.get();
    if (t) { setToken(t); load(t); }
    setReady(true);
  }, [load]);

  const onCredential = useCallback((idToken: string) => {
    store.set(idToken);
    setToken(idToken);
    load(idToken);
  }, [load]);

  const visible = useMemo(() => {
    const s = q.trim().toLowerCase();
    return orders.filter((o) => (filter === "all" || o.status === filter) && (!s || [o.reference, o.customerName, o.phone, o.eventType].some((v) => (v || "").toLowerCase().includes(s))));
  }, [orders, filter, q]);
  const current = orders.find((o) => o.reference === sel) || null;
  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.id, f.id === "all" ? orders.length : orders.filter((o) => o.status === f.id).length])), [orders]);

  const replaceOrder = (o: AdminOrder) => setOrders((list) => (list.some((x) => x.reference === o.reference) ? list.map((x) => (x.reference === o.reference ? o : x)) : [o, ...list]));

  return (
    <div className="px-[var(--gutter)] pb-24 pt-[calc(var(--header-h)+3rem)]">
      <div className="mx-auto max-w-[1200px]">
        <p className="eyebrow">Studio</p>
        <h1 className="display-l mt-3 font-display"><SplitText text="Orders" /></h1>

        {!ready ? null : !token ? (
          <SignIn onCredential={onCredential} error={error} />
        ) : (
          <div className="mt-10" data-testid="admin-root">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
              <p className="text-[13px] text-mute">Signed in as <span className="text-ink">{admin}</span></p>
              <div className="flex flex-wrap gap-3">
                <button type="button" className="btn-primary" onClick={() => { setForm({ ...EMPTY }); setSel(null); }} data-testid="admin-new"><Plus className="h-4 w-4" aria-hidden /> New order</button>
                <button type="button" className="btn-ghost" onClick={() => load(token)}>Refresh</button>
                <button type="button" className="link-line self-center" onClick={signOut}>Sign out</button>
              </div>
            </div>
            {error && <p role="alert" className="mt-4 text-[14px] text-flame-strong">{error}</p>}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {FILTERS.map((f) => (
                <button key={f.id} type="button" onClick={() => setFilter(f.id)} aria-pressed={filter === f.id}
                  className={`rounded-full border px-4 py-2 text-[12px] uppercase tracking-label transition-colors ${filter === f.id ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}>
                  {f.label} <span className="opacity-60">{counts[f.id]}</span>
                </button>
              ))}
              <input aria-label="Search orders" className="field-box !h-11 w-full max-w-[280px]" placeholder="Search name, phone, reference" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>

            <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_1.1fr]">
              <ul className="divide-y divide-line border-y border-line" data-testid="admin-list">
                {loading && <li className="flex items-center gap-3 py-6 text-mute"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading…</li>}
                {!loading && visible.length === 0 && <li className="py-6 text-mute">No orders here.</li>}
                {visible.map((o) => (
                  <li key={o.reference}>
                    <button type="button" onClick={() => { setSel(o.reference); setForm(null); }} aria-current={sel === o.reference} data-testid="admin-row"
                      className={`flex w-full items-center justify-between gap-4 px-2 py-4 text-left transition-colors hover:bg-ink/[0.03] ${sel === o.reference ? "bg-ink/[0.04]" : ""}`}>
                      <span className="min-w-0">
                        <span className="block truncate font-display text-[1.2rem]">{o.customerName}</span>
                        <span className="block text-[13px] text-mute">{o.reference} · {o.eventType}{o.eventDate ? ` · ${o.eventDate}` : ""}</span>
                      </span>
                      <span className="shrink-0 text-right text-[12px]">
                        <span className="block uppercase tracking-label">{STATUS_TEXT[o.status]}</span>
                        <span className="block text-mute">Balance {inr(o.balance)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>

              <div>
                {form ? (
                  <OrderEditor key={form.reference || "new"} token={token} stages={stages} nextRef={nextRef} initial={form} onCancel={() => setForm(null)}
                    onSaved={(o) => { replaceOrder(o); setForm(null); setSel(o.reference); setNextRef((n) => (n && o.reference === n ? n.replace(/(\d+)$/, (d) => String(Number(d) + 1).padStart(d.length, "0")) : n)); }} />
                ) : current ? (
                  <Detail key={current.reference} token={token} order={current} stages={stages} onChange={replaceOrder}
                    onEdit={() => setForm({ existing: true, reference: current.reference, customerName: current.customerName, phone: current.phone, email: current.email, eventType: current.eventType, eventDate: current.eventDateRaw, packageName: current.packageName || "", packageDetails: (current.packageDetails || []).join("\n"), packageTotal: String(current.packageTotal ?? current.total), items: (current.items || []).map((i) => ({ name: i.name, qty: String(i.qty), price: String(i.price) })), paid: String(current.paid), stage: current.stage, driveUrl: current.driveUrl })} />
                ) : (
                  <p className="text-mute">Select an order to review payments, update progress or edit details.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ───────────────────────────── sign in ───────────────────────────── */

function SignIn({ onCredential, error }: { onCredential: (t: string) => void; error: string }) {
  const btn = useRef<HTMLDivElement>(null);
  const cb = useRef(onCredential);
  cb.current = onCredential;
  useEffect(() => {
    const init = () => {
      if (!window.google || !btn.current) return;
      window.google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: (r: { credential: string }) => cb.current(r.credential) });
      window.google.accounts.id.renderButton(btn.current, { theme: "outline", size: "large", text: "signin_with", shape: "rectangular" });
    };
    if (window.google) { init(); return; }
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = init;
    document.head.appendChild(s);
  }, []);
  return (
    <div className="mt-10 max-w-[520px]" data-testid="admin-signin">
      <p className="lead text-mute">Sign in with the Google account that is allowed to manage orders.</p>
      <div ref={btn} className="mt-8 min-h-[44px]" />
      {error && <p role="alert" className="mt-6 text-[14px] text-flame-strong">{error}</p>}
    </div>
  );
}

/* ───────────────────────────── order detail ───────────────────────────── */

function Detail({ token, order, stages, onChange, onEdit }: { token: string; order: AdminOrder; stages: string[]; onChange: (o: AdminOrder) => void; onEdit: () => void }) {
  const [stageBusy, setStageBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const changeStage = async (stage: string) => {
    setStageBusy(true);
    setMsg("");
    try {
      await setStage(token, order.reference, stage);
      onChange({ ...order, stage });
      setMsg("Progress updated.");
    } catch (e) { setMsg((e as Error).message); } finally { setStageBusy(false); }
  };
  return (
    <section aria-label={`Order ${order.reference}`} data-testid="admin-detail">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-[1.75rem] leading-tight">{order.customerName}</h2>
          <p className="mt-1 text-[13px] text-mute"><button type="button" className="underline decoration-line underline-offset-2" title="Copy reference" onClick={() => { try { void navigator.clipboard.writeText(order.reference); } catch { /* ignore */ } }} data-testid="admin-copy-ref">{order.reference}</button> · {order.phone}{order.email ? ` · ${order.email}` : ""}</p>
        </div>
        <button type="button" className="link-line shrink-0" onClick={onEdit} data-testid="admin-edit">Edit</button>
      </div>
      <dl className="mt-6 divide-y divide-line border-y border-line text-[15px]">
        {[["Event", `${order.eventType}${order.eventDate ? ` · ${order.eventDate}` : ""}`], ["Total", inr(order.total)], ["Paid", inr(order.paid)], ["Balance", inr(order.balance)], ["Status", STATUS_TEXT[order.status]]].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-6 py-3"><dt className="text-mute">{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>

      <PackageAndDocs order={order} />

      <div className="mt-8">
        <label htmlFor="stage" className="label">Progress stage (shown to the customer)</label>
        <select id="stage" className="field-box mt-2" value={order.stage || "Booked"} disabled={stageBusy} onChange={(e) => changeStage(e.target.value)} data-testid="admin-stage">
          {stages.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        {msg && <p className="mt-2 text-[13px] text-mute" role="status">{msg}</p>}
        {order.stage !== "Delivered" && order.deliveryBlockers && order.deliveryBlockers.length > 0 && (
          <div className="mt-4 rounded-[4px] border border-line p-4 text-[13px]" data-testid="admin-blockers">
            <p className="label">Blocking “Delivered”</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-mute">{order.deliveryBlockers.map((b) => <li key={b}>{b}</li>)}</ul>
          </div>
        )}
      </div>

      {order.milestones && (
        <ul className="mt-8 divide-y divide-line border-y border-line text-[14px]" aria-label="Payment plan" data-testid="admin-milestones">
          {order.milestones.map((m) => (
            <li key={m.key} className="flex justify-between gap-4 py-2.5">
              <span>{m.pct}% · {m.label}</span>
              <span className="text-mute">{inr(m.amount)} · {m.status === "paid" ? "Paid" : m.status === "proof_pending" ? "Proof pending" : m.status === "due" ? "Due now" : "Upcoming"}</span>
            </li>
          ))}
        </ul>
      )}

      {order.ledger.length > 0 && (
        <ul className="mt-8 space-y-2 text-[14px] text-mute" aria-label="Verified payments">
          {order.ledger.map((l, i) => <li key={i} className="flex justify-between gap-4"><span>Verified {new Date(l.at).toLocaleDateString("en-IN")} · UTR …{l.utr} · {l.by}</span><span className="text-ink">{inr(l.amount)}</span></li>)}
        </ul>
      )}

      {order.status === "PENDING" && <Review token={token} order={order} onChange={onChange} />}
    </section>
  );
}

function Review({ token, order, onChange }: { token: string; order: AdminOrder; onChange: (o: AdminOrder) => void }) {
  const [proof, setProof] = useState("");
  const [amount, setAmount] = useState(String(order.claimedAmount || order.balance));
  const [drive, setDrive] = useState(order.driveUrl || "");
  const [note, setNote] = useState("");
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const loadProof = async () => {
    setErr("");
    try { const p = await getProof(token, order.reference); setProof(`data:${p.mime};base64,${p.data}`); } catch (e) { setErr((e as Error).message); }
  };
  const act = async (decision: "approve" | "reject") => {
    setBusy(true);
    setErr("");
    try {
      const r = await decide(token, decision === "approve"
        ? { ref: order.reference, decision, verified, verifiedAmount: Number(amount), driveUrl: drive, note }
        : { ref: order.reference, decision, note });
      onChange({ ...order, ...r.order });
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  return (
    <div className="mt-8 rounded-[4px] border border-line p-6" data-testid="admin-review">
      <p className="label">Payment to review</p>
      <p className="mt-2 text-[15px]">Customer says they paid <strong className="font-normal">{inr(order.claimedAmount || order.balance)}</strong> · UTR …{order.utr}</p>
      {order.duplicateUtrRefs.length > 0 && <p className="mt-2 text-[13px] text-flame-strong">This UTR also appears on: {order.duplicateUtrRefs.join(", ")}</p>}
      {order.hasProof && !proof && <button type="button" className="btn-ghost mt-4" onClick={loadProof}>View screenshot</button>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {proof && <img src={proof} alt="Payment screenshot" className="mt-4 max-h-[420px] w-auto rounded-[4px] border border-line" />}
      <div className="mt-6 grid gap-4">
        <div>
          <label htmlFor="rv-amount" className="label">Amount you received (₹)</label>
          <input id="rv-amount" className="field-box mt-2" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div>
          <label htmlFor="rv-drive" className="label">Photos Google Drive link (needed when this pays the 50% Photo delivery milestone)</label>
          <input id="rv-drive" className="field-box mt-2" placeholder="https://drive.google.com/…" value={drive} onChange={(e) => setDrive(e.target.value)} />
        </div>
        <div>
          <label htmlFor="rv-note" className="label">Note to customer (required to reject)</label>
          <input id="rv-note" className="field-box mt-2" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <label className="flex items-center gap-3 text-[14px]"><input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} data-testid="admin-verified" /> I checked this payment in my bank / UPI app</label>
      </div>
      {err && <p role="alert" className="mt-4 text-[14px] text-flame-strong" data-testid="admin-review-error">{err}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="btn-primary" disabled={busy} onClick={() => act("approve")} data-testid="admin-approve">Approve</button>
        <button type="button" className="btn-ghost" disabled={busy} onClick={() => act("reject")} data-testid="admin-reject">Ask for correction</button>
      </div>
    </div>
  );
}

/* ───────────────────────────── create / edit ───────────────────────────── */

function OrderEditor({ token, stages, nextRef, initial, onSaved, onCancel }: { token: string; stages: string[]; nextRef: string; initial: OrderForm; onSaved: (o: AdminOrder) => void; onCancel: () => void }) {
  const [f, setF] = useState<OrderForm>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (k: keyof OrderForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try { const r = await saveOrder(token, f); onSaved(r.order); } catch (x) { setErr((x as Error).message); setBusy(false); }
  };
  const setItem = (i: number, patch: Partial<OrderForm["items"][number]>) => setF((p) => ({ ...p, items: p.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) }));
  const num = (v: string) => { const n = Number(String(v).replace(/[,\s₹]/g, "")); return Number.isFinite(n) ? n : 0; };
  const grandTotal = num(f.packageTotal) + f.items.reduce((n, it) => n + num(it.qty) * num(it.price), 0);
  const field = (k: keyof OrderForm, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`of-${k}`} className="label">{label}</label>
      <input id={`of-${k}`} className="field-box mt-2" value={f[k] as string} onChange={set(k)} {...props} />
    </div>
  );
  return (
    <form onSubmit={submit} className="grid gap-5" data-testid="admin-form">
      <h2 className="font-display text-[1.75rem]">{f.existing ? `Edit ${f.reference}` : "New order"}</h2>
      {!f.existing && field("reference", "Booking reference", { placeholder: nextRef ? `Auto: ${nextRef}` : "Auto-generated", autoCapitalize: "characters" })}
      {!f.existing && <p className="-mt-3 text-[13px] text-mute" data-testid="admin-ref-hint">Leave blank and the next reference{nextRef ? ` (${nextRef})` : ""} is generated automatically. The customer signs in with it and their mobile number.</p>}
      {field("customerName", "Customer name")}
      {field("phone", "Mobile number", { type: "tel", inputMode: "tel", placeholder: "98765 43210" })}
      {field("email", "Email (optional)", { type: "email" })}
      {field("eventType", "Event type", { placeholder: "Wedding, Baby shoot…" })}
      {field("eventDate", "Event date", { type: "date" })}
      {field("packageName", "Package name (shown to the customer)", { placeholder: "Baby Shoot Gold" })}
      <div>
        <label htmlFor="of-packageDetails" className="label">Package details — one inclusion per line</label>
        <textarea id="of-packageDetails" className="field-box mt-2 min-h-[110px]" value={f.packageDetails} onChange={(e) => setF((p) => ({ ...p, packageDetails: e.target.value }))} placeholder={"2 hour shoot\n30 edited photos\nPrivate online gallery"} />
      </div>
      {field("packageTotal", "Package price (₹)", { inputMode: "decimal" })}

      <fieldset className="grid gap-3" data-testid="admin-items">
        <legend className="label">Additional items (extra album sheets, frames…) — added to the final 10%</legend>
        {f.items.map((it, i) => (
          <div key={i} className="grid grid-cols-[1fr_64px_96px_auto] items-end gap-2" data-testid="admin-item-row">
            <div><label htmlFor={`it-name-${i}`} className="sr-only">Item name</label><input id={`it-name-${i}`} className="field-box" placeholder="Item name" value={it.name} onChange={(e) => setItem(i, { name: e.target.value })} /></div>
            <div><label htmlFor={`it-qty-${i}`} className="sr-only">Quantity</label><input id={`it-qty-${i}`} className="field-box" inputMode="numeric" placeholder="Qty" value={it.qty} onChange={(e) => setItem(i, { qty: e.target.value })} /></div>
            <div><label htmlFor={`it-price-${i}`} className="sr-only">Price each</label><input id={`it-price-${i}`} className="field-box" inputMode="decimal" placeholder="Price ₹" value={it.price} onChange={(e) => setItem(i, { price: e.target.value })} /></div>
            <button type="button" className="link-line pb-3 text-[13px]" onClick={() => setF((p) => ({ ...p, items: p.items.filter((_, j) => j !== i) }))} aria-label={`Remove item ${i + 1}`}>Remove</button>
          </div>
        ))}
        <button type="button" className="btn-ghost w-fit !min-h-[40px] !px-4" onClick={() => setF((p) => ({ ...p, items: [...p.items, { name: "", qty: "1", price: "" }] }))} data-testid="admin-add-item"><Plus className="mr-1 inline h-4 w-4" />Add item</button>
      </fieldset>

      <div className="flex justify-between border-y border-line py-3 text-[15px]" data-testid="admin-total-calc">
        <span className="text-mute">Order total (package + additional items)</span>
        <span>{inr(grandTotal)}</span>
      </div>
      {field("paid", "Paid so far (₹)", { inputMode: "decimal" })}
      <div>
        <label htmlFor="of-stage" className="label">Progress stage</label>
        <select id="of-stage" className="field-box mt-2" value={f.stage} onChange={set("stage")}>
          <option value="">Not set</option>
          {stages.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {field("driveUrl", "Photos Google Drive link (optional)", { placeholder: "https://drive.google.com/…" })}
      {err && <p role="alert" className="text-[14px] text-flame-strong" data-testid="admin-form-error">{err}</p>}
      <div className="flex gap-3">
        <button type="submit" className="btn-primary" disabled={busy} data-testid="admin-save">{busy ? "Saving…" : f.existing ? "Save changes" : "Create order"}</button>
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}


/* ─────────────── package, additional items, documents, WhatsApp ─────────────── */

function PackageAndDocs({ order }: { order: AdminOrder }) {
  const [busy, setBusy] = useState<DocKind | "">("");
  const [err, setErr] = useState("");
  const download = async (kind: DocKind) => {
    setBusy(kind);
    setErr("");
    try { downloadBlob(await buildOrderPdf(order, kind, { phone: order.phone, email: order.email }), docFileName(kind, order.reference)); } catch { setErr("Could not prepare the PDF. Please try again."); } finally { setBusy(""); }
  };
  const wa = (kind: DocKind | "reminder") => whatsappLink(order.phone, whatsappMessage(order, kind));
  return (
    <div className="mt-8" data-testid="admin-package">
      <p className="label">Package</p>
      <p className="mt-2 text-[15px]">{order.packageName || <span className="text-mute">No package name set — use Edit.</span>} <span className="text-mute">· {inr(order.packageTotal ?? order.total)}</span></p>
      {order.packageDetails && order.packageDetails.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[14px] text-mute">{order.packageDetails.map((d) => <li key={d}>{d}</li>)}</ul>
      )}
      {order.items && order.items.length > 0 && (
        <ul className="mt-4 divide-y divide-line border-y border-line text-[14px]" aria-label="Additional items" data-testid="admin-item-list">
          {order.items.map((it, i) => <li key={i} className="flex justify-between gap-4 py-2"><span>{it.name} <span className="text-mute">× {it.qty} @ {inr(it.price)}</span></span><span>{inr(it.amount)}</span></li>)}
        </ul>
      )}
      <div className="mt-5 flex flex-wrap gap-2.5" data-testid="admin-docs">
        <button type="button" className="btn-ghost !min-h-[40px] !px-4" disabled={!!busy} onClick={() => download("quotation")} data-testid="admin-pdf-quotation">{busy === "quotation" ? "Preparing…" : "Quotation PDF"}</button>
        <button type="button" className="btn-ghost !min-h-[40px] !px-4" disabled={!!busy} onClick={() => download("invoice")} data-testid="admin-pdf-invoice">{busy === "invoice" ? "Preparing…" : "Invoice PDF"}</button>
      </div>
      <p className="mt-4 text-[12px] uppercase tracking-label text-mute">Send on WhatsApp to {order.phone}</p>
      <div className="mt-2 flex flex-wrap gap-2.5">
        <a className="btn-ghost !min-h-[40px] !px-4" href={wa("quotation")} target="_blank" rel="noreferrer" data-testid="admin-wa-quotation">Quotation</a>
        <a className="btn-ghost !min-h-[40px] !px-4" href={wa("invoice")} target="_blank" rel="noreferrer" data-testid="admin-wa-invoice">Invoice</a>
        {order.balance > 0 && <a className="btn-ghost !min-h-[40px] !px-4" href={wa("reminder")} target="_blank" rel="noreferrer" data-testid="admin-wa-reminder">Payment reminder</a>}
      </div>
      {err && <p role="alert" className="mt-3 text-[13px] text-flame-strong">{err}</p>}
    </div>
  );
}
