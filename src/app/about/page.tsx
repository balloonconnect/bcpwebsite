import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/content";
import Photo from "@/components/Photo";
import { BookingCTA, PageHero, ProcessSteps, SectionHead } from "@/components/Sections";
import { Reveal } from "@/components/AnimationWrapper";

export const revalidate = 60;
export const metadata: Metadata = { title: "About BCP", description: "Balloon Connect Photography — a photography studio serving Coimbatore, Tiruppur, Erode and Bangalore. Preview. Smile. Refer.", alternates: { canonical: "/about/" } };

const VALUES = [
  ["Genuine moments", "We guide gently and then step back, so the photos look like your people on their best day."],
  ["Clear communication", "Quotations, timelines and deliverables are agreed in writing before your booking is confirmed."],
  ["Your photos stay private", "Galleries are password-protected. We only share a shoot publicly with your permission."],
  ["Preview. Smile. Refer.", "You preview your photos, choose your favourites, and — we hope — tell your friends."],
];

export default async function AboutPage() {
  const s = await getSettings();
  return (
    <>
      <PageHero eyebrow="About BCP" title={s.about_title} text={s.about_text} />
      <section className="px-[var(--gutter)] pb-16">
        <div className="wrap grid gap-4 md:grid-cols-[2fr_1fr]">
          <Reveal className="relative aspect-[16/10] overflow-hidden rounded-[4px] bg-bone"><Photo src={null} alt="The BCP team at work" tone="sand" label="Team photo" sizes="(min-width:768px) 66vw, 100vw" /></Reveal>
          <Reveal delay={0.1} className="relative hidden aspect-[3/4] overflow-hidden rounded-[4px] bg-bone md:block"><Photo src={null} alt="Behind the scenes" tone="peach" label="Behind the scenes" sizes="33vw" /></Reveal>
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <SectionHead eyebrow="How we work" title="What you can expect" />
          <div className="grid gap-8 sm:grid-cols-2">
            {VALUES.map(([t, d], i) => (
              <Reveal key={t} delay={i * 0.05} className="border-t border-line pt-5">
                <h3 className="font-display text-2xl">{t}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-mute">{d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <section className="section bg-bone">
        <div className="wrap">
          <SectionHead eyebrow="The journey" title="From enquiry to delivery" action={<Link href="/how-it-works/" className="link-line">How it works</Link>} />
          <ProcessSteps steps={s.process} />
        </div>
      </section>
      <BookingCTA />
    </>
  );
}
