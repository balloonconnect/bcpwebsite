import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { artworksIn, collections, getCollection } from "@/data/catalog";
import { Reveal, SplitText } from "@/components/AnimationWrapper";
import ArtworkCard from "@/components/ArtworkCard";

export const dynamicParams = false;
export const generateStaticParams = () => collections.map((c) => ({ slug: c.slug }));
export const generateMetadata = ({ params }: { params: { slug: string } }): Metadata => ({
  title: getCollection(params.slug)?.title ?? "Collection",
});

export default function CollectionPage({ params }: { params: { slug: string } }) {
  const c = getCollection(params.slug);
  if (!c) notFound();
  const works = artworksIn(c.slug);
  const i = collections.findIndex((x) => x.slug === c.slug);
  const next = collections[(i + 1) % collections.length];

  return (
    <div className="px-[var(--gutter)] pt-[calc(var(--header-h)+3rem)]">
      <nav aria-label="Breadcrumb" className="eyebrow">
        <Link href="/collections/" className="link-underline" data-testid="back-to-work">Work</Link> / {c.title}
      </nav>
      <header className="mt-6 grid items-end gap-8 border-b border-line pb-10 md:grid-cols-[1fr_minmax(0,46ch)]">
        <div>
          <p className="text-[13px] tracking-label text-flame">{c.number}</p>
          <h1 className="display-l mt-3 font-display"><SplitText text={c.title} /></h1>
        </div>
        <Reveal delay={0.2}><p className="text-[15px] leading-relaxed text-mute">{c.description}</p></Reveal>
      </header>

      <div className="mt-12 grid grid-cols-1 gap-x-[clamp(1rem,0.5rem+1.5vw,2rem)] gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {works.map((a, k) => (
          <Reveal key={a.slug} delay={(k % 3) * 0.07}>
            <ArtworkCard artwork={a} />
          </Reveal>
        ))}
      </div>

      {collections.length > 1 && (
        <Link href={`/collections/${next.slug}/`} className="group mt-28 flex items-end justify-between border-t border-line pt-8" data-testid="next-collection">
          <span>
            <span className="eyebrow">Next collection · {next.number}</span>
            <span className="display-m mt-2 block font-display transition-transform duration-500 ease-soft group-hover:translate-x-2">{next.title}</span>
          </span>
          <span className="link-line mb-2">View</span>
        </Link>
      )}
    </div>
  );
}
