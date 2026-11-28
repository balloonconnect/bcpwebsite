import Image from "next/image";

const TONES: Record<string, [string, string]> = {
  rose: ["#EAD3CB", "#B98C84"],
  sand: ["#EFE3D3", "#C3A887"],
  cream: ["#F4ECDF", "#D3C2A6"],
  peach: ["#F4DCC9", "#D79C79"],
  sky: ["#DCE5EA", "#9FB3BF"],
  dusk: ["#DED3DF", "#9C8AA2"],
  marigold: ["#F4DDB3", "#D69B45"],
  stone: ["#E3DFDA", "#9F9891"],
};

type Props = {
  src?: string | null;
  alt: string;
  tone?: string | null;
  /** short label shown on placeholders, e.g. the category */
  label?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  /** put the placeholder label in a corner (for images with text over them) */
  corner?: boolean;
};

/**
 * Fills its (relatively positioned) parent. Real photos go through next/image
 * (AVIF/WebP, responsive sizes, lazy by default). Without a photo, a clearly
 * labelled placeholder is shown — never a stock photo posing as BCP work.
 */
export default function Photo({ src, alt, tone, label, sizes = "100vw", priority, className = "", corner }: Props) {
  if (src) {
    return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={`object-cover ${className}`} />;
  }
  const [a, b] = TONES[tone ?? "sand"] ?? TONES.sand;
  return (
    <div
      role="img"
      aria-label={`${alt} — placeholder image`}
      className={`absolute inset-0 grid ${corner ? "place-items-start justify-end p-4 pt-24" : "place-items-center"} ${className}`}
      style={{ background: `radial-gradient(120% 90% at 30% 20%, ${a}, ${b})` }}
      data-placeholder
    >
      <div className={`flex items-center gap-2 text-center text-ink/45 ${corner ? "flex-row" : "flex-col"}`}>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
          <path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h2.3l1.4-2h7.6l1.4 2h2.3A1.5 1.5 0 0 1 21 8.5v9A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
        <span className="text-[10px] uppercase tracking-label">Placeholder photo{label ? ` · ${label}` : ""}</span>
      </div>
    </div>
  );
}
