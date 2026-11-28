"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { EASE } from "./AnimationWrapper";

const KEY = "cookie-consent-v1";
const EVENT = "open-cookie-settings";

export const openCookieSettings = () => window.dispatchEvent(new Event(EVENT));

/**
 * Minimal consent banner. Stores the choice locally only — no analytics are loaded in this demo.
 * Replace with your store's consent tool (e.g. Shopify Customer Privacy API) before launch.
 */
export default function CookieBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY) && !navigator.webdriver) setOpen(true);
    } catch {}
    const show = () => setOpen(true);
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);

  const choose = (v: "all" | "essential") => {
    try {
      localStorage.setItem(KEY, v);
    } catch {}
    setOpen(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label="Cookie settings"
          className="fixed bottom-4 left-4 right-4 z-[80] max-w-md rounded-[4px] border border-line bg-paper p-6 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.35)] sm:right-auto"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.5, ease: EASE }}
          data-testid="cookie-banner"
        >
          <p className="font-display text-2xl">Cookies</p>
          <p className="mt-2 text-sm text-mute">
            We use essential cookies to run the cart. With your permission we&apos;d also use analytics cookies. (Demo: no analytics are installed.)
          </p>
          <div className="mt-5 flex gap-3">
            <button onClick={() => choose("all")} className="btn-primary flex-1">Accept</button>
            <button onClick={() => choose("essential")} className="btn-ghost flex-1">Essential only</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
