"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { isActive } from "./Navigation";
import { EASE } from "./AnimationWrapper";
import { NAV, PHONE, telLink, waLink } from "@/lib/site";

export default function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const path = usePathname();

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

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-ink px-[var(--gutter)] pb-8 pt-[calc(var(--header-h)+1.5rem)] text-paper xl:hidden"
          initial={{ clipPath: "circle(0% at 100% 0%)" }}
          animate={{ clipPath: "circle(150% at 100% 0%)" }}
          exit={{ clipPath: "circle(0% at 100% 0%)" }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          <ul className="flex flex-col gap-1">
            {NAV.map((l, i) => {
              const active = isActive(path, l.href);
              return (
                <li key={l.href} className="overflow-hidden">
                  <motion.div initial={{ y: "105%" }} animate={{ y: 0 }} exit={{ y: "105%" }} transition={{ duration: 0.7, delay: 0.1 + i * 0.05, ease: EASE }}>
                    <Link href={l.href} onClick={onClose} aria-current={active ? "page" : undefined} className={`flex items-baseline gap-4 font-display text-[clamp(2.4rem,10vw,3.6rem)] leading-[1.12] ${active ? "italic text-flame" : ""}`}>
                      <span aria-hidden className="font-sans text-[11px] not-italic tracking-label text-paper/40">0{i + 1}</span>
                      {l.label}
                    </Link>
                  </motion.div>
                </li>
              );
            })}
          </ul>

          <motion.div className="mt-auto pt-10" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.4 } }} exit={{ opacity: 0 }}>
            <div className="grid grid-cols-2 gap-3">
              <Link href="/client-gallery/" onClick={onClose} className="btn-light">Client Gallery</Link>
              <Link href="/book/" onClick={onClose} className="btn-primary !border-accent !bg-accent">Book a Shoot</Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-paper/15 pt-5 text-sm text-paper/80">
              <a href={waLink("Hi BCP, I'd like to enquire about a photoshoot.")} target="_blank" rel="noreferrer">WhatsApp</a>
              <a href={telLink()}>{PHONE}</a>
              <a href="https://www.instagram.com/balloon_connect_photography/" target="_blank" rel="noreferrer">Instagram</a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
