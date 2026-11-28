import { SplitText } from "./AnimationWrapper";

/** Shared layout for Press, Shipping & returns, Privacy and Terms. */
export default function TextPage({ title, eyebrow, children }: { title: string; eyebrow?: string; children: React.ReactNode }) {
  return (
    <div className="px-[var(--gutter)] pt-[calc(var(--header-h)+3rem)]">
      <div className="mx-auto max-w-[760px]">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="display-l mt-3 font-display"><SplitText text={title} /></h1>
        <p className="mt-8 rounded-[4px] bg-bone px-4 py-3 text-[13px]">
          Placeholder page — replace with the real text. Policies should be written or reviewed for the store&apos;s country.
        </p>
        <div className="prose-page mt-6">{children}</div>
      </div>
    </div>
  );
}
