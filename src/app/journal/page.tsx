import type { Metadata } from "next";
import Link from "next/link";
import { getPosts } from "@/lib/content";
import { fmtDate } from "@/lib/site";
import Photo from "@/components/Photo";
import { BookingCTA, PageHero } from "@/components/Sections";

export const revalidate = 60;
export const metadata: Metadata = { title: "Journal — Stories, Tips & Behind the Scenes", description: "Shoot stories, planning tips and behind-the-scenes notes from Balloon Connect Photography.", alternates: { canonical: "/journal/" } };

export default async function JournalPage() {
  const posts = await getPosts();
  return (
    <>
      <PageHero eyebrow="Journal" title="Notes from the studio" text="Shoot stories, planning tips and behind-the-scenes moments." />
      <section className="px-[var(--gutter)] pb-24">
        <div className="wrap">
          {posts.length === 0 ? (
            <div className="rounded-[6px] border border-dashed border-line p-12 text-center" data-testid="journal-empty">
              <p className="font-display text-2xl">The first journal entries are on their way.</p>
              <p className="mt-2 text-sm text-mute">Meanwhile, see our latest work on <a className="underline" href="https://www.instagram.com/balloon_connect_photography/" target="_blank" rel="noreferrer">Instagram</a>.</p>
            </div>
          ) : (
            <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <Link key={p.slug} href={`/journal/${p.slug}/`} className="group block">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] bg-bone">
                    <div className="absolute inset-0 transition-transform duration-[1200ms] ease-soft group-hover:scale-[1.04]"><Photo src={p.cover_url} alt={p.title} sizes="(min-width:1024px) 33vw, 100vw" /></div>
                  </div>
                  <p className="eyebrow mt-4 !text-[11px]">{fmtDate(p.published_at)}</p>
                  <h2 className="mt-1.5 font-display text-2xl"><span className="link-underline">{p.title}</span></h2>
                  {p.excerpt && <p className="mt-2 text-sm text-mute">{p.excerpt}</p>}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
      <BookingCTA />
    </>
  );
}
