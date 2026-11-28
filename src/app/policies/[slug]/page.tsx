import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { POLICY_DEFAULTS } from "@/data/policies";
import { getSettings } from "@/lib/content";
import { POLICIES } from "@/lib/site";
import { PageHero } from "@/components/Sections";

export const revalidate = 60;
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(POLICY_DEFAULTS).map((slug) => ({ slug }));
export const generateMetadata = ({ params }: { params: { slug: string } }): Metadata => {
  const p = POLICY_DEFAULTS[params.slug];
  return p ? { title: p.title, alternates: { canonical: `/policies/${params.slug}/` } } : {};
};

/** Plain-text policy: a line without a full stop that's followed by text is treated as a heading. */
function Body({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-8">
      {blocks.map((b, i) => {
        const [first, ...rest] = b.split("\n");
        const heading = rest.length > 0 && !/[.!?]$/.test(first.trim());
        return (
          <section key={i}>
            {heading && <h2 className="font-display text-2xl">{first}</h2>}
            {(heading ? rest : [first, ...rest]).map((l, k) => <p key={k} className="mt-2 text-[15px] leading-relaxed text-mute">{l}</p>)}
          </section>
        );
      })}
    </div>
  );
}

export default async function PolicyPage({ params }: { params: { slug: string } }) {
  const def = POLICY_DEFAULTS[params.slug];
  if (!def) notFound();
  const settings = (await getSettings()) as Record<string, unknown>;
  const override = settings[`policy_${params.slug.replace(/-/g, "_")}`];
  const body = typeof override === "string" && override.trim() ? override : def.body;
  return (
    <>
      <PageHero eyebrow="Policies" title={def.title} />
      <section className="px-[var(--gutter)] pb-24">
        <div className="wrap grid gap-12 md:grid-cols-[14rem_1fr]">
          <nav aria-label="Policies" className="flex flex-col gap-2 text-sm">
            {POLICIES.map((p) => <Link key={p.href} href={p.href} className={p.href.includes(params.slug) ? "font-medium" : "text-mute hover:text-ink"}>{p.label}</Link>)}
          </nav>
          <div className="max-w-[70ch]"><Body text={body} /></div>
        </div>
      </section>
    </>
  );
}
