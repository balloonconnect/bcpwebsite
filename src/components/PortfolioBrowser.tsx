"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import type { Category, Project } from "@/lib/content";
import { ProjectCard } from "./Sections";
import { EASE } from "./AnimationWrapper";

const ASPECTS = ["aspect-[4/5]", "aspect-[3/4]", "aspect-[1/1]", "aspect-[4/3]", "aspect-[2/3]"];

/** Category filter + editorial masonry. The selected category is kept in the URL (?category=). */
export default function PortfolioBrowser({ projects, categories }: { projects: Project[]; categories: Category[] }) {
  const [cat, setCat] = useState<string>("all");

  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("category");
    if (c && categories.some((x) => x.slug === c)) setCat(c);
  }, [categories]);

  const choose = (c: string) => {
    setCat(c);
    const url = new URL(window.location.href);
    if (c === "all") url.searchParams.delete("category");
    else url.searchParams.set("category", c);
    window.history.replaceState(null, "", url);
  };

  const used = useMemo(() => new Set(projects.map((p) => p.category)), [projects]);
  const shown = cat === "all" ? projects : projects.filter((p) => p.category === cat);
  const name = (s: string | null) => categories.find((c) => c.slug === s)?.name ?? "";

  return (
    <div>
      <LayoutGroup>
        <div className="no-scrollbar -mx-[var(--gutter)] flex gap-2 overflow-x-auto px-[var(--gutter)] pb-2" role="tablist" aria-label="Filter by category">
          {[{ slug: "all", name: "All" }, ...categories].map((c) => {
            const empty = c.slug !== "all" && !used.has(c.slug);
            return (
              <button
                key={c.slug}
                role="tab"
                aria-selected={cat === c.slug}
                onClick={() => choose(c.slug)}
                className={`relative shrink-0 rounded-full px-4 py-2 text-[12px] uppercase tracking-label transition-colors ${cat === c.slug ? "text-paper" : empty ? "text-mute/60 hover:text-ink" : "text-mute hover:text-ink"}`}
              >
                {cat === c.slug && <motion.span layoutId="pf-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ duration: 0.45, ease: EASE }} />}
                <span className="relative">{c.name}</span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      <div className="mt-10 columns-1 gap-[clamp(1rem,0.5rem+1.5vw,2rem)] sm:columns-2 lg:columns-3" data-testid="masonry">
        <AnimatePresence mode="popLayout">
          {shown.map((p, i) => (
            <motion.div
              key={p.slug}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="mb-12 break-inside-avoid"
            >
              <ProjectCard p={p} categoryLabel={name(p.category)} aspect={ASPECTS[i % ASPECTS.length]} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {shown.length === 0 && (
        <div className="mt-6 rounded-[6px] border border-dashed border-line p-10 text-center" data-testid="portfolio-empty">
          <p className="font-display text-2xl">No {cat === "all" ? "" : name(cat).toLowerCase() + " "}stories published yet.</p>
          <p className="mt-2 text-sm text-mute">New work is added regularly — follow us on Instagram or ask for samples on WhatsApp.</p>
        </div>
      )}
    </div>
  );
}
