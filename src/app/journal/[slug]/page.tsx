import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost } from "@/lib/content";
import { fmtDate } from "@/lib/site";
import Photo from "@/components/Photo";
import { BookingCTA } from "@/components/Sections";

export const revalidate = 60;
export const dynamicParams = true;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getPost(params.slug);
  if (!p) return {};
  return { title: p.title, description: p.excerpt ?? undefined, alternates: { canonical: `/journal/${p.slug}/` }, openGraph: { type: "article", images: p.cover_url ? [{ url: p.cover_url }] : undefined } };
}

export default async function PostPage({ params }: { params: { slug: string } }) {
  const p = await getPost(params.slug);
  if (!p) notFound();
  return (
    <>
      <article className="px-[var(--gutter)] pb-20 pt-[calc(var(--header-h)+3.5rem)]">
        <div className="mx-auto max-w-[760px]">
          <Link href="/journal/" className="eyebrow link-underline">← Journal</Link>
          <p className="eyebrow mt-6">{fmtDate(p.published_at)}</p>
          <h1 className="display-l mt-3 font-display">{p.title}</h1>
          {p.excerpt && <p className="lead mt-6 font-display text-mute">{p.excerpt}</p>}
        </div>
        {p.cover_url && <div className="relative mx-auto mt-12 aspect-[16/9] max-w-[1100px] overflow-hidden rounded-[4px]"><Photo src={p.cover_url} alt={p.title} priority sizes="(min-width:1100px) 1100px, 100vw" /></div>}
        <div className="mx-auto mt-12 max-w-[680px] space-y-5 text-[17px] leading-[1.75]">
          {(p.body ?? "").split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
        </div>
      </article>
      <BookingCTA />
    </>
  );
}
