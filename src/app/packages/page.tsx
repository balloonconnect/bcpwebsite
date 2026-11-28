import type { Metadata } from "next";
import { getPackageGroups, getPackages } from "@/lib/content";
import PackageExplorer from "@/components/PackageExplorer";
import { BookingCTA, PageHero } from "@/components/Sections";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Photography Packages & Pricing — Wedding, Maternity, Baby & Events",
  description: "Compare Balloon Connect Photography packages for weddings, mini photoshoots, maternity, baby & kids and events, then enquire on WhatsApp.",
  alternates: { canonical: "/packages/" },
};

export default async function PackagesPage() {
  const [groups, packages] = await Promise.all([getPackageGroups(), getPackages()]);
  return (
    <>
      <PageHero eyebrow="Packages" title="Packages & pricing" text="Choose a category, compare up to three packages side by side, and enquire about your date on WhatsApp. Every quotation is confirmed by BCP before booking." />
      <section className="px-[var(--gutter)] pb-24"><div className="wrap"><PackageExplorer groups={groups} packages={packages} /></div></section>
      <BookingCTA />
    </>
  );
}
