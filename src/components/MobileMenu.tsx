"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { NAV, isActive } from "./Navigation";
import { EASE } from "./AnimationWrapper";
import { useCart } from "@/lib/cart";
import { site } from "@/data/catalog";

export default function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const path = usePathname();
  const { count, setOpen } = useCart();

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const links = [...NAV, { href: "/contact/", label: "Contact me" }];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-accent px-[var(--gutter)] pb-8 pt-[var(--header-h)] text-paper lg:hidden"
          initial={{ clipPath: "circle(0% at 100% 0%)" }}
          animate={{ clipPath: "circle(150% at 100% 0%)" }}
          exit={{ clipPath: "circle(0% at 100% 0%)" }}
          transition={{ duration: 0.8, ease: EASE }}
        >
          {/* concentric line art */}
          <svg aria-hidden className="pointer-events-none absolute -right-1/3 -top-1/4 h-[130vw] w-[130vw] opacity-[0.12]" viewBox="0 0 200 200">
            {Array.from({ length: 9 }).map((_, i) => (
              <circle key={i} cx="100" cy="100" r={20 + i * 10} fill="none" stroke="#fff" strokeWidth=".4" />
            ))}
          </svg>

          <ul className="relative my-auto flex flex-col items-center gap-1 text-center">
            {links.map((l, i) => {
              const active = isActive(path, l.href);
              return (
                <li key={l.href} className="overflow-hidden">
                  <motion.div initial={{ y: "105%" }} animate={{ y: 0 }} exit={{ y: "105%" }} transition={{ duration: 0.8, delay: 0.12 + i * 0.06, ease: EASE }}>
                    <Link href={l.href} onClick={onClose} aria-current={active ? "page" : undefined} className={`block font-display text-[clamp(3rem,13vw,4.5rem)] leading-[1.08] ${active ? "italic" : ""}`}>
                      {l.label}
                    </Link>
                  </motion.div>
                </li>
              );
            })}
          </ul>

          <motion.div className="relative" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.45 } }} exit={{ opacity: 0 }}>
            <div className="flex justify-center gap-8 pb-6 text-[13px] uppercase tracking-label">
              <Link href="/account/" onClick={onClose}>Account</Link>
              <button onClick={() => { onClose(); setOpen(true); }} className="flex items-center gap-2 uppercase">
                Cart <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-paper px-1 text-[10px] text-accent">{count}</span>
              </button>
            </div>
            <div className="flex items-center justify-center gap-6 border-t border-paper/20 pt-5 text-sm">
              <span className="text-[11px] uppercase tracking-label text-paper/60">Follow</span>
              <a href={site.instagram} target="_blank" rel="noreferrer">Instagram</a>
              <a href={site.tiktok} target="_blank" rel="noreferrer">TikTok</a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
