"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { artworks, statusLabel, type Artwork } from "@/data/catalog";
import PlaceholderArt from "./PlaceholderArt";

type Tile = { key: string; art: Artwork; view: number; ratio: number };

const GAP = 64;
const ROWS = 4;
const COPIES_X = 3; // repeated horizontally so the wall wraps seamlessly
const COPIES_Y = 3; // the block of rows is repeated vertically

/** Each painting contributes 3 tiles: cover, room mockup, detail crop. */
function buildRows(): Tile[][] {
  const tiles: Tile[] = artworks.flatMap((a) => [
    { key: `${a.slug}-0`, art: a, view: 0, ratio: Math.min(1, Math.max(0.75, a.ratio)) },
    { key: `${a.slug}-3`, art: a, view: 3, ratio: 1 },
    { key: `${a.slug}-1`, art: a, view: 1, ratio: 0.8 },
  ]);
  // interleave so neighbouring tiles come from different paintings
  const rows: Tile[][] = Array.from({ length: ROWS }, () => []);
  tiles.forEach((t, i) => rows[(i + Math.floor(i / (ROWS * 3))) % ROWS].push(t));
  return rows;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

export default function Artwall() {
  const reduce = useReducedMotion();
  const rows = useMemo(buildRows, []);
  const [h, setH] = useState(0); // tile height (px)
  const stage = useRef<HTMLDivElement>(null);
  const rowEls = useRef<(HTMLDivElement | null)[]>([]);
  const wall = useRef<HTMLElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    const size = () => setH(Math.max(200, Math.round(window.innerHeight * (window.innerWidth < 768 ? 0.3 : 0.34))));
    size();
    window.addEventListener("resize", size);
    document.body.classList.add("no-scroll");
    return () => {
      window.removeEventListener("resize", size);
      document.body.classList.remove("no-scroll");
    };
  }, []);

  // Pan engine: target ← input, current lerps toward target, tilt follows velocity.
  useEffect(() => {
    if (!h || !stage.current || !wall.current) return;
    const rowW = rows.map((r) => r.reduce((s, t) => s + t.ratio * h + GAP, 0));
    const blockH = ROWS * (h + GAP);
    const st = { tx: -rowW[0] * 0.15, ty: -blockH * 0.1, x: 0, y: 0 };
    st.x = st.tx;
    st.y = st.ty;
    let raf = 0;
    let drag: { px: number; py: number; id: number } | null = null;

    const render = () => {
      const k = reduce ? 1 : 0.085;
      const vx = (st.tx - st.x) * k;
      const vy = (st.ty - st.y) * k;
      st.x += vx;
      st.y += vy;
      const y = -mod(-st.y, blockH) - blockH; // keep the middle copy in view
      const tilt = reduce ? "" : ` rotateX(${Math.max(-6, Math.min(6, vy * 0.06))}deg) rotateY(${Math.max(-6, Math.min(6, -vx * 0.06))}deg)`;
      stage.current!.style.transform = `perspective(1600px) translate3d(0, ${y}px, 0)${tilt}`;
      rowEls.current.forEach((el, i) => {
        if (!el) return;
        const w = rowW[i % ROWS];
        // all rows move together (as on the reference); a per-row offset staggers the seams
        el.style.transform = `translate3d(${-mod(-st.x - i * 137, w) - w}px, 0, 0)`;
      });
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const d = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 30 : 1);
      // diagonal pan: one wheel delta moves both axes
      st.tx -= d;
      st.ty -= d;
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      drag = { px: e.clientX, py: e.clientY, id: e.pointerId };
      moved.current = false;
      wall.current!.classList.add("is-dragging");
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.px;
      const dy = e.clientY - drag.py;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved.current = true;
      st.tx += dx * 1.4;
      st.ty += dy * 1.4;
      drag.px = e.clientX;
      drag.py = e.clientY;
    };
    const onUp = () => {
      drag = null;
      wall.current?.classList.remove("is-dragging");
    };
    const onKey = (e: KeyboardEvent) => {
      const step = 180;
      if (e.key === "ArrowDown") { st.ty -= step; st.tx -= step; }
      if (e.key === "ArrowUp") { st.ty += step; st.tx += step; }
      if (e.key === "ArrowRight") st.tx -= step;
      if (e.key === "ArrowLeft") st.tx += step;
    };

    const w = wall.current;
    w.addEventListener("wheel", onWheel, { passive: false });
    w.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      w.removeEventListener("wheel", onWheel);
      w.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
    };
  }, [h, rows, reduce]);

  return (
    <section
      ref={wall}
      aria-label="Artwork wall — scroll or drag to explore"
      className="artwall fixed inset-0 touch-none select-none overflow-hidden bg-paper [&.is-dragging]:cursor-grabbing [&.is-dragging_a]:pointer-events-none"
      style={{ cursor: "grab" }}
      data-testid="artwall"
    >
      {h > 0 && (
        <div ref={stage} className="absolute left-0 top-0 will-change-transform" style={{ transformOrigin: "50% 50%" }}>
          {Array.from({ length: COPIES_Y }).flatMap((_, cy) =>
            rows.map((row, ri) => (
              <div
                key={`${cy}-${ri}`}
                ref={(el) => {
                  rowEls.current[cy * ROWS + ri] = el;
                }}
                className="flex will-change-transform"
                style={{ gap: GAP, marginBottom: GAP, height: h }}
              >
                {Array.from({ length: COPIES_X }).flatMap((_, cx) =>
                  row.map((t) => {
                    const primary = cy === 1 && cx === 1; // only one copy is focusable / testable
                    return (
                      <Link
                        key={`${cy}-${cx}-${t.key}`}
                        href={`/products/${t.art.slug}/`}
                        draggable={false}
                        tabIndex={primary ? 0 : -1}
                        aria-hidden={primary ? undefined : true}
                        onClick={(e) => moved.current && e.preventDefault()}
                        className="group relative shrink-0 overflow-hidden bg-bone transition-shadow duration-[800ms] ease-soft hover:shadow-[0_30px_60px_-30px_rgba(0,0,0,0.35)]"
                        style={{ width: Math.round(t.ratio * h), height: h }}
                        data-testid={primary ? "wall-tile" : undefined}
                      >
                        <div className="h-full w-full transition-transform duration-[1200ms] ease-soft group-hover:scale-[1.04]">
                          <PlaceholderArt palette={t.art.palette} variant={t.art.variant} view={t.view} label={t.art.title} />
                        </div>
                        <span className="absolute bottom-3 left-3 translate-y-2 bg-paper px-3 py-1.5 text-[11px] uppercase tracking-label opacity-0 transition-all duration-500 ease-soft group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                          {t.art.title} · {statusLabel(t.art.status)}
                        </span>
                      </Link>
                    );
                  })
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* soft, blurred edges + vignette */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
        <div className="edge-blur" style={{ ["--b" as string]: "2px", ["--w" as string]: "16vw", ["--h" as string]: "22vh" }} />
        <div className="edge-blur" style={{ ["--b" as string]: "6px", ["--w" as string]: "9vw", ["--h" as string]: "13vh" }} />
        <div className="edge-blur" style={{ ["--b" as string]: "14px", ["--w" as string]: "4vw", ["--h" as string]: "6vh" }} />
        <div className="edge-vignette" />
      </div>
    </section>
  );
}
