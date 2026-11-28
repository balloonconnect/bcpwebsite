"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/data/catalog";
import PlaceholderArt from "./PlaceholderArt";
import QuantitySelector from "./QuantitySelector";
import { EASE } from "./AnimationWrapper";

export default function CartDrawer() {
  const { open, setOpen, lines, subtotal, update, remove, maxQty, count } = useCart();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[60] bg-ink/40"
            onClick={() => setOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            data-testid="cart-backdrop"
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Cart"
            data-testid="cart-drawer"
            className="fixed right-0 top-0 z-[70] flex h-[100dvh] w-full max-w-[440px] flex-col bg-paper"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.65, ease: EASE }}
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-6">
              <h2 className="font-display text-3xl">Cart <span className="align-top text-sm font-sans text-mute">{count}</span></h2>
              <button ref={closeRef} onClick={() => setOpen(false)} aria-label="Close cart" className="transition-transform duration-300 hover:rotate-90">
                <X size={20} strokeWidth={1.3} />
              </button>
            </div>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center" data-testid="cart-empty">
                <p className="font-display text-3xl">Your cart is empty.</p>
                <p className="max-w-xs text-sm text-mute">Have a look at the collections — originals are one of a kind.</p>
                <Link href="/collections/" onClick={() => setOpen(false)} className="btn-primary">
                  <span className="diamond diamond-pulse" /> See the work
                </Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-line overflow-y-auto px-6">
                  <AnimatePresence initial={false}>
                    {lines.map((l) => (
                      <motion.li
                        key={l.slug}
                        layout
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 30, height: 0, paddingTop: 0, paddingBottom: 0 }}
                        transition={{ duration: 0.4, ease: EASE }}
                        className="flex gap-4 overflow-hidden py-5"
                        data-testid="cart-line"
                      >
                        <Link href={`/products/${l.slug}/`} onClick={() => setOpen(false)} className="h-28 w-24 shrink-0 bg-bone">
                          <PlaceholderArt palette={l.artwork.palette} variant={l.artwork.variant} label={l.artwork.title} />
                        </Link>
                        <div className="flex flex-1 flex-col">
                          <div className="flex justify-between gap-2">
                            <p className="font-display text-lg leading-tight">{l.artwork.title}</p>
                            <p className="text-sm tabular-nums">{formatPrice((l.artwork.price ?? 0) * l.qty)}</p>
                          </div>
                          <p className="mt-1 text-xs text-mute">
                            {l.artwork.medium} · {l.artwork.size}
                          </p>
                          <div className="mt-auto flex items-center justify-between pt-3">
                            {maxQty(l.artwork) > 1 ? (
                              <QuantitySelector size="sm" value={l.qty} max={maxQty(l.artwork)} onChange={(n) => update(l.slug, n)} />
                            ) : (
                              <span className="text-xs text-mute">Original · 1 of 1</span>
                            )}
                            <button onClick={() => remove(l.slug)} className="link-underline text-xs uppercase tracking-label text-mute">
                              Remove
                            </button>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="border-t border-line px-6 py-6">
                  <div className="flex justify-between text-sm">
                    <span className="uppercase tracking-label">Subtotal</span>
                    <span className="tabular-nums" data-testid="cart-subtotal">{formatPrice(subtotal)}</span>
                  </div>
                  <p className="mt-2 text-xs text-mute">Shipping and taxes calculated at checkout.</p>
                  <Link href="/cart/" onClick={() => setOpen(false)} className="btn-primary mt-5 w-full">
                    View cart &amp; checkout
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
