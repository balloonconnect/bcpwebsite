"use client";

import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Reveal } from "@/components/AnimationWrapper";
import { catalogue, eventLabel, type PackageConcept } from "@/data/pricing";
import { formatINR } from "@/lib/package/engine";
import { usePackage } from "@/lib/package/store";
import { newEvent } from "@/lib/package/types";
import { SectionHeading } from "./ui";

export const TBC = "Confirmed in your quote";
export const photoSrc = (id: string) => `/portfolio/bcp-ig-${id}.webp`;
export const priceLabel = (p: PackageConcept) => (p.startingPrice === null ? "Request a Custom Quote" : `${formatINR(p.startingPrice)} only`);

function PackageCard({ pkg, index }: { pkg: PackageConcept; index: number }) {
  const { state, update, setView, setStep, compare, toggleCompare } = usePackage();
  const [open, setOpen] = useState(false);
  const inCompare = compare.includes(pkg.id);

  const customize = () => {
    update((s) => {
      // non-destructive: keep everything already chosen, add any event types that are missing
      const have = new Set(s.events.map((e) => e.type));
      const add = pkg.events.filter((t) => !have.has(t)).map((t) => newEvent(t));
      return { ...s, events: [...s.events, ...add], source: s.events.length ? s.source : "package", sourceLabel: s.events.length ? s.sourceLabel : pkg.name };
    });
    setStep(2);
    setView("builder");
  };
  const row = (label: string, value?: string) => (
    <div className="flex justify-between gap-4 border-t border-line py-2.5 text-[13px]"><dt className="text-mute">{label}</dt><dd className="text-right">{value ?? <span className="text-mute">{TBC}</span>}</dd></div>
  );
  void state;

  return (
    <Reveal delay={(index % 3) * 0.07}>
      <article className="flex h-full flex-col overflow-hidden rounded-[10px] border border-line bg-white transition-shadow duration-500 hover:shadow-[0_28px_60px_-36px_rgba(0,0,0,0.4)]" data-testid="package-card">
        <div className="relative aspect-[4/3] overflow-hidden bg-bone">
          <Image src={photoSrc(pkg.photo)} alt={`${pkg.name} — sample photograph by Balloon Connect Photography`} fill sizes="(min-width:1024px) 31vw, (min-width:640px) 47vw, 92vw" className="object-cover transition-transform duration-[1.2s] ease-soft hover:scale-[1.04]" />
          <span className="absolute left-3 top-3 rounded-full bg-white/92 px-3 py-1 text-[11px] uppercase tracking-label">{String(index + 1).padStart(2, "0")} · {pkg.category}</span>
          {pkg.badge && pkg.startingPrice !== null && <span className="absolute right-3 top-3 rounded-full bg-flame px-3 py-1 text-[11px] uppercase tracking-label text-white">{pkg.badge}</span>}
        </div>
        <div className="flex flex-1 flex-col p-5">
          <h3 className="font-display text-[1.5rem] leading-tight">{pkg.name}</h3>
          <p className="mt-2 text-[14px] leading-relaxed text-mute">{pkg.blurb}</p>
          <p className="mt-4 font-medium" data-testid="package-price">{priceLabel(pkg)}</p>

          {open && (
            <dl className="mt-4" data-testid="package-details">
              {row("Event category", pkg.events.map((e) => eventLabel(e)).join(" + "))}
              {pkg.groups ? pkg.groups.map((g) => (
                <div key={g.title} className="border-t border-line py-2.5 text-[13px]" data-testid="package-group">
                  <dt className="mb-1.5 text-[11px] uppercase tracking-label text-flame-strong">{g.title}</dt>
                  <dd><ul className="space-y-1">{g.items.map((it) => <li key={it} className="flex gap-2"><span className="diamond mt-[7px] shrink-0" aria-hidden />{it}</li>)}</ul></dd>
                </div>
              )) : row("Included services", pkg.included?.join(", "))}
              {!pkg.groups && row("Photographers / videographers", pkg.crew)}
              {!pkg.groups && row("Coverage duration", pkg.coverage)}
              {!pkg.groups && row("Album", pkg.album)}
              {!pkg.groups && row("Video deliverables", pkg.video)}
              <div className="border-t border-line py-2.5 text-[13px]">
                <dt className="mb-1.5 text-mute">Optional add-ons</dt>
                <dd>
                  <ul className="space-y-1">
                    {pkg.addOns.map((id) => {
                      const s = catalogue.services.find((x) => x.id === id);
                      return s ? <li key={id}>{s.name}</li> : null;
                    })}
                  </ul>
                </dd>
              </div>
              <p className="border-t border-line pt-2.5 text-[12px] text-mute">{pkg.startingPrice === null ? "Inclusions and pricing for this package are confirmed in your quote. Customize it to build your own." : "Package as advertised by BCP. Dates are confirmed after availability is checked. Customize it to adjust."}</p>
            </dl>
          )}

          <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
            <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="btn-ghost !min-h-[44px] !px-4" data-testid="package-details-btn">
              {open ? "Hide Details" : "View Details"}<ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            <button onClick={customize} className="btn-primary !min-h-[44px] !px-4" data-testid="package-customize">Customize Package</button>
          </div>
          <label className="mt-4 flex cursor-pointer items-center gap-2 text-[12px] uppercase tracking-label text-mute">
            <input type="checkbox" checked={inCompare} onChange={() => toggleCompare(pkg.id)} disabled={!inCompare && compare.length >= 3} className="h-4 w-4 accent-[#F55A3A]" data-testid="package-compare" />
            Compare {compare.length >= 3 && !inCompare ? "(max 3)" : ""}
          </label>
        </div>
      </article>
    </Reveal>
  );
}

export function PackagesSection() {
  return (
    <section aria-labelledby="packages-h" data-testid="packages-section">
      <SectionHeading eyebrow="11 smart packages" title="Start from a concept, then make it yours">
        Each concept is a starting point — nothing is fixed. Prices are shown where BCP has published them; otherwise you&apos;ll receive a custom quote.
      </SectionHeading>
      <h2 id="packages-h" className="sr-only">Packages</h2>
      <div className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {catalogue.packages.map((p, i) => (
          <PackageCard key={p.id} pkg={p} index={i} />
        ))}
      </div>
    </section>
  );
}
