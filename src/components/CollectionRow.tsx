"use client";

import Link from "next/link";
import { useRef } from "react";
import { artworksIn, type Collection } from "@/data/catalog";
import ArtworkCard from "./ArtworkCard";
import { Reveal } from "./AnimationWrapper";

/** Numbered collection header + horizontally scrolling (and mouse-draggable) row of cards. */
export default function CollectionRow({ collection: c }: { collection: Collection }) {
  const works = artworksIn(c.slug);
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  return (
    <section className="py-12 md:py-16" aria-labelledby={`c-${c.slug}`} data-testid="collection-row">
      <div className="px-[var(--gutter)]">
        <Reveal>
          <p className="text-[13px] tracking-label text-flame">{c.number}</p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
            <h2 id={`c-${c.slug}`} className="display-m font-display">{c.title}</h2>
            <Link href={`/collections/${c.slug}/`} className="link-line mb-2" data-testid="view-all">
              View all {works.length}
            </Link>
          </div>
          <p className="mt-4 max-w-[60ch] text-[15px] leading-relaxed text-mute">{c.description}</p>
        </Reveal>
      </div>

      <div
        ref={track}
        className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-[clamp(1rem,0.5rem+1.5vw,2rem)] overflow-x-auto scroll-px-[var(--gutter)] px-[var(--gutter)] pb-4 md:cursor-grab"
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || !track.current) return;
          drag.current = { x: e.clientX, left: track.current.scrollLeft, moved: false };
        }}
        onPointerMove={(e) => {
          if (!drag.current || !track.current) return;
          const dx = e.clientX - drag.current.x;
          if (Math.abs(dx) > 4) {
            drag.current.moved = true;
            track.current.style.scrollSnapType = "none";
          }
          track.current.scrollLeft = drag.current.left - dx;
        }}
        onPointerUp={() => {
          if (track.current) track.current.style.scrollSnapType = "";
          setTimeout(() => (drag.current = null), 0);
        }}
        onPointerLeave={() => {
          if (track.current) track.current.style.scrollSnapType = "";
          drag.current = null;
        }}
        onClickCapture={(e) => {
          if (drag.current?.moved) e.preventDefault();
        }}
      >
        {works.map((a, i) => (
          <Reveal key={a.slug} delay={Math.min(i, 4) * 0.06} className="w-[72vw] shrink-0 snap-start sm:w-[44vw] lg:w-[min(27vw,420px)]">
            <ArtworkCard artwork={a} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
