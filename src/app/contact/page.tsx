import type { Metadata } from "next";
import { site } from "@/data/catalog";
import Social from "@/components/Social";
import ContactForm from "@/components/ContactForm";
import { Reveal, SplitText } from "@/components/AnimationWrapper";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className="grid gap-16 px-[var(--gutter)] pt-[calc(var(--header-h)+3rem)] md:grid-cols-12">
      <div className="md:col-span-5">
        <Reveal><p className="label">Contact</p></Reveal>
        <h1 className="display-l mt-4 font-display">
          <SplitText text="Contact me" />
        </h1>
        <Reveal delay={0.2}>
          <p className="mt-8 max-w-md text-[15px] leading-relaxed text-mute">
            Questions about a painting, an original, prints or a collaboration? Send a message. [Placeholder: add the real response time.]
          </p>
          <dl className="mt-12 space-y-6 text-sm">
            <div><dt className="label">Email</dt><dd className="mt-1"><a href={`mailto:${site.email}`} className="link-underline">{site.email}</a> <span className="text-mute">(placeholder)</span></dd></div>
          </dl>
          <div className="mt-10"><Social /></div>
        </Reveal>
      </div>
      <Reveal delay={0.15} className="md:col-span-6 md:col-start-7">
        <ContactForm />
      </Reveal>
    </div>
  );
}
