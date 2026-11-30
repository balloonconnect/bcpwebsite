"use client";

import { useEffect, useRef } from "react";

/** A DSLR-style "ka-chunk": a low mirror thump, then two crisp shutter ticks. Synthesised in the browser (no audio file). */
function shutter(ctx: AudioContext) {
  const t0 = ctx.currentTime;
  // mirror slap — short low thump
  const osc = ctx.createOscillator();
  const og = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(170, t0);
  osc.frequency.exponentialRampToValueAtTime(55, t0 + 0.09);
  og.gain.setValueAtTime(0.9, t0);
  og.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
  osc.connect(og).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + 0.13);
  // shutter ticks — filtered noise bursts
  const tick = (at: number, freq: number, gain: number, len: number) => {
    const n = Math.floor(ctx.sampleRate * len);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(hp).connect(g).connect(ctx.destination);
    src.start(t0 + at);
  };
  tick(0.012, 2500, 0.5, 0.03);
  tick(0.085, 1600, 0.35, 0.04);
}

/**
 * Plays the camera-shutter sound each time the home title's flash fires.
 * Browsers only allow sound after the visitor has touched the page once, so the first flash may be silent.
 */
export default function CameraSound() {
  const ctxRef = useRef<AudioContext | null>(null);
  const unlocked = useRef(false);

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
      if (reduce || !unlocked.current || !ctxRef.current || document.hidden) return;
      if (ctxRef.current.state === "suspended") ctxRef.current.resume?.();
      window.setTimeout(() => { try { shutter(ctxRef.current!); } catch {} }, 45); // the flash peaks ~50ms into each cycle
    };
    flash?.addEventListener("animationstart", fire);
    flash?.addEventListener("animationiteration", fire);
    return () => {
      events.forEach((e) => window.removeEventListener(e, unlock));
      flash?.removeEventListener("animationstart", fire);
      flash?.removeEventListener("animationiteration", fire);
    };
  }, []);

  return null;
}
