import type { Metadata } from "next";
import Link from "next/link";
import { getLocations } from "@/lib/content";
import { BookingCTA, PageHero } from "@/components/Sections";

export const revalidate = 60;
export const metadata: Metadata = { title: "Locations — Coimbatore, Tiruppur, Erode & Bangalore", description: "Balloon Connect Photography serves Coimbatore, Tiruppur, Erode and Bangalore.", alternates: { canonical: "/locations/" } };

export default async function LocationsPage() {
  const locations = await getLocations();
  return (
    <>
      <PageHero eyebrow="Locations" title="Where we photograph" text="BCP serves families across Coimbatore, Tiruppur, Erode and Bangalore. Travel elsewhere is possible on request." />
      <section className="px-[var(--gutter)] pb-24">
        <div className="wrap grid gap-6 sm:grid-cols-2">
          {locations.map((l) => (
            <Link key={l.slug} href={`/locations/${l.slug}/`} className="card group p-8 transition-colors hover:border-ink">
              <p className="eyebrow">Photography in</p>
              <h2 className="mt-2 font-display text-4xl transition-transform duration-500 ease-soft group-hover:translate-x-1">{l.city}</h2>
              <p className="mt-3 text-sm text-mute">{l.headline}</p>
            </Link>
          ))}
        </div>
      </section>
      <BookingCTA />
    </>
  );
}
