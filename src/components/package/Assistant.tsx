"use client";

import { Bot, Send, Sparkles, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { serviceById } from "@/data/pricing";
import { computeQuote, eventName, formatDate, formatINR, formatTime } from "@/lib/package/engine";
import { mergeRequirements, parseDate, parseMessage, parseTimes, type Requirements } from "@/lib/package/parse";
import { alternativesFor, recommend, stateFromRecommendation, type RecItem } from "@/lib/package/recommend";
import { initialAssistant, usePackage, type AssistantState, type Slot } from "@/lib/package/store";
import { eventLabel } from "@/data/pricing";
import { Money, SectionHeading } from "./ui";

/* ───────────── conversation logic (pure) ───────────── */

const GREETING = "Hi! I'm the BCP Smart Package Assistant. I'll ask a few questions and build a package from the BCP rate card. You can answer one at a time — or describe everything in one message.";

const skipLike = (t: string) => /^\s*(skip|not sure|don'?t know|later|tbd|n\/?a|no idea|no\b|none|nothing|nope)|not (yet )?(decided|fixed|sure|finalised|finalized)/i.test(t);

function missing(req: Requirements, key: "date" | "time") {
  return req.events.filter((e) => (key === "date" ? !e.date : !e.start || !e.end));
}

export function nextSlot(req: Requirements, done: Slot[]): Slot | null {
  const d = (s: Slot) => done.includes(s);
  if (!req.events.length) return "events";
  if (missing(req, "date").length && !d("dates")) return "dates";
  if (missing(req, "time").length && !d("times")) return "times";
  if (!req.venue && !d("venue")) return "venue";
  if (req.budget === undefined && !d("budget")) return "budget";
  if (!req.style && !d("style")) return "style";
  if (!req.medium && !d("medium")) return "medium";
  if (req.albums === undefined && !d("albums")) return "albums";
  if (!req.addonsAnswered && !req.addons.length && !d("addons")) return "addons";
  if (!d("notes")) return "notes";
  return null;
}

const names = (req: Requirements, list: Requirements["events"]) => list.map((e) => eventLabel(e.type)).join(", ");

function question(slot: Slot, req: Requirements): string {
  switch (slot) {
    case "events": return "What event are you planning? Is it an Engagement, Wedding, Reception — or multiple events?";
    case "dates": return `What are your event dates?${req.events.length > 1 ? ` I still need the date for: ${names(req, missing(req, "date"))}.` : ""}`;
    case "times": return `What are the start and end times for each event? For example “6 PM to 9 PM”.${missing(req, "time").length > 1 ? ` Still needed: ${names(req, missing(req, "time"))}.` : ""}`;
    case "venue": return "Where is the venue?";
    case "budget": return "What is your approximate budget? (Say “skip” if you'd rather see options first.)";
    case "style": return "Do you prefer Traditional, Candid or Both?";
    case "medium": return "Do you need photography, videography or both?";
    case "albums": return "Do you need an album?";
    case "addons": return "Do you need frames, a calendar, a pendrive or other add-ons? (Say “no” to skip.)";
    case "notes": return "Any special requirements? (Say “no” to skip.)";
  }
}

let mid = 0;
const msg = (from: "bot" | "user", text: string) => ({ id: ++mid, from, text });

export function startConversation(): AssistantState {
  const a = initialAssistant();
  const slot = nextSlot(a.req, a.done)!;
  return { ...a, messages: [msg("bot", GREETING), msg("bot", question(slot, a.req))], expecting: slot };
}

export function generate(a: AssistantState): AssistantState {
  const rec = recommend(a.req);
  return { ...a, rec, items: rec.items, removed: [], applied: [], expecting: null };
}

export function respond(a: AssistantState, text: string, today = new Date()): AssistantState {
  const messages = [...a.messages, msg("user", text)];
  const exp = a.expecting;
  const parsed = parseMessage(text, today, exp ?? undefined);
  let req = mergeRequirements(a.req, parsed);
  const done = [...a.done];
  const mark = (s: Slot) => !done.includes(s) && done.push(s);
  let stuck = false;

  if (exp === "dates" || exp === "times") {
    if (skipLike(text)) mark(exp);
    else if (!parsed.events?.length) {
      // answer without an event name → apply to the first event that is missing it
      const target = missing(req, exp === "dates" ? "date" : "time")[0];
      const date = exp === "dates" ? parseDate(text, today) : undefined;
      const t = exp === "times" ? parseTimes(text) : {};
      if (target && (date || t.start)) {
        req = { ...req, events: req.events.map((e) => (e === target ? { ...e, date: date ?? e.date, start: t.start ?? e.start, end: t.end ?? e.end } : e)) };
      } else stuck = true;
    }
  } else if (exp === "events" && !parsed.events?.length) stuck = true;
  else if (exp === "venue") {
    if (!skipLike(text)) req = { ...req, venue: text.trim().slice(0, 120) };
    mark("venue");
  } else if (exp === "budget") {
    if (req.budget === undefined) {
      if (skipLike(text) || /flexible|open/i.test(text)) mark("budget");
      else stuck = true;
    }
  } else if (exp === "style") {
    if (!req.style) {
      if (skipLike(text)) mark("style");
      else stuck = true;
    }
  } else if (exp === "medium") {
    if (!req.medium) {
      if (skipLike(text)) mark("medium");
      else stuck = true;
    }
  } else if (exp === "albums") {
    if (parsed.albumSize || parsed.sheets) req = { ...req, albums: true };
    if (req.albums === undefined) stuck = true;
  } else if (exp === "addons") {
    req = { ...req, addonsAnswered: true };
    mark("addons");
  } else if (exp === "notes") {
    if (!skipLike(text)) req = { ...req, notes: text.trim().slice(0, 300) };
    mark("notes");
  }

  const slot = nextSlot(req, done);
  const base: AssistantState = { ...a, messages, req, done };
  if (stuck && exp) {
    return { ...base, messages: [...messages, msg("bot", `Sorry, I couldn't pick that up. ${question(exp, req)}`)], expecting: exp };
  }
  if (!slot) {
    return generate({ ...base, messages: [...messages, msg("bot", "Thanks — I have what I need. Here's a package built only from the BCP rate card. Everything is editable.")] });
  }
  return { ...base, messages: [...messages, msg("bot", question(slot, req))], expecting: slot };
}

const CHIPS: Partial<Record<Slot, string[]>> = {
  events: ["Engagement", "Wedding", "Reception", "Wedding and reception", "Baby shower", "Maternity", "Birthday"],
  style: ["Traditional", "Candid", "Both"],
  medium: ["Photography", "Videography", "Both"],
  albums: ["Yes, I need an album", "No album"],
  addons: ["Calendar", "Frames", "Pendrive", "No add-ons"],
  venue: ["Skip"],
  budget: ["Skip"],
  dates: ["Not decided yet"],
  times: ["Not decided yet"],
  notes: ["No, that's all"],
};

/* ───────────── UI ───────────── */

export function Assistant() {
  const { assistant: a, setAssistant, ready } = usePackage();
  const [text, setText] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ready && a.messages.length === 0) setAssistant(() => startConversation());
  }, [ready, a.messages.length, setAssistant]);
  useEffect(() => {
    boxRef.current?.scrollTo({ top: boxRef.current.scrollHeight });
  }, [a.messages.length]);

  const send = (t: string) => {
    const v = t.trim();
    if (!v) return;
    setText("");
    setAssistant((s) => respond(s, v));
  };

  return (
    <div className="space-y-10" data-testid="assistant">
      <SectionHeading eyebrow="AI package assistant" title="BCP Smart Package Assistant">
        Tell us about your celebration. We&apos;ll build the right photography package for you.
      </SectionHeading>
      <p className="-mt-4 max-w-[70ch] rounded-[8px] border border-line bg-white/70 px-4 py-3 text-[13px] leading-relaxed text-mute" data-testid="assistant-mode">
        <Sparkles className="mr-2 inline h-4 w-4 text-flame" />
        Rule-based mode: suggestions are calculated only from the BCP rate card — no AI model is connected yet, and no prices are ever invented. Availability is never guaranteed by this tool.
      </p>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)]">
        <div className="rounded-[10px] border border-line bg-white">
          <div ref={boxRef} className="max-h-[420px] min-h-[220px] space-y-3 overflow-y-auto p-4 sm:p-6" role="log" aria-live="polite" aria-label="Conversation" data-testid="chat-log">
            {a.messages.map((m) => (
              <div key={m.id} className={`flex gap-3 ${m.from === "user" ? "flex-row-reverse" : ""}`}>
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${m.from === "bot" ? "bg-flame text-white" : "bg-ink text-paper"}`} aria-hidden>{m.from === "bot" ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}</span>
                <p className={`max-w-[85%] rounded-[12px] px-4 py-2.5 text-[15px] leading-relaxed ${m.from === "bot" ? "bg-bone" : "bg-ink text-paper"}`} data-testid={`chat-${m.from}`}>{m.text}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-line p-4 sm:p-5">
            {a.expecting && CHIPS[a.expecting] && (
              <div className="mb-3 flex flex-wrap gap-2" data-testid="quick-replies">
                {CHIPS[a.expecting]!.map((c) => (
                  <button key={c} type="button" onClick={() => send(c)} className="rounded-full border border-line px-3.5 py-1.5 text-[13px] transition-colors hover:border-ink hover:bg-ink hover:text-paper" data-testid="quick-reply">{c}</button>
                ))}
              </div>
            )}
            <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2">
              <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Your message" placeholder="Type your answer, or describe your whole celebration…" className="field-box !h-12 flex-1" data-testid="chat-input" autoComplete="off" />
              <button type="submit" className="btn-primary !px-5" aria-label="Send" data-testid="chat-send"><Send className="h-4 w-4" /></button>
            </form>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[12px] text-mute">
              <span>Example: “Engagement on 20 December 6 PM to 9 PM, wedding on 22 December 6 AM to 11 AM, budget ₹35,000, traditional and candid with an album.”</span>
              {a.req.events.length > 0 && !a.rec && <button type="button" onClick={() => setAssistant((s) => generate(s))} className="link-underline uppercase tracking-label text-ink" data-testid="build-now">Build my package now</button>}
            </div>
          </div>
        </div>
      </div>

      {a.rec && <RecommendationView />}
    </div>
  );
}

/* ───────────── recommendation ───────────── */

function RecommendationView() {
  const { assistant: a, setAssistant, state, replace, setView, setStep } = usePackage();
  const rec = a.rec!;
  const [pending, setPending] = useState<string | null>(null);
  const accepted = a.items.filter((i) => !a.removed.includes(i.id));
  const st = stateFromRecommendation(rec, accepted, rec.notes);
  const q = computeQuote(st);
  const budget = rec.budget;
  const diff = budget !== undefined ? budget - q.total : null;

  const essentials = (() => {
    const r = recommend({ ...a.req, style: "traditional", medium: "photo", albums: false, addons: [], budget: undefined });
    return computeQuote(stateFromRecommendation(r, r.items, [])).total;
  })();

  const edit = (fn: (items: RecItem[]) => RecItem[]) => setAssistant((s) => ({ ...s, items: fn(s.items) }));
  const applyUpgrade = (u: (typeof rec.upgrades)[number]) =>
    setAssistant((s) => {
      const next = s.items.filter((i) => !(u.apply.remove ?? []).includes(i.serviceId) || i.eventId !== u.apply.eventId);
      next.push({ id: `u${Date.now()}`, eventId: u.apply.eventId, serviceId: u.apply.add, qty: u.apply.qty ?? 1, reason: `${u.why} (added by you)` });
      return { ...s, items: next, applied: [...s.applied, u.id] };
    });

  const perEvent = rec.events.map((ev) => ({ ev, items: a.items.filter((i) => i.eventId === ev.id) }));
  const globals = a.items.filter((i) => !i.eventId);

  const itemRow = (i: RecItem) => {
    const s = serviceById(i.serviceId);
    const off = a.removed.includes(i.id);
    const alts = alternativesFor(i);
    return (
      <li key={i.id} className={`rounded-[8px] border p-3 sm:p-4 ${off ? "border-dashed border-line opacity-60" : "border-line bg-white"}`} data-testid="rec-item">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className={`text-[15px] ${off ? "line-through" : ""}`}>{s?.name}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-mute">{i.reason}</p>
          </div>
          <p className="text-[15px] tabular-nums">{s?.price != null ? formatINR(s.price * i.qty) : "Request a Quote"}</p>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-[12px] uppercase tracking-label">
          <button type="button" onClick={() => setAssistant((x) => ({ ...x, removed: off ? x.removed.filter((r) => r !== i.id) : [...x.removed, i.id] }))} className="link-underline" data-testid={off ? "rec-restore" : "rec-remove"}>{off ? "Add back" : "Remove"}</button>
          {alts.length > 1 && !off && (
            <label className="flex items-center gap-2 normal-case tracking-normal">
              <span className="uppercase tracking-label">Replace with</span>
              <select value={i.serviceId} onChange={(e) => edit((list) => list.map((x) => (x.id === i.id ? { ...x, serviceId: e.target.value, reason: "Swapped by you." } : x)))} className="h-9 rounded-[4px] border border-line bg-paper px-2 text-[13px]" data-testid="rec-replace">
                {alts.map((x) => <option key={x.id} value={x.id}>{x.name}{x.price != null ? ` — ${formatINR(x.price)}` : ""}</option>)}
              </select>
            </label>
          )}
        </div>
      </li>
    );
  };

  const loadInto = (view: "builder" | "summary") => {
    replace({ ...st, customer: state.customer });
    if (view === "builder") setStep(2);
    setView(view);
  };

  return (
    <div className="space-y-10" data-testid="recommendation">
      <div className="border-t border-line pt-10">
        <p className="eyebrow flex items-center gap-3"><span className="diamond" />Suggested for you</p>
        <h3 className="display-m mt-3 font-display !text-[clamp(1.9rem,1.4rem+2vw,3rem)]">Your suggested package</h3>
        <p className="mt-2 max-w-[62ch] text-[14px] text-mute">This is an estimate until BCP confirms it. Remove, replace or add anything — nothing here is final.</p>
      </div>

      {rec.notes.length > 0 && (
        <ul className="space-y-1.5 rounded-[8px] border border-flame/40 bg-white p-4 text-[14px]" data-testid="rec-notes">
          {rec.notes.map((n) => <li key={n}>• {n}</li>)}
        </ul>
      )}

      {/* A. requirement summary */}
      <section aria-labelledby="rec-a">
        <h4 id="rec-a" className="label mb-3">A · Your requirements</h4>
        <dl className="grid gap-x-8 gap-y-2 rounded-[10px] border border-line bg-white p-5 text-[14px] sm:grid-cols-2">
          <div><dt className="inline text-mute">Events: </dt><dd className="inline">{rec.events.map((e) => eventName(rec.events, e)).join(", ")}</dd></div>
          <div><dt className="inline text-mute">Budget: </dt><dd className="inline">{budget ? formatINR(budget) : "Not given"}</dd></div>
          <div><dt className="inline text-mute">Style: </dt><dd className="inline capitalize">{a.req.style ?? "Not chosen"}</dd></div>
          <div><dt className="inline text-mute">Services: </dt><dd className="inline">{a.req.medium === "both" ? "Photography + videography" : a.req.medium === "video" ? "Videography" : a.req.medium === "photo" ? "Photography" : "Photography (default)"}</dd></div>
          <div><dt className="inline text-mute">Album: </dt><dd className="inline">{a.req.albums ? "Yes" : a.req.albums === false ? "No" : "Not answered"}</dd></div>
          {a.req.notes && <div className="sm:col-span-2"><dt className="inline text-mute">Notes: </dt><dd className="inline">{a.req.notes}</dd></div>}
        </dl>
      </section>

      {/* B/C. event-wise plan + services */}
      <section aria-labelledby="rec-b" className="space-y-6">
        <h4 id="rec-b" className="label">B · Event-wise photography plan · C · Recommended services</h4>
        {perEvent.map(({ ev, items }) => (
          <div key={ev.id} data-testid="rec-event">
            <p className="font-display text-xl">{eventName(rec.events, ev)}</p>
            <p className="mb-3 text-[13px] text-mute">{[formatDate(ev.date) || "Date to be added", ev.start && ev.end ? `${formatTime(ev.start)} – ${formatTime(ev.end)}` : "Time to be added"].join(" · ")}</p>
            <ul className="space-y-2">{items.length ? items.map(itemRow) : <li className="text-[14px] text-mute">Nothing recommended for this event within your budget.</li>}</ul>
          </div>
        ))}
        {/* D. albums + add-ons */}
        {globals.length > 0 && (
          <div>
            <p className="font-display text-xl">D · Album & add-ons</p>
            <ul className="mt-3 space-y-2">{globals.map(itemRow)}</ul>
          </div>
        )}
      </section>

      {/* E/F/G. price + budget */}
      <section aria-labelledby="rec-e" className="grid gap-6 md:grid-cols-2">
        <div className="rounded-[10px] border border-line bg-white p-5">
          <h4 id="rec-e" className="label mb-3">E · Itemised price</h4>
          <ul className="space-y-1.5 text-[14px]" data-testid="rec-lines">
            {q.lines.map((l) => <li key={l.key} className="flex justify-between gap-3"><span>{l.label}{l.qty > 1 ? ` × ${l.qty}` : ""}</span><span className="tabular-nums">{formatINR(l.total)}</span></li>)}
            {q.lines.length === 0 && <li className="text-mute">No items selected.</li>}
          </ul>
          <div className="mt-3 flex items-baseline justify-between border-t border-line pt-3"><span className="font-display text-lg">F · Estimated total</span><span className="font-display text-2xl" data-testid="rec-total"><Money value={q.total} /></span></div>
          {diff !== null && (
            <p className={`mt-2 text-[14px] ${diff >= 0 ? "text-ink" : "text-flame-strong"}`} data-testid="rec-diff" role="status">
              G · {diff >= 0 ? `${formatINR(diff)} under your ${formatINR(budget!)} budget` : `${formatINR(-diff)} over your ${formatINR(budget!)} budget — please remove something or confirm you're happy to go above it`}
            </p>
          )}
        </div>
        <div className="rounded-[10px] border border-line bg-white p-5">
          <h4 className="label mb-3">Package comparison</h4>
          <table className="w-full text-[14px]" data-testid="rec-compare">
            <thead><tr className="text-left text-[11px] uppercase tracking-label text-mute"><th className="pb-2 font-normal" /><th className="pb-2 font-normal">Essentials</th><th className="pb-2 font-normal">Your package</th></tr></thead>
            <tbody>
              <tr className="border-t border-line"><td className="py-2 text-mute">Covers</td><td>Traditional photography only</td><td>{a.req.style === "both" ? "Traditional + candid" : a.req.style ?? "Traditional"}{a.req.medium && a.req.medium !== "photo" ? " + video" : ""}{a.req.albums ? " + album" : ""}</td></tr>
              <tr className="border-t border-line"><td className="py-2 text-mute">Estimated total</td><td className="tabular-nums" data-testid="rec-essentials">{formatINR(essentials)}</td><td className="tabular-nums">{formatINR(q.total)}</td></tr>
              <tr className="border-t border-line"><td className="py-2 text-mute">Advance (15%)</td><td className="tabular-nums">{formatINR(Math.round(essentials * 0.15))}</td><td className="tabular-nums">{formatINR(q.schedule[0]?.amount ?? 0)}</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* H. upgrades */}
      {rec.upgrades.filter((u) => !a.applied.includes(u.id)).length > 0 && (
        <section aria-labelledby="rec-h">
          <h4 id="rec-h" className="label mb-3">H · Optional upgrades (not included in the total)</h4>
          <ul className="grid gap-3 md:grid-cols-2">
            {rec.upgrades.filter((u) => !a.applied.includes(u.id)).map((u) => {
              const within = budget !== undefined ? q.total + u.delta <= budget : null;
              return (
                <li key={u.id} className="rounded-[8px] border border-line bg-white p-4" data-testid="rec-upgrade">
                  <p className="text-[15px]">{u.title}</p>
                  <p className="mt-1 text-[13px] text-mute">{u.why}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-[14px] tabular-nums">+ {formatINR(u.delta)}{within === false && <span className="ml-2 text-[12px] text-flame-strong">above your budget</span>}</span>
                    {pending === u.id ? (
                      <span className="flex items-center gap-3 text-[12px] uppercase tracking-label">
                        Go over budget?
                        <button className="text-flame-strong link-underline" onClick={() => { applyUpgrade(u); setPending(null); }} data-testid="upgrade-confirm">Yes, add</button>
                        <button className="link-underline" onClick={() => setPending(null)}>No</button>
                      </span>
                    ) : (
                      <button type="button" className="btn-ghost !min-h-[40px] !px-4" onClick={() => (within === false ? setPending(u.id) : applyUpgrade(u))} data-testid="upgrade-add">Add</button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* I/J. booking + whatsapp */}
      <section className="rounded-[10px] border border-line bg-white p-6" aria-labelledby="rec-i">
        <h4 id="rec-i" className="label">I · Booking details · J · Send to BCP</h4>
        <p className="mt-2 max-w-[62ch] text-[14px] text-mute">Add your event venues and contact details, then send the package to BCP on WhatsApp. Sending an enquiry does not confirm a booking or guarantee availability for your date.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="btn-primary" onClick={() => loadInto("builder")} data-testid="rec-open-builder">Edit & add my details</button>
          <button className="btn-ghost" onClick={() => loadInto("summary")} data-testid="rec-open-summary">Review summary & WhatsApp</button>
          <button className="btn-ghost" onClick={() => setAssistant(() => startConversation())} data-testid="rec-restart">Start over</button>
        </div>
      </section>
    </div>
  );
}

