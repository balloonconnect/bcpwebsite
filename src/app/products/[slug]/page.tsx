import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { artworks, getArtwork, getCollection, related } from "@/data/catalog";
import ProductView from "@/components/ProductView";
import ArtworkCard from "@/components/ArtworkCard";
import { Reveal } from "@/components/AnimationWrapper";

export const dynamicParams = false;
export const generateStaticParams = () => artworks.map((a) => ({ slug: a.slug }));
export const generateMetadata = ({ params }: { params: { slug: string } }): Metadata => ({
  title: getArtwork(params.slug)?.title ?? "Artwork",
});

export default function ProductPage({ params }: { params: { slug: string } }) {
  const a = getArtwork(params.slug);
  if (!a) notFound();
  const c = getCollection(a.collection)!;
  const more = related(a, 3);

  return (
    <div className="pt-[var(--header-h)]">
      <ProductView artwork={a} collection={c} />

      <section className="mt-28 px-[var(--gutter)]" aria-labelledby="more-h">
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-10">
          <h2 id="more-h" className="display-m font-display">More from the studio</h2>
          <Link href={`/collections/${c.slug}/`} className="link-line mb-2">Back to {c.title}</Link>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-x-[clamp(1rem,0.5rem+1.5vw,2rem)] gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {more.map((r, i) => (
            <Reveal key={r.slug} delay={i * 0.07}><ArtworkCard artwork={r} /></Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}
