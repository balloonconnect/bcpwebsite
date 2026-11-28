import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/content";
import { BookingCTA, PageHero, ProcessSteps } from "@/components/Sections";

export const revalidate = 60;
export const metadata: Metadata = { title: "How It Works — From Enquiry to Final Delivery", description: "How booking a shoot with Balloon Connect Photography works: enquiry, planning, the shoot, image selection, editing, album & video, and delivery.", alternates: { canonical: "/how-it-works/" } };

const DELIVERABLES = [
  ["Private online gallery", "Every client gets a password-protected Client Gallery to preview photos, mark favourites and choose album pictures."],
  ["Edited photographs", "Selected photographs are colour-corrected and retouched. The number of edited photos depends on your package."],
  ["Album", "Designed from your selections. You approve the design before it's printed."],
  ["Video", "Highlight films or full videos, depending on your package."],
  ["Frames & calendar", "Optional prints, frames and calendars, as listed in your package or quotation."],
];

export default async function HowItWorks() {
  const s = await getSettings();
  return (
    <>
      <PageHero eyebrow="How it works" title="A clear path from hello to your album" text="Here's exactly what happens after you get in touch. Your booking is confirmed only after BCP reviews your enquiry and approves the booking." />
      <section className="px-[var(--gutter)] pb-20"><div className="wrap"><ProcessSteps steps={s.process} /></div></section>
      <section className="section bg-bone">
        <div className="wrap grid gap-10 md:grid-cols-[1fr_2fr]">
          <h2 className="display-m font-display">What you receive</h2>
          <dl className="divide-y divide-line border-y border-line">
            {DELIVERABLES.map(([t, d]) => (
              <div key={t} className="grid gap-2 py-5 sm:grid-cols-[14rem_1fr]">
                <dt className="font-display text-xl">{t}</dt>
                <dd className="text-[15px] text-mute">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <section className="section">
        <div className="wrap flex flex-wrap gap-4">
          <Link href="/packages/" className="btn-ghost">See packages</Link>
          <Link href="/policies/booking/" className="btn-ghost">Booking policy</Link>
          <Link href="/faq/" className="btn-ghost">FAQ</Link>
        </div>
      </section>
      <BookingCTA />
    </>
  );
}
