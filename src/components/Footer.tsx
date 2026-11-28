"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import seed from "@/data/seed.json";
import { EMAIL, NAV, PHONE, POLICIES, telLink, waLink } from "@/lib/site";
import Social from "./Social";
import { Logo } from "./Header";
import { openCookieSettings } from "./CookieBanner";

export default function Footer() {
  const path = usePathname();
  if (path.startsWith("/admin")) return null;
  const cities = seed.locations;
  return (
    <footer className="bg-ink text-paper">
      <div className="wrap px-[var(--gutter)] pb-10 pt-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo light />
            <p className="mt-6 max-w-xs font-display text-2xl italic text-paper/90">{seed.settings.tagline}</p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-paper/60">{seed.settings.description}</p>
            <div className="mt-8"><Social dark /></div>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3 lg:col-span-8">
            <div>
              <p className="label !text-paper/45">Explore</p>
              <ul className="mt-4 space-y-2.5">
                {NAV.map((n) => <li key={n.href}><Link href={n.href} className="link-underline">{n.label}</Link></li>)}
                <li><Link href="/how-it-works/" className="link-underline">How It Works</Link></li>
                <li><Link href="/faq/" className="link-underline">FAQ</Link></li>
              </ul>
            </div>
            <div>
              <p className="label !text-paper/45">Locations</p>
              <ul className="mt-4 space-y-2.5">
                {cities.map((c) => <li key={c.slug}><Link href={`/locations/${c.slug}/`} className="link-underline">Photography in {c.city}</Link></li>)}
              </ul>
              <p className="label mt-8 !text-paper/45">Clients</p>
              <ul className="mt-4 space-y-2.5">
                <li><Link href="/book/" className="link-underline">Book a Shoot</Link></li>
                <li><Link href="/client-gallery/" className="link-underline">Client Gallery</Link></li>
              </ul>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="label !text-paper/45">Contact</p>
              <ul className="mt-4 space-y-2.5">
                <li><a href={telLink()} className="link-underline">{PHONE}</a></li>
                <li><a href={waLink("Hi BCP, I'd like to enquire about a photoshoot.")} target="_blank" rel="noreferrer" className="link-underline">WhatsApp</a></li>
                <li><a href={`mailto:${EMAIL}`} className="link-underline [overflow-wrap:anywhere]">{EMAIL}</a></li>
                {seed.settings.instagram.map((i) => (
                  <li key={i.handle}><a href={i.url} target="_blank" rel="noreferrer" className="link-underline">{i.handle}</a></li>
                ))}
              </ul>
              <p className="label mt-8 !text-paper/45">Policies</p>
              <ul className="mt-4 space-y-2.5">
                {POLICIES.map((p) => <li key={p.href}><Link href={p.href} className="link-underline">{p.label}</Link></li>)}
                <li><button onClick={openCookieSettings} className="link-underline text-left">Cookie settings</button></li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-16 flex flex-col justify-between gap-3 border-t border-paper/10 pt-6 text-xs text-paper/50 md:flex-row">
          <p>© {new Date().getFullYear()} Balloon Connect Photography · Coimbatore · Tiruppur · Erode · Bangalore</p>
          <p>Preview. Smile. Refer.</p>
        </div>
      </div>
    </footer>
  );
}
