"use client";

import { Check } from "lucide-react";
import type { Service } from "@/data/pricing";
import { formatINR } from "@/lib/package/engine";
import { Stepper } from "./ui";

/** Accessible checkbox row (real input) with price, optional quantity stepper and notes. */
export function ServiceRow({
  service,
  qty,
  onToggle,
  onQty,
  testId,
  hint,
  hideQty,
}: {
  service: Service;
  qty: number; // 0 = not selected
  onToggle: () => void;
  onQty?: (n: number) => void;
  testId: string;
  hint?: string;
  hideQty?: boolean;
}) {
  const on = qty > 0;
  const quote = service.price === null;
  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[8px] border p-3 transition-colors duration-300 sm:p-4 ${on ? "border-flame bg-white shadow-[0_8px_24px_-18px_rgba(245,90,58,0.6)]" : "border-line bg-white/60 hover:border-ink/30"}`}>
      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3" data-testid={testId}>
        <input type="checkbox" checked={on} onChange={onToggle} className="peer sr-only" />
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] border border-ink/30 bg-paper text-paper transition-colors peer-checked:border-flame peer-checked:bg-flame peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">
          <Check className={`h-4 w-4 transition-opacity ${on ? "opacity-100" : "opacity-0"}`} strokeWidth={3} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] leading-snug">{service.name}</span>
          {(service.detail || hint) && <span className="mt-0.5 block text-[12px] leading-snug text-mute">{[service.detail, hint].filter(Boolean).join(" · ")}</span>}
        </span>
        <span className="shrink-0 text-right">
          {quote ? (
            <span className="rounded-full border border-line px-2.5 py-1 text-[11px] uppercase tracking-label text-mute">Request a Quote</span>
          ) : (
            <span className="text-[15px] tabular-nums">
              {formatINR(service.price as number)}
              {service.priceNote && <span className="ml-1 text-[12px] text-mute">{service.priceNote}</span>}
            </span>
          )}
        </span>
      </label>
      {on && !hideQty && !quote && onQty && <Stepper value={qty} onChange={onQty} label={`${service.name} quantity`} max={service.extraSheet ? 500 : 20} />}
    </div>
  );
}
