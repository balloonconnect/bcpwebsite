import type { Metadata } from "next";
import { getServices } from "@/lib/content";
import { BookingCTA, PageHero, ServiceCard } from "@/components/Sections";
import { Reveal } from "@/components/AnimationWrapper";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Photography Services — Weddings, Maternity, Newborn, Birthdays & Events",
  description: "Wedding, engagement, pre-wedding, maternity, newborn, baby shower, birthday, family, traditional event and portrait photography by Balloon Connect Photography.",
  alternates: { canonical: "/services/" },
};

export default async function ServicesPage() {
  const services = await getServices();
  return (
    <>
      <PageHero eyebrow="Services" title="Photography for every chapter" text="From wedding mornings to a baby's first smile — choose a service to see how we work, what's included and past stories." />
      <section className="px-[var(--gutter)] pb-24">
        <div className="wrap grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => <Reveal key={s.slug} delay={(i % 3) * 0.05}><ServiceCard s={s} index={i} /></Reveal>)}
        </div>
      </section>
      <BookingCTA />
    </>
  );
}
