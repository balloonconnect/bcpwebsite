import Link from "next/link";
import type { Collection, Faq, Project, Service, Settings, Testimonial } from "@/lib/content";
import { waLink } from "@/lib/site";
import Photo from "./Photo";
import { Reveal, SplitText } from "./AnimationWrapper";
import { WhatsAppIcon } from "./Social";

export function Eyebrow({ children, num }: { children: React.ReactNode; num?: string }) {
  return (
    <p className="eyebrow flex items-center gap-3">
      {num && <span className="text-flame">{num}</span>}
      {children}
    </p>
  );
}

export function SectionHead({ eyebrow, num, title, text, action }: { eyebrow?: string; num?: string; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-12 grid items-end gap-6 md:grid-cols-[1fr_auto]">
      <div>
        {eyebrow && <Reveal><Eyebrow num={num}>{eyebrow}</Eyebrow></Reveal>}
        <h2 className="display-m mt-4 max-w-[18ch] font-display"><SplitText text={title} /></h2>
        {text && <Reveal delay={0.1}><p className="mt-5 max-w-[56ch] text-[15px] leading-relaxed text-mute">{text}</p></Reveal>}
      </div>
      {action && <Reveal delay={0.15}>{action}</Reveal>}
    </div>
  );
}

export function PageHero({ eyebrow, title, text, children }: { eyebrow?: string; title: string; text?: string | null; children?: React.ReactNode }) {
  return (
    <header className="px-[var(--gutter)] pb-12 pt-[calc(var(--header-h)+3.5rem)]">
      <div className="wrap">
        {eyebrow && <Reveal><Eyebrow>{eyebrow}</Eyebrow></Reveal>}
        <h1 className="display-l mt-4 max-w-[20ch] font-display"><SplitText text={title} /></h1>
        {text && <Reveal delay={0.15}><p className="mt-6 max-w-[60ch] text-[16px] leading-relaxed text-mute">{text}</p></Reveal>}
        {children}
      </div>
    </header>
  );
}

export function CollectionCard({ c, tall, sizes = "(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" }: { c: Collection; tall?: boolean; sizes?: string }) {
  return (
    <Link href={`/portfolio/collections/${c.slug}/`} className="group block" data-testid="collection-card">
      <div className={`relative overflow-hidden rounded-[4px] bg-bone ${tall ? "aspect-[3/4]" : "aspect-[4/3]"}`}>
        <div className="absolute inset-0 transition-transform duration-[1200ms] ease-soft group-hover:scale-[1.04]">
          <Photo src={c.image_url} alt={c.title} tone={c.tone} label={c.title} sizes={sizes} />
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/70 to-transparent p-5 pt-16 text-paper">
          <h3 className="font-display text-[clamp(1.4rem,1.1rem+1vw,2rem)] leading-tight">{c.title}</h3>
          {c.blurb && <p className="mt-1 max-w-[34ch] text-[13px] text-paper/80">{c.blurb}</p>}
        </div>
      </div>
    </Link>
  );
}

export function ProjectCard({ p, categoryLabel, sizes = "(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw", aspect = "aspect-[4/5]" }: { p: Project; categoryLabel?: string; sizes?: string; aspect?: string }) {
  return (
    <Link href={`/portfolio/${p.slug}/`} className="group block" data-testid="project-card">
      <div className={`relative overflow-hidden rounded-[4px] bg-bone ${aspect}`}>
        <div className="absolute inset-0 transition-transform duration-[1200ms] ease-soft group-hover:scale-[1.04]">
          <Photo src={p.cover_url} alt={`${p.title} — ${categoryLabel ?? ""}`} tone={p.tone} label={categoryLabel} sizes={sizes} />
        </div>
        {p.sample && <span className="absolute left-3 top-3 rounded-[3px] bg-paper/90 px-2 py-1 text-[10px] uppercase tracking-label">Sample</span>}
      </div>
      <div className="mt-4">
        <p className="eyebrow !text-[11px]">{categoryLabel}{p.location ? ` · ${p.location}` : ""}</p>
        <h3 className="mt-1.5 font-display text-[clamp(1.2rem,1.05rem+0.5vw,1.5rem)] leading-snug"><span className="link-underline">{p.title}</span></h3>
        {p.summary && <p className="mt-1.5 line-clamp-2 text-[14px] text-mute">{p.summary}</p>}
        <span className="mt-3 inline-block text-[12px] uppercase tracking-label text-accent">View story →</span>
      </div>
    </Link>
  );
}

export function ServiceCard({ s, index }: { s: Service; index: number }) {
  return (
    <Link href={`/services/${s.slug}/`} className="group flex h-full flex-col justify-between border-t border-line py-6 transition-colors hover:border-ink" data-testid="service-card">
      <div>
        <span className="text-[12px] tracking-label text-flame">{String(index + 1).padStart(2, "0")}</span>
        <h3 className="mt-3 font-display text-[clamp(1.35rem,1.15rem+0.6vw,1.75rem)] leading-tight transition-transform duration-500 ease-soft group-hover:translate-x-1">{s.title}</h3>
        <p className="mt-2 text-[14px] leading-relaxed text-mute">{s.short}</p>
      </div>
      <span className="mt-5 text-[12px] uppercase tracking-label">Explore →</span>
    </Link>
  );
}

export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="divide-y divide-line border-y border-line" data-testid="faq-list">
      {faqs.map((f, i) => (
        <details key={i} className="group py-5 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-6 font-display text-[clamp(1.1rem,1rem+0.4vw,1.35rem)]">
            {f.q}
            <span className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line text-sm transition-transform duration-300 group-open:rotate-45" aria-hidden>+</span>
          </summary>
          <p className="mt-3 max-w-[70ch] text-[15px] leading-relaxed text-mute">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export function ProcessSteps({ steps }: { steps: Settings["process"] }) {
  return (
    <ol className="grid gap-px overflow-hidden rounded-[6px] bg-line sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((s, i) => (
        <Reveal as="li" key={i} delay={(i % 4) * 0.06} className="bg-paper p-6 md:p-7">
          <span className="text-[12px] tracking-label text-flame">{String(i + 1).padStart(2, "0")}</span>
          <h3 className="mt-3 font-display text-xl">{s.title}</h3>
          <p className="mt-2 text-[14px] leading-relaxed text-mute">{s.text}</p>
        </Reveal>
      ))}
      {steps.length % 4 !== 0 && (
        <li className="hidden bg-ink p-6 text-paper md:p-7 lg:flex lg:flex-col lg:justify-between" style={{ gridColumn: `span ${4 - (steps.length % 4)}` }}>
          <p className="font-display text-xl">Ready when you are.</p>
          <Link href="/book/" className="mt-4 text-[12px] uppercase tracking-label text-flame">Start with an enquiry →</Link>
        </li>
      )}
    </ol>
  );
}

export function Testimonials({ items }: { items: Testimonial[] }) {
  if (!items.length) return null; // genuine testimonials only — nothing is shown until BCP publishes some
  return (
    <section className="section bg-bone" aria-labelledby="t-h">
      <div className="wrap">
        <SectionHead eyebrow="Kind words" title="From our families" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((t, i) => (
            <Reveal key={t.id} delay={(i % 3) * 0.06}>
              <figure className="card h-full p-7">
                <blockquote className="font-display text-[1.2rem] italic leading-snug">“{t.quote}”</blockquote>
                <figcaption className="mt-5 text-[13px] uppercase tracking-label text-mute">{t.name}{t.event ? ` · ${t.event}` : ""}</figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BookingCTA({ title = "Your Story Starts With a Click.", context }: { title?: string; context?: string }) {
  const msg = `Hi BCP, I'd like to enquire about ${context ? `a ${context}` : "a photoshoot"}.`;
  return (
    <section className="section bg-ink text-paper" aria-labelledby="cta-h">
      <div className="wrap grid items-end gap-10 md:grid-cols-[1.3fr_1fr]">
        <div>
          <p className="eyebrow !text-paper/50">Book with BCP</p>
          <h2 id="cta-h" className="display-l mt-4 max-w-[14ch] font-display"><SplitText text={title} /></h2>
        </div>
        <Reveal delay={0.15} className="flex flex-col gap-3 sm:flex-row md:justify-end">
          <a href={waLink(msg)} target="_blank" rel="noreferrer" className="btn-primary !min-h-[54px] !border-[#1F8F4E] !bg-[#1F8F4E] !px-7 hover:!bg-[#17713d]" data-testid="cta-whatsapp">
            <WhatsAppIcon /> WhatsApp Enquiry
          </a>
          <Link href={`/book/${context ? `?type=${encodeURIComponent(context)}` : ""}`} className="btn-light !min-h-[54px]">Book a Photoshoot</Link>
        </Reveal>
      </div>
    </section>
  );
}

export function InstagramStrip({ settings }: { settings: Settings }) {
  const imgs = (settings.instagram_images as { url: string; link?: string; alt?: string }[]) ?? [];
  const tiles = imgs.length ? imgs.slice(0, 6) : Array.from({ length: 6 }, () => null);
  const main = settings.instagram[0];
  return (
    <section className="section" aria-labelledby="ig-h">
      <div className="wrap">
        <SectionHead
          eyebrow="Instagram"
          title="Follow along"
          text="Recent favourites from our shoots. See more on Instagram."
          action={
            <div className="flex flex-wrap gap-3">
              {settings.instagram.map((i) => (
                <a key={i.handle} href={i.url} target="_blank" rel="noreferrer" className="link-line">{i.handle}</a>
              ))}
            </div>
          }
        />
        <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
          {tiles.map((t, i) => (
            <a key={i} href={t?.link || main.url} target="_blank" rel="noreferrer" className="group relative aspect-square overflow-hidden rounded-[3px] bg-bone" aria-label={t?.alt || `Open ${main.handle} on Instagram`}>
              <div className="absolute inset-0 transition-transform duration-700 ease-soft group-hover:scale-105">
                <Photo src={t?.url} alt={t?.alt || "Instagram post"} tone={["rose", "sand", "peach", "sky", "marigold", "dusk"][i]} sizes="(min-width:768px) 16vw, 33vw" />
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
