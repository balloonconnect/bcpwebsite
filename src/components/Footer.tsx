"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { footerLinks, site } from "@/data/catalog";
import Social from "./Social";
import { openCookieSettings } from "./CookieBanner";

/** Announcement + utility links + social. Used at the bottom of every page and overlaid on the home artwall. */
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
      <p className="mt-8 text-[11px] text-mute">© {new Date().getFullYear()} {site.artist}. {site.placeholderNotice}</p>
    </footer>
  );
}
