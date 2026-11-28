import Image from "next/image";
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
        <div className="flex flex-col items-center">
          <Image src="/brand/bcp-logo-256.png" alt="Balloon Connect Photography logo" width={128} height={128} priority className="mb-4 h-20 w-20 drop-shadow-[0_6px_24px_rgba(255,255,255,0.9)] sm:h-28 sm:w-28" />
          <h1 className="font-display max-w-[16ch] text-[clamp(2.6rem,1.2rem+5.5vw,5.75rem)] leading-[0.95] tracking-[-0.03em] text-ink [text-shadow:0_0_40px_rgba(255,255,255,0.9)]">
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
