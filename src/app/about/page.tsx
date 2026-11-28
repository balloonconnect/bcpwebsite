import Link from "next/link";
import type { Metadata } from "next";
import { site } from "@/data/catalog";
import PlaceholderArt from "@/components/PlaceholderArt";
import { ImageReveal, Reveal, SplitText } from "@/components/AnimationWrapper";

export const metadata: Metadata = { title: "About" };

// [Placeholder] Replace every string below with the artist's own words.
const TIMELINE = [
  { n: "01", title: "Then", text: "[Placeholder] Where it started — early drawings, first materials, the people who encouraged it." },
  { n: "02", title: "Next", text: "[Placeholder] The turning points: study, moves, jobs, the moment painting became the main thing." },
  { n: "03", title: "Now", text: "[Placeholder] What the studio looks like today, the current collection and what's coming next." },
];

const portrait: [string, string, string, string] = ["#EDE7E1", "#B9AEA6", "#6F6560", "#2A2624"];

export default function AboutPage() {
  return (
    <div className="px-[var(--gutter)] pt-[calc(var(--header-h)+2.5rem)]">
      {/* Portrait + handwritten note */}
      <div className="relative mx-auto w-[min(72vw,340px)]">
        <ImageReveal className="aspect-[4/5] rounded-[4px] bg-bone grayscale">
          <PlaceholderArt palette={portrait} variant={5} label="Artist portrait" />
        </ImageReveal>
        <Reveal delay={0.6} className="absolute -right-6 -top-7 rotate-[-6deg] sm:-right-20">
          <p className="font-script text-[clamp(1.4rem,1.2rem+1vw,2rem)] text-flame">hi, I&apos;m {site.artist.split(" ")[0]}</p>
          <svg aria-hidden width="60" height="30" viewBox="0 0 60 30" className="-mt-1 ml-2 text-flame">
            <path d="M58 4 C40 6 20 12 6 26 M6 26 l2 -9 M6 26 l9 -2" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          </svg>
        </Reveal>
      </div>

      {/* Intro */}
      <section className="mx-auto mt-16 max-w-[780px]">
        <Reveal><p className="eyebrow">About me</p></Reveal>
        <h1 className="display-xl mt-4 font-display"><SplitText text={site.artist} /></h1>
        <Reveal delay={0.15}>
          <p className="lead mt-8 font-display">
            [Placeholder] I&apos;m {site.artist.split(" ")[0]}, a painter drawn to{" "}
            <em className="text-blush">warm colours</em> and the quiet moments in between. Replace this sentence with the artist&apos;s own introduction.
          </p>
          <div className="mt-8 space-y-4 text-[15px] leading-relaxed text-mute">
            <p>[Placeholder] What the work is about — subjects, themes, the questions behind it. Only include details the artist has confirmed.</p>
            <p>[Placeholder] Materials and process — how a painting is made, from the first sketch to the final layer.</p>
            <p>[Placeholder] Places and influences that matter to the work.</p>
          </div>
        </Reveal>
      </section>

      {/* Numbered timeline */}
      <section className="mx-auto mt-24 max-w-[1100px]" aria-label="Story">
        <ol className="grid gap-px overflow-hidden rounded-[4px] bg-line md:grid-cols-3">
          {TIMELINE.map((t, i) => (
            <Reveal as="li" key={t.n} delay={i * 0.08} className="bg-paper p-6 md:p-8">
              <span className="text-[13px] tracking-label text-flame">{t.n}</span>
              <h2 className="mt-3 font-display text-[clamp(1.75rem,1.4rem+1.5vw,2.75rem)]">{t.title}</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-mute">{t.text}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Pull quote */}
      <section className="mx-auto mt-28 max-w-[900px] text-center">
        <blockquote>
          <p className="display-m font-display italic">
            <SplitText text="“[Placeholder] A short line in the artist's own words.”" />
          </p>
          <Reveal delay={0.3}><footer className="eyebrow mt-6">— {site.artist}</footer></Reveal>
        </blockquote>
      </section>

      {/* CTAs */}
      <Reveal className="mt-20 flex flex-wrap justify-center gap-4">
        <Link href="/collections/" className="btn-primary !min-h-[52px] !px-9"><span className="diamond diamond-pulse" /> See the work</Link>
        <a href={site.instagram} target="_blank" rel="noreferrer" className="btn-ghost !min-h-[52px] !px-9">Follow on Instagram</a>
      </Reveal>
    </div>
  );
}
