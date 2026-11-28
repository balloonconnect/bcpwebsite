"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useRef, useState } from "react";
import { EASE } from "@/components/AnimationWrapper";
import { usePackage } from "@/lib/package/store";
import { validateCustomer, validateEvent, type Errors } from "@/lib/package/validate";
import { StepAlbums, StepCustomer, StepDetails, StepDigital, StepEvents, StepFrames, StepServices } from "./BuilderSteps";
import { LiveSummaryBar, LiveSummaryPanel } from "./LiveSummary";
import { SummaryView } from "./SummaryView";

const STEPS = [
  { title: "Select event", short: "Event" },
  { title: "Event details", short: "Details" },
  { title: "Photography & videography", short: "Services" },
  { title: "Select albums", short: "Albums" },
  { title: "Frames & add-ons", short: "Add-ons" },
  { title: "Video & digital deliverables", short: "Digital" },
  { title: "Your details", short: "You" },
  { title: "Package summary", short: "Summary" },
];

export function Builder() {
  const { state, step, setStep, maxStep } = usePackage();
  const navRef = useRef<HTMLElement>(null);
  const [evErrors, setEvErrors] = useState<Record<string, Errors>>({});
  const [custErrors, setCustErrors] = useState<Errors>({});
  const [msg, setMsg] = useState("");

  const next = () => {
    setMsg("");
    if (step === 1 && state.events.length === 0) {
      setMsg("Select at least one event to continue.");
      return;
    }
    if (step === 2) {
      const errs: Record<string, Errors> = {};
      for (const ev of state.events) {
        const e = validateEvent(ev);
        if (Object.keys(e).length) errs[ev.id] = e;
      }
      setEvErrors(errs);
      if (Object.keys(errs).length) {
        setMsg("Please complete the highlighted event details.");
        return;
      }
    }
    if (step === 7) {
      const e = validateCustomer(state.customer);
      setCustErrors(e);
      if (Object.keys(e).length) {
        setMsg("Please fix the highlighted fields.");
        return;
      }
    }
    setStep(Math.min(8, step + 1));
    toSteps();
  };
  /** Keep the user at the builder (progress bar just under the sticky bars) instead of jumping to the page top. */
  const toSteps = () => requestAnimationFrame(() => navRef.current?.scrollIntoView({ block: "start", behavior: "auto" }));
  const back = () => {
    setMsg("");
    setStep(Math.max(1, step - 1));
    toSteps();
  };
  const goto = (n: number) => {
    if (n <= maxStep) {
      setMsg("");
      setStep(n);
      toSteps();
    }
  };

  // clamp step if events were cleared elsewhere
  const effective = state.events.length === 0 && step > 1 ? 1 : step;

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 pb-28 lg:pb-0">
        {/* progress */}
        <nav ref={navRef} aria-label="Package builder progress" className="mb-8 scroll-mt-[calc(var(--header-h)+4.5rem)]">
          <p className="text-[13px] uppercase tracking-label text-mute lg:hidden" data-testid="step-label">Step {effective} of 8 — {STEPS[effective - 1].title}</p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-ink/10 lg:hidden" role="progressbar" aria-valuemin={1} aria-valuemax={8} aria-valuenow={effective}>
            <motion.div className="h-full bg-flame" animate={{ width: `${(effective / 8) * 100}%` }} transition={{ duration: 0.5, ease: EASE }} />
          </div>
          <ol className="hidden items-center lg:flex">
            {STEPS.map((s, i) => {
              const n = i + 1;
              const done = n < effective;
              const cur = n === effective;
              return (
                <li key={s.title} className="flex flex-1 items-center last:flex-none">
                  <button onClick={() => goto(n)} disabled={n > maxStep} aria-current={cur ? "step" : undefined} className="group flex flex-col items-center gap-1.5 disabled:cursor-not-allowed" data-testid={`step-${n}`}>
                    <span className={`grid h-9 w-9 place-items-center rounded-full border text-[13px] transition-colors ${cur ? "border-flame bg-flame text-white" : done ? "border-ink bg-ink text-paper" : "border-ink/25 text-mute"}`}>{done ? <Check className="h-4 w-4" /> : n}</span>
                    <span className={`text-[11px] uppercase tracking-label ${cur ? "text-ink" : "text-mute"}`}>{s.short}</span>
                  </button>
                  {n < 8 && <span className={`mx-2 mb-5 h-px flex-1 ${n < effective ? "bg-ink" : "bg-ink/15"}`} />}
                </li>
              );
            })}
          </ol>
        </nav>

        <AnimatePresence mode="wait">
          <motion.section
            key={effective}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: EASE }}
            aria-labelledby="step-title"
            data-testid={`step-panel-${effective}`}
          >
            <h2 id="step-title" className="display-m mb-6 font-display !text-[clamp(1.9rem,1.4rem+2vw,3rem)]" tabIndex={-1}>
              <span className="mr-3 text-[0.45em] tracking-label text-flame">0{effective}</span>{STEPS[effective - 1].title}
            </h2>
            {effective === 1 && <StepEvents />}
            {effective === 2 && <StepDetails errors={evErrors} />}
            {effective === 3 && <StepServices />}
            {effective === 4 && <StepAlbums />}
            {effective === 5 && <StepFrames />}
            {effective === 6 && <StepDigital />}
            {effective === 7 && <StepCustomer errors={custErrors} />}
            {effective === 8 && <SummaryView />}
          </motion.section>
        </AnimatePresence>

        <p role="alert" className="mt-5 min-h-[1.25rem] text-[14px] text-flame-strong" data-testid="step-message">{msg}</p>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-6">
          <button onClick={back} disabled={effective === 1} className="btn-ghost disabled:invisible" data-testid="step-back"><ArrowLeft className="h-4 w-4" />Back</button>
          {effective < 8 && (
            <button onClick={next} className="btn-primary" data-testid="step-next">
              {effective === 7 ? "Review package" : "Continue"}<ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      <div className="hidden lg:block"><LiveSummaryPanel /></div>
      <LiveSummaryBar />
    </div>
  );
}
