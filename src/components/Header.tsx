"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Navigation from "./Navigation";
import MobileMenu from "./MobileMenu";
import { useCart } from "@/lib/cart";
import { site } from "@/data/catalog";
import { EASE } from "./AnimationWrapper";

export default function Header() {
  const { count, setOpen } = useCart();
  const [menu, setMenu] = useState(false);
  const [solid, setSolid] = useState(false);
  const [bump, setBump] = useState(false);
  const [hint, setHint] = useState(false); // draws attention to the burger until it has been opened once
  const reduce = useReducedMotion();
  const path = usePathname();
  const onHome = path === "/";
  const onProduct = path.startsWith("/products");

  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    try {
      if (!localStorage.getItem("bcp-menu-seen")) setHint(true);
    } catch {
      setHint(true);
    }
  }, []);
  useEffect(() => {
    if (!menu) return;
    setHint(false);
    try { localStorage.setItem("bcp-menu-seen", "1"); } catch {}
  }, [menu]);
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [path]);
  useEffect(() => {
    if (!count) return;
    setBump(true);
    const t = setTimeout(() => setBump(false), 400);
    return () => clearTimeout(t);
  }, [count]);

  const light = menu; // header sits on the burgundy menu → white text

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${light ? "text-paper" : "text-ink"} ${
          solid && !onHome && !menu && !onProduct ? "bg-paper/95" : ""
        }`}
      >
        {onProduct && !menu && (
          <div
            aria-hidden
            className="absolute inset-x-0 -bottom-8 top-0 -z-10 bg-white/20 backdrop-blur-[10px] [mask-image:linear-gradient(#000_40%,transparent)]"
          />
        )}
        <div className="grid h-[var(--header-h)] grid-cols-[1fr_auto] items-center gap-x-8 px-[var(--gutter)] lg:grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)]">
          <Link href="/" className="flex items-center gap-2.5 whitespace-nowrap font-display text-[clamp(1rem,0.9rem+0.45vw,1.35rem)] leading-none tracking-[-0.02em]" aria-label={`${site.artist} — home`}>
            <Image src="/brand/bcp-logo-96.png" alt="" width={44} height={44} priority className="h-9 w-9 shrink-0 sm:h-11 sm:w-11" />
            <span className="hidden min-[400px]:inline">{site.artist}</span>
            <span className="min-[400px]:hidden">Balloon Connect</span>
          </Link>

          <Navigation />

          <div className="flex items-center justify-end gap-4 text-[12px] sm:gap-5 sm:text-[13px] lg:gap-7">
            <Link href="/account/" className="hidden uppercase tracking-label transition-opacity hover:opacity-60 md:inline">
              Account
            </Link>
            <button
              onClick={() => setOpen(true)}
              className="hidden items-center gap-2 uppercase tracking-label md:flex"
              aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
              data-testid="cart-button"
            >
              Cart
              <motion.span
                animate={{ scale: bump ? 1.3 : 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 15 }}
                className={`grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[10px] tracking-normal ${light ? "bg-paper text-accent" : "bg-ink text-paper"}`}
                data-testid="cart-count"
              >
                {count}
              </motion.span>
            </button>
            <Link href="/contact/" className="btn-primary hidden !min-h-[40px] !px-5 lg:inline-flex">
              <span className="diamond diamond-pulse" />
              Contact me
            </Link>
            <button
              className="relative -mr-1 h-8 w-8 lg:hidden"
              onClick={() => setMenu((m) => !m)}
              aria-expanded={menu}
              aria-controls="mobile-menu"
              aria-label={menu ? "Close menu" : "Menu"}
              data-testid="menu-toggle"
            >
              {hint && !menu && !reduce && <span aria-hidden className="menu-hint-ring" data-testid="menu-hint" />}
              {count > 0 && !menu && (
                <span className="absolute -right-1.5 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-flame px-1 text-[9px] font-medium text-white md:hidden" aria-hidden data-testid="menu-cart-badge">
                  {count}
                </span>
              )}
              {[-5, 0, 5].map((y, i) => (
                <motion.span
                  key={i}
                  className="absolute left-1.5 h-px w-5 bg-current"
                  style={{ top: 16 + y, originX: i === 1 ? 1 : 0 }}
                  animate={
                    menu
                      ? i === 1 ? { opacity: 0 } : { rotate: i === 0 ? 45 : -45, y: i === 0 ? 5 : -5, scaleX: 1 }
                      : hint && !reduce
                        ? { rotate: 0, y: 0, opacity: 1, scaleX: [1, 0.55, 1] }
                        : { rotate: 0, y: 0, opacity: 1, scaleX: 1 }
                  }
                  transition={
                    !menu && hint && !reduce
                      ? { duration: 0.9, ease: EASE, delay: i * 0.12, repeat: Infinity, repeatDelay: 2.2 }
                      : { duration: 0.4, ease: EASE }
                  }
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
