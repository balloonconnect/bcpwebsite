"use client";

import { catalogue, eventLabel } from "@/data/pricing";
import { LINE_GROUPS, eventName, formatINR } from "@/lib/package/engine";
import { stateFromRecommendation } from "@/lib/package/recommend";
import { computeQuote, type Quote } from "@/lib/package/engine";
import { usePackage } from "@/lib/package/store";
import type { PackageState } from "@/lib/package/types";
import { SectionHeading } from "./ui";
import { TBC, priceLabel } from "./PackagesSection";

function Cell({ children, head }: { children: React.ReactNode; head?: boolean }) {
  return head ? <th scope="col" className="min-w-[11rem] border-b border-line bg-bone/60 px-4 py-3 text-left font-display text-lg font-normal">{children}</th> : <td className="border-t border-line px-4 py-3 align-top text-[14px]">{children}</td>;
}

export function Compare() {
  const { compare, state, assistant, setView, toggleCompare, setStep } = usePackage();
  const picked = catalogue.packages.filter((p) => compare.includes(p.id));
  const mine = computeQuote(state);
  const sugState: PackageState | null = assistant.rec ? stateFromRecommendation(assistant.rec, assistant.items, assistant.rec.notes) : null;
  const sug = sugState ? computeQuote(sugState) : null;

  const lines = (q: Quote, st: PackageState, g: (typeof LINE_GROUPS)[number]) => {
    const l = q.lines.filter((x) => x.group === g);
    void st;
    return l.length ? <ul className="space-y-1">{l.map((x) => <li key={x.key}>{x.label}{x.qty > 1 ? ` × ${x.qty}` : ""}</li>)}</ul> : <span className="text-mute">—</span>;
  };

  return (
    <div className="space-y-14" data-testid="compare">
      <section>
        <SectionHeading eyebrow="Compare packages" title="Package concepts side by side">Tick “Compare” on up to three packages in the Explore tab. Anything BCP hasn&apos;t configured is marked rather than guessed.</SectionHeading>
        {picked.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-ink/20 bg-white/60 p-8 text-center">
            <p className="text-[15px] text-mute">No packages selected to compare yet.</p>
            <button className="btn-ghost mt-4" onClick={() => setView("packages")}>Choose packages</button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[10px] border border-line bg-white" tabIndex={0} aria-label="Package concept comparison">
            <table className="w-full border-collapse text-left" data-testid="compare-table">
              <thead>
                <tr><Cell head><span className="sr-only">Feature</span></Cell>{picked.map((p) => <Cell head key={p.id}>{p.name} <button onClick={() => toggleCompare(p.id)} className="ml-2 align-middle text-[11px] uppercase tracking-label text-mute underline" aria-label={`Remove ${p.name} from comparison`}>remove</button></Cell>)}</tr>
              </thead>
              <tbody>
                {[
                  ["Category", (p: (typeof picked)[number]) => p.category],
                  ["Events", (p: (typeof picked)[number]) => p.events.map((e) => eventLabel(e)).join(" + ")],
                  ["Price", (p: (typeof picked)[number]) => priceLabel(p)],
                  ["Photographers / videographers", (p: (typeof picked)[number]) => p.crew ?? TBC],
                  ["Coverage", (p: (typeof picked)[number]) => p.coverage ?? TBC],
                  ["Album", (p: (typeof picked)[number]) => p.album ?? TBC],
                  ["Video", (p: (typeof picked)[number]) => p.video ?? TBC],
                  ["Add-on options", (p: (typeof picked)[number]) => p.addOns.map((id) => catalogue.services.find((s) => s.id === id)?.name).filter(Boolean).join(", ")],
                ].map(([label, fn]) => (
                  <tr key={label as string}><th scope="row" className="border-t border-line bg-bone/30 px-4 py-3 align-top text-[12px] font-normal uppercase tracking-label text-mute">{label as string}</th>{picked.map((p) => <Cell key={p.id}>{(fn as (p: (typeof picked)[number]) => string)(p)}</Cell>)}</tr>
                ))}
                <tr><th scope="row" className="border-t border-line bg-bone/30 px-4 py-3" /> {picked.map((p) => <Cell key={p.id}><button className="btn-ghost !min-h-[40px] !px-4" onClick={() => setView("packages")}>See in packages</button></Cell>)}</tr>
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <SectionHeading eyebrow="Your options" title="My package vs assistant suggestion">Live from the same pricing engine as everything else.</SectionHeading>
        <div className="overflow-x-auto rounded-[10px] border border-line bg-white" tabIndex={0} aria-label="My package versus assistant suggestion">
          <table className="w-full border-collapse text-left" data-testid="compare-mine">
            <thead><tr><Cell head><span className="sr-only">Feature</span></Cell><Cell head>My package</Cell><Cell head>Assistant suggestion</Cell></tr></thead>
            <tbody>
              <tr><th scope="row" className="border-t border-line bg-bone/30 px-4 py-3 align-top text-[12px] font-normal uppercase tracking-label text-mute">Events</th>
                <Cell>{state.events.length ? state.events.map((e) => eventName(state.events, e)).join(", ") : <span className="text-mute">—</span>}</Cell>
                <Cell>{sugState?.events.length ? sugState.events.map((e) => eventName(sugState.events, e)).join(", ") : <span className="text-mute">Ask the assistant</span>}</Cell></tr>
              {LINE_GROUPS.map((g) => (
                <tr key={g}><th scope="row" className="border-t border-line bg-bone/30 px-4 py-3 align-top text-[12px] font-normal uppercase tracking-label text-mute">{g}</th><Cell>{lines(mine, state, g)}</Cell><Cell>{sug && sugState ? lines(sug, sugState, g) : <span className="text-mute">—</span>}</Cell></tr>
              ))}
              <tr><th scope="row" className="border-t border-line bg-bone/30 px-4 py-3 text-[12px] font-normal uppercase tracking-label text-mute">Estimated total</th><Cell><strong className="font-display text-xl font-normal" data-testid="compare-mine-total">{formatINR(mine.total)}</strong></Cell><Cell>{sug ? <strong className="font-display text-xl font-normal" data-testid="compare-sug-total">{formatINR(sug.total)}</strong> : <span className="text-mute">—</span>}</Cell></tr>
              <tr><th scope="row" className="border-t border-line bg-bone/30 px-4 py-3 text-[12px] font-normal uppercase tracking-label text-mute">Booking advance (15%)</th><Cell>{formatINR(mine.schedule[0]?.amount ?? 0)}</Cell><Cell>{sug ? formatINR(sug.schedule[0]?.amount ?? 0) : "—"}</Cell></tr>
            </tbody>
          </table>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="btn-ghost" onClick={() => { setStep(3); setView("builder"); }}>Edit my package</button>
          <button className="btn-ghost" onClick={() => setView("assistant")}>Open assistant</button>
        </div>
      </section>
    </div>
  );
}
