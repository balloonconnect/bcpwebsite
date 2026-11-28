"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { CHECKOUT_URL, useCart } from "@/lib/cart";
import { formatPrice } from "@/data/catalog";
import PlaceholderArt from "./PlaceholderArt";
import QuantitySelector from "./QuantitySelector";
import { EASE, SplitText } from "./AnimationWrapper";

export default function CartPageView() {
  const { lines, subtotal, update, remove, maxQty } = useCart();
  const [note, setNote] = useState("");

  const checkout = () => {
    if (CHECKOUT_URL) {
      window.location.href = CHECKOUT_URL;
      return;
    }
    // No fake payments: checkout stays disabled until a provider is configured.
    setNote("Checkout isn't connected in this demo. Set NEXT_PUBLIC_CHECKOUT_URL (Stripe, Shopify…) to enable payments.");
  };

  return (
    <div>
      <h1 className="font-display text-6xl font-light leading-none md:text-8xl">
        <SplitText text="Cart" />
      </h1>

      {lines.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-16 border-t border-line pt-16" data-testid="cart-page-empty">
          <p className="font-display text-3xl">Nothing here yet.</p>
          <p className="mt-3 text-mute">Browse the collections to find a painting or print.</p>
          <Link href="/collections/" className="btn-primary mt-8">See the work</Link>
        </motion.div>
      ) : (
        <div className="mt-16 grid gap-16 lg:grid-cols-12">
          <ul className="border-t border-line lg:col-span-8">
            <AnimatePresence initial={false}>
              {lines.map((l) => (
                <motion.li
                  key={l.slug}
                  layout
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.45, ease: EASE }}
                  className="overflow-hidden border-b border-line"
                  data-testid="cart-page-line"
                >
                  <div className="flex gap-6 py-8">
                    <Link href={`/products/${l.slug}/`} className="h-40 w-32 shrink-0 bg-bone md:h-48 md:w-40">
                      <PlaceholderArt palette={l.artwork.palette} variant={l.artwork.variant} label={l.artwork.title} />
                    </Link>
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <Link href={`/products/${l.slug}/`} className="link-underline font-display text-2xl">{l.artwork.title}</Link>
                          <p className="mt-1 text-sm text-mute">{l.artwork.medium} · {l.artwork.size}</p>
                          <p className="mt-1 text-sm text-mute">{formatPrice((l.artwork.price ?? 0))} each</p>
                        </div>
                        <button onClick={() => remove(l.slug)} aria-label={`Remove ${l.artwork.title}`} className="p-1 text-mute transition-transform duration-300 hover:rotate-90 hover:text-ink">
                          <X size={18} strokeWidth={1.3} />
                        </button>
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-4">
                        {maxQty(l.artwork) > 1 ? (
                          <QuantitySelector size="sm" value={l.qty} max={maxQty(l.artwork)} onChange={(n) => update(l.slug, n)} />
                        ) : (
                          <span className="text-xs uppercase tracking-label text-mute">Original · 1 of 1</span>
                        )}
                        <p className="tabular-nums">{formatPrice((l.artwork.price ?? 0) * l.qty)}</p>
                      </div>
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          <aside className="lg:col-span-4">
            <div className="bg-bone p-8 lg:sticky lg:top-28">
              <p className="label">Order summary</p>
              <div className="mt-6 flex justify-between text-sm"><span>Subtotal</span><span className="tabular-nums" data-testid="cart-page-subtotal">{formatPrice(subtotal)}</span></div>
              <div className="mt-2 flex justify-between text-sm text-mute"><span>Shipping</span><span>At checkout</span></div>
              <div className="mt-6 flex justify-between border-t border-line pt-6 font-display text-2xl"><span>Total</span><span className="tabular-nums">{formatPrice(subtotal)}</span></div>
              <button onClick={checkout} className="btn-primary mt-8 w-full" data-testid="checkout">Checkout</button>
              <AnimatePresence>
                {note && (
                  <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-4 text-xs leading-relaxed text-mute" role="status">
                    {note}
                  </motion.p>
                )}
              </AnimatePresence>
              <Link href="/collections/" className="link-underline mt-6 inline-block text-xs uppercase tracking-label">Continue browsing</Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
