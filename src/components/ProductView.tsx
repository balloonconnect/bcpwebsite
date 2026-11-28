"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { VIEWS, formatPrice, statusLabel, type Artwork, type Collection } from "@/data/catalog";
import { useCart } from "@/lib/cart";
import PlaceholderArt from "./PlaceholderArt";
import { EASE } from "./AnimationWrapper";

function Gallery({ a }: { a: Artwork }) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setI(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const go = (n: number) => {
    const el = track.current;
    if (!el) return;
    const k = Math.max(0, Math.min(VIEWS.length - 1, n));
    el.scrollTo({ left: k * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div>
      <div
        ref={track}
        className="no-scrollbar flex h-[min(78vh,62vw)] min-h-[340px] snap-x snap-mandatory overflow-x-auto"
        tabIndex={0}
        aria-label="Artwork images — use arrow keys to browse"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(i + 1);
          if (e.key === "ArrowLeft") go(i - 1);
        }}
        data-testid="gallery"
      >
        {VIEWS.map((v, k) => (
          <figure key={k} className="relative h-full w-full shrink-0 snap-center overflow-hidden bg-bone">
            <motion.div className="h-full w-full" initial={{ scale: 1.06, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.2, ease: EASE }}>
              <PlaceholderArt palette={a.palette} variant={a.variant} view={v.id} label={`${a.title} — ${v.label}`} />
            </motion.div>
            <figcaption className="absolute bottom-4 right-4 bg-paper px-2.5 py-1.5 text-[11px] uppercase tracking-label">{v.label}</figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-5 flex justify-center gap-2.5" role="tablist" aria-label="Choose image">
        {VIEWS.map((v, k) => (
          <button
            key={k}
            role="tab"
            aria-selected={i === k}
            aria-label={`Image ${k + 1}: ${v.label}`}
            onClick={() => go(k)}
            className={`h-1.5 w-1.5 rotate-45 transition-all duration-500 ease-soft ${i === k ? "scale-150 bg-ink" : "bg-line hover:bg-mute"}`}
          />
        ))}
      </div>
    </div>
  );
}

function Notify({ a }: { a: Artwork }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "error" | "done">("idle");
  return (
    <section className="mt-12" aria-labelledby="notify-h" data-testid="notify">
      <h2 id="notify-h" className="display-m font-display">Be the first to know</h2>
      <p className="mt-3 max-w-[52ch] text-[15px] text-mute">
        Prints of {a.title} are on their way. Leave your email and you&apos;ll hear the moment they&apos;re ready.
      </p>
      <AnimatePresence mode="wait">
        {state === "done" ? (
          <motion.p key="ok" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 flex items-center gap-3 rounded-[4px] bg-bone p-4 text-sm" role="status">
            <Check size={16} /> You&apos;re on the list. (Demo: no email was stored or sent.)
          </motion.p>
        ) : (
          <motion.form
            key="f"
            noValidate
            className="mt-6 flex flex-col gap-3 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              setState(/^\S+@\S+\.\S+$/.test(email) ? "done" : "error");
            }}
          >
            <label htmlFor="notify-email" className="sr-only">Your email</label>
            <input
              id="notify-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setState("idle");
              }}
              placeholder="Your email"
              aria-invalid={state === "error"}
              className="field-box flex-1"
              autoComplete="email"
            />
            <button className="btn-accent min-w-[12em]">Notify me</button>
          </motion.form>
        )}
      </AnimatePresence>
      {state === "error" && <p className="mt-2 text-xs text-flame-strong" role="alert">Please enter a valid email address.</p>}
      <p className="mt-3 text-[11px] text-mute">An email when this print is available. Unsubscribe anytime. <Link href="/privacy/" className="underline">Privacy</Link></p>
    </section>
  );
}

function Buy({ a }: { a: Artwork }) {
  const { add, lines } = useCart();
  const [added, setAdded] = useState(false);
  const inCart = lines.some((l) => l.slug === a.slug);
  return (
    <section className="mt-12" data-testid="buy">
      <p className="display-m font-display" data-testid="price">{formatPrice(a.price!)}</p>
      <p className="mt-1 text-[13px] text-mute">The original painting · one of a kind · shipping calculated at checkout</p>
      <button
        className="btn-primary mt-6 !min-h-[56px] w-full sm:w-auto sm:min-w-[18em]"
        onClick={() => {
          add(a.slug, 1);
          setAdded(true);
          setTimeout(() => setAdded(false), 1800);
        }}
        disabled={inCart && !added}
        data-testid="add-to-cart"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={added ? "a" : inCart ? "c" : "n"} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.25 }} className="flex items-center gap-2">
            {added ? (<><Check size={15} /> Added to cart</>) : inCart ? "In your cart" : (<><span className="diamond" /> Add to cart</>)}
          </motion.span>
        </AnimatePresence>
      </button>
    </section>
  );
}

export default function ProductView({ artwork: a, collection: c }: { artwork: Artwork; collection: Collection }) {
  return (
    <div>
      <Gallery a={a} />

      <div className="mx-auto mt-14 max-w-[760px] px-[var(--gutter)] md:px-0">
        <nav aria-label="Breadcrumb" className="eyebrow">
          <Link href="/collections/" className="link-underline">Work</Link> /{" "}
          <Link href={`/collections/${c.slug}/`} className="link-underline" data-testid="back-to-collection">{c.title}</Link>
        </nav>
        <h1 className="display-l mt-4 font-display">{a.title}</h1>
        <div className="mt-6 space-y-4 text-[15px] leading-relaxed">
          {a.description.map((p, k) => <p key={k} className={k ? "text-mute" : ""}>{p}</p>)}
        </div>

        <p className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-label" data-testid="status">
          <span className={`flex items-center gap-2 ${a.status === "sold" ? "text-mute" : "text-flame"}`}>
            <span className={`diamond ${a.status === "coming-soon" ? "diamond-pulse" : ""} ${a.status === "sold" ? "!bg-mute" : ""}`} />
            {statusLabel(a.status)}
          </span>
          {a.note && <span className="text-mute">{a.note}</span>}
        </p>

        {a.status === "coming-soon" && <Notify a={a} />}
        {a.status === "available" && a.price && <Buy a={a} />}
        {a.status === "sold" && (
          <div className="mt-8">
            <p className="text-[15px] text-mute">This original has found a home.</p>
            <Link href={`/contact/?subject=${encodeURIComponent(`Similar work to ${a.title}`)}`} className="btn-ghost mt-5">Ask about similar work</Link>
          </div>
        )}

        {/* The original */}
        <section className="mt-14 rounded-[4px] bg-bone p-6 md:p-8" aria-labelledby="orig-h" data-testid="original-panel">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="orig-h" className="label !text-ink">The original</h2>
            <p className="font-display text-sm italic text-mute">One of a kind, painted by hand</p>
          </div>
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5">
            {[
              ["Size", a.size],
              ["Year", String(a.year)],
              ["Medium", a.medium],
              ["Status", a.originalStatus],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="label">{k}</dt>
                <dd className="mt-1 font-display text-[clamp(1.05rem,1rem+0.3vw,1.3rem)]">{v}</dd>
              </div>
            ))}
          </dl>
          {a.status !== "sold" && (
            <Link href={`/contact/?subject=${encodeURIComponent(`The original: ${a.title}`)}`} className="link-line mt-8 inline-block">
              Ask about the original
            </Link>
          )}
        </section>

        <section className="mt-14 grid gap-10 border-t border-line pt-10 md:grid-cols-2" aria-label="Print properties">
          <div>
            <h2 className="font-display text-2xl">Fine art paper</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px] text-mute">
              <li>[Placeholder] Archival matte paper</li>
              <li>[Placeholder] Pigment inks</li>
              <li>[Placeholder] Sizes to be confirmed</li>
            </ul>
          </div>
          <div>
            <h2 className="font-display text-2xl">Canvas</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px] text-mute">
              <li>[Placeholder] Stretched cotton canvas</li>
              <li>[Placeholder] Ready to hang</li>
              <li>[Placeholder] Sizes to be confirmed</li>
            </ul>
          </div>
        </section>

        <section className="mt-12 grid gap-10 border-t border-line pt-10 md:grid-cols-2" aria-label="Shipping and returns">
          <div>
            <h2 className="font-display text-2xl">Shipping</h2>
            <p className="mt-3 text-[15px] text-mute">[Placeholder] Delivery times and costs go here. <Link href="/shipping-returns/" className="underline">Full shipping policy</Link></p>
          </div>
          <div>
            <h2 className="font-display text-2xl">Returns</h2>
            <p className="mt-3 text-[15px] text-mute">[Placeholder] Return conditions go here. <Link href="/shipping-returns/" className="underline">Full returns policy</Link></p>
          </div>
        </section>
      </div>
    </div>
  );
}
