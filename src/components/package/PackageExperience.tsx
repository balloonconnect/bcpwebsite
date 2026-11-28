"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { Reveal, SplitText } from "@/components/AnimationWrapper";
import { VIEWS, usePackage, type View } from "@/lib/package/store";
import { Builder } from "./Builder";
import { PackagesSection, photoSrc } from "./PackagesSection";
import { SectionHeading } from "./ui";
import { SummaryView } from "./SummaryView";
import { OPEN_CHAT_EVENT } from "@/components/chat/ChatButton";

const COLLAGE = [
  { id: "DWiBQFWkn5V", label: "Wedding", cls: "col-span-2 row-span-2" },
  { id: "Da9KGSNSpnm", label: "Maternity", cls: "row-span-2" },
  { id: "DWgiKKyEqMA", label: "Candid", cls: "" },
  { id: "DSMFI-Gkos2", label: "Baby", cls: "" },
  { id: "DUR6UMnkm2g", label: "Family", cls: "" },
];

function Hero() {
  const { setView, setStep } = usePackage();
  return (
    <section className="px-[var(--gutter)] pt-[calc(var(--header-h)+3rem)]" data-testid="package-hero">
      <div className="grid items-end gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="eyebrow flex items-center gap-3"><span className="diamond" />Build Your Package</p>
          <h1 className="display-l mt-4 font-display">
            <SplitText text="Your Moments. Your Package. Your Choice." />
          </h1>
          <Reveal delay={0.2}>
            <p className="mt-6 max-w-[48ch] text-[clamp(1rem,0.95rem+0.3vw,1.2rem)] leading-relaxed text-mute">
              Every celebration is unique. Build a photography package that matches your event, style and budget.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="btn-primary" onClick={() => { setStep(1); setView("builder"); }} data-testid="hero-build">Build My Package</button>
              <button className="btn-ghost" onClick={() => window.dispatchEvent(new CustomEvent(OPEN_CHAT_EVENT, { detail: { plan: true } }))} data-testid="hero-ai">Get AI Suggestions</button>
            </div>
          </Reveal>
        </div>
        <div className="grid h-[clamp(300px,42vw,520px)] grid-cols-3 grid-rows-3 gap-2 sm:gap-3" aria-label="Sample photographs">
          {COLLAGE.map((c, i) => (
            <Reveal key={c.id} delay={0.08 * i} y={30} className={`relative overflow-hidden rounded-[8px] bg-bone ${c.cls || ""}`}>
              <Image src={photoSrc(c.id)} alt={`${c.label} photography by Balloon Connect Photography`} fill priority={i < 3} sizes="(min-width:1024px) 22vw, 45vw" className="object-cover" />
              <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] uppercase tracking-label">{c.label}</span>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Tabs() {
  const { view, setView } = usePackage();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  useEffect(() => {
    refs.current[view]?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [view]);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = VIEWS[(i + (e.key === "ArrowRight" ? 1 : VIEWS.length - 1)) % VIEWS.length].id;
    setView(n);
    refs.current[n]?.focus();
  };
  return (
    <div className="sticky top-[var(--header-h)] z-20 border-y border-line bg-bone/95 backdrop-blur">
      <div role="tablist" aria-label="Build Your Package sections" className="no-scrollbar mx-auto flex max-w-site gap-1 overflow-x-auto px-[var(--gutter)]">
        {VIEWS.map((v, i) => (
          <button
            key={v.id}
            ref={(el) => { refs.current[v.id] = el; }}
            role="tab"
            id={`tab-${v.id}`}
            aria-selected={view === v.id}
            aria-controls={`panel-${v.id}`}
            tabIndex={view === v.id ? 0 : -1}
            onClick={() => setView(v.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={`relative shrink-0 whitespace-nowrap px-4 py-4 text-[12px] uppercase tracking-label transition-colors sm:px-5 sm:text-[13px] ${view === v.id ? "text-ink" : "text-mute hover:text-ink"}`}
            data-testid={`tab-${v.id}`}
          >
            {v.label}
            <span className={`absolute inset-x-3 bottom-0 h-0.5 bg-flame transition-transform duration-500 ease-soft ${view === v.id ? "scale-x-100" : "scale-x-0"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}

function Panels() {
  const { view, quote } = usePackage();
  const panel = (id: View, children: React.ReactNode) =>
    view === id ? (
      <div role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} tabIndex={-1}>
        {children}
      </div>
    ) : null;
  return (
    <div className="mx-auto max-w-site px-[var(--gutter)] py-12 md:py-16">
      {panel("packages", <PackagesSection />)}
      {panel("builder", <Builder />)}
      {panel(
        "summary",
        <div className="mx-auto max-w-[920px]">
          <SectionHeading eyebrow="My booking" title="Everything you've chosen">Your selections are saved on this device while you browse.</SectionHeading>
          <SummaryView />
        </div>,
      )}
      <p className="sr-only" aria-live="polite">{quote.count} services selected</p>
    </div>
  );
}

function Inner() {
  const { setView } = usePackage();
  // arriving from another page (e.g. the floating chat) with #assistant / #builder …
  useEffect(() => {
    const h = window.location.hash.replace("#", "") as View;
    if (VIEWS.some((v) => v.id === h)) setView(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="bg-bone" data-testid="package-page">
      <Hero />
      <div className="mt-12">
        <Tabs />
        <Panels />
      </div>
    </div>
  );
}

export default function PackageExperience() {
  return <Inner />;
}
