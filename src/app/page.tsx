import Link from "next/link";
import { categoryName, getCategories, getCollections, getProjects, getServices, getSettings, getTestimonials } from "@/lib/content";
import Photo from "@/components/Photo";
import { BookingCTA, CollectionCard, InstagramStrip, ProcessSteps, ProjectCard, SectionHead, ServiceCard, Testimonials } from "@/components/Sections";
import { Reveal, SplitText } from "@/components/AnimationWrapper";

export const revalidate = 60;

export default async function Home() {
  const [settings, collections, projects, services, testimonials, cats] = await Promise.all([
    getSettings(), getCollections(), getProjects({ featured: true, limit: 4 }), getServices(), getTestimonials(), getCategories(),
  ]);

  return (
    <>
      {/* 1 — Hero */}
      <section className="relative flex min-h-[100svh] items-end overflow-hidden bg-ink text-paper" aria-label="Introduction">
        <Photo src={settings.hero_image} alt="Balloon Connect Photography — featured photograph" tone="dusk" label="Hero photograph" priority sizes="100vw" corner />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/25 to-ink/30" />
        <div className="relative w-full px-[var(--gutter)] pb-[clamp(3rem,8vh,6rem)]">
          <div className="wrap">
            <p className="eyebrow !text-paper/70">{settings.tagline}</p>
            <h1 className="display-xl mt-5 max-w-[13ch] font-display">
              <SplitText text={settings.hero_title} />
            </h1>
            <Reveal delay={0.35}>
              <p className="mt-6 max-w-[44ch] text-[clamp(1rem,0.95rem+0.3vw,1.2rem)] text-paper/85">{settings.hero_text}</p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link href="/portfolio/" className="btn-light !min-h-[54px]">Explore Portfolio</Link>
                <Link href="/book/" className="btn-primary !min-h-[54px] !border-accent !bg-accent hover:!border-paper hover:!bg-paper hover:!text-ink">
                  <span className="diamond diamond-pulse !bg-paper" /> Book Your Shoot
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 2 — Featured collections (asymmetric editorial grid) */}
      <section className="section" aria-labelledby="collections-h">
        <div className="wrap">
          <SectionHead
            eyebrow="Featured collections"
            num="01"
            title="Moments we love to keep"
            action={<Link href="/portfolio/" className="link-line">Full portfolio</Link>}
          />
          <div className="grid gap-[clamp(1rem,0.5rem+1.5vw,2rem)] sm:grid-cols-2 lg:grid-cols-12">
            {collections.map((c, i) => {
              const span = ["lg:col-span-7", "lg:col-span-5 lg:mt-24", "lg:col-span-4", "lg:col-span-4 lg:mt-16", "lg:col-span-4", "lg:col-span-5", "lg:col-span-7 lg:-mt-16", "lg:col-span-12"][i] ?? "lg:col-span-4";
              return (
                <Reveal key={c.slug} delay={(i % 3) * 0.06} className={span}>
                  <CollectionCard c={c} tall={i === 2 || i === 3 || i === 4} sizes={i === 7 ? "100vw" : "(min-width:1024px) 50vw, (min-width:640px) 50vw, 100vw"} />
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3 — Featured stories */}
      {projects.length > 0 && (
        <section className="section bg-bone" aria-labelledby="stories-h">
          <div className="wrap">
            <SectionHead eyebrow="Featured stories" num="02" title="Recent stories" action={<Link href="/portfolio/" className="link-line">All stories</Link>} />
            <div className="grid gap-x-[clamp(1rem,0.5rem+1.5vw,2rem)] gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
              {projects.map((p, i) => (
                <Reveal key={p.slug} delay={i * 0.06} className={i % 2 ? "lg:mt-16" : ""}>
                  <ProjectCard p={p} categoryLabel={categoryName(cats, p.category)} sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4 — About BCP */}
      <section className="section" aria-labelledby="about-h">
        <div className="wrap grid items-center gap-12 md:grid-cols-2 md:gap-20">
          <Reveal>
            <div className="relative aspect-[4/5] overflow-hidden rounded-[4px] bg-bone">
              <Photo src={null} alt="Balloon Connect Photography at work" tone="sand" label="About BCP" sizes="(min-width:768px) 50vw, 100vw" />
            </div>
          </Reveal>
          <div>
            <p className="eyebrow flex items-center gap-3"><span className="text-flame">03</span> About BCP</p>
            <h2 id="about-h" className="display-l mt-4 font-display"><SplitText text={settings.about_title} /></h2>
            <Reveal delay={0.15}>
              <p className="mt-6 max-w-[52ch] text-[16px] leading-relaxed text-mute">{settings.about_text}</p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link href="/about/" className="btn-primary">About BCP</Link>
                <Link href="/how-it-works/" className="btn-ghost">How it works</Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 5 — Services */}
      <section className="section pt-0" aria-labelledby="services-h">
        <div className="wrap">
          <SectionHead eyebrow="Services" num="04" title="What we photograph" action={<Link href="/services/" className="link-line">All services</Link>} />
          <div className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-5">
            {services.map((s, i) => (
              <Reveal key={s.slug} delay={(i % 5) * 0.05}><ServiceCard s={s} index={i} /></Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6 — Our experience */}
      <section className="section bg-bone" aria-labelledby="exp-h">
        <div className="wrap">
          <SectionHead eyebrow="Our experience" num="05" title="From hello to your final album" text="A clear process, so you always know what happens next." />
          <ProcessSteps steps={settings.process} />
        </div>
      </section>

      {/* 7 — Testimonials (only real, published ones) */}
      <Testimonials items={testimonials} />

      {/* 8 — Booking CTA */}
      <BookingCTA title={settings.booking_cta_title} />

      {/* 9 — Instagram */}
      <InstagramStrip settings={settings} />
    </>
  );
}
