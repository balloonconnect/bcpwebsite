"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { artworks, type Artwork } from "@/data/catalog";

export type CartLine = { slug: string; qty: number };

type CartCtx = {
  lines: (CartLine & { artwork: Artwork })[];
  count: number;
  subtotal: number;
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (slug: string, qty?: number) => void;
  update: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
  maxQty: (a: Artwork) => number;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "noa-cart-v1";

/** Only originals are sold here and each is one-of-a-kind. Add print variants (with their own max) when a store is connected. */
const maxQty = (_a: Artwork) => 1;

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [raw, setRaw] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const s = localStorage.getItem(KEY);
      if (s) setRaw(JSON.parse(s));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(raw));
    } catch {}
  }, [raw, ready]);

  const add = useCallback((slug: string, qty = 1) => {
    const a = artworks.find((x) => x.slug === slug);
    if (!a || a.status !== "available") return;
    setRaw((prev) => {
      const cur = prev.find((l) => l.slug === slug);
      if (cur) return prev.map((l) => (l.slug === slug ? { ...l, qty: Math.min(maxQty(a), l.qty + qty) } : l));
      return [...prev, { slug, qty: Math.min(maxQty(a), qty) }];
    });
    setOpen(true);
  }, []);

  const update = useCallback((slug: string, qty: number) => {
    const a = artworks.find((x) => x.slug === slug);
    if (!a) return;
    setRaw((prev) =>
      qty <= 0 ? prev.filter((l) => l.slug !== slug) : prev.map((l) => (l.slug === slug ? { ...l, qty: Math.min(maxQty(a), qty) } : l))
    );
  }, []);

  const remove = useCallback((slug: string) => setRaw((p) => p.filter((l) => l.slug !== slug)), []);
  const clear = useCallback(() => setRaw([]), []);

  const value = useMemo(() => {
    const lines = raw
      .map((l) => ({ ...l, artwork: artworks.find((a) => a.slug === l.slug)! }))
      .filter((l) => l.artwork);
    return {
      lines,
      count: lines.reduce((s, l) => s + l.qty, 0),
      subtotal: lines.reduce((s, l) => s + l.qty * (l.artwork.price ?? 0), 0),
      open,
      setOpen,
      add,
      update,
      remove,
      clear,
      maxQty,
    };
  }, [raw, open, add, update, remove, clear]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useCart = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
};

/**
 * Checkout is intentionally NOT simulated. Set NEXT_PUBLIC_CHECKOUT_URL
 * (e.g. a Stripe Payment Link or Shopify checkout) to enable it.
 */
export const CHECKOUT_URL = process.env.NEXT_PUBLIC_CHECKOUT_URL || "";
