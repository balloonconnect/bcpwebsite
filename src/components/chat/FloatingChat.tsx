"use client";

import { Send, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { answer, GREETING, STARTER_CHIPS, type ChatAction, type Reply } from "@/lib/chat/knowledge";
import { parseMessage } from "@/lib/package/parse";
import { usePackage } from "@/lib/package/store";
import { respond, startConversation } from "@/components/package/Assistant";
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

/** Floating assistant on every page: answers questions about BCP and hands package requests to the planner. */
export default function FloatingChat() {
  const path = usePathname();
  const router = useRouter();
  const { setAssistant, setView } = usePackage();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>(() => [mk("bot", GREETING, { chips: STARTER_CHIPS })]);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const fab = useRef<HTMLButtonElement>(null);
  const lastQuestion = useRef("");
  const wasOpen = useRef(false);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const f = () => setCompact(mq.matches);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);
  const onPackages = path.startsWith("/build-your-package");
  const onHome = path === "/"; // home shows the chat button in the social stack instead

  useEffect(() => {
    const o = () => setOpen(true);
    window.addEventListener(OPEN_CHAT_EVENT, o);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, o);
  }, []);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [msgs, open]);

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
  }, [open]);

  const planWith = (original: string) => {
    const p = parseMessage(original, new Date());
    setAssistant(() => {
      const base = startConversation();
      return p.events?.length || p.budget ? respond(base, original) : base;
    });
  };

  const send = (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    const reply: Reply = answer(q);
    setMsgs((m) => [
      ...m,
      mk("user", q),
      mk("bot", reply.text, {
        actions: reply.actions,
        chips: reply.chips,
      }),
    ]);
    setText("");
    lastQuestion.current = q;
  };
  const act = (a: ChatAction) => {
    if (a.plan) {
      planWith(lastQuestion.current);
      setOpen(false);
      if (onPackages) setView("assistant");
      else router.push("/build-your-package/#assistant");
      return;
    }
    if (a.href && !a.external) {
      setOpen(false);
      const hash = a.href.split("#")[1];
      if (onPackages && a.href.startsWith("/build-your-package") && hash) setView(hash as never);
    }
  };

  return (
    <>
      {!open && !onHome && (
        <button
          ref={fab}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Chat with the BCP assistant"
          aria-expanded={false}
          style={{ right: "max(1rem, env(safe-area-inset-right))", bottom: onPackages && compact ? "calc(5.5rem + env(safe-area-inset-bottom))" : "max(1.25rem, env(safe-area-inset-bottom))" }}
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
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[60] flex h-[min(78dvh,600px)] flex-col overflow-hidden rounded-[14px] border border-line bg-paper shadow-[0_30px_80px_-30px_rgba(0,0,0,0.55)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[390px]"
          data-testid="float-chat"
        >
          <header className="flex items-center justify-between gap-3 bg-ink px-4 py-3 text-paper">
            <div className="min-w-0">
              <p className="font-sans text-[15px] font-medium leading-tight">BCP Assistant</p>
              <p className="text-[11px] leading-snug text-paper/70" data-testid="fc-mode">Rule-based · answers only from BCP&apos;s published details</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-paper/10" data-testid="fc-close">
              <X className="h-5 w-5" />
            </button>
          </header>

          <div ref={log} className="flex-1 space-y-3 overflow-y-auto bg-bone/50 px-4 py-4" role="log" aria-live="polite" aria-label="Conversation" data-testid="fc-log">
            {msgs.map((m, i) => (
              <div key={m.id} className={m.from === "user" ? "flex justify-end" : "flex flex-col items-start gap-2"}>
                <p className={`max-w-[88%] whitespace-pre-line rounded-[12px] px-3.5 py-2.5 text-[14px] leading-relaxed ${m.from === "user" ? "bg-flame text-white" : "bg-white"}`} data-testid={m.from === "user" ? "fc-user" : "fc-bot"}>
                  {m.text}
                </p>
                {m.from === "bot" && m.actions && (
                  <div className="flex flex-wrap gap-2">
                    {m.actions.map((a) => {
                      const cls = "rounded-full border border-ink/25 bg-white px-3.5 py-2 text-[12px] uppercase tracking-label transition-colors hover:bg-ink hover:text-paper";
                      if (a.plan) return <button key={a.label} type="button" onClick={() => act(a)} className={cls} data-testid="fc-action">{a.label}</button>;
                      if (a.external) return <a key={a.label} href={a.href} target="_blank" rel="noreferrer" className={cls} data-testid="fc-action">{a.label}</a>;
                      return <Link key={a.label} href={a.href as string} onClick={() => act(a)} className={cls} data-testid="fc-action">{a.label}</Link>;
                    })}
                  </div>
                )}
                {m.from === "bot" && m.chips && i === msgs.length - 1 && (
                  <div className="flex flex-wrap gap-2">
                    {m.chips.map((c) => (
                      <button key={c} type="button" onClick={() => send(c)} className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] transition-colors hover:border-flame" data-testid="fc-chip">
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex items-center gap-2 border-t border-line bg-paper p-3">
            <label htmlFor="fc-input" className="sr-only">Type your question</label>
            <input ref={input} id="fc-input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about packages, booking…" autoComplete="off" className="field-box !h-11 min-w-0 flex-1" data-testid="fc-input" />
            <button type="submit" aria-label="Send" disabled={!text.trim()} className="btn-primary !min-h-[44px] !px-4" data-testid="fc-send">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
