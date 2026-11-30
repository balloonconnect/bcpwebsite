"use client";

import { useEffect } from "react";

/** The studio's photo-click sound (about 1 second, 12 KB). */
const SOUND = "/sounds/photo-click.mp3";

/**
 * Plays a camera-shutter sound each time the home title's flash fires.
 * It uses a normal audio element (so it also plays on iPhones with the silent switch on) and starts after the
 * visitor's first tap, because browsers do not allow sound before that.
 */
export default function CameraSound() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const url = SOUND;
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

    // The first touch only unlocks sound silently (browsers refuse sound before a touch); it never plays a click itself.
    const unlock = () => {
      if (unlocked) return;
      unlocked = true;
      prepareWebAudio();
      audio.muted = true;
      audio.play().then(() => { audio.pause(); audio.currentTime = 0; audio.muted = false; }).catch(() => { audio.muted = false; unlocked = false; });
    };
    const events = ["pointerdown", "touchend", "click", "pointerup", "keydown"] as const;
    events.forEach((e) => window.addEventListener(e, unlock, { passive: true }));

    const flash = document.querySelector(".snap-flash");
    const fire = () => {
      if (document.hidden) return;
      play(); // tried on every flash: plays once the browser allows sound (after the first touch, or straight away where permitted)
    };
    flash?.addEventListener("animationstart", fire);
    flash?.addEventListener("animationiteration", fire);
    return () => {
      events.forEach((e) => window.removeEventListener(e, unlock));
      flash?.removeEventListener("animationstart", fire);
      flash?.removeEventListener("animationiteration", fire);
      audio.pause();
      void ctx?.close?.();
    };
  }, []);

  return null;
}
