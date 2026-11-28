"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { BookOpen, CalendarCheck, CreditCard, ExternalLink, Images, Inbox, LayoutDashboard, Loader2, LogOut, Menu, MessageSquareQuote, Package, Settings, Sparkles, Users, Camera, X } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { backendReady } from "@/lib/config";
import { BOOKING_STATUSES, fmtDate, inr } from "@/lib/site";
import Crud from "./Crud";
import { Enquiries, Galleries, Overview, ProjectImages, SettingsEditor } from "./modules";

type Role = "owner" | "admin" | "editor" | "viewer";
const rank: Record<Role, number> = { viewer: 1, editor: 2, admin: 3, owner: 4 };
type Row = Record<string, unknown>;

const MODULES = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "enquiries", label: "Enquiries", icon: Inbox },
  { id: "customers", label: "Customers", icon: Users },
  { id: "bookings", label: "Bookings", icon: CalendarCheck },
  { id: "portfolio", label: "Portfolio", icon: Camera },
  { id: "services", label: "Services", icon: Sparkles },
  { id: "packages", label: "Packages", icon: Package },
  { id: "galleries", label: "Client Galleries", icon: Images },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "testimonials", label: "Testimonials", icon: MessageSquareQuote },
  { id: "journal", label: "Journal", icon: BookOpen },
  { id: "settings", label: "Website Settings", icon: Settings },
] as const;
type ModuleId = (typeof MODULES)[number]["id"];

// ── Sign in / sign up / reset ───────────────────────────────────
function Auth() {
  const db = supabaseBrowser()!;
  const [mode, setMode] = useState<"in" | "up" | "reset" | "newpw">("in");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((ev) => { if (ev === "PASSWORD_RECOVERY") setMode("newpw"); });
    return () => data.subscription.unsubscribe();
  }, [db]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (mode !== "newpw" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setMsg({ t: "Enter a valid email.", bad: true });
    if ((mode === "in" || mode === "up" || mode === "newpw") && pw.length < (mode === "in" ? 1 : 10)) return setMsg({ t: mode === "in" ? "Enter your password." : "Use at least 10 characters.", bad: true });
    setBusy(true);
    const redirect = `${location.origin}/admin/`;
    const r =
      mode === "in" ? await db.auth.signInWithPassword({ email, password: pw })
      : mode === "up" ? await db.auth.signUp({ email, password: pw, options: { emailRedirectTo: redirect } })
      : mode === "reset" ? await db.auth.resetPasswordForEmail(email, { redirectTo: redirect })
      : await db.auth.updateUser({ password: pw });
    setBusy(false);
    if (r.error) return setMsg({ t: r.error.message === "Invalid login credentials" ? "Email or password is incorrect." : r.error.message, bad: true });
    if (mode === "up") setMsg({ t: "Check your inbox to confirm your email, then sign in. Access is granted only to emails on the BCP staff list." });
    if (mode === "reset") setMsg({ t: "If that email has an account, a reset link is on its way." });
    if (mode === "newpw") { setMsg({ t: "Password updated." }); setMode("in"); }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-bone px-4">
      <form onSubmit={submit} noValidate className="w-full max-w-sm rounded-lg border border-line bg-white p-8 shadow-sm" data-testid="admin-login">
        <Image src="/brand/bcp-logo-96.png" alt="Balloon Connect Photography" width={56} height={56} />
        <h1 className="mt-4 font-display text-3xl">BCP Admin</h1>
        <p className="mt-1 text-sm text-mute">{mode === "in" ? "Sign in to manage the website." : mode === "up" ? "First time? Create your staff login." : mode === "reset" ? "Reset your password." : "Choose a new password."}</p>
        <div className="mt-6 space-y-4">
          {mode !== "newpw" && <label className="block text-[11px] uppercase tracking-label text-mute">Email<input className="adm-input mt-1.5" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value.trim())} /></label>}
          {mode !== "reset" && <label className="block text-[11px] uppercase tracking-label text-mute">{mode === "newpw" || mode === "up" ? "New password" : "Password"}<input className="adm-input mt-1.5" type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} value={pw} onChange={(e) => setPw(e.target.value)} /></label>}
        </div>
        {msg && <p className={`mt-4 text-sm ${msg.bad ? "text-[#9B2C2C]" : "text-[#1F6B3E]"}`} role="alert">{msg.t}</p>}
        <button className="adm-btn adm-btn-dark mt-6 w-full justify-center !py-3" disabled={busy}>{busy && <Loader2 size={14} className="animate-spin" />}{mode === "in" ? "Sign in" : mode === "up" ? "Create login" : mode === "reset" ? "Send reset link" : "Update password"}</button>
        <div className="mt-5 flex justify-between text-xs text-mute">
          {mode === "in" ? (<><button type="button" onClick={() => setMode("up")} className="underline">First-time setup</button><button type="button" onClick={() => setMode("reset")} className="underline">Forgot password?</button></>)
            : <button type="button" onClick={() => setMode("in")} className="underline">← Back to sign in</button>}
        </div>
      </form>
    </div>
  );
}

// ── Shell ───────────────────────────────────────────────────────
export default function AdminApp() {
  const db = supabaseBrowser();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [role, setRole] = useState<Role | null | undefined>(undefined);
  const [mod, setMod] = useState<ModuleId>("overview");
  const [nav, setNav] = useState(false);
  const [lookups, setLookups] = useState<{ customers: Row[]; bookings: Row[]; packages: Row[]; categories: Row[]; groups: Row[] }>({ customers: [], bookings: [], packages: [], categories: [], groups: [] });
  const [newCount, setNewCount] = useState(0);

  useEffect(() => {
    if (!db) return;
    db.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = db.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [db]);

  useEffect(() => {
    if (!db || !session) { if (session === null) setRole(null); return; }
    db.rpc("my_staff_role").then(({ data }) => setRole((data as Role) ?? null));
  }, [db, session]);

  useEffect(() => {
    const h = location.hash.slice(1) as ModuleId;
    if (MODULES.some((m) => m.id === h)) setMod(h);
    const on = () => { const x = location.hash.slice(1) as ModuleId; if (MODULES.some((m) => m.id === x)) setMod(x); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const go = (m: string) => { location.hash = m; setMod(m as ModuleId); setNav(false); };

  const loadLookups = useCallback(async () => {
    if (!db || !role) return;
    const [c, b, p, cat, g, n] = await Promise.all([
      db.from("customers").select("id, name, phone").order("name"),
      db.from("bookings").select("id, ref, shoot_type, event_date, customer:customers(name)").order("created_at", { ascending: false }),
      db.from("packages").select("id, name, group_slug").order("sort"),
      db.from("categories").select("slug, name").order("sort"),
      db.from("package_groups").select("slug, title").order("sort"),
      db.from("enquiries").select("*", { count: "exact", head: true }).eq("status", "new"),
    ]);
    setLookups({ customers: (c.data as Row[]) ?? [], bookings: (b.data as Row[]) ?? [], packages: (p.data as Row[]) ?? [], categories: (cat.data as Row[]) ?? [], groups: (g.data as Row[]) ?? [] });
    setNewCount(n.count ?? 0);
  }, [db, role]);
  useEffect(() => { loadLookups(); }, [loadLookups]);

  const can = (min: Role) => !!role && rank[role] >= rank[min];
  const opts = useMemo(() => ({
    customers: lookups.customers.map((c) => ({ value: String(c.id), label: `${c.name}${c.phone ? ` · ${c.phone}` : ""}` })),
    bookings: lookups.bookings.map((b) => ({ value: String(b.id), ref: String(b.ref), label: `${b.ref} · ${(b.customer as Row)?.name ?? "—"} · ${b.shoot_type ?? ""} ${b.event_date ? `(${fmtDate(b.event_date as string)})` : ""}` })),
    packages: lookups.packages.map((p) => ({ value: String(p.id), label: `${p.name} (${p.group_slug})` })),
    categories: lookups.categories.map((c) => ({ value: String(c.slug), label: String(c.name) })),
    groups: lookups.groups.map((g) => ({ value: String(g.slug), label: String(g.title) })),
  }), [lookups]);

  if (!backendReady || !db) {
    return (
      <div className="grid min-h-screen place-items-center bg-bone px-4 text-center">
        <div className="max-w-md rounded-lg border border-line bg-white p-8" data-testid="admin-unavailable">
          <h1 className="font-display text-3xl">Admin not connected</h1>
          <p className="mt-3 text-sm text-mute">The database isn&apos;t connected yet. Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in Vercel, then redeploy. See SETUP.md.</p>
          <Link href="/" className="adm-btn mt-6 inline-flex">← Back to website</Link>
        </div>
      </div>
    );
  }
  if (session === undefined || (session && role === undefined)) return <div className="grid min-h-screen place-items-center"><Loader2 className="animate-spin text-mute" /></div>;
  if (!session) return <Auth />;
  if (!role) {
    return (
      <div className="grid min-h-screen place-items-center bg-bone px-4 text-center">
        <div className="max-w-md rounded-lg border border-line bg-white p-8" data-testid="admin-no-access">
          <h1 className="font-display text-3xl">No access</h1>
          <p className="mt-3 text-sm text-mute">{session.user.email} isn&apos;t on the BCP staff list (or the email isn&apos;t confirmed yet). Ask the owner to add you in Website Settings → Staff.</p>
          <button className="adm-btn mt-6" onClick={() => db.auth.signOut()}><LogOut size={14} /> Sign out</button>
        </div>
      </div>
    );
  }

  const bookingStatusOpts = BOOKING_STATUSES.map(([value, label]) => ({ value, label }));

  return (
    <div className="min-h-screen bg-[#F7F4EF] text-ink">
      {/* sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-[120] w-64 border-r border-line bg-white transition-transform lg:translate-x-0 ${nav ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <Image src="/brand/bcp-logo-96.png" alt="" width={36} height={36} />
          <div className="leading-tight"><p className="font-display text-lg">BCP Admin</p><p className="text-[11px] uppercase tracking-label text-mute">{role}</p></div>
          <button className="adm-icon ml-auto lg:hidden" onClick={() => setNav(false)} aria-label="Close menu"><X size={16} /></button>
        </div>
        <nav className="space-y-0.5 p-3" aria-label="Admin">
          {MODULES.map((m) => (
            <button key={m.id} onClick={() => go(m.id)} aria-current={mod === m.id ? "page" : undefined} className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm ${mod === m.id ? "bg-ink text-white" : "hover:bg-bone"}`} data-testid={`nav-${m.id}`}>
              <m.icon size={16} /> {m.label}
              {m.id === "enquiries" && newCount > 0 && <span className="ml-auto rounded-full bg-flame px-2 text-[11px] text-white">{newCount}</span>}
            </button>
          ))}
        </nav>
        <div className="absolute inset-x-0 bottom-0 space-y-1 border-t border-line p-3 text-sm">
          <a href="/" target="_blank" className="flex items-center gap-2 rounded-md px-3 py-2 hover:bg-bone"><ExternalLink size={14} /> View website</a>
          <button onClick={() => db.auth.signOut()} className="flex w-full items-center gap-2 rounded-md px-3 py-2 hover:bg-bone"><LogOut size={14} /> Sign out <span className="ml-auto truncate text-xs text-mute">{session.user.email}</span></button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <div className="sticky top-0 z-[100] flex items-center gap-3 border-b border-line bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button className="adm-icon" onClick={() => setNav(true)} aria-label="Open admin menu"><Menu size={18} /></button>
          <span className="font-display text-lg">{MODULES.find((m) => m.id === mod)?.label}</span>
        </div>
        <main className="mx-auto max-w-[1200px] p-4 md:p-8">
          {mod === "overview" && <Overview go={go} />}
          {mod === "enquiries" && <Enquiries canWrite={can("admin")} onChanged={loadLookups} />}

          {mod === "customers" && (
            <Crud table="customers" title="Customers" order={[{ key: "created_at", asc: false }]} canWrite={can("admin")} onSaved={loadLookups}
              fields={[{ key: "name", label: "Name", required: true }, { key: "phone", label: "Mobile" }, { key: "email", label: "Email", type: "email" }, { key: "city", label: "City" }, { key: "notes", label: "Notes", type: "textarea" }]}
              columns={[{ key: "name", label: "Name" }, { key: "phone", label: "Mobile" }, { key: "email", label: "Email" }, { key: "city", label: "City" }]} />
          )}

          {mod === "bookings" && (
            <Crud table="bookings" title="Bookings" select="*, customer:customers(name, phone), payments(amount)" order={[{ key: "event_date", asc: true }]} canWrite={can("admin")} onSaved={loadLookups}
              defaults={{ status: "pending_approval" }} omitOnSave={["customer", "payments"]}
              fields={[
                { key: "ref", label: "Booking reference", readOnly: true, hint: "Generated automatically" },
                { key: "status", label: "Status", type: "select", required: true, options: bookingStatusOpts, hint: "Change to Confirmed only after you approve the booking" },
                { key: "customer_id", label: "Customer", type: "select", options: opts.customers },
                { key: "shoot_type", label: "Photography type" },
                { key: "event_date", label: "Event date", type: "date" },
                { key: "location", label: "Location" },
                { key: "package_id", label: "Package", type: "select", options: opts.packages },
                { key: "amount", label: "Agreed amount (₹)", type: "number" },
                { key: "notes", label: "Notes", type: "textarea" },
              ]}
              columns={[
                { key: "ref", label: "Ref", render: (r) => <span className="font-mono text-xs">{String(r.ref ?? "")}</span> },
                { key: "event_date", label: "Event", render: (r) => fmtDate(r.event_date as string) },
                { key: "customer", label: "Customer", render: (r) => String((r.customer as Row)?.name ?? "—") },
                { key: "shoot_type", label: "Type" },
                { key: "status", label: "Status", render: (r) => BOOKING_STATUSES.find(([k]) => k === r.status)?.[1] ?? String(r.status) },
                { key: "amount", label: "Paid / Total", render: (r) => { const paid = ((r.payments as Row[]) ?? []).reduce((a, p) => a + Number(p.amount), 0); return `${inr(paid)} / ${r.amount != null ? inr(Number(r.amount)) : "—"}`; } },
              ]} searchKeys={["ref", "shoot_type", "location"]} />
          )}

          {mod === "portfolio" && (
            <Crud table="projects" title="Portfolio" order={[{ key: "sort", asc: true }, { key: "created_at", asc: false }]} canWrite={can("editor")} slugFrom="title"
              defaults={{ published: false, featured: false, sample: false, sort: 0, tone: "sand" }}
              fields={[
                { key: "title", label: "Project title", required: true },
                { key: "slug", label: "URL slug", type: "slug", required: true, hint: "/portfolio/<slug>" },
                { key: "category", label: "Category", type: "select", required: true, options: opts.categories },
                { key: "location", label: "Location" },
                { key: "shoot_date", label: "Shoot date", type: "date" },
                { key: "sort", label: "Order", type: "number", hint: "Lower numbers appear first" },
                { key: "summary", label: "Short description", type: "textarea" },
                { key: "story", label: "Story (paragraphs separated by a blank line)", type: "textarea" },
                { key: "cover_url", label: "Cover image", type: "image" },
                { key: "published", label: "Published", type: "bool", hint: "Visible on the website" },
                { key: "featured", label: "Featured", type: "bool", hint: "Show on the home page" },
                { key: "sample", label: "Sample / placeholder", type: "bool", hint: "Marks it as a sample (not real client work)" },
              ]}
              columns={[
                { key: "title", label: "Title", render: (r) => <>{String(r.title)}{r.sample ? <span className="ml-2 rounded bg-bone px-1.5 text-[10px] uppercase">sample</span> : null}</> },
                { key: "category", label: "Category" }, { key: "location", label: "Location" },
                { key: "published", label: "Status", render: (r) => (r.published ? "Published" : "Draft") + (r.featured ? " · Featured" : "") },
              ]}
              extra={(row, reload) => <ProjectImages project={row} canWrite={can("editor")} onCover={reload} />} />
          )}

          {mod === "services" && (
            <Crud table="services" title="Services" pk="slug" canWrite={can("editor")} slugFrom="title" defaults={{ published: true, why: [], faqs: [], categories: [], sort: 0 }}
              fields={[
                { key: "title", label: "Title", required: true }, { key: "slug", label: "URL slug", type: "slug", required: true },
                { key: "short", label: "One-line summary", full: true }, { key: "intro", label: "Introduction", type: "textarea" },
                { key: "why", label: "Why choose BCP (one per line)", type: "list" },
                { key: "categories", label: "Portfolio categories shown (slugs, one per line)", type: "list", hint: opts.categories.map((c) => c.value).join(", ") },
                { key: "package_group", label: "Package group", type: "select", options: opts.groups },
                { key: "sort", label: "Order", type: "number" }, { key: "hero_url", label: "Hero photograph", type: "image" },
                { key: "faqs", label: "FAQs", type: "faqs" }, { key: "published", label: "Published", type: "bool" },
              ]}
              columns={[{ key: "title", label: "Title" }, { key: "slug", label: "Slug" }, { key: "published", label: "Status", render: (r) => (r.published ? "Published" : "Hidden") }]} />
          )}

          {mod === "packages" && (
            <Crud table="packages" title="Packages" order={[{ key: "group_slug", asc: true }, { key: "sort", asc: true }]} canWrite={can("editor")} defaults={{ published: false, featured: false, sort: 0 }}
              fields={[
                { key: "name", label: "Package name", required: true }, { key: "group_slug", label: "Category", type: "select", required: true, options: opts.groups },
                { key: "price", label: "Price (₹)", type: "number", hint: "Leave empty to show the price note instead" }, { key: "price_note", label: "Price note", hint: "e.g. \"Price on request\" or \"+ travel\"" },
                { key: "duration", label: "Duration" }, { key: "coverage", label: "Photography coverage" },
                { key: "edited_photos", label: "Edited photographs" }, { key: "album", label: "Album details" },
                { key: "video", label: "Video deliverables" }, { key: "frames", label: "Frames" }, { key: "calendar", label: "Calendar" },
                { key: "sort", label: "Order", type: "number" },
                { key: "extras", label: "Additional services", type: "textarea" }, { key: "terms", label: "Terms & conditions", type: "textarea" },
                { key: "featured", label: "Highlight", type: "bool", hint: "Show as \"Most chosen\"" }, { key: "published", label: "Published", type: "bool", hint: "Visible on the website" },
              ]}
              columns={[{ key: "name", label: "Package" }, { key: "group_slug", label: "Category" }, { key: "price", label: "Price", render: (r) => (r.price != null ? inr(Number(r.price)) : String(r.price_note ?? "—")) }, { key: "published", label: "Status", render: (r) => (r.published ? "Published" : "Draft") }]}
              emptyText="No packages yet. Add your real packages — the website shows a WhatsApp prompt for empty categories." />
          )}

          {mod === "galleries" && <Galleries canWrite={can("admin")} bookings={opts.bookings} />}

          {mod === "payments" && (
            <Crud table="payments" title="Payments" select="*, booking:bookings(ref, customer:customers(name))" order={[{ key: "paid_on", asc: false }]} canWrite={can("admin")} omitOnSave={["booking"]}
              defaults={{ paid_on: new Date().toISOString().slice(0, 10) }}
              fields={[{ key: "booking_id", label: "Booking", type: "select", required: true, options: opts.bookings }, { key: "amount", label: "Amount (₹)", type: "number", required: true }, { key: "paid_on", label: "Date", type: "date", required: true }, { key: "method", label: "Method", type: "select", options: ["UPI", "Cash", "Bank transfer", "Card", "Other"].map((m) => ({ value: m, label: m })) }, { key: "note", label: "Note", type: "textarea" }]}
              columns={[{ key: "paid_on", label: "Date", render: (r) => fmtDate(r.paid_on as string) }, { key: "booking", label: "Booking", render: (r) => `${(r.booking as Row)?.ref ?? ""} · ${((r.booking as Row)?.customer as Row)?.name ?? ""}` }, { key: "amount", label: "Amount", render: (r) => inr(Number(r.amount)) }, { key: "method", label: "Method" }]}
              emptyText="No payments recorded yet." />
          )}

          {mod === "testimonials" && (
            <Crud table="testimonials" title="Testimonials" canWrite={can("editor")} defaults={{ published: false, sort: 0 }}
              fields={[{ key: "name", label: "Client name", required: true }, { key: "event", label: "Event", hint: "e.g. Wedding, Coimbatore" }, { key: "quote", label: "Their words (exactly as given)", type: "textarea", required: true }, { key: "sort", label: "Order", type: "number" }, { key: "published", label: "Published", type: "bool", hint: "I have the client's permission to publish this" }]}
              columns={[{ key: "name", label: "Client" }, { key: "event", label: "Event" }, { key: "published", label: "Status", render: (r) => (r.published ? "Published" : "Hidden") }]}
              emptyText="Add genuine client feedback here. Nothing appears on the website until you publish it." />
          )}

          {mod === "journal" && (
            <Crud table="posts" title="Journal" order={[{ key: "created_at", asc: false }]} canWrite={can("editor")} slugFrom="title" defaults={{ published: false }}
              fields={[{ key: "title", label: "Title", required: true }, { key: "slug", label: "URL slug", type: "slug", required: true }, { key: "published_at", label: "Publish date", type: "datetime" }, { key: "published", label: "Published", type: "bool" }, { key: "excerpt", label: "Excerpt", type: "textarea" }, { key: "cover_url", label: "Cover image", type: "image" }, { key: "body", label: "Article (paragraphs separated by a blank line)", type: "textarea" }]}
              columns={[{ key: "title", label: "Title" }, { key: "published_at", label: "Date", render: (r) => fmtDate(r.published_at as string) }, { key: "published", label: "Status", render: (r) => (r.published ? "Published" : "Draft") }]}
              />
          )}

          {mod === "settings" && <SettingsTabs can={can} categories={opts.categories} reload={loadLookups} />}
        </main>
      </div>
      {nav && <div className="fixed inset-0 z-[110] bg-ink/30 lg:hidden" onClick={() => setNav(false)} />}
    </div>
  );
}

function SettingsTabs({ can, categories, reload }: { can: (r: Role) => boolean; categories: { value: string; label: string }[]; reload: () => void }) {
  const [tab, setTab] = useState("content");
  const tabs = [["content", "Content & policies"], ["categories", "Categories"], ["collections", "Collections"], ["locations", "Locations"], ["faqs", "FAQs"], ["staff", "Staff & roles"]];
  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-1 rounded-md border border-line bg-white p-1">
        {tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded px-3 py-1.5 text-sm ${tab === k ? "bg-ink text-white" : "hover:bg-bone"}`}>{l}</button>)}
      </div>
      {tab === "content" && <SettingsEditor canWrite={can("editor")} />}
      {tab === "categories" && (
        <Crud table="categories" title="Photography categories" pk="slug" canWrite={can("editor")} slugFrom="name" onSaved={reload}
          fields={[{ key: "name", label: "Name", required: true }, { key: "slug", label: "Slug", type: "slug", required: true }, { key: "sort", label: "Order", type: "number" }]}
          columns={[{ key: "name", label: "Name" }, { key: "slug", label: "Slug" }, { key: "sort", label: "Order" }]} />
      )}
      {tab === "collections" && (
        <Crud table="collections" title="Home page collections" pk="slug" canWrite={can("editor")} slugFrom="title"
          fields={[{ key: "title", label: "Title", required: true }, { key: "slug", label: "Slug", type: "slug", required: true }, { key: "blurb", label: "Short line", full: true }, { key: "categories", label: "Categories included (slugs, one per line)", type: "list", hint: categories.map((c) => c.value).join(", ") }, { key: "sort", label: "Order", type: "number" }, { key: "image_url", label: "Cover image", type: "image" }]}
          columns={[{ key: "title", label: "Title" }, { key: "categories", label: "Categories", render: (r) => ((r.categories as string[]) ?? []).join(", ") }]} />
      )}
      {tab === "locations" && (
        <Crud table="locations" title="Location pages" pk="slug" canWrite={can("editor")} defaults={{ published: true, highlights: [], faqs: [] }}
          fields={[{ key: "city", label: "City", required: true }, { key: "slug", label: "Slug", type: "slug", required: true }, { key: "headline", label: "SEO headline", full: true, hint: "e.g. Wedding Photographer in Coimbatore" }, { key: "intro", label: "Local introduction", type: "textarea" }, { key: "coverage", label: "Service coverage", type: "textarea" }, { key: "highlights", label: "Popular services (one per line)", type: "list" }, { key: "map_url", label: "Google Maps link", full: true }, { key: "faqs", label: "Location FAQs", type: "faqs" }, { key: "published", label: "Published", type: "bool" }]}
          columns={[{ key: "city", label: "City" }, { key: "headline", label: "Headline" }]} />
      )}
      {tab === "faqs" && (
        <Crud table="faqs" title="General FAQs" canWrite={can("editor")} defaults={{ published: true, sort: 0 }}
          fields={[{ key: "q", label: "Question", required: true, full: true }, { key: "a", label: "Answer", type: "textarea", required: true }, { key: "sort", label: "Order", type: "number" }, { key: "published", label: "Published", type: "bool" }]}
          columns={[{ key: "q", label: "Question" }, { key: "published", label: "Status", render: (r) => (r.published ? "Published" : "Hidden") }]} />
      )}
      {tab === "staff" && (
        <>
          <Crud table="staff" title="Staff & roles" pk="email" order={[{ key: "created_at", asc: true }]} canWrite={can("owner")} defaults={{ role: "editor" }}
            fields={[{ key: "email", label: "Email", type: "email", required: true, hint: "They sign up at /admin with this email and confirm it" }, { key: "name", label: "Name" }, { key: "role", label: "Role", type: "select", required: true, options: [["owner", "Owner — everything incl. staff"], ["admin", "Admin — business data, galleries, content"], ["editor", "Editor — website content only"], ["viewer", "Viewer — read only"]].map(([value, label]) => ({ value, label })) }]}
            columns={[{ key: "email", label: "Email" }, { key: "name", label: "Name" }, { key: "role", label: "Role" }]} />
          <p className="mt-3 text-xs text-mute">Emails are stored in lowercase. Only the owner can change this list.</p>
        </>
      )}
    </div>
  );
}
