import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import seed from "@/data/seed.json";
import { categoryName, getCategories, getLocation, getProjects, getServices } from "@/lib/content";
import { SITE_URL } from "@/lib/config";
import { BookingCTA, FaqList, PageHero, ProjectCard, SectionHead } from "@/components/Sections";
import { Reveal } from "@/components/AnimationWrapper";

export const revalidate = 60;
export const dynamicParams = false;
export const generateStaticParams = () => seed.locations.map((l) => ({ city: l.slug }));

export async function generateMetadata({ params }: { params: { city: string } }): Promise<Metadata> {
  const l = await getLocation(params.city);
  if (!l) return {};
  return {
    title: l.headline ?? `Photographer in ${l.city}`,
    description: `${l.intro?.slice(0, 150) ?? ""}`,
    alternates: { canonical: `/locations/${l.slug}/` },
  };
}

export default async function LocationPage({ params }: { params: { city: string } }) {
  const l = await getLocation(params.city);
  if (!l) notFound();
  const [services, projects, cats] = await Promise.all([getServices(), getProjects({ limit: 30 }), getCategories()]);
  const local = projects.filter((p) => p.location?.toLowerCase() === l.city.toLowerCase()).slice(0, 3);
  const ld = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: `Balloon Connect Photography — ${l.city}`,
    parentOrganization: { "@id": `${SITE_URL}/#business` },
    url: `${SITE_URL}/locations/${l.slug}/`,
    areaServed: { "@type": "City", name: l.city },
    telephone: seed.settings.phone.replace(/\s/g, ""),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <PageHero eyebrow={`Photography in ${l.city}`} title={l.headline ?? `Photographer in ${l.city}`} text={l.intro}>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/book/?location=${encodeURIComponent(l.city)}`} className="btn-primary">Book in {l.city}</Link>
          {l.map_url && <a href={l.map_url} target="_blank" rel="noreferrer" className="btn-ghost">Open in Google Maps</a>}
        </div>
      </PageHero>

      <section className="section pt-6">
        <div className="wrap grid gap-12 md:grid-cols-2">
          <div>
            <p className="eyebrow">Popular in {l.city}</p>
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {l.highlights.map((h) => <li key={h} className="flex gap-4 py-4"><span className="diamond mt-2" />{h}</li>)}
            </ul>
          </div>
          <div>
            <p className="eyebrow">Service coverage</p>
            <p className="mt-6 text-[15px] leading-relaxed text-mute">{l.coverage}</p>
            <p className="eyebrow mt-10">Available services</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {services.map((s) => (
                <li key={s.slug}><Link href={`/services/${s.slug}/`} className="inline-block rounded-full border border-line px-3 py-1.5 text-[13px] hover:border-ink">{s.title}</Link></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {local.length > 0 && (
        <section className="section bg-bone">
          <div className="wrap">
            <SectionHead eyebrow="Portfolio" title={`Stories from ${l.city}`} />
            <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {local.map((p, i) => <Reveal key={p.slug} delay={i * 0.05}><ProjectCard p={p} categoryLabel={categoryName(cats, p.category)} /></Reveal>)}
            </div>
          </div>
        </section>
      )}

      {l.faqs.length > 0 && (
        <section className="section">
          <div className="wrap grid gap-10 md:grid-cols-[1fr_2fr]">
            <h2 className="display-m font-display">{l.city} FAQs</h2>
            <FaqList faqs={l.faqs} />
          </div>
        </section>
      )}
      <BookingCTA context={`photoshoot in ${l.city}`} />
    </>
  );
}
