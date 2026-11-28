import type { Metadata } from "next";
import { getServices } from "@/lib/content";
import { PHONE, telLink, waLink } from "@/lib/site";
import EnquiryForm from "@/components/EnquiryForm";
import { WhatsAppIcon } from "@/components/Social";
import { SplitText } from "@/components/AnimationWrapper";

export const revalidate = 60;
export const metadata: Metadata = { title: "Book a Shoot — Enquiry", description: "Send Balloon Connect Photography your date, location and requirements to receive a quotation.", alternates: { canonical: "/book/" } };

export default async function BookPage() {
  const services = await getServices();
  return (
    <section className="px-[var(--gutter)] pb-24 pt-[calc(var(--header-h)+3rem)]">
      <div className="wrap grid gap-14 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <p className="eyebrow">Book a shoot</p>
          <h1 className="display-l mt-4 font-display"><SplitText text="Tell us about your day." /></h1>
          <p className="mt-6 max-w-[44ch] text-[15px] leading-relaxed text-mute">
            Share a few details and we'll come back with availability and a quotation. You'll get an enquiry ID straight away. Your date is confirmed only after BCP approves the booking.
          </p>
          <div className="mt-10 space-y-3 text-sm">
            <a href={waLink("Hi BCP, I'd like to enquire about a photoshoot.")} target="_blank" rel="noreferrer" className="flex items-center gap-3 text-[#1F8F4E]"><WhatsAppIcon /> Prefer WhatsApp? Chat with us</a>
            <a href={telLink()} className="block text-mute">Call {PHONE}</a>
          </div>
        </div>
        <EnquiryForm types={services.map((s) => s.title)} />
      </div>
    </section>
  );
}
