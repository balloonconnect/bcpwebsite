"use client";

import { ChevronUp } from "lucide-react";
import { useState } from "react";
import { catalogue } from "@/data/pricing";
import { findDiscount } from "@/lib/package/engine";
import { usePackage } from "@/lib/package/store";
import { Money } from "./ui";

function Breakdown({ testPrefix }: { testPrefix: string }) {
  const { quote: q } = usePackage();
  return (
    <dl className="space-y-1.5 text-[14px]" data-testid={`${testPrefix}-breakdown`}>
      <div className="flex justify-between"><dt className="text-mute">Selected services</dt><dd className="tabular-nums" data-testid={`${testPrefix}-count`}>{q.count}</dd></div>
      <div className="flex justify-between"><dt className="text-mute">Subtotal</dt><dd><Money value={q.subtotal} /></dd></div>
      <div className="flex justify-between"><dt className="text-mute">Discount</dt><dd>{q.discount ? <>− <Money value={q.discount} /></> : <Money value={0} />}</dd></div>
      <div className="flex items-baseline justify-between border-t border-line pt-2"><dt className="font-medium">Estimated total</dt><dd className="font-display text-xl" data-testid={`${testPrefix}-total`}><Money value={q.total} /></dd></div>
      <div className="space-y-1 border-t border-line pt-2 text-[13px]">
        {q.schedule.map((s) => (
          <div key={s.id} className="flex justify-between gap-2">
            <dt className="text-mute">{s.label} ({s.pct}%)</dt>
            <dd data-testid={`${testPrefix}-${s.id}`}><Money value={s.amount} /></dd>
          </div>
        ))}
      </div>
    </dl>
  );
}

function Promo() {
  const { state, update, quote } = usePackage();
  if (!catalogue.discounts.some((d) => d.enabled)) return null;
  const applied = !!findDiscount(state.promo);
  return (
    <div className="mt-3">
      <label htmlFor="promo" className="label">Discount code</label>
      <input id="promo" value={state.promo} onChange={(e) => update((s) => ({ ...s, promo: e.target.value }))} className="field-box !h-11 mt-1.5 w-full" data-testid="promo" />
      {state.promo && !applied && quote.warnings[0] && <p className="mt-1 text-[12px] text-flame-strong" role="alert">{quote.warnings[0]}</p>}
    </div>
  );
}

/** Sticky price panel (desktop) */
export function LiveSummaryPanel() {
  const { setView, quote: q } = usePackage();
  return (
    <aside aria-label="Live package price" className="sticky top-[calc(var(--header-h)+4.5rem)] hidden rounded-[10px] border border-line bg-white p-5 shadow-[0_24px_50px_-34px_rgba(0,0,0,0.35)] lg:block" data-testid="live-panel">
      <p className="label mb-3 flex items-center gap-2"><span className="diamond diamond-pulse" />Your package</p>
      <Breakdown testPrefix="live" />
      <Promo />
      <button onClick={() => setView("summary")} className="btn-primary mt-5 w-full" disabled={!q.count} data-testid="live-review">Review package</button>
      <p className="mt-3 text-[11px] leading-relaxed text-mute">Estimate only. BCP confirms your package and date.</p>
    </aside>
  );
}

/** Fixed bottom bar (mobile / tablet) */
export function LiveSummaryBar() {
  const { setView, quote: q } = usePackage();
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 shadow-[0_-12px_30px_-20px_rgba(0,0,0,0.35)] backdrop-blur lg:hidden" data-testid="live-bar">
      {open && (
        <div id="bar-detail" className="max-h-[55vh] overflow-y-auto border-b border-line px-[var(--gutter)] py-4">
          <Breakdown testPrefix="bar" />
          <Promo />
        </div>
      )}
      <div className="flex items-center gap-3 px-[var(--gutter)] py-3">
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="bar-detail" className="flex min-w-0 flex-1 items-center gap-3 text-left" data-testid="bar-toggle">
          <ChevronUp className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
          <span className="min-w-0">
            <span className="block text-[11px] uppercase tracking-label text-mute">{q.count} selected · Estimated total</span>
            <span className="block font-display text-xl leading-tight" data-testid="bar-total-main"><Money value={q.total} /></span>
          </span>
        </button>
        <button onClick={() => setView("summary")} disabled={!q.count} className="btn-primary !min-h-[44px] shrink-0 !px-5" data-testid="bar-review">Review</button>
      </div>
    </div>
  );
}
