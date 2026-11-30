"use client";

import { useEffect } from "react";

const RATE = 22050;

/** Builds a DSLR-style "ka-chunk" (low mirror thump + two shutter ticks) as a 16-bit WAV, entirely in the browser. */
function shutterWavUrl(): string {
  const n = Math.floor(RATE * 0.26);
  const pcm = new Int16Array(n);
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    let v = 0;
    // mirror slap: sine sweeping 170 → 55 Hz, fast decay
    if (t < 0.13) {
      const f = 170 * Math.pow(55 / 170, Math.min(1, t / 0.09));
      v += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 38) * 0.9;
    }
    // shutter ticks: high-passed noise bursts at 12 ms and 85 ms
    const burst = (at: number, len: number, gain: number) => {
      const d = t - at;
      if (d < 0 || d > len) return 0;
      const x = rnd();
      const hp = x - prev * 0.6; // crude high-pass
      prev = x;
      return hp * Math.pow(1 - d / len, 2.2) * gain;
    };
    v += burst(0.012, 0.03, 0.55) + burst(0.085, 0.045, 0.4);
    pcm[i] = Math.max(-1, Math.min(1, v)) * 32767;
  }
  const buf = new ArrayBuffer(44 + n * 2);
  const dv = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  str(0, "RIFF"); dv.setUint32(4, 36 + n * 2, true); str(8, "WAVE"); str(12, "fmt ");
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, RATE, true); dv.setUint32(28, RATE * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
  str(36, "data"); dv.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) dv.setInt16(44 + i * 2, pcm[i], true);
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

/**
 * Plays a camera-shutter sound each time the home title's flash fires.
 * It uses a normal audio element (so it also plays on iPhones with the silent switch on) and starts after the
 * visitor's first tap, because browsers do not allow sound before that.
 */
export default function CameraSound() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const url = shutterWavUrl();
    const audio = new Audio(url);
    audio.preload = "auto";
    audio.volume = 1;
    let unlocked = false;

    // Fallback path: Web Audio (used if the audio element is refused).
    let ctx: AudioContext | null = null;
    let decoded: AudioBuffer | null = null;
    const prepareWebAudio = () => {
      try {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC || ctx) return;
        ctx = new AC();
        void ctx.resume?.();
        fetch(url).then((r) => r.arrayBuffer()).then((b) => new Promise<AudioBuffer>((res, rej) => ctx!.decodeAudioData(b, res, rej))).then((buf) => { decoded = buf; }).catch(() => {});
      } catch {}
    };
    const playWebAudio = () => {
      try {
        if (!ctx || !decoded) return;
        if (ctx.state === "suspended") void ctx.resume?.();
        const src = ctx.createBufferSource();
        src.buffer = decoded;
        src.connect(ctx.destination);
        src.start();
      } catch {}
    };
    const play = () => {
      try {
        audio.currentTime = 0;
        const p = audio.play();
        if (p && typeof p.catch === "function") p.catch(playWebAudio);
      } catch { playWebAudio(); }
    };

    // The first real tap plays one audible click: that both unlocks sound and confirms it works.
    const unlock = () => {
      if (unlocked) return;
      unlocked = true;
      prepareWebAudio();
      audio.currentTime = 0;
      audio.play().catch(() => { unlocked = false; });
    };
    const events = ["touchend", "click", "pointerup", "keydown"] as const;
    events.forEach((e) => window.addEventListener(e, unlock, { passive: true }));

    const flash = document.querySelector(".snap-flash");
    const fire = () => {
      if (!unlocked || document.hidden) return;
      window.setTimeout(play, 40);
    };
    flash?.addEventListener("animationstart", fire);
    flash?.addEventListener("animationiteration", fire);
    return () => {
      events.forEach((e) => window.removeEventListener(e, unlock));
      flash?.removeEventListener("animationstart", fire);
      flash?.removeEventListener("animationiteration", fire);
      audio.pause();
      void ctx?.close?.();
      URL.revokeObjectURL(url);
    };
  }, []);

  return null;
}
