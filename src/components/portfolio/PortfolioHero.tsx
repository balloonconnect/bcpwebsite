import Image from "next/image";
import { Reveal, SplitText } from "@/components/AnimationWrapper";
import { heroPhotos } from "@/data/portfolio";

/** Collections hero — editorial heading plus a full-width strip of real BCP photographs. */
export default function PortfolioHero() {
  const [a, b, c, d, e] = heroPhotos;
  return (
    <section className="px-[var(--gutter)] pt-[calc(var(--header-h)+3rem)]" data-testid="portfolio-hero">
      <div className="grid items-end gap-8 border-b border-line pb-10 md:grid-cols-[1fr_minmax(0,44ch)]">
        <div>
          <p className="eyebrow flex items-center gap-3"><span className="diamond" />Portfolio</p>
          <h1 className="display-xl mt-4 font-display">
            <SplitText text="OUR WORK" />
          </h1>
          <Reveal delay={0.15}>
            <p className="mt-4 font-display text-[clamp(1.35rem,1.1rem+1vw,2rem)] italic">Stories captured. Memories preserved.</p>
          </Reveal>
        </div>
        <Reveal delay={0.25}>
          <p className="text-[15px] leading-relaxed text-mute">
            Every photograph tells a story. Explore our collection of weddings, maternity moments, baby portraits, celebrations and creative photography.
          </p>
          <a href="#collections" className="btn-primary mt-6" data-testid="explore-collections">
            <span className="diamond" />Explore Collections
          </a>
        </Reveal>
      </div>

      {/* Editorial strip — 5 real photographs, collapses to 3 on phones */}
      <div className="mt-[var(--gutter)] grid h-[clamp(260px,46vw,620px)] grid-cols-3 gap-2 sm:gap-3 md:grid-cols-[1.25fr_1fr_1.4fr_1fr_1.1fr]">
        {[a, b, c, d, e].map((p, i) =>
          p ? (
            <Reveal key={p.id} delay={0.1 * i} y={40} className={`relative overflow-hidden rounded-[4px] bg-bone ${i > 2 ? "hidden md:block" : ""} ${i % 2 ? "md:mt-10" : "md:mb-10"}`}>
              <Image src={p.image} alt={p.alt} fill priority={i < 3} sizes="(min-width:768px) 22vw, 33vw" className="object-cover" />
            </Reveal>
          ) : null,
        )}
      </div>
    </section>
  );
}
