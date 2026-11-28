"use client";

import { useEffect, useMemo, useState } from "react";
import { LayoutGroup, motion } from "framer-motion";
import Link from "next/link";
import type { Package, PackageGroup } from "@/lib/content";
import { inr, waLink } from "@/lib/site";
import { WhatsAppIcon } from "./Social";
import { EASE } from "./AnimationWrapper";

const ROWS: [keyof Package, string][] = [
  ["duration", "Duration"],
  ["coverage", "Photography coverage"],
  ["edited_photos", "Edited photographs"],
  ["album", "Album"],
  ["video", "Video"],
  ["frames", "Frames"],
  ["calendar", "Calendar"],
  ["extras", "Additional services"],
];

const priceText = (p: Package) => (p.price != null ? inr(p.price) : p.price_note || "Price on request");

/** Package tabs + cards + side-by-side comparison. All content comes from the admin panel. */
export default function PackageExplorer({ groups, packages, initial }: { groups: PackageGroup[]; packages: Package[]; initial?: string }) {
  const [group, setGroup] = useState(initial && groups.some((g) => g.slug === initial) ? initial : groups[0]?.slug);
  const [compare, setCompare] = useState<string[]>([]);

  useEffect(() => {
    const g = new URLSearchParams(window.location.search).get("group");
    if (g && groups.some((x) => x.slug === g)) setGroup(g);
  }, [groups]);
  useEffect(() => setCompare([]), [group]);

  const list = useMemo(() => packages.filter((p) => p.group_slug === group), [packages, group]);
  const groupTitle = groups.find((g) => g.slug === group)?.title ?? "";
  const picked = list.filter((p) => compare.includes(p.id));
  const toggle = (id: string) => setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 3 ? c : [...c, id]));

  return (
    <div>
      <LayoutGroup>
        <div className="no-scrollbar -mx-[var(--gutter)] flex gap-2 overflow-x-auto px-[var(--gutter)]" role="tablist" aria-label="Package categories">
          {groups.map((g) => (
            <button key={g.slug} role="tab" aria-selected={group === g.slug} onClick={() => setGroup(g.slug)} className={`relative shrink-0 rounded-full px-4 py-2.5 text-[12px] uppercase tracking-label ${group === g.slug ? "text-paper" : "text-mute hover:text-ink"}`}>
              {group === g.slug && <motion.span layoutId="pk-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ duration: 0.45, ease: EASE }} />}
              <span className="relative">{g.title}</span>
            </button>
          ))}
        </div>
      </LayoutGroup>

      {list.length === 0 ? (
        <div className="mt-10 rounded-[6px] border border-dashed border-line p-10 text-center" data-testid="packages-empty">
          <p className="font-display text-2xl">{groupTitle} are being updated.</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-mute">Message us for the current options and a quotation for your date — we reply on WhatsApp.</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <a href={waLink(`Hi BCP, please share your ${groupTitle.toLowerCase()}.`)} target="_blank" rel="noreferrer" className="btn-primary !border-[#1F8F4E] !bg-[#1F8F4E]"><WhatsAppIcon /> Ask on WhatsApp</a>
            <Link href="/book/" className="btn-ghost">Send an enquiry</Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {list.map((p) => (
              <article key={p.id} className={`card flex flex-col p-7 ${p.featured ? "border-ink shadow-[0_30px_60px_-40px_rgba(0,0,0,0.4)]" : ""}`} data-testid="package-card">
                {p.featured && <span className="mb-3 self-start rounded-full bg-flame/15 px-3 py-1 text-[11px] uppercase tracking-label text-accent">Most chosen</span>}
                <h3 className="font-display text-2xl">{p.name}</h3>
                <p className="mt-2 font-display text-3xl">{priceText(p)}</p>
                {p.price != null && p.price_note && <p className="mt-1 text-xs text-mute">{p.price_note}</p>}
                <dl className="mt-6 flex-1 space-y-3 text-sm">
                  {ROWS.filter(([k]) => p[k]).map(([k, label]) => (
                    <div key={k} className="grid grid-cols-[9.5rem_1fr] gap-3 border-t border-line pt-3">
                      <dt className="text-mute">{label}</dt>
                      <dd className="whitespace-pre-line">{String(p[k])}</dd>
                    </div>
                  ))}
                </dl>
                {p.terms && (
                  <details className="mt-4 text-xs text-mute">
                    <summary className="cursor-pointer uppercase tracking-label">Terms</summary>
                    <p className="mt-2 whitespace-pre-line">{p.terms}</p>
                  </details>
                )}
                <div className="mt-6 flex flex-col gap-2">
                  <a href={waLink(`Hi BCP, I'm interested in the "${p.name}" package (${groupTitle}). Is my date available?`)} target="_blank" rel="noreferrer" className="btn-primary !border-[#1F8F4E] !bg-[#1F8F4E] hover:!bg-[#17713d]" data-testid="package-whatsapp">
                    <WhatsAppIcon /> Enquire on WhatsApp
                  </a>
                  <label className="flex cursor-pointer items-center justify-center gap-2 py-1.5 text-[12px] uppercase tracking-label text-mute">
                    <input type="checkbox" checked={compare.includes(p.id)} onChange={() => toggle(p.id)} disabled={!compare.includes(p.id) && compare.length >= 3} className="accent-[#B4520F]" />
                    Compare
                  </label>
                </div>
              </article>
            ))}
          </div>

          {picked.length >= 2 && (
            <section className="mt-14" aria-label="Package comparison" data-testid="package-compare">
              <h3 className="display-m font-display">Compare</h3>
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-sm">
                  <thead>
                    <tr>
                      <th className="w-44 border-b border-line py-3 text-left font-normal text-mute" />
                      {picked.map((p) => <th key={p.id} className="border-b border-line px-4 py-3 text-left font-display text-xl font-normal">{p.name}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    <tr><th className="border-b border-line py-3 text-left font-normal text-mute">Price</th>{picked.map((p) => <td key={p.id} className="border-b border-line px-4 py-3">{priceText(p)}</td>)}</tr>
                    {ROWS.map(([k, label]) => (
                      <tr key={k}>
                        <th className="border-b border-line py-3 text-left align-top font-normal text-mute">{label}</th>
                        {picked.map((p) => <td key={p.id} className="whitespace-pre-line border-b border-line px-4 py-3 align-top">{(p[k] as string) || "—"}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
