import type { Metadata } from "next";
import { collections, site } from "@/data/catalog";
import CollectionRow from "@/components/CollectionRow";
import { Reveal, SplitText } from "@/components/AnimationWrapper";

export const metadata: Metadata = { title: "Work" };

export default function WorkPage() {
  return (
    <div className="pt-[calc(var(--header-h)+3rem)]">
      <header className="grid items-end gap-8 border-b border-line px-[var(--gutter)] pb-10 md:grid-cols-2">
        <h1 className="display-xl font-display">
          <SplitText text="Work" />
        </h1>
        <Reveal delay={0.2}>
          <p className="max-w-[40ch] text-[15px] leading-relaxed text-mute md:ml-auto">{site.intro}</p>
        </Reveal>
      </header>
      <div className="divide-y divide-line">
        {collections.map((c) => (
          <CollectionRow key={c.slug} collection={c} />
        ))}
      </div>
    </div>
  );
}
