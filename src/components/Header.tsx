"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Navigation from "./Navigation";
import MobileMenu from "./MobileMenu";
import { EASE } from "./AnimationWrapper";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <Image src="/brand/bcp-logo-96.png" alt="" width={40} height={40} priority className="h-9 w-9 sm:h-10 sm:w-10" />
      <span className={`leading-none ${light ? "text-paper" : ""}`}>
        <span className="block whitespace-nowrap font-display text-[17px] tracking-[-0.01em] sm:text-[19px]">Balloon Connect</span>
        <span className="mt-1 block text-[9.5px] uppercase tracking-wide opacity-70">Photography</span>
      </span>
    </span>
  );
}

/** Sticky header: transparent over the home hero, solid once you scroll or on inner pages. */
export default function Header() {
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const path = usePathname();
  const overHero = path === "/" && !scrolled && !menu;
  const hidden = path.startsWith("/admin");

  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [path]);

  if (hidden) return null;

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,color,box-shadow] duration-500 ${
          menu ? "text-paper" : overHero ? "text-paper" : "bg-paper/95 text-ink shadow-[0_1px_0_rgba(34,32,30,0.08)] backdrop-blur-md"
        }`}
      >
        <div className="mx-auto flex h-[var(--header-h)] max-w-[1600px] items-center justify-between gap-6 px-[var(--gutter)]">
          <Link href="/" aria-label="Balloon Connect Photography — home">
            <Logo light={overHero || menu} />
          </Link>

          <Navigation />

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link href="/client-gallery/" className={`hidden min-h-[40px] items-center rounded-[4px] border px-4 text-[12px] uppercase tracking-label transition-colors sm:inline-flex ${overHero || menu ? "border-paper/60 hover:bg-paper hover:text-ink" : "border-ink/25 hover:border-ink"}`}>
              Client Gallery
            </Link>
            <Link href="/book/" className="btn-primary !min-h-[40px] !px-4 sm:!px-5 !text-[12px] !border-accent !bg-accent hover:!border-ink hover:!bg-ink">
              <span className="diamond diamond-pulse !bg-paper" />
              <span className="sm:hidden">Book</span>
              <span className="hidden sm:inline">Book a Shoot</span>
            </Link>
            <button
              className="relative -mr-1 h-9 w-9 xl:hidden"
              onClick={() => setMenu((m) => !m)}
              aria-expanded={menu}
              aria-controls="mobile-menu"
              aria-label={menu ? "Close menu" : "Open menu"}
              data-testid="menu-toggle"
            >
              {[-5, 0, 5].map((y, i) => (
                <motion.span
                  key={i}
                  className="absolute left-2 h-px w-5 bg-current"
                  style={{ top: 18 + y }}
                  animate={menu ? (i === 1 ? { opacity: 0 } : { rotate: i === 0 ? 45 : -45, y: i === 0 ? 5 : -5 }) : { rotate: 0, y: 0, opacity: 1 }}
                  transition={{ duration: 0.4, ease: EASE }}
                />
              ))}
            </button>
          </div>
        </div>
      </header>
      <MobileMenu open={menu} onClose={() => setMenu(false)} />
    </>
  );
}
