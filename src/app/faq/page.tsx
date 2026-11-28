import type { Metadata } from "next";
import { getFaqs } from "@/lib/content";
import { BookingCTA, FaqList, PageHero } from "@/components/Sections";

export const revalidate = 60;
export const metadata: Metadata = { title: "Frequently Asked Questions", description: "Answers about booking, locations, photo delivery, albums and privacy at Balloon Connect Photography.", alternates: { canonical: "/faq/" } };

export default async function FaqPage() {
  const faqs = await getFaqs();
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <PageHero eyebrow="FAQ" title="Frequently asked questions" />
      <section className="px-[var(--gutter)] pb-24"><div className="wrap max-w-[900px]"><FaqList faqs={faqs} /></div></section>
      <BookingCTA />
    </>
  );
}
