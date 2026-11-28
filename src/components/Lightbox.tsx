"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Photo from "./Photo";

export type LightboxImage = { id: string; url: string | null; alt: string; caption?: string | null; tone?: string | null };

/** Masonry of images + full-screen viewer (keyboard, swipe, captions). */
export default function LightboxGallery({ images }: { images: LightboxImage[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const touch = useRef<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const go = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + images.length) % images.length)), [images.length]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close, go]);

  const cur = open !== null ? images[open] : null;

  return (
    <>
      <div className="columns-1 gap-4 sm:columns-2 lg:columns-3" data-testid="project-images">
        {images.map((img, i) => (
          <figure key={img.id} className="mb-4 break-inside-avoid">
            <button onClick={() => setOpen(i)} className="group relative block w-full overflow-hidden rounded-[3px] bg-bone" aria-label={`Open image ${i + 1}: ${img.alt}`} data-testid="open-image">
              <div className={`relative w-full ${["aspect-[4/5]", "aspect-[3/2]", "aspect-[2/3]", "aspect-square"][i % 4]}`}>
                <div className="absolute inset-0 transition-transform duration-700 ease-soft group-hover:scale-[1.03]">
                  <Photo src={img.url} alt={img.alt} tone={img.tone} sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" />
                </div>
              </div>
            </button>
            {img.caption && <figcaption className="mt-2 text-[13px] text-mute">{img.caption}</figcaption>}
          </figure>
        ))}
      </div>

      <AnimatePresence>
        {cur && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Image viewer"
            className="fixed inset-0 z-[90] flex flex-col bg-ink/95 text-paper"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touch.current === null) return;
              const dx = e.changedTouches[0].clientX - touch.current;
              if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
              touch.current = null;
            }}
            data-testid="lightbox"
          >
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="tabular-nums text-paper/70">{(open ?? 0) + 1} / {images.length}</span>
              <button onClick={close} aria-label="Close viewer" className="grid h-11 w-11 place-items-center rounded-full hover:bg-paper/10" autoFocus><X size={22} /></button>
            </div>
            <div className="relative flex-1">
              <AnimatePresence mode="wait">
                <motion.div key={cur.id} className="absolute inset-4 md:inset-x-20" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                  {cur.url ? (
                    <Image src={cur.url} alt={cur.alt} fill sizes="100vw" className="object-contain" />
                  ) : (
                    <Photo src={null} alt={cur.alt} tone={cur.tone} label="Placeholder" />
                  )}
                </motion.div>
              </AnimatePresence>
              {images.length > 1 && (
                <>
                  <button onClick={() => go(-1)} aria-label="Previous image" className="absolute left-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-ink/40 hover:bg-paper/15"><ChevronLeft /></button>
                  <button onClick={() => go(1)} aria-label="Next image" className="absolute right-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-ink/40 hover:bg-paper/15"><ChevronRight /></button>
                </>
              )}
            </div>
            <p className="min-h-[3rem] px-6 py-3 text-center text-sm text-paper/75">{cur.caption}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
