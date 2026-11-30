"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";

const KEY = "bcp-shutter";

/** A soft two-part camera shutter click, synthesised in the browser (no audio file). */
function shutter(ctx: AudioContext) {
  const now = ctx.currentTime;
  const click = (at: number, freq: number, gain: number, len: number) => {
    const n = Math.floor(ctx.sampleRate * len);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq;
    bp.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(now + at);
  };
  click(0, 3200, 0.55, 0.035); // shutter opens
  click(0.075, 1800, 0.45, 0.05); // mirror / shutter closes
}

/**
 * Plays a camera-shutter sound each time the home title's flash fires, and shows a small sound on/off button.
 * Browsers only allow sound after the visitor has touched the page once, so the first flashes may be silent.
 */
export default function CameraSound() {
  const { t } = useLang();
  const [on, setOn] = useState(true);
  const onRef = useRef(true);
  const ctxRef = useRef<AudioContext | null>(null);
  const unlocked = useRef(false);

  useEffect(() => {
    try { if (localStorage.getItem(KEY) === "off") { setOn(false); onRef.current = false; } } catch {}
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const unlock = () => {
      try {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return;
        ctxRef.current = ctxRef.current || new AC();
        ctxRef.current.resume?.();
        unlocked.current = true;
      } catch {}
    };
    const events = ["pointerdown", "touchstart", "keydown"] as const;
    events.forEach((e) => window.addEventListener(e, unlock, { passive: true }));

    const flash = document.querySelector(".snap-flash");
    const fire = () => {
      if (reduce || !onRef.current || !unlocked.current || !ctxRef.current) return;
      if (ctxRef.current.state === "suspended") ctxRef.current.resume?.();
      window.setTimeout(() => { try { shutter(ctxRef.current!); } catch {} }, 80); // flash peaks ~80ms into each cycle
    };
    flash?.addEventListener("animationstart", fire);
    flash?.addEventListener("animationiteration", fire);
    return () => {
      events.forEach((e) => window.removeEventListener(e, unlock));
      flash?.removeEventListener("animationstart", fire);
      flash?.removeEventListener("animationiteration", fire);
    };
  }, []);

  const toggle = () => {
    const next = !on;
    setOn(next);
    onRef.current = next;
    try { localStorage.setItem(KEY, next ? "on" : "off"); } catch {}
    if (next && ctxRef.current) { try { ctxRef.current.resume?.(); shutter(ctxRef.current); } catch {} }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? t("Turn camera sound off") : t("Turn camera sound on")}
      className="pointer-events-auto mt-3 inline-flex h-11 items-center gap-2 rounded-full border border-line px-4 text-[11px] font-medium uppercase tracking-label text-ink transition-colors hover:border-ink"
      data-testid="camera-sound"
    >
      {on ? <Volume2 className="h-4 w-4" aria-hidden /> : <VolumeX className="h-4 w-4" aria-hidden />}
      <span>{on ? t("Sound on") : t("Sound off")}</span>
    </button>
  );
}
