"use client";

import Link from "next/link";
import { formatPrice, statusLabel, type Artwork } from "@/data/catalog";
import PlaceholderArt from "./PlaceholderArt";

/** Card: image with a white status tag, serif title on the left, status / price on the right. */
export default function ArtworkCard({ artwork: a, className = "" }: { artwork: Artwork; className?: string }) {
  return (
    <Link href={`/products/${a.slug}/`} className={`group block ${className}`} data-testid="artwork-card" draggable={false}>
      <div className="relative aspect-[4/5] overflow-hidden bg-bone transition-shadow duration-[800ms] ease-soft group-hover:shadow-[0_30px_60px_-30px_rgba(0,0,0,0.35)]">
        <div className="h-full w-full transition-transform duration-[1200ms] ease-soft group-hover:scale-[1.04]">
          <PlaceholderArt palette={a.palette} variant={a.variant} label={a.title} />
        </div>
        <span className="absolute left-3 top-3 flex items-center gap-2 bg-paper px-2.5 py-1.5 text-[11px] uppercase tracking-label">
          <span className="diamond" />
          {statusLabel(a.status)}
        </span>
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <h3 className="font-display text-[clamp(1.125rem,1.04rem+0.37vw,1.375rem)] leading-tight">
          <span className="link-underline">{a.title}</span>
        </h3>
        <p className="shrink-0 text-[11px] uppercase tracking-label text-mute">
          {a.status === "available" && a.price ? formatPrice(a.price) : statusLabel(a.status)}
        </p>
      </div>
    </Link>
  );
}
