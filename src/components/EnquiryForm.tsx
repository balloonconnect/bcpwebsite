"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { BUDGETS, waLink } from "@/lib/site";
import { WhatsAppIcon } from "./Social";
import { EASE } from "./AnimationWrapper";

type F = { name: string; phone: string; email: string; shoot_type: string; event_date: string; event_location: string; preferred_date: string; budget: string; message: string; website: string };
const EMPTY: F = { name: "", phone: "", email: "", shoot_type: "", event_date: "", event_location: "", preferred_date: "", budget: "", message: "", website: "" };

function clientValidate(f: F) {
  const e: Partial<Record<keyof F, string>> = {};
  if (f.name.trim().length < 2) e.name = "Please enter your full name.";
  if (!/^(\+?91)?[6-9]\d{9}$/.test(f.phone.replace(/[^0-9+]/g, ""))) e.phone = "Please enter a valid 10-digit Indian mobile number.";
  if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) e.email = "Please enter a valid email address.";
  if (!f.shoot_type) e.shoot_type = "Please choose the type of photography.";
  if (!f.event_date) e.event_date = "Please choose your event date.";
  else if (f.event_date < new Date().toISOString().slice(0, 10)) e.event_date = "The event date can't be in the past.";
  if (!f.event_location.trim()) e.event_location = "Please tell us where the event is.";
  return e;
}

const waSummary = (f: F, ref?: string) =>
  `Hi BCP${ref ? `, my enquiry ID is ${ref}` : ""}.\nName: ${f.name}\nPhotography: ${f.shoot_type}\nEvent date: ${f.event_date}\nLocation: ${f.event_location}${f.budget ? `\nBudget: ${f.budget}` : ""}${f.message ? `\nDetails: ${f.message}` : ""}`;

export default function EnquiryForm({ types }: { types: string[] }) {
  const [f, setF] = useState<F>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof F, string>>>({});
  const [state, setState] = useState<"idle" | "sending" | "done" | "failed">("idle");
  const [msg, setMsg] = useState("");
  const [result, setResult] = useState<{ ref: string; notified: boolean } | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const t = q.get("type");
    const match = t ? types.find((x) => x.toLowerCase().includes(t.toLowerCase()) || t.toLowerCase().includes(x.toLowerCase().replace(" photography", ""))) : undefined;
    setF((p) => ({ ...p, shoot_type: match ?? p.shoot_type, event_location: q.get("location") ?? p.event_location }));
  }, [types]);

  const set = (k: keyof F) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setF((p) => ({ ...p, [k]: e.target.value }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = clientValidate(f);
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(`eq-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    setState("sending");
    setMsg("");
    try {
      const r = await fetch("/api/enquiry/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        if (data.fields) setErrors(data.fields);
        setMsg(data.error || "Something went wrong. Please try again.");
        setState("failed");
        return;
      }
      setResult({ ref: data.ref, notified: data.notified });
      setState("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setMsg("You seem to be offline. Please try again, or send your enquiry on WhatsApp.");
      setState("failed");
    }
  };

  const field = (k: keyof F, label: string, input: React.ReactNode, hint?: string, required = false) => (
    <div>
      <label htmlFor={`eq-${k}`} className="label">{label}{required && <span className="text-accent"> *</span>}</label>
      {input}
      {errors[k] ? <p id={`eq-${k}-err`} className="mt-1.5 text-xs text-accent" role="alert">{errors[k]}</p> : hint ? <p className="mt-1.5 text-xs text-mute">{hint}</p> : null}
    </div>
  );
  const attrs = (k: keyof F) => ({ id: `eq-${k}`, value: f[k], onChange: set(k), "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `eq-${k}-err` : undefined });

  return (
    <AnimatePresence mode="wait">
      {state === "done" && result ? (
        <motion.div key="ok" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }} className="card p-8 md:p-10" role="status" data-testid="enquiry-success">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-ink text-paper"><Check size={22} /></span>
          <p className="eyebrow mt-6">Enquiry received</p>
          <h2 className="display-m mt-2 font-display">Thank you, {f.name.split(" ")[0]}.</h2>
          <p className="mt-4 text-[15px] text-mute">Your enquiry ID is</p>
          <p className="mt-1 font-display text-4xl tracking-wide" data-testid="enquiry-ref">{result.ref}</p>
          <p className="mt-5 max-w-[52ch] text-[15px] leading-relaxed text-mute">
            We've saved your details and BCP will contact you on {f.phone}. This is not yet a confirmed booking — your date is reserved only after BCP approves the booking and confirms it with you.
          </p>
          <a href={waLink(waSummary(f, result.ref))} target="_blank" rel="noreferrer" className="btn-primary mt-8 !min-h-[52px] !border-[#1F8F4E] !bg-[#1F8F4E]">
            <WhatsAppIcon /> Continue on WhatsApp
          </a>
        </motion.div>
      ) : (
        <motion.form key="form" onSubmit={submit} noValidate className="space-y-7" exit={{ opacity: 0 }} data-testid="enquiry-form">
          <div className="grid gap-7 sm:grid-cols-2">
            {field("name", "Full name", <input {...attrs("name")} className="field" autoComplete="name" />, undefined, true)}
            {field("phone", "Mobile number", <input {...attrs("phone")} className="field" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" />, "We'll reply on this number / WhatsApp", true)}
            {field("email", "Email", <input {...attrs("email")} className="field" type="email" autoComplete="email" />, "Optional")}
            {field("shoot_type", "Photography type", (
              <select {...attrs("shoot_type")} className="field appearance-none bg-transparent">
                <option value="">Choose…</option>
                {types.map((t) => <option key={t}>{t}</option>)}
                <option>Other</option>
              </select>
            ), undefined, true)}
            {field("event_date", "Event date", <input {...attrs("event_date")} className="field" type="date" min={today} />, undefined, true)}
            {field("event_location", "Event location", <input {...attrs("event_location")} className="field" placeholder="City / venue" />, undefined, true)}
            {field("preferred_date", "Preferred shoot date", <input {...attrs("preferred_date")} className="field" type="date" min={today} />, "If different from the event date")}
            {field("budget", "Budget range", (
              <select {...attrs("budget")} className="field appearance-none bg-transparent">
                <option value="">Prefer not to say</option>
                {BUDGETS.map((b) => <option key={b}>{b}</option>)}
              </select>
            ))}
          </div>
          {field("message", "Additional requirements", <textarea {...attrs("message")} rows={5} className="field resize-y" placeholder="Number of events, hours, album/video needs, anything else…" />)}
          {/* honeypot */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} className="hidden" aria-hidden />

          {state === "failed" && (
            <div className="rounded-[4px] border border-accent/40 bg-accent/5 p-4 text-sm" role="alert" data-testid="enquiry-error">
              <p>{msg}</p>
              <a href={waLink(waSummary(f))} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 font-medium text-[#1F8F4E] underline"><WhatsAppIcon /> Send these details on WhatsApp</a>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button className="btn-primary !min-h-[54px] !px-9" disabled={state === "sending"} data-testid="enquiry-submit">
              {state === "sending" ? (<><Loader2 size={16} className="animate-spin" /> Sending…</>) : "Send enquiry"}
            </button>
            <p className="text-xs text-mute">By sending, you agree to our <a href="/policies/privacy/" className="underline">privacy policy</a>.</p>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
