import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import seed from "@/data/seed.json";
import { categoryName, getCategories, getProject, getProjects } from "@/lib/content";
import { fmtDate } from "@/lib/site";
import Photo from "@/components/Photo";
import LightboxGallery from "@/components/Lightbox";
import { BookingCTA, ProjectCard } from "@/components/Sections";
import { Reveal, SplitText } from "@/components/AnimationWrapper";

export const revalidate = 60;
export const dynamicParams = true;
export const generateStaticParams = () => seed.projects.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getProject(params.slug);
  if (!p) return {};
  return {
    title: `${p.title}${p.location ? ` — ${p.location}` : ""}`,
    description: p.summary ?? undefined,
    alternates: { canonical: `/portfolio/${p.slug}/` },
    openGraph: p.cover_url ? { images: [{ url: p.cover_url }] } : undefined,
    robots: p.sample ? { index: false } : undefined,
  };
}

export default async function ProjectPage({ params }: { params: { slug: string } }) {
  const p = await getProject(params.slug);
  if (!p) notFound();
  const [cats, related] = await Promise.all([getCategories(), getProjects({ categories: p.category ? [p.category] : undefined, limit: 4 })]);
  const cat = categoryName(cats, p.category);
  const more = related.filter((r) => r.slug !== p.slug).slice(0, 3);
  const images = (p.images ?? []).map((im) => ({ id: im.id, url: im.url, alt: im.alt || `${p.title} — ${cat}`, caption: im.caption, tone: p.tone }));
  const shown = images.length ? images : Array.from({ length: 6 }, (_, i) => ({ id: `ph${i}`, url: null, alt: `${p.title} placeholder ${i + 1}`, caption: null, tone: p.tone }));

  return (
    <>
      <section className="relative h-[78svh] min-h-[420px] overflow-hidden bg-ink text-paper">
        <Photo src={p.cover_url} alt={`${p.title} — ${cat}`} tone={p.tone} label={cat} priority sizes="100vw" corner />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-transparent to-ink/30" />
        <div className="absolute inset-x-0 bottom-0 px-[var(--gutter)] pb-12">
          <div className="wrap">
            <p className="eyebrow !text-paper/75">{cat}{p.location ? ` · ${p.location}` : ""}{p.shoot_date ? ` · ${fmtDate(p.shoot_date)}` : ""}</p>
            <h1 className="display-l mt-3 max-w-[18ch] font-display"><SplitText text={p.title} /></h1>
          </div>
        </div>
      </section>

      <section className="px-[var(--gutter)] py-16">
        <div className="wrap grid gap-10 md:grid-cols-[1fr_2fr]">
          <div>
            <Link href="/portfolio/" className="link-underline text-[13px] uppercase tracking-label" data-testid="back-to-portfolio">← Portfolio</Link>
            {p.sample && <p className="mt-6 rounded-[4px] bg-bone px-4 py-3 text-[13px]">This is a sample project with placeholder images. It will be replaced with real BCP work.</p>}
            <dl className="mt-8 grid grid-cols-2 gap-4 text-sm">
              <div><dt className="label">Category</dt><dd className="mt-1">{cat}</dd></div>
              <div><dt className="label">Location</dt><dd className="mt-1">{p.location || "—"}</dd></div>
            </dl>
          </div>
          <Reveal>
            <p className="font-display text-[clamp(1.25rem,1.1rem+0.6vw,1.6rem)] leading-snug">{p.summary}</p>
            {p.story && p.story.split(/\n{2,}/).map((para, i) => <p key={i} className="mt-5 text-[15px] leading-relaxed text-mute">{para}</p>)}
          </Reveal>
        </div>
      </section>

      <section className="px-[var(--gutter)] pb-20"><div className="wrap"><LightboxGallery images={shown} /></div></section>

      {more.length > 0 && (
        <section className="section bg-bone pt-16">
          <div className="wrap">
            <h2 className="display-m font-display">Related stories</h2>
            <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {more.map((r) => <ProjectCard key={r.slug} p={r} categoryLabel={categoryName(cats, r.category)} />)}
            </div>
          </div>
        </section>
      )}
      <BookingCTA context={`${cat.toLowerCase()} shoot`} />
    </>
  );
}
