import Artwall from "@/components/Artwall";
import Wordmark from "@/components/Wordmark";
import { FooterContent } from "@/components/Footer";
import { site } from "@/data/catalog";

export default function Home() {
  return (
    <>
      <Artwall />

      {/* centred title */}
      <div className="pointer-events-none fixed inset-0 z-30 grid place-items-center px-6 text-center">
        <div>
          <h1 className="font-display text-[clamp(3.25rem,1.5rem+8vw,7rem)] leading-[0.95] tracking-[-0.03em] text-ink [text-shadow:0_0_40px_rgba(255,255,255,0.9)]">
            <Wordmark text={site.artist} />
          </h1>
          <p className="mt-4 text-[13px] uppercase tracking-wide text-ink [text-shadow:0_0_20px_#fff]">{site.tagline}</p>
        </div>
      </div>

      {/* announcement, utility links and socials over the wall */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-[var(--gutter)] pb-6 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
        <FooterContent overlay />
      </div>
    </>
  );
}
