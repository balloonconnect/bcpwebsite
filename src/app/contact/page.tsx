import type { Metadata } from "next";
import Link from "next/link";
import { getLocations, getSettings } from "@/lib/content";
import { EMAIL, PHONE, telLink, waLink } from "@/lib/site";
import { PageHero } from "@/components/Sections";
import { WhatsAppIcon } from "@/components/Social";

export const revalidate = 60;
export const metadata: Metadata = { title: "Contact", description: "Contact Balloon Connect Photography on WhatsApp +91 7094295334 or balloonconnectcbe@gmail.com. Serving Coimbatore, Tiruppur, Erode and Bangalore.", alternates: { canonical: "/contact/" } };

export default async function ContactPage() {
  const [s, locations] = await Promise.all([getSettings(), getLocations()]);
  return (
    <>
      <PageHero eyebrow="Contact" title="Let's talk about your day" text="The quickest way to reach us is WhatsApp. For a detailed quotation, send an enquiry with your date and requirements." />
      <section className="px-[var(--gutter)] pb-24">
        <div className="wrap grid gap-6 md:grid-cols-3">
          <a href={waLink("Hi BCP, I'd like to enquire about a photoshoot.")} target="_blank" rel="noreferrer" className="card group p-7 transition-colors hover:border-ink" data-testid="contact-whatsapp">
            <WhatsAppIcon size={22} />
            <p className="eyebrow mt-6">WhatsApp</p>
            <p className="mt-1 font-display text-2xl">{PHONE}</p>
            <p className="mt-2 text-sm text-mute">Chat with us →</p>
          </a>
          <a href={telLink()} className="card p-7 transition-colors hover:border-ink">
            <p className="eyebrow mt-[38px]">Call</p>
            <p className="mt-1 font-display text-2xl">{PHONE}</p>
          </a>
          <a href={`mailto:${EMAIL}`} className="card p-7 transition-colors hover:border-ink">
            <p className="eyebrow mt-[38px]">Email</p>
            <p className="mt-1 break-all font-display text-xl">{EMAIL}</p>
          </a>
        </div>

        <div className="wrap mt-16 grid gap-12 md:grid-cols-2">
          <div>
            <h2 className="display-m font-display">Instagram</h2>
            <ul className="mt-6 space-y-3">
              {s.instagram.map((i) => (
                <li key={i.handle}><a href={i.url} target="_blank" rel="noreferrer" className="link-underline text-lg">{i.handle}</a> <span className="text-sm text-mute">· {i.label}</span></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="display-m font-display">We serve</h2>
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {locations.map((l) => (
                <li key={l.slug} className="flex items-center justify-between gap-4 py-4">
                  <Link href={`/locations/${l.slug}/`} className="font-display text-xl link-underline">{l.city}</Link>
                  <a href={l.map_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.city}, India`)}`} target="_blank" rel="noreferrer" className="text-[12px] uppercase tracking-label text-mute hover:text-ink">Map ↗</a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="wrap mt-16 rounded-[6px] bg-bone p-8 md:flex md:items-center md:justify-between">
          <p className="font-display text-2xl">Planning a shoot? Send the details and get a quotation.</p>
          <Link href="/book/" className="btn-primary mt-5 md:mt-0">Book a Shoot</Link>
        </div>
      </section>
    </>
  );
}
