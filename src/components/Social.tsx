import seed from "@/data/seed.json";
import { waLink } from "@/lib/site";

const Insta = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
  </svg>
);
export const WhatsAppIcon = ({ size = 16 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden>
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.2-.2-.4-.3Z" />
  </svg>
);

/** Instagram profiles + WhatsApp as round buttons. */
export default function Social({ dark = false }: { dark?: boolean }) {
  const btn = `grid h-11 w-11 place-items-center rounded-full border transition-colors duration-300 ${
    dark ? "border-paper/25 hover:bg-paper hover:text-ink" : "border-line bg-paper hover:border-ink hover:bg-ink hover:text-paper"
  }`;
  return (
    <div className="flex items-center gap-3">
      {seed.settings.instagram.map((i) => (
        <a key={i.handle} href={i.url} target="_blank" rel="noreferrer" aria-label={`Instagram ${i.handle}`} title={`${i.handle} · ${i.label}`} className={btn}>
          <Insta />
        </a>
      ))}
      <a href={waLink("Hi BCP, I'd like to enquire about a photoshoot.")} target="_blank" rel="noreferrer" aria-label="WhatsApp" className={btn}>
        <WhatsAppIcon />
      </a>
    </div>
  );
}
