"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, ExternalLink, Loader2, Lock } from "lucide-react";
import { EASE, SplitText } from "../AnimationWrapper";
import { site, waLink } from "@/data/catalog";
import { ApiError, PORTAL, albumReview, fetchStatus, inr, lookupOrder, submitProof, upiLink, type Order } from "@/lib/account/api";
import UpiQr from "./UpiQr";
import { prepareImage } from "@/lib/account/image";
import { deriveProgress } from "@/lib/account/progress";

const TOKEN_KEY = "bcp-portal-token";
const REF_KEY = "bcp-portal-ref";
const store = {
  get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* private mode */ } },
  del: (k: string) => { try { sessionStorage.removeItem(k); } catch { /* private mode */ } },
};

const STATUS_LABEL: Record<Order["status"], string> = {
  NOT_SUBMITTED: "Payment due",
  PENDING: "Payment under review",
  NEEDS_CORRECTION: "Payment needs correction",
  PARTIALLY_PAID: "Part payment received",
  APPROVED: "Fully paid",
};

export default function AccountPortal() {
  const [view, setView] = useState<"loading" | "login" | "order" | "error">("loading");
  const [order, setOrder] = useState<Order | null>(null);
  const [token, setToken] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async (t: string) => {
    try {
      const d = await fetchStatus(t);
      setOrder(d.order);
      setView("order");
    } catch (e) {
      const err = e as ApiError;
      if (err.code === "session_expired" || err.code === "not_found") {
        store.del(TOKEN_KEY);
        setToken("");
        setNotice("For your privacy, please sign in again.");
        setView("login");
      } else {
        setError(err.message);
        setView("error");
      }
    }
  }, []);

  useEffect(() => {
    const t = store.get(TOKEN_KEY);
    if (t) {
      setToken(t);
      refresh(t);
    } else setView("login");
  }, [refresh]);

  // Keep the page current while a payment is being verified.
  useEffect(() => {
    if (view !== "order" || order?.status !== "PENDING" || !token) return;
    const id = setInterval(() => !document.hidden && refresh(token), 30000);
    return () => clearInterval(id);
  }, [view, order?.status, token, refresh]);

  const logout = () => {
    store.del(TOKEN_KEY);
    setToken("");
    setOrder(null);
    setNotice("You have been signed out.");
    setView("login");
  };

  return (
    <div className="px-[var(--gutter)] pb-24 pt-[calc(var(--header-h)+3rem)]">
      <div className="mx-auto max-w-[1100px]">
        <p className="eyebrow">Your orders</p>
        <h1 className="display-l mt-3 font-display">
          <SplitText text={view === "order" && order ? `Hello, ${order.customerName.split(" ")[0] || "there"}` : "Customer login"} />
        </h1>

        <AnimatePresence mode="wait">
          <motion.div key={view} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: EASE }} className="mt-10">
            {view === "loading" && (
              <div role="status" className="flex items-center gap-3 text-mute" data-testid="acct-loading">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading your order…
              </div>
            )}
            {view === "login" && (
              <Login
                notice={notice}
                onSuccess={(t, o) => {
                  store.set(TOKEN_KEY, t);
                  store.set(REF_KEY, o.reference);
                  setToken(t);
                  setOrder(o);
                  setNotice("");
                  setView("order");
                }}
              />
            )}
            {view === "error" && (
              <div className="max-w-[520px]" role="alert">
                <p className="text-[15px]">{error}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button type="button" className="btn-primary" onClick={() => { setView("loading"); refresh(token); }}>Try again</button>
                  <button type="button" className="btn-ghost" onClick={logout}>Sign in again</button>
                </div>
              </div>
            )}
            {view === "order" && order && <OrderView order={order} token={token} onRefresh={() => refresh(token)} onLogout={logout} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ───────────────────────────── login ───────────────────────────── */

function Login({ notice, onSuccess }: { notice: string; onSuccess: (token: string, order: Order) => void }) {
  const [ref, setRef] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<{ ref?: string; phone?: string }>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("ref");
    setRef(q?.trim() || store.get(REF_KEY) || "");
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const digits = phone.replace(/\D/g, "");
    const next: typeof errors = {};
    if (!ref.trim()) next.ref = "Enter your booking reference.";
    if (digits.length < 10) next.phone = "Enter the 10-digit mobile number you booked with.";
    setErrors(next);
    if (next.ref || next.phone) return;
    setBusy(true);
    try {
      const d = await lookupOrder(ref.trim(), digits);
      onSuccess(d.token, d.order);
    } catch (err) {
      setFormError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="max-w-[520px]" data-testid="acct-login">
      <p className="lead text-mute">Sign in with your booking reference and the mobile number you booked with to see your order progress, status and payment.</p>
      {notice && <p className="mt-6 text-[14px] text-mute" role="status">{notice}</p>}
      <div className="mt-8 space-y-6">
        <div>
          <label htmlFor="acct-ref" className="label">Booking reference</label>
          <input id="acct-ref" name="reference" className="field-box mt-2" placeholder="BCP-2026-0148" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={ref} onChange={(e) => setRef(e.target.value)} aria-invalid={!!errors.ref} aria-describedby={errors.ref ? "acct-ref-err" : undefined} />
          {errors.ref && <p id="acct-ref-err" className="mt-2 text-[13px] text-flame-strong">{errors.ref}</p>}
        </div>
        <div>
          <label htmlFor="acct-phone" className="label">Mobile number</label>
          <input id="acct-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" className="field-box mt-2" placeholder="98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "acct-phone-err" : undefined} />
          {errors.phone && <p id="acct-phone-err" className="mt-2 text-[13px] text-flame-strong">{errors.phone}</p>}
        </div>
      </div>
      {formError && <p role="alert" className="mt-6 text-[14px] text-flame-strong" data-testid="acct-form-error">{formError}</p>}
      <button type="submit" disabled={busy} className="btn-primary mt-8 w-full sm:w-auto" data-testid="acct-submit">
        {busy ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Checking…</> : "View my order"}
      </button>
      <p className="mt-6 flex items-center gap-2 text-[13px] text-mute"><Lock className="h-3.5 w-3.5" aria-hidden /> Your details are only used to find your order.</p>
      <p className="mt-3 text-[13px] text-mute">
        Don&apos;t have a reference yet? <a className="link-underline text-ink" href={waLink("Hi, I'd like to check my booking.")} target="_blank" rel="noreferrer">WhatsApp us</a>.
      </p>
    </form>
  );
}

/* ───────────────────────────── order ───────────────────────────── */

function OrderView({ order, token, onRefresh, onLogout }: { order: Order; token: string; onRefresh: () => void; onLogout: () => void }) {
  const steps = deriveProgress(order);
  const due = order.balance > 0 && order.status !== "PENDING";
  const [checking, setChecking] = useState(false);

  return (
    <div data-testid="acct-order">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
        <p className="text-[13px] uppercase tracking-label text-mute">
          Reference <strong className="ml-1 font-normal text-ink" data-testid="acct-ref">{order.reference}</strong>
        </p>
        <button type="button" className="link-line" onClick={onLogout} data-testid="acct-logout">Sign out</button>
      </div>

      <div className="mt-10 grid gap-12 lg:grid-cols-[1.1fr_.9fr]">
        <div>
          {/* status */}
          <section aria-labelledby="acct-status" className="rounded-[4px] border border-line p-6 sm:p-8">
            <p className="label">Status</p>
            <h2 id="acct-status" className="mt-2 font-display text-[1.75rem] leading-tight" data-testid="acct-status">{STATUS_LABEL[order.status]}</h2>
            <StatusText order={order} />
            {order.status === "PENDING" && (
              <button
                type="button"
                className="btn-ghost mt-6"
                disabled={checking}
                onClick={async () => { setChecking(true); await onRefresh(); setChecking(false); }}
              >
                {checking ? "Checking…" : "Check status now"}
              </button>
            )}
            {order.driveUrl && order.photosUnlocked !== false && (
              <a className="btn-primary mt-6" href={order.driveUrl} target="_blank" rel="noopener noreferrer" data-testid="acct-photos">
                View &amp; download photos <ExternalLink className="h-4 w-4" aria-hidden />
              </a>
            )}
          </section>

          {order.stage === "Customer review" && <AlbumReview order={order} token={token} onDone={onRefresh} />}

          {/* progress */}
          <section aria-labelledby="acct-progress" className="mt-10">
            <h2 id="acct-progress" className="eyebrow">My project</h2>
            <ol className="mt-6" data-testid="acct-steps">
              {steps.map((s, i) => (
                <li key={s.key} data-state={s.state} className="relative flex gap-5 pb-8 last:pb-0">
                  {i < steps.length - 1 && <span aria-hidden className={`absolute left-[13px] top-8 h-[calc(100%-2rem)] w-px ${s.state === "done" ? "bg-ink" : "bg-line"}`} />}
                  <span
                    aria-hidden
                    className={`relative z-[1] flex h-[27px] w-[27px] shrink-0 items-center justify-center rounded-full border ${
                      s.state === "done" ? "border-ink bg-ink text-paper" : s.state === "current" ? "border-flame bg-paper" : "border-line bg-paper"
                    }`}
                  >
                    {s.state === "done" ? <Check className="h-3.5 w-3.5" /> : s.state === "current" ? <span className="diamond diamond-pulse" /> : null}
                  </span>
                  <div>
                    <p className={`font-display text-[1.25rem] leading-tight ${s.state === "upcoming" ? "text-mute" : ""}`}>
                      {s.title}
                      <span className="sr-only"> — {s.state === "done" ? "completed" : s.state === "current" ? "in progress" : "upcoming"}</span>
                    </p>
                    <p className="mt-1 text-[14px] text-mute">{s.note}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="space-y-10">
          {/* summary */}
          <section aria-labelledby="acct-summary">
            <h2 id="acct-summary" className="eyebrow">Your booking</h2>
            <dl className="mt-4 divide-y divide-line border-y border-line text-[15px]">
              <Row k="Event" v={order.eventType} />
              <Row k="Event date" v={order.eventDate} />
              <Row k="Total" v={inr(order.total)} />
              <Row k="Paid" v={inr(order.paid)} />
              <Row k="Balance" v={inr(order.balance)} strong testId="acct-balance" />
            </dl>
            {order.milestones && order.milestones.length > 0 && (
              <div className="mt-8" data-testid="acct-milestones">
                <h3 className="eyebrow">Payment plan</h3>
                <ul className="mt-3 divide-y divide-line border-y border-line text-[14px]">
                  {order.milestones.map((m) => (
                    <li key={m.key} data-status={m.status} className="flex items-start justify-between gap-4 py-3">
                      <span>
                        <span className="block text-ink">{m.pct}% · {m.label}</span>
                        <span className="block text-mute">{m.due}</span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-ink">{inr(m.amount)}</span>
                        <span className={`block text-[12px] uppercase tracking-label ${m.status === "due" ? "text-flame" : "text-mute"}`}>
                          {m.status === "paid" ? "Paid" : m.status === "proof_pending" ? "Proof pending" : m.status === "due" ? "Due now" : "Upcoming"}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
                {order.lockDelivery && !order.photosUnlocked && (
                  <p className="mt-3 flex items-start gap-2 text-[13px] text-mute"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> Your photo gallery unlocks once the 50% Photo delivery payment is verified.</p>
                )}
              </div>
            )}
            {order.history.length > 0 && (
              <ul className="mt-5 space-y-2 text-[14px] text-mute" aria-label="Payments on this order">
                {order.history.map((h, i) => (
                  <li key={i} className="flex justify-between gap-4">
                    <span>{h.kind === "earlier" ? "Paid before online payments" : h.kind === "pending" ? "Under review" : h.kind === "correction" ? "Needs correction" : "Verified"}{h.utr ? ` · UTR …${h.utr}` : ""}</span>
                    <span className="text-ink">{inr(h.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {due && <PayCard order={order} token={token} onDone={onRefresh} />}
        </div>
      </div>
    </div>
  );
}

function AlbumReview({ order, token, onDone }: { order: Order; token: string; onDone: () => void }) {
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const send = async (decision: "approve" | "comment") => {
    setBusy(true); setErr("");
    try { await albumReview(token, decision, comment); setComment(""); await onDone(); }
    catch (e) { setErr(e instanceof ApiError ? e.message : "Could not send. Please try again."); }
    setBusy(false);
  };
  return (
    <section aria-labelledby="acct-album" className="mt-10 rounded-[4px] border border-line p-6 sm:p-8" data-testid="acct-album">
      <p className="label">Album review</p>
      <h2 id="acct-album" className="mt-2 font-display text-[1.5rem] leading-tight">{order.albumApproved ? "You approved your album" : "Your album is ready for review"}</h2>
      {order.albumApproved ? (
        <p className="mt-3 text-[15px] text-mute">Thank you. We will move on to final delivery once everything is complete.</p>
      ) : (
        <>
          <p className="mt-3 text-[15px] text-mute">Approve it as it is, or tell us what to change.</p>
          {order.albumComment && <p className="mt-3 border-l border-flame pl-4 text-[14px]">Your last note: {order.albumComment}</p>}
          <label htmlFor="album-comment" className="label mt-5 block">Comments (optional for approval)</label>
          <textarea id="album-comment" className="field-box mt-2 min-h-[96px]" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={600} data-testid="acct-album-comment" />
          {err && <p role="alert" className="mt-3 text-[14px] text-flame" data-testid="acct-album-error">{err}</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className="btn-primary" disabled={busy} onClick={() => send("approve")} data-testid="acct-album-approve">Approve album</button>
            <button type="button" className="btn-ghost" disabled={busy} onClick={() => send("comment")} data-testid="acct-album-send">Send changes</button>
          </div>
        </>
      )}
    </section>
  );
}

function StatusText({ order }: { order: Order }) {
  const t: Record<Order["status"], string> = {
    NOT_SUBMITTED: order.balance > 0 ? `Your balance of ${inr(order.balance)} is due. Pay with the QR code and tell us on WhatsApp so we can verify it.` : "Nothing is due. Your photo link will appear here when it is ready.",
    PENDING: "We are checking the payment you submitted. This page updates by itself.",
    NEEDS_CORRECTION: "Please check your payment details and send your proof again.",
    PARTIALLY_PAID: order.driveUrl ? `We have verified ${inr(order.paid)} of ${inr(order.total)}. Your photos are unlocked.` : `We have verified ${inr(order.paid)} of ${inr(order.total)}. Your photos unlock once the Photo delivery payment is verified.`,
    APPROVED: order.driveUrl ? "Thank you! Open the folder to view and download all your photos." : "Thank you! Your photo link is being prepared and will appear here shortly.",
  };
  return (
    <>
      <p className="mt-3 text-[15px] text-mute">{t[order.status]}</p>
      {order.reviewNote && (order.status === "NEEDS_CORRECTION" || order.status === "PARTIALLY_PAID") && (
        <blockquote className="mt-4 border-l border-flame pl-4 text-[14px]">
          <span className="label block">Note from the studio</span>
          {order.reviewNote}
        </blockquote>
      )}
    </>
  );
}

function Row({ k, v, strong, testId }: { k: string; v: string; strong?: boolean; testId?: string }) {
  return (
    <div className="flex justify-between gap-6 py-3">
      <dt className="text-mute">{k}</dt>
      <dd className={strong ? "font-display text-[1.25rem]" : ""} data-testid={testId}>{v || "—"}</dd>
    </div>
  );
}

/* ───────────────────────────── payment QR ───────────────────────────── */

function PayCard({ order, token, onDone }: { order: Order; token: string; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PORTAL.upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked */ }
  };

  // What the customer is paying now: the next milestone, the full balance, or a custom amount.
  const due = order.milestones?.find((m) => m.status === "due");
  const nextAmt = due ? Math.min(order.balance, Math.round((due.amount - due.paid) * 100) / 100) : 0;
  const hasNext = !!due && nextAmt > 0 && nextAmt < order.balance;
  const [mode, setMode] = useState<"next" | "full" | "custom">(hasNext ? "next" : "full");
  const [custom, setCustom] = useState("");
  const customN = Number(custom.replace(/[,\s₹]/g, ""));
  const customOk = custom.trim() !== "" && isFinite(customN) && customN > 0 && customN <= order.balance + 1e-9 && Math.abs(Math.round(customN * 100) / 100 - customN) < 1e-9;
  const customError = mode === "custom" && custom.trim() !== "" && !customOk
    ? customN > order.balance ? `The amount cannot be more than the balance of ${inr(order.balance)}.` : "Enter a valid amount, e.g. 2000."
    : "";
  const amount: number | null = mode === "next" ? nextAmt : mode === "full" ? order.balance : customOk ? customN : null;
  const paidMsg = `Hi ${site.artist}, I've paid ${inr(amount ?? order.balance)} for booking ${order.reference}. Sharing the payment screenshot here.`;

  return (
    <section aria-labelledby="acct-pay" className="rounded-[4px] border border-line p-6 sm:p-8" data-testid="acct-pay">
      <p className="label">Payment</p>
      <h2 id="acct-pay" className="mt-2 font-display text-[1.75rem] leading-tight" data-testid="acct-pay-amount">{amount !== null ? `Pay ${inr(amount)}` : "Choose an amount"}</h2>

      <fieldset className="mt-5">
        <legend className="sr-only">What are you paying now?</legend>
        <div className="flex flex-col gap-2 text-[14px]">
          {hasNext && due && (
            <label className="flex items-center gap-3"><input type="radio" name="pay-mode" checked={mode === "next"} onChange={() => setMode("next")} data-testid="acct-mode-next" /> {due.label} ({inr(nextAmt)})</label>
          )}
          <label className="flex items-center gap-3"><input type="radio" name="pay-mode" checked={mode === "full"} onChange={() => setMode("full")} data-testid="acct-mode-full" /> Full balance ({inr(order.balance)})</label>
          <label className="flex items-center gap-3"><input type="radio" name="pay-mode" checked={mode === "custom"} onChange={() => setMode("custom")} data-testid="acct-mode-custom" /> A custom amount</label>
        </div>
      </fieldset>
      {mode === "custom" && (
        <div className="mt-4">
          <label htmlFor="pf-amount" className="label">Amount paid (₹)</label>
          <input id="pf-amount" className="field-box mt-2" inputMode="decimal" autoComplete="off" placeholder="e.g. 2000" value={custom} onChange={(e) => setCustom(e.target.value)} aria-invalid={!!customError} />
          {customError && <p className="mt-2 text-[13px] text-flame-strong">{customError}</p>}
        </div>
      )}

      <div className="mx-auto mt-6 w-full max-w-[260px] rounded-[4px] border border-line bg-white p-3">
        {amount !== null ? (
          <UpiQr link={upiLink(order, amount)} label={`UPI QR code for ${inr(amount)} to ${PORTAL.payee}`} />
        ) : (
          <div className="flex aspect-square items-center justify-center p-4 text-center text-[13px] text-mute">Enter an amount to see your QR code.</div>
        )}
      </div>
      <p className="mt-4 text-center text-[13px] text-mute">
        {amount !== null ? <>Scan with any UPI app — <strong className="font-normal text-ink">{inr(amount)}</strong> is filled in for you.</> : "The QR code appears once you enter an amount."}
      </p>
      <div className="mt-5 flex items-center justify-between gap-3 border-y border-line py-3 text-[15px]">
        <span className="min-w-0 break-all" data-testid="acct-upi">{PORTAL.upiId}</span>
        <button type="button" onClick={copy} className="link-line flex shrink-0 items-center gap-1.5" aria-label="Copy UPI ID">
          {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />} {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {amount !== null && (
        <div className="mt-6 flex flex-col gap-3">
          <a className="btn-primary sm:hidden" href={upiLink(order, amount)}>Open UPI app</a>
        </div>
      )}
      <ProofForm token={token} onDone={onDone} amount={amount} sendAmount={mode !== "full"} />
      <a className="link-line mt-5 inline-block" href={waLink(paidMsg)} target="_blank" rel="noreferrer" data-testid="acct-paid">Or send proof on WhatsApp</a>
      <p className="mt-4 text-[12px] text-mute">We verify every payment before updating your status.</p>
    </section>
  );
}

/* ───────────────────────────── payment proof upload ───────────────────────────── */

function ProofForm({ token, onDone, amount, sendAmount }: { token: string; onDone: () => void; amount: number | null; sendAmount: boolean }) {
  const [utr, setUtr] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<{ amount?: string; utr?: string; file?: string }>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const next: typeof errors = {};
    if (amount === null) next.amount = "Choose or enter the amount you paid above.";
    const u = utr.replace(/\s+/g, "").toUpperCase();
    if (!/^[A-Z0-9]{5}$/.test(u)) next.utr = "Enter only the last 5 digits of your UPI transaction ID / UTR.";
    if (!file) next.file = "Choose your payment screenshot.";
    setErrors(next);
    if (Object.keys(next).length || !file) return;
    setBusy(true);
    try {
      const image = await prepareImage(file);
      await submitProof({ token, utr: u, amount: sendAmount && amount !== null ? amount : undefined, image });
      onDone();
    } catch (err) {
      setFormError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="mt-8 border-t border-line pt-6" data-testid="acct-proof-form">
      <p className="label">Already paid? Submit your proof</p>
      <p className="mt-3 text-[14px] text-mute">Amount: <strong className="font-normal text-ink" data-testid="acct-proof-amount">{amount !== null ? inr(amount) : "—"}</strong></p>
      {errors.amount && <p className="mt-2 text-[13px] text-flame-strong">{errors.amount}</p>}
      <div className="mt-4">
        <label htmlFor="pf-utr" className="label">UTR (last 5 digits)</label>
        <input id="pf-utr" className="field-box mt-2" autoComplete="off" maxLength={5} placeholder="12345" value={utr} onChange={(e) => setUtr(e.target.value)} aria-invalid={!!errors.utr} />
        {errors.utr && <p className="mt-2 text-[13px] text-flame-strong">{errors.utr}</p>}
      </div>
      <div className="mt-4">
        <label htmlFor="pf-file" className="label">Payment screenshot</label>
        <input id="pf-file" type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full text-[14px]" onChange={(e) => setFile(e.target.files?.[0] ?? null)} aria-invalid={!!errors.file} />
        {errors.file && <p className="mt-2 text-[13px] text-flame-strong">{errors.file}</p>}
      </div>
      {formError && <p role="alert" className="mt-4 text-[14px] text-flame-strong" data-testid="acct-proof-error">{formError}</p>}
      <button type="submit" disabled={busy} className="btn-primary mt-6 w-full" data-testid="acct-proof-submit">
        {busy ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Submitting…</> : "Submit payment proof"}
      </button>
    </form>
  );
}
