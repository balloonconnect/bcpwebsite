"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/site";

export const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href.replace(/\/$/, "")));

export default function Navigation() {
  const path = usePathname();
  return (
    <nav aria-label="Primary" className="hidden items-center gap-7 xl:flex">
      {NAV.map((n) => {
        const active = isActive(path, n.href);
        return (
          <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className="group relative py-1.5 text-[12.5px] uppercase tracking-label">
            {n.label}
            <span className={`absolute -bottom-0.5 left-0 h-px w-full origin-left bg-flame transition-transform duration-500 ease-soft ${active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
          </Link>
        );
      })}
    </nav>
  );
}
