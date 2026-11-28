import { NextResponse } from "next/server";
import { supabasePublic } from "@/lib/supabase/public";
import { EMAIL } from "@/lib/site";

export const dynamic = "force-dynamic";

type Body = Record<string, unknown>;
const s = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

function validate(b: Body) {
  const errors: Record<string, string> = {};
  const phone = s(b.phone, 20).replace(/[^0-9+]/g, "");
  if (s(b.name).length < 2) errors.name = "Please enter your full name.";
  if (!/^(\+?91)?[6-9]\d{9}$/.test(phone)) errors.phone = "Please enter a valid 10-digit Indian mobile number.";
  const email = s(b.email, 200);
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.email = "Please enter a valid email address.";
  if (!s(b.shoot_type, 80)) errors.shoot_type = "Please choose the type of photography.";
  const ev = date(b.event_date);
  if (!ev) errors.event_date = "Please choose your event date.";
  else if (ev < new Date(Date.now() - 864e5).toISOString().slice(0, 10)) errors.event_date = "The event date can't be in the past.";
  if (!s(b.event_location, 200)) errors.event_location = "Please tell us where the event is.";
  if (s(b.message, 4000).length > 3000) errors.message = "Please keep additional requirements under 3000 characters.";
  return { errors, phone, email };
}

const MESSAGES: Record<string, string> = {
  invalid_name: "Please enter your full name.",
  invalid_phone: "Please enter a valid 10-digit Indian mobile number.",
  invalid_email: "Please enter a valid email address.",
  invalid_type: "Please choose the type of photography.",
  invalid_event_date: "The event date can't be in the past.",
  too_long: "Some fields are too long.",
  rate_limited: "We've already received several enquiries from this number in the last hour. We'll be in touch — or message us on WhatsApp.",
};

async function notifyAdmin(ref: string, b: Body, phone: string) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.ENQUIRY_NOTIFY_EMAIL || EMAIL;
  const from = process.env.RESEND_FROM || "BCP Website <onboarding@resend.dev>";
  if (!key) return false;
  const rows = [
    ["Enquiry ID", ref], ["Name", s(b.name)], ["Mobile", phone], ["Email", s(b.email)], ["Photography", s(b.shoot_type)],
    ["Event date", s(b.event_date)], ["Location", s(b.event_location)], ["Preferred shoot date", s(b.preferred_date)],
    ["Budget", s(b.budget)], ["Requirements", s(b.message, 3000)],
  ];
  const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const html = `<h2>New enquiry ${esc(ref)}</h2><table cellpadding="6">${rows.map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v || "—")}</td></tr>`).join("")}</table>`;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject: `New enquiry ${ref} — ${s(b.shoot_type)} (${s(b.name)})`, html }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  let b: Body;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (s(b.website)) return NextResponse.json({ error: "Invalid request." }, { status: 400 }); // honeypot

  const { errors, phone } = validate(b);
  if (Object.keys(errors).length) return NextResponse.json({ error: "Please check the highlighted fields.", fields: errors }, { status: 422 });

  const db = supabasePublic();
  if (!db) {
    return NextResponse.json({ error: "Online enquiries aren't connected yet. Please send your enquiry on WhatsApp — it reaches BCP directly.", unavailable: true }, { status: 503 });
  }

  const { data: ref, error } = await db.rpc("submit_enquiry", {
    p_name: s(b.name, 120), p_phone: phone, p_email: s(b.email, 200), p_shoot_type: s(b.shoot_type, 80),
    p_event_date: date(b.event_date), p_event_location: s(b.event_location, 200), p_preferred_date: date(b.preferred_date),
    p_budget: s(b.budget, 80), p_message: s(b.message, 3000),
  });
  if (error || !ref) {
    const code = Object.keys(MESSAGES).find((k) => error?.message?.includes(k));
    console.error("[enquiry]", error);
    return NextResponse.json({ error: code ? MESSAGES[code] : "We couldn't save your enquiry. Please try again or message us on WhatsApp." }, { status: code === "rate_limited" ? 429 : code ? 422 : 500 });
  }

  const notified = await notifyAdmin(ref as string, b, phone);
  return NextResponse.json({ ref, notified });
}
