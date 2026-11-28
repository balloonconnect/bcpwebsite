"use client";

import { AlertCircle, CheckCircle2, ClipboardCopy, Download, FileText, MessageCircle, Pencil, RotateCcw, Trash2, X } from "lucide-react";
import { useState } from "react";
import { LINE_GROUPS, eventName, formatDate, formatINR, formatTime, isEmptyPackage, toggleEventService, toggleExtra } from "@/lib/package/engine";
import { DISCLAIMER, buildSummaryText, whatsappUrl } from "@/lib/package/message";
import { usePackage } from "@/lib/package/store";
import { validateCustomer, validateEvent } from "@/lib/package/validate";
import { Money } from "./ui";

const download = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

export function SummaryView() {
  const { state, quote: q, update, replace, reset, setView, setStep } = usePackage();
  const [showErrors, setShowErrors] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [status, setStatus] = useState("");
  const [pdfBusy, setPdfBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const custErr = validateCustomer(state.customer);
  const eventsOk = state.events.length > 0 && state.events.every((e) => Object.keys(validateEvent(e)).length === 0);
  const ready = q.count > 0 && Object.keys(custErr).length === 0 && eventsOk;
  const empty = isEmptyPackage(state);

  const goBuilder = (step: number) => {
    setStep(step);
    setView("builder");
  };

  const removeLine = (l: (typeof q.lines)[number]) =>
    update((s) => (l.eventId ? toggleEventService(s, l.eventId, l.serviceId) : toggleExtra(s, l.serviceId)));

  const sendWhatsApp = () => {
    if (Object.keys(custErr).length || !q.count) {
      setShowErrors(true);
      setStatus("Please complete your details before sending.");
      return;
    }
    setShowErrors(false);
    window.open(whatsappUrl(state), "_blank", "noopener,noreferrer");
    setSent(true);
    setStatus("WhatsApp opened with your package. BCP will check availability and confirm — your booking is not confirmed until then.");
  };

  const copy = async () => {
    const text = buildSummaryText(state);
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Package summary copied.");
    } catch {
      const t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
      setStatus("Package summary copied.");
    }
  };

  const downloadPdf = async () => {
    setPdfBusy(true);
    setStatus("");
    try {
      const { buildQuotationPdf } = await import("@/lib/package/pdf");
      download(await buildQuotationPdf(state), "BCP-Package-Quotation.pdf");
      setStatus("Quotation downloaded.");
    } catch {
      setStatus("We couldn't create the PDF. Please try again or copy the summary instead.");
    } finally {
      setPdfBusy(false);
    }
  };

  if (empty) {
    return (
      <div className="rounded-[10px] border border-dashed border-ink/20 bg-white/60 p-10 text-center" data-testid="summary-empty">
        <p className="font-display text-2xl">Your package is empty</p>
        <p className="mx-auto mt-2 max-w-[44ch] text-[15px] text-mute">Choose a package, build your own or let the assistant suggest one — it will appear here with a live price.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button className="btn-primary" onClick={() => goBuilder(1)}>Build My Package</button>
          <button className="btn-ghost" onClick={() => setView("assistant")}>Get AI Suggestions</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="summary">
      {state.source === "package" && state.sourceLabel && <p className="text-[13px] text-mute">Started from the <strong className="font-medium text-ink">{state.sourceLabel}</strong> concept.</p>}

      {/* events */}
      {state.events.length > 0 && (
        <section aria-labelledby="sum-events">
          <h3 id="sum-events" className="label mb-3">Events & timings</h3>
          <ul className="divide-y divide-line rounded-[10px] border border-line bg-white">
            {state.events.map((ev) => (
              <li key={ev.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 p-4" data-testid="summary-event">
                <span className="font-display text-lg">{eventName(state.events, ev)}</span>
                <span className="text-[14px] text-mute">
                  {[formatDate(ev.date) || "Date to be added", ev.start && ev.end ? `${formatTime(ev.start)} – ${formatTime(ev.end)}` : "", [ev.venue, ev.location].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* itemised */}
      <section aria-labelledby="sum-items">
        <h3 id="sum-items" className="label mb-3">Itemised summary</h3>
        {q.lines.length === 0 && q.quoteLines.length === 0 ? (
          <p className="rounded-[10px] border border-line bg-white p-5 text-[14px] text-mute">No services selected yet. <button className="link-underline" onClick={() => goBuilder(3)}>Choose services</button></p>
        ) : (
          <div className="overflow-hidden rounded-[10px] border border-line bg-white">
            <div className="hidden grid-cols-[1fr_6.5rem_3.5rem_6.5rem_2.5rem] gap-3 border-b border-line bg-bone/60 px-4 py-2.5 text-[11px] uppercase tracking-label text-mute sm:grid" aria-hidden>
              <span>Service</span><span className="text-right">Price</span><span className="text-center">Qty</span><span className="text-right">Total</span><span />
            </div>
            {LINE_GROUPS.map((g) => {
              const rows = q.lines.filter((l) => l.group === g);
              if (!rows.length) return null;
              return (
                <div key={g} data-testid={`group-${g}`}>
                  <p className="bg-bone/40 px-4 py-2 text-[11px] uppercase tracking-label text-flame-strong">{g}</p>
                  {rows.map((l) => (
                    <div key={l.key} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 gap-y-0.5 border-t border-line px-4 py-3 sm:grid-cols-[1fr_6.5rem_3.5rem_6.5rem_2.5rem]" data-testid="summary-line">
                      <div className="min-w-0">
                        <p className="text-[14px] leading-snug">{l.label}</p>
                        {l.detail && <p className="text-[12px] text-mute">{l.detail}</p>}
                        <p className="text-[12px] text-mute sm:hidden">{formatINR(l.unitPrice)} × {l.qty}</p>
                      </div>
                      <span className="hidden text-right text-[14px] tabular-nums sm:block">{formatINR(l.unitPrice)}</span>
                      <span className="hidden text-center text-[14px] tabular-nums sm:block">{l.qty}</span>
                      <span className="text-right text-[15px] font-medium tabular-nums sm:text-[14px]">{formatINR(l.total)}</span>
                      <button onClick={() => removeLine(l)} aria-label={`Remove ${l.label}`} className="flex h-9 w-9 items-center justify-center justify-self-end rounded-full text-mute transition-colors hover:bg-bone hover:text-flame-strong" data-testid="remove-line">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              );
            })}
            {q.quoteLines.length > 0 && (
              <div data-testid="quote-lines">
                <p className="border-t border-line bg-bone/40 px-4 py-2 text-[11px] uppercase tracking-label text-flame-strong">Request a Quote</p>
                {q.quoteLines.map((l) => (
                  <div key={l.key} className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-[14px]">
                    <span>{l.label}</span>
                    <span className="flex items-center gap-2">
                      <span className="rounded-full border border-line px-2.5 py-1 text-[11px] uppercase tracking-label text-mute">Quote on request</span>
                      <button onClick={() => update((s) => toggleExtra(s, l.key.split(":")[1]))} aria-label={`Remove ${l.label}`} className="flex h-9 w-9 items-center justify-center rounded-full text-mute hover:bg-bone hover:text-flame-strong"><X className="h-4 w-4" /></button>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* totals + schedule */}
      <section className="grid gap-6 md:grid-cols-2" aria-label="Totals">
        <div className="rounded-[10px] border border-line bg-white p-5">
          <dl className="space-y-2 text-[15px]">
            <div className="flex justify-between"><dt className="text-mute">Subtotal</dt><dd><Money value={q.subtotal} /></dd></div>
            <div className="flex justify-between"><dt className="text-mute">Discount{q.discountLabel ? ` (${q.discountLabel})` : ""}</dt><dd>{q.discount ? <>− <Money value={q.discount} /></> : <Money value={0} />}</dd></div>
            <div className="flex items-baseline justify-between border-t border-line pt-3"><dt className="font-display text-xl">Estimated total</dt><dd className="font-display text-2xl" data-testid="summary-total"><Money value={q.total} /></dd></div>
          </dl>
        </div>
        <div className="rounded-[10px] border border-line bg-white p-5">
          <p className="label mb-3">Payment schedule</p>
          <ul className="space-y-2 text-[14px]" data-testid="schedule">
            {q.schedule.map((s) => (
              <li key={s.id} className="flex items-baseline justify-between gap-3">
                <span><span className="font-medium">{s.label}</span> <span className="text-mute">· {s.pct}% · {s.when}</span></span>
                <Money value={s.amount} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {(q.warnings.length > 0 || q.notes.length > 0) && (
        <ul className="space-y-1.5 text-[13px] text-mute" data-testid="summary-notes">
          {[...q.warnings, ...q.notes].map((n) => (
            <li key={n} className="flex gap-2"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-flame" />{n}</li>
          ))}
        </ul>
      )}

      {/* ready / send */}
      <section className="rounded-[10px] border border-line bg-white p-6 sm:p-8" aria-labelledby="sum-ready" data-testid="ready-panel">
        {ready ? (
          <>
            <p className="flex items-center gap-2 text-flame-strong"><CheckCircle2 className="h-5 w-5" /><span className="label !text-flame-strong">Details complete</span></p>
            <h3 id="sum-ready" className="display-m mt-2 font-display !text-[clamp(1.75rem,1.4rem+1.4vw,2.5rem)]">Your Photography Package Is Ready!</h3>
          </>
        ) : (
          <>
            <h3 id="sum-ready" className="font-display text-2xl">Almost there</h3>
            <p className="mt-2 text-[14px] text-mute">Add your event and contact details so BCP can check availability and reply on WhatsApp.</p>
            {!eventsOk && <p className="mt-2 text-[13px] text-flame-strong" role="alert">Some event details are missing. <button className="link-underline" onClick={() => goBuilder(2)}>Complete events</button></p>}
            {showErrors && Object.keys(custErr).length > 0 && (
              <ul className="mt-3 space-y-1 text-[13px] text-flame-strong" role="alert" data-testid="summary-errors">
                {Object.values(custErr).map((m) => <li key={m}>{m}</li>)}
                <li><button className="link-underline" onClick={() => goBuilder(7)}>Add your details</button></li>
              </ul>
            )}
          </>
        )}
        <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-mute">{DISCLAIMER}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button onClick={sendWhatsApp} className="btn-primary" data-testid="send-whatsapp"><MessageCircle className="h-4 w-4" />Send Package to WhatsApp</button>
          <button onClick={copy} className="btn-ghost" data-testid="copy-summary"><ClipboardCopy className="h-4 w-4" />Copy Package Summary</button>
          <button onClick={downloadPdf} disabled={pdfBusy} className="btn-ghost" data-testid="download-pdf"><FileText className="h-4 w-4" />{pdfBusy ? "Preparing PDF…" : "Download PDF Quotation"}</button>
          <button onClick={() => download(new Blob([buildSummaryText(state)], { type: "text/plain;charset=utf-8" }), "BCP-Package-Summary.txt")} className="btn-ghost" data-testid="download-summary"><Download className="h-4 w-4" />Download Summary</button>
        </div>
        <p role="status" aria-live="polite" className="mt-4 min-h-[1.25rem] text-[13px] text-ink" data-testid="action-status">{status}</p>
        {sent && <p className="mt-1 text-[13px] text-mute">Haven&apos;t sent it? You can also <a className="link-underline" href={whatsappUrl(state)} target="_blank" rel="noopener noreferrer">open WhatsApp again</a>.</p>}
      </section>

      {/* edit / clear / new */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-[13px] uppercase tracking-label">
        <button onClick={() => goBuilder(3)} className="inline-flex items-center gap-2 link-underline" data-testid="edit-selection"><Pencil className="h-4 w-4" />Edit selection</button>
        {confirmClear ? (
          <span className="inline-flex items-center gap-3" role="alertdialog" aria-label="Confirm clear package">
            Clear everything?
            <button className="text-flame-strong link-underline" onClick={() => { replace({ ...state, events: [], eventServices: {}, extras: {}, promo: "", source: "manual", sourceLabel: "", assistantNotes: [] }); setConfirmClear(false); setStatus("Package cleared."); }} data-testid="confirm-clear">Yes, clear</button>
            <button className="link-underline" onClick={() => setConfirmClear(false)}>Cancel</button>
          </span>
        ) : (
          <button onClick={() => setConfirmClear(true)} className="inline-flex items-center gap-2 link-underline" data-testid="clear-package"><Trash2 className="h-4 w-4" />Clear package</button>
        )}
        <button onClick={() => { reset(); goBuilder(1); }} className="inline-flex items-center gap-2 link-underline" data-testid="start-new"><RotateCcw className="h-4 w-4" />Start new package</button>
      </div>
    </div>
  );
}

