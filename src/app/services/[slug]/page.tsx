import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import seed from "@/data/seed.json";
import { categoryName, getCategories, getPackageGroups, getPackages, getProjects, getService } from "@/lib/content";
import { inr } from "@/lib/site";
import Photo from "@/components/Photo";
import { BookingCTA, FaqList, ProjectCard, SectionHead } from "@/components/Sections";
import { Reveal, SplitText } from "@/components/AnimationWrapper";

export const revalidate = 60;
export const dynamicParams = true;
export const generateStaticParams = () => seed.services.map((s) => ({ slug: s.slug }));

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const s = await getService(params.slug);
  if (!s) return {};
  return {
    title: `${s.title} in Coimbatore, Tiruppur, Erode & Bangalore`,
    description: `${s.short} Balloon Connect Photography — ${s.title.toLowerCase()} across Coimbatore, Tiruppur, Erode and Bangalore.`,
    alternates: { canonical: `/services/${s.slug}/` },
  };
}

export default async function ServicePage({ params }: { params: { slug: string } }) {
  const s = await getService(params.slug);
  if (!s) notFound();
  const [projects, cats, packages, groups] = await Promise.all([
    getProjects({ categories: s.categories, limit: 3 }), getCategories(), s.package_group ? getPackages(s.package_group) : Promise.resolve([]), getPackageGroups(),
  ]);
  const groupTitle = groups.find((g) => g.slug === s.package_group)?.title;
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: s.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };

  return (
    <>
      {s.faqs.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />}
      {/* 1–3 Hero, title, intro */}
      <section className="relative flex min-h-[80svh] items-end overflow-hidden bg-ink text-paper">
        <Photo src={s.hero_url} alt={s.title} tone="sand" label={s.title} priority sizes="100vw" corner />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-ink/30" />
        <div className="relative w-full px-[var(--gutter)] pb-14">
          <div className="wrap">
            <Link href="/services/" className="eyebrow !text-paper/70 link-underline">Services</Link>
            <h1 className="display-l mt-3 max-w-[16ch] font-display"><SplitText text={s.title} /></h1>
            <Reveal delay={0.2}><p className="mt-5 max-w-[48ch] text-paper/85">{s.short}</p></Reveal>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap grid gap-12 md:grid-cols-2 md:gap-20">
          <Reveal><p className="font-display text-[clamp(1.4rem,1.15rem+0.9vw,2rem)] leading-snug">{s.intro}</p></Reveal>
          {/* 4 Why choose BCP */}
          <div>
            <p className="eyebrow">Why choose BCP</p>
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {s.why.map((w, i) => (
                <Reveal as="li" key={i} delay={i * 0.05} className="flex gap-4 py-4 text-[15px]">
                  <span className="diamond mt-2" /> {w}
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 5 Featured portfolio */}
      <section className="section bg-bone">
        <div className="wrap">
          <SectionHead eyebrow="Featured portfolio" title={`${s.title} stories`} action={<Link href={`/portfolio/?category=${s.categories[0] ?? ""}`} className="link-line">See all</Link>} />
          {projects.length ? (
            <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((p) => <ProjectCard key={p.slug} p={p} categoryLabel={categoryName(cats, p.category)} />)}
            </div>
          ) : (
            <p className="text-mute">New stories for this service are coming soon.</p>
          )}
        </div>
      </section>

      {/* 6 Packages */}
      <section className="section" data-testid="service-packages">
        <div className="wrap">
          <SectionHead eyebrow="Packages" title={groupTitle ?? "Packages"} action={<Link href={`/packages/?group=${s.package_group ?? ""}`} className="link-line">Compare packages</Link>} />
          {packages.length ? (
            <div className="grid gap-6 md:grid-cols-3">
              {packages.slice(0, 3).map((p) => (
                <div key={p.id} className="card p-6">
                  <h3 className="font-display text-xl">{p.name}</h3>
                  <p className="mt-2 font-display text-2xl">{p.price != null ? inr(p.price) : p.price_note || "Price on request"}</p>
                  {p.coverage && <p className="mt-3 text-sm text-mute">{p.coverage}</p>}
                </div>
              ))}
            </div>
          ) : (
            <p className="max-w-xl text-mute">Package details for this service are shared on request. Send an enquiry or message us on WhatsApp for current options for your date.</p>
          )}
        </div>
      </section>

      {/* 7 FAQ */}
      {s.faqs.length > 0 && (
        <section className="section pt-0">
          <div className="wrap grid gap-10 md:grid-cols-[1fr_2fr]">
            <h2 className="display-m font-display">Questions</h2>
            <FaqList faqs={s.faqs} />
          </div>
        </section>
      )}

      {/* 8 Booking CTA */}
      <BookingCTA context={s.title.toLowerCase()} />
    </>
  );
}
