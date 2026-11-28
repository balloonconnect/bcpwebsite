"use client";

import { ArrowLeft, Send, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { answer, GREETING, STARTER_CHIPS, type ChatAction } from "@/lib/chat/knowledge";
import { CHIPS, respond, startConversation } from "@/lib/package/assistant";
import { computeQuote, eventName, formatDate, formatINR, formatTime } from "@/lib/package/engine";
import { parseMessage } from "@/lib/package/parse";
import { stateFromRecommendation } from "@/lib/package/recommend";
import { usePackage, type View } from "@/lib/package/store";
import { serviceById } from "@/data/pricing";
import { OPEN_CHAT_EVENT } from "./ChatButton";

interface Msg {
  id: number;
  from: "bot" | "user";
  text: string;
  actions?: ChatAction[];
  chips?: string[];
}

let mid = 0;
const mk = (from: Msg["from"], text: string, extra: Partial<Msg> = {}): Msg => ({ id: ++mid, from, text, ...extra });

const bubble = (from: "bot" | "user") =>
  `max-w-[88%] whitespace-pre-line rounded-[12px] px-3.5 py-2.5 text-[14px] leading-relaxed ${from === "user" ? "bg-flame text-white" : "bg-white"}`;
const pill = "rounded-full border border-ink/25 bg-white px-3.5 py-2 text-[12px] uppercase tracking-label transition-colors hover:bg-ink hover:text-paper";
const chipCls = "rounded-full border border-line bg-white px-3 py-1.5 text-[12px] transition-colors hover:border-flame";

/** Floating assistant on every page: answers questions about BCP and plans packages inside the chat. */
export default function FloatingChat() {
  const path = usePathname();
  const router = useRouter();
  const { assistant: a, setAssistant, state, replace, setStep, setView } = usePackage();
  const [open, setOpen] = useState(false);
  const [plan, setPlan] = useState(false);
  const [text, setText] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>(() => [mk("bot", GREETING, { chips: STARTER_CHIPS })]);
  const [compact, setCompact] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const fab = useRef<HTMLButtonElement>(null);
  const lastQuestion = useRef("");
  const wasOpen = useRef(false);
  const onPackages = path.startsWith("/build-your-package");
  const onHome = path === "/"; // home shows the chat button in the social stack instead

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const f = () => setCompact(mq.matches);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);

  const startPlan = (original: string) => {
    const p = original ? parseMessage(original, new Date()) : null;
    setAssistant(() => {
      const base = startConversation();
      return p && (p.events?.length || p.budget) ? respond(base, original) : base;
    });
    setPlan(true);
  };

  useEffect(() => {
    const o = (e: Event) => {
      setOpen(true);
      if ((e as CustomEvent).detail?.plan) startPlan("");
    };
    window.addEventListener(OPEN_CHAT_EVENT, o);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, o);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [msgs, open, plan, a.messages.length, a.rec]);

  useEffect(() => {
    if (!open && wasOpen.current) (fab.current ?? document.querySelector<HTMLElement>("[data-testid=chat-social]"))?.focus();
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, plan]);

  const send = (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    setText("");
    if (plan) {
      setAssistant((s) => respond(s, q));
      return;
    }
    const reply = answer(q);
    lastQuestion.current = q;
    setMsgs((m) => [...m, mk("user", q), mk("bot", reply.text, { actions: reply.actions, chips: reply.chips })]);
  };

  const act = (x: ChatAction) => {
    if (x.plan) {
      startPlan(lastQuestion.current);
      return;
    }
    if (x.href && !x.external) {
      setOpen(false);
      const hash = x.href.split("#")[1] as View | undefined;
      if (onPackages && x.href.startsWith("/build-your-package") && hash) setView(hash);
    }
  };

  /* ── planner result ── */
  const rec = a.rec;
  const accepted = rec ? a.items.filter((i) => !a.removed.includes(i.id)) : [];
  const st = rec ? stateFromRecommendation(rec, accepted, rec.notes) : null;
  const q = st ? computeQuote(st) : null;
  const diff = rec?.budget !== undefined && q ? rec.budget - q.total : null;

  const loadInto = (view: "builder" | "summary") => {
    if (!st) return;
    replace({ ...st, customer: state.customer });
    if (view === "builder") setStep(2);
    setOpen(false);
    if (onPackages) setView(view);
    else router.push(`/build-your-package/#${view}`);
  };

  const planChips = !rec && a.expecting ? CHIPS[a.expecting] : undefined;

  return (
    <>
      {!open && !onHome && (
        <button
          ref={fab}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Chat with the BCP assistant"
          aria-expanded={false}
          style={{ right: "max(1rem, env(safe-area-inset-right))", bottom: onPackages && compact ? "calc(1.25rem + env(safe-area-inset-bottom))" : "max(1.25rem, env(safe-area-inset-bottom))" }}
          className="fixed z-[35] grid h-12 w-12 place-items-center rounded-full bg-flame text-white shadow-[0_14px_34px_-12px_rgba(196,32,0,0.75)] transition-transform duration-300 hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:h-14 sm:w-14"
          data-testid="chat-fab"
        >
          <Sparkles className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden />
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label="BCP assistant"
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[60] flex h-[min(78dvh,620px)] flex-col overflow-hidden rounded-[14px] border border-line bg-paper shadow-[0_30px_80px_-30px_rgba(0,0,0,0.55)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[390px]"
          data-testid="float-chat"
        >
          <header className="flex items-center justify-between gap-3 bg-ink px-4 py-3 text-paper">
            <div className="flex min-w-0 items-center gap-2">
              {plan && (
                <button type="button" onClick={() => setPlan(false)} aria-label="Back to questions" className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-paper/10" data-testid="fc-plan-back">
                  <ArrowLeft className="h-5 w-5" />
                </button>
              )}
              <div className="min-w-0">
                <p className="font-sans text-[15px] font-medium leading-tight">{plan ? "Package planner" : "BCP Assistant"}</p>
                <p className="text-[11px] leading-snug text-paper/70" data-testid="fc-mode">Rule-based · answers only from BCP&apos;s published details</p>
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-paper/10" data-testid="fc-close">
              <X className="h-5 w-5" />
            </button>
          </header>

          <div ref={log} className="flex-1 space-y-3 overflow-y-auto bg-bone/50 px-4 py-4" role="log" aria-live="polite" aria-label="Conversation" data-testid="fc-log">
            {!plan &&
              msgs.map((m, i) => (
                <div key={m.id} className={m.from === "user" ? "flex justify-end" : "flex flex-col items-start gap-2"}>
                  <p className={bubble(m.from)} data-testid={m.from === "user" ? "fc-user" : "fc-bot"}>{m.text}</p>
                  {m.from === "bot" && m.actions && (
                    <div className="flex flex-wrap gap-2">
                      {m.actions.map((x) => {
                        if (x.plan) return <button key={x.label} type="button" onClick={() => act(x)} className={pill} data-testid="fc-action">{x.label}</button>;
                        if (x.external) return <a key={x.label} href={x.href} target="_blank" rel="noreferrer" className={pill} data-testid="fc-action">{x.label}</a>;
                        return <Link key={x.label} href={x.href as string} onClick={() => act(x)} className={pill} data-testid="fc-action">{x.label}</Link>;
                      })}
                    </div>
                  )}
                  {m.from === "bot" && m.chips && i === msgs.length - 1 && (
                    <div className="flex flex-wrap gap-2">
                      {m.chips.map((c) => (
                        <button key={c} type="button" onClick={() => send(c)} className={chipCls} data-testid="fc-chip">{c}</button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

            {plan && (
              <>
                {a.messages.map((m) => (
                  <div key={m.id} className={m.from === "user" ? "flex justify-end" : "flex justify-start"}>
                    <p className={bubble(m.from)} data-testid={m.from === "user" ? "fc-user" : "fc-bot"}>{m.text}</p>
                  </div>
                ))}
                {planChips && (
                  <div className="flex flex-wrap gap-2" data-testid="fc-plan-chips">
                    {planChips.map((c) => (
                      <button key={c} type="button" onClick={() => send(c)} className={chipCls} data-testid="fc-chip">{c}</button>
                    ))}
                  </div>
                )}
                {!rec && a.req.events.length > 0 && (
                  <button type="button" onClick={() => setAssistant((s) => respond(s, "that's all"))} className="text-[12px] uppercase tracking-label underline underline-offset-4" data-testid="fc-plan-now">
                    Build my package now
                  </button>
                )}
                {rec && q && (
                  <div className="space-y-3 rounded-[12px] border border-line bg-white p-4 text-[14px]" data-testid="fc-plan">
                    <p className="label">Your suggested package</p>
                    <ul className="space-y-2" data-testid="fc-plan-events">
                      {rec.events.map((ev) => (
                        <li key={ev.id}>
                          <p className="font-medium">{eventName(rec.events, ev)}</p>
                          <p className="text-[13px] text-mute">{[ev.date && formatDate(ev.date), ev.start && ev.end && `${formatTime(ev.start)} – ${formatTime(ev.end)}`, ev.venue].filter(Boolean).join(" · ") || "Date and time to be confirmed"}</p>
                          <ul className="mt-1 list-disc pl-5 text-[13px]">
                            {accepted.filter((i) => i.eventId === ev.id).map((i) => <li key={i.id}>{serviceById(i.serviceId)?.name}{i.qty > 1 ? ` × ${i.qty}` : ""}</li>)}
                          </ul>
                        </li>
                      ))}
                    </ul>
                    {accepted.some((i) => !i.eventId) && (
                      <ul className="list-disc pl-5 text-[13px]" data-testid="fc-plan-extras">
                        {accepted.filter((i) => !i.eventId).map((i) => <li key={i.id}>{serviceById(i.serviceId)?.name}{i.qty > 1 ? ` × ${i.qty}` : ""}</li>)}
                      </ul>
                    )}
                    <div className="border-t border-line pt-3">
                      <p className="flex items-baseline justify-between">
                        <span className="text-mute">Estimated total</span>
                        <span className="font-display text-2xl" data-testid="fc-plan-total" data-value={q.total}>{formatINR(q.total)}</span>
                      </p>
                      {diff !== null && (
                        <p className="mt-1 text-[13px]" data-testid="fc-plan-diff">
                          {diff >= 0 ? `${formatINR(diff)} under your budget of ${formatINR(rec.budget as number)}` : `${formatINR(-diff)} over your budget of ${formatINR(rec.budget as number)}`}
                        </p>
                      )}
                    </div>
                    {rec.notes.length > 0 && (
                      <ul className="space-y-1 text-[13px] text-mute" data-testid="fc-plan-notes">
                        {rec.notes.map((n) => <li key={n}>• {n}</li>)}
                      </ul>
                    )}
                    {q.quoteLines.length > 0 && <p className="text-[13px] text-mute">Quoted separately by BCP: {q.quoteLines.map((l) => l.label).join(", ")}.</p>}
                    <p className="text-[12px] text-mute">Estimate only — not a confirmed booking. BCP confirms availability and the final price.</p>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => loadInto("builder")} className="btn-primary !min-h-[44px] !px-4 !text-[12px]" data-testid="fc-plan-edit">Edit & add my details</button>
                      <button type="button" onClick={() => loadInto("summary")} className="btn-ghost !min-h-[44px] !px-4 !text-[12px]" data-testid="fc-plan-summary">Review & WhatsApp</button>
                      <button type="button" onClick={() => startPlan("")} className="px-2 text-[12px] uppercase tracking-label underline underline-offset-4" data-testid="fc-plan-restart">Start over</button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex items-center gap-2 border-t border-line bg-paper p-3">
            <label htmlFor="fc-input" className="sr-only">Type your message</label>
            <input ref={input} id="fc-input" value={text} onChange={(e) => setText(e.target.value)} placeholder={plan ? "Type your answer…" : "Ask about packages, booking…"} autoComplete="off" className="field-box !h-11 min-w-0 flex-1" data-testid="fc-input" />
            <button type="submit" aria-label="Send" disabled={!text.trim()} className="btn-primary !min-h-[44px] !px-4" data-testid="fc-send">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
