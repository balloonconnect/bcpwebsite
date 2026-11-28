import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import seed from "@/data/seed.json";
import { categoryName, getCategories, getCollection, getProjects, getServices } from "@/lib/content";
import { BookingCTA, PageHero, ProjectCard } from "@/components/Sections";
import { Reveal } from "@/components/AnimationWrapper";

export const revalidate = 60;
export const generateStaticParams = () => seed.collections.map((c) => ({ slug: c.slug }));

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const c = await getCollection(params.slug);
  if (!c) return {};
  return { title: `${c.title} — Portfolio`, description: `${c.title} by Balloon Connect Photography. ${c.blurb ?? ""}`, alternates: { canonical: `/portfolio/collections/${c.slug}/` } };
}

export default async function CollectionPage({ params }: { params: { slug: string } }) {
  const c = await getCollection(params.slug);
  if (!c) notFound();
  const [projects, cats, services] = await Promise.all([getProjects({ categories: c.categories }), getCategories(), getServices()]);
  const service = services.find((s) => s.categories.some((x) => c.categories.includes(x)));
  return (
    <>
      <PageHero eyebrow="Collection" title={c.title} text={c.blurb}>
        <div className="mt-6 flex flex-wrap gap-4 text-[13px] uppercase tracking-label">
          <Link href="/portfolio/" className="link-underline" data-testid="back-to-portfolio">← All portfolio</Link>
          {service && <Link href={`/services/${service.slug}/`} className="link-underline text-accent">{service.title} →</Link>}
        </div>
      </PageHero>
      <section className="px-[var(--gutter)] pb-24">
        <div className="wrap grid gap-x-[clamp(1rem,0.5rem+1.5vw,2rem)] gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p, i) => (
            <Reveal key={p.slug} delay={(i % 3) * 0.06}><ProjectCard p={p} categoryLabel={categoryName(cats, p.category)} /></Reveal>
          ))}
          {projects.length === 0 && <p className="text-mute sm:col-span-2 lg:col-span-3">Stories for this collection are coming soon.</p>}
        </div>
      </section>
      <BookingCTA context={service?.title.toLowerCase()} />
    </>
  );
}
