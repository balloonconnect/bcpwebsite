import { site } from "@/data/catalog";

const Insta = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
  </svg>
);
const TikTok = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden>
    <path d="M16.5 3c.3 2.2 1.7 3.7 3.9 3.9v3a7 7 0 0 1-3.9-1.2v6.4a5.9 5.9 0 1 1-5.9-5.9c.3 0 .6 0 .9.1v3.1a2.9 2.9 0 1 0 2 2.7V3h3Z" />
  </svg>
);

/** "Follow my work" + round icon buttons (reference footer pattern). */
export default function Social({ label = true, stack = false }: { label?: boolean; stack?: boolean }) {
  const btn =
    "grid h-11 w-11 place-items-center rounded-full border border-line bg-paper transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-paper";
  return (
    <div className={`flex items-center gap-3 ${stack ? "flex-col md:flex-row" : ""}`}>
      {label && <span className={`mr-2 text-[11px] uppercase tracking-label text-mute ${stack ? "hidden md:inline" : ""}`}>Follow my work</span>}
      <a href={site.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className={btn}><Insta /></a>
      <a href={site.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok" className={btn}><TikTok /></a>
    </div>
  );
}
