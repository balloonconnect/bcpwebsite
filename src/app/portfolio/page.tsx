import type { Metadata } from "next";
import Link from "next/link";
import { getCategories, getCollections, getProjects } from "@/lib/content";
import PortfolioBrowser from "@/components/PortfolioBrowser";
import { BookingCTA, PageHero } from "@/components/Sections";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Portfolio — Wedding, Maternity, Baby & Event Photography",
  description: "Browse Balloon Connect Photography's wedding, maternity, newborn, birthday, family and traditional event stories from Coimbatore, Tiruppur, Erode and Bangalore.",
  alternates: { canonical: "/portfolio/" },
};

export default async function PortfolioPage() {
  const [projects, categories, collections] = await Promise.all([getProjects(), getCategories(), getCollections()]);
  return (
    <>
      <PageHero eyebrow="Portfolio" title="Stories we've photographed" text="Weddings, new beginnings and family celebrations — filter by the kind of moment you're planning.">
        <nav aria-label="Collections" className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
          {collections.map((c) => (
            <Link key={c.slug} href={`/portfolio/collections/${c.slug}/`} className="link-underline text-[13px] uppercase tracking-label text-mute hover:text-ink">{c.title}</Link>
          ))}
        </nav>
      </PageHero>
      <section className="px-[var(--gutter)] pb-24"><div className="wrap"><PortfolioBrowser projects={projects} categories={categories} /></div></section>
      <BookingCTA />
    </>
  );
}
