import type { Palette } from "@/data/catalog";

type Props = {
  palette: Palette;
  variant: number;
  /** 0 = full painting, 1 & 2 = detail crops, 3 = room mockup */
  view?: number;
  /** Canvas-grain noise filter. Costly to rasterise — turn off where many tiles render at once. */
  grain?: boolean;
  className?: string;
  label?: string;
};

function Painting({ palette, variant, uid, grain = true }: { palette: Palette; variant: number; uid: string; grain?: boolean }) {
  const [a, b, c, d] = palette;
  const comps: Record<number, JSX.Element> = {
    0: ( // table scene
      <>
        <rect width="100" height="100" fill={b} />
        <rect width="100" height="58" fill={c} opacity=".9" />
        <ellipse cx="50" cy="74" rx="44" ry="12" fill={a} />
        <rect x="34" y="52" width="6" height="18" rx="1" fill={d} opacity=".8" />
        <rect x="58" y="50" width="6" height="20" rx="1" fill={d} opacity=".8" />
        <circle cx="76" cy="22" r="9" fill={a} opacity=".85" />
      </>
    ),
    1: ( // figure with hat
      <>
        <rect width="100" height="100" fill={c} />
        <circle cx="72" cy="20" r="10" fill={b} />
        <ellipse cx="50" cy="44" rx="34" ry="5" fill={d} />
        <path d="M40 44 Q50 24 60 44Z" fill={d} />
        <path d="M40 46 Q50 72 60 46Z" fill={a} />
        <path d="M18 100 Q50 64 82 100Z" fill={b} />
      </>
    ),
    2: ( // hills + sun
      <>
        <rect width="100" height="100" fill={a} />
        <circle cx="70" cy="26" r="10" fill={b} />
        <path d="M0 60 Q25 40 50 58 T100 52 V100 H0Z" fill={b} opacity=".75" />
        <path d="M0 72 Q30 56 60 72 T100 66 V100 H0Z" fill={c} />
        <path d="M0 86 Q40 74 70 86 T100 82 V100 H0Z" fill={d} />
      </>
    ),
    3: ( // still life circles
      <>
        <rect width="100" height="100" fill={a} />
        <rect y="62" width="100" height="38" fill={c} />
        <circle cx="34" cy="58" r="15" fill={b} />
        <circle cx="62" cy="52" r="11" fill={d} opacity=".85" />
        <circle cx="60" cy="70" r="9" fill={b} opacity=".8" />
      </>
    ),
    4: ( // window + plant
      <>
        <rect width="100" height="100" fill={a} />
        <rect x="14" y="10" width="72" height="56" fill={b} opacity=".55" />
        <rect x="49" y="10" width="2" height="56" fill={a} />
        <rect y="66" width="100" height="34" fill={c} />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M28 66 Q${20 + i * 6} ${40 - i * 3} ${8 + i * 9} ${28 + i * 2}`} stroke={d} strokeWidth="2.2" fill="none" />
        ))}
      </>
    ),
    5: ( // striped figure
      <>
        <rect width="100" height="100" fill={a} />
        <circle cx="50" cy="30" r="14" fill={d} />
        <path d="M20 100 Q22 50 50 48 Q78 50 80 100Z" fill={b} />
        {Array.from({ length: 9 }).map((_, i) => (
          <rect key={i} x={24 + i * 6.4} y="50" width="2.4" height="50" fill={c} opacity=".85" />
        ))}
      </>
    ),
    6: ( // lemons
      <>
        <rect width="100" height="100" fill={d} />
        <ellipse cx="50" cy="78" rx="40" ry="10" fill={c} />
        <ellipse cx="38" cy="66" rx="12" ry="9" fill={b} />
        <ellipse cx="58" cy="62" rx="12" ry="9" fill={b} />
        <ellipse cx="50" cy="72" rx="11" ry="8" fill={a} />
      </>
    ),
    7: ( // leaves
      <>
        <rect width="100" height="100" fill={a} />
        {Array.from({ length: 12 }).map((_, i) => (
          <ellipse key={i} cx={10 + (i * 37) % 90} cy={10 + (i * 23) % 80} rx="14" ry="6" transform={`rotate(${(i * 47) % 180} ${10 + (i * 37) % 90} ${10 + (i * 23) % 80})`} fill={i % 3 ? b : c} opacity=".85" />
        ))}
      </>
    ),
  };
  return (
    <>
      {comps[variant % 8]}
      {grain && <rect x="-10" y="-10" width="120" height="120" filter={`url(#${uid}n)`} />}
    </>
  );
}

/**
 * Generative, clearly-placeholder "paintings" drawn in SVG.
 * Replace with <Image src=… /> once real artwork photography is supplied.
 */
export default function PlaceholderArt({ palette, variant, view = 0, className = "", label, grain = true }: Props) {
  const uid = `p${variant}${view}${palette[1].slice(1)}`;
  const aria = label ? `${label} — placeholder artwork` : "Placeholder artwork";
  const defs = grain && (
    <defs>
      <filter id={`${uid}n`}>
        <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" stitchTiles="stitch" />
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .16 0" />
      </filter>
    </defs>
  );

  if (view === 3) {
    // room mockup: wall, framed print, sideboard
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className={`block h-full w-full ${className}`} role="img" aria-label={`${aria} (room view)`}>
        {defs}
        <rect width="100" height="100" fill="#EEE8E1" />
        <rect y="78" width="100" height="22" fill="#D9CFC3" />
        <rect x="31" y="12" width="38" height="46" fill="#1d1a18" />
        <svg x="33" y="14" width="34" height="42" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
          <Painting palette={palette} variant={variant} uid={uid} grain={grain} />
        </svg>
        <rect x="18" y="66" width="64" height="14" fill="#B58A5F" />
        <rect x="22" y="80" width="2" height="6" fill="#7a5b3d" />
        <rect x="76" y="80" width="2" height="6" fill="#7a5b3d" />
        <ellipse cx="28" cy="62" rx="5" ry="4" fill="#fff" opacity=".9" />
      </svg>
    );
  }

  const vb = view === 0 ? "0 0 100 100" : view === 1 ? "20 30 45 45" : "45 5 45 45";
  return (
    <svg viewBox={vb} preserveAspectRatio="xMidYMid slice" className={`block h-full w-full ${className}`} role="img" aria-label={aria}>
      {defs}
      <Painting palette={palette} variant={variant} uid={uid} grain={grain} />
    </svg>
  );
}
