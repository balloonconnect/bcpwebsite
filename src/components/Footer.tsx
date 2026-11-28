"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { footerLinks, site, telLink, waLink } from "@/data/catalog";
import Social from "./Social";
import { openCookieSettings } from "./CookieBanner";

/** Announcement + utility links + social. Used at the bottom of every page and overlaid on the home photo wall. */
export function FooterContent({ overlay = false }: { overlay?: boolean }) {
  return (
    <div className={`flex gap-6 md:flex-row md:items-end md:justify-between ${overlay ? "items-end justify-between" : "flex-col"}`}>
      <div>
        <p className="flex max-w-[34ch] items-start gap-3 text-[12px] uppercase leading-relaxed tracking-label sm:text-[13px]" data-testid="announcement">
          <span className="diamond diamond-pulse mt-[0.55em]" />
          {site.announcement}
        </p>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[11px] uppercase tracking-label">
          {footerLinks.map((l) => (
            <li key={l.href}><Link href={l.href} className="link-underline">{l.label}</Link></li>
          ))}
          <li><button onClick={openCookieSettings} className="link-underline uppercase tracking-label">Cookie settings</button></li>
        </ul>
      </div>
      <Social stack={overlay} />
    </div>
  );
}

export default function Footer() {
  const path = usePathname();
  if (path === "/") return null; // home shows the footer as an overlay on the artwall
  return (
    <footer className="mt-32 border-t border-line px-[var(--gutter)] py-10">
      <FooterContent />
      <address className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-6 text-[13px] not-italic" data-testid="footer-contact">
        <span className="font-medium">{site.artist}</span>
        <a href={telLink} className="link-underline">{site.phone}</a>
        <a href={waLink()} target="_blank" rel="noreferrer" className="link-underline">WhatsApp</a>
        <a href={`mailto:${site.email}`} className="link-underline">{site.email}</a>
        <a href={site.instagram} target="_blank" rel="noreferrer" className="link-underline">{site.instagramHandle}</a>
      </address>
      <p className="mt-4 text-[11px] text-mute">© {new Date().getFullYear()} {site.artist}. Serving {site.serviceAreas.slice(0, -1).join(", ")} and {site.serviceAreas[site.serviceAreas.length - 1]}.</p>
    </footer>
  );
}
