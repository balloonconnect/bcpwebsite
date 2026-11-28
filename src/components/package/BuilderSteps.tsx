"use client";

import { Copy, Plus, Trash2 } from "lucide-react";
import { catalogue, type Group } from "@/data/pricing";
import { eventName, formatDate, formatTime, setEventServiceQty, setExtraQty, toggleEventService, toggleExtra } from "@/lib/package/engine";
import { newEvent, type EventEntry } from "@/lib/package/types";
import type { Errors } from "@/lib/package/validate";
import { usePackage } from "@/lib/package/store";
import { Field, Stepper, inputCls } from "./ui";
import { ServiceRow } from "./ServiceRow";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/* STEP 1 — events */
export function StepEvents() {
  const { state, update } = usePackage();
  const toggle = (type: string) =>
    update((s) => {
      const has = s.events.some((e) => e.type === type);
      if (has) {
        const gone = s.events.filter((e) => e.type === type).map((e) => e.id);
        const eventServices = { ...s.eventServices };
        gone.forEach((id) => delete eventServices[id]);
        return { ...s, events: s.events.filter((e) => e.type !== type), eventServices };
      }
      return { ...s, events: [...s.events, newEvent(type)] };
    });
  return (
    <div>
      <p className="text-[15px] text-mute">Choose every event you&apos;d like us to cover — for example engagement, wedding and reception together.</p>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" role="group" aria-label="Events">
        {catalogue.events.map((t) => {
          const n = state.events.filter((e) => e.type === t.id).length;
          return (
            <label key={t.id} className={`relative flex min-h-[64px] cursor-pointer items-center justify-between gap-2 rounded-[8px] border p-4 transition-colors duration-300 ${n ? "border-flame bg-white shadow-[0_8px_24px_-18px_rgba(245,90,58,0.6)]" : "border-line bg-white/60 hover:border-ink/30"}`} data-testid={`event-${t.id}`}>
              <input type="checkbox" checked={n > 0} onChange={() => toggle(t.id)} className="peer sr-only" />
              <span className="font-display text-[1.1rem] leading-tight">{t.label}</span>
              <span className={`grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-[11px] ${n ? "bg-flame text-white" : "border border-ink/20 text-transparent"}`}>{n > 1 ? n : "✓"}</span>
              <span className="pointer-events-none absolute inset-0 rounded-[8px] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink" />
            </label>
          );
        })}
      </div>
    </div>
  );
}

/* STEP 2 — event details */
export function StepDetails({ errors }: { errors: Record<string, Errors> }) {
  const { state, update } = usePackage();
  const patch = (id: string, p: Partial<EventEntry>) => update((s) => ({ ...s, events: s.events.map((e) => (e.id === id ? { ...e, ...p } : e)) }));
  const addAnother = (ev: EventEntry) =>
    update((s) => {
      const i = s.events.findIndex((e) => e.id === ev.id);
      const copy = newEvent(ev.type, { venue: ev.venue, location: ev.location, setting: ev.setting, locations: ev.locations });
      const events = [...s.events];
      events.splice(i + 1, 0, copy);
      return { ...s, events };
    });
  const remove = (id: string) =>
    update((s) => {
      const eventServices = { ...s.eventServices };
      delete eventServices[id];
      return { ...s, events: s.events.filter((e) => e.id !== id), eventServices };
    });

  return (
    <div className="space-y-6">
      <p className="text-[15px] text-mute">Each event has its own date and timing. Need the same event on another day? Add another date.</p>
      {state.events.map((ev, i) => {
        const e = errors[ev.id] ?? {};
        const p = `ev${i}`;
        return (
          <fieldset key={ev.id} className="rounded-[10px] border border-line bg-white p-5 sm:p-6" data-testid="event-card">
            <legend className="px-2 font-display text-xl">{eventName(state.events, ev)}</legend>
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="Event date" error={e.date} htmlFor={`${p}-date`}>
                <input id={`${p}-date`} type="date" min={today()} value={ev.date} onChange={(x) => patch(ev.id, { date: x.target.value })} className={inputCls} aria-invalid={!!e.date} data-testid="ev-date" />
              </Field>
              <Field label="Start time" error={e.start} htmlFor={`${p}-start`}>
                <input id={`${p}-start`} type="time" value={ev.start} onChange={(x) => patch(ev.id, { start: x.target.value })} className={inputCls} aria-invalid={!!e.start} data-testid="ev-start" />
              </Field>
              <Field label="End time" error={e.end} htmlFor={`${p}-end`}>
                <input id={`${p}-end`} type="time" value={ev.end} onChange={(x) => patch(ev.id, { end: x.target.value })} className={inputCls} aria-invalid={!!e.end} data-testid="ev-end" />
              </Field>
              <Field label="Venue name" error={e.venue} htmlFor={`${p}-venue`}>
                <input id={`${p}-venue`} value={ev.venue} onChange={(x) => patch(ev.id, { venue: x.target.value })} className={inputCls} autoComplete="off" aria-invalid={!!e.venue} data-testid="ev-venue" />
              </Field>
              <Field label="Location (city / area)" error={e.location} htmlFor={`${p}-loc`}>
                <input id={`${p}-loc`} value={ev.location} onChange={(x) => patch(ev.id, { location: x.target.value })} className={inputCls} autoComplete="off" aria-invalid={!!e.location} data-testid="ev-location" />
              </Field>
              <Field label="Indoor / Outdoor" error={e.setting}>
                <div className="flex gap-2" role="radiogroup" aria-label="Indoor or outdoor">
                  {(["Indoor", "Outdoor"] as const).map((o) => (
                    <label key={o} className={`flex h-12 flex-1 cursor-pointer items-center justify-center rounded-[4px] border text-[14px] transition-colors ${ev.setting === o ? "border-flame bg-flame/10" : "border-line bg-paper hover:border-ink/30"}`}>
                      <input type="radio" name={`${p}-setting`} className="peer sr-only" checked={ev.setting === o} onChange={() => patch(ev.id, { setting: o })} data-testid={`ev-${o.toLowerCase()}`} />
                      <span className="peer-focus-visible:underline">{o}</span>
                    </label>
                  ))}
                </div>
              </Field>
              <Field label="Number of guests" optional error={e.guests} htmlFor={`${p}-guests`}>
                <input id={`${p}-guests`} inputMode="numeric" value={ev.guests} onChange={(x) => patch(ev.id, { guests: x.target.value.replace(/[^\d]/g, "") })} className={inputCls} />
              </Field>
              <Field label="Number of locations">
                <Stepper value={ev.locations} onChange={(n) => patch(ev.id, { locations: n })} max={10} label="locations" />
              </Field>
              <div className="sm:col-span-3">
                <Field label="Special requirements" optional htmlFor={`${p}-notes`}>
                  <textarea id={`${p}-notes`} value={ev.notes} onChange={(x) => patch(ev.id, { notes: x.target.value })} rows={2} className="field-box !h-auto w-full py-3" />
                </Field>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" onClick={() => addAnother(ev)} className="inline-flex items-center gap-2 text-[13px] uppercase tracking-label link-underline" data-testid="add-date">
                <Copy className="h-4 w-4" /> Add another date for {eventName(state.events, ev).replace(/ \d+$/, "")}
              </button>
              {state.events.length > 1 && (
                <button type="button" onClick={() => remove(ev.id)} className="inline-flex items-center gap-2 text-[13px] uppercase tracking-label text-mute hover:text-flame-strong" aria-label={`Remove ${eventName(state.events, ev)}`}>
                  <Trash2 className="h-4 w-4" /> Remove
                </button>
              )}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

/* STEP 3 — photography + videography, per event */
export function StepServices() {
  const { state, update } = usePackage();
  const groups: { id: Group; title: string }[] = [
    { id: "photography", title: "Photography" },
    { id: "videography", title: "Videography" },
  ];
  return (
    <div className="space-y-8">
      <p className="text-[15px] text-mute">Pick services for each event. Half day and full day can&apos;t be combined for the same service — choosing one replaces the other.</p>
      {state.events.map((ev, i) => {
        const sel = state.eventServices[ev.id] ?? {};
        return (
          <section key={ev.id} className="rounded-[10px] border border-line bg-white p-5 sm:p-6" aria-labelledby={`svc-h-${i}`} data-testid="service-event">
            <h3 id={`svc-h-${i}`} className="font-display text-2xl">{eventName(state.events, ev)}</h3>
            <p className="mt-1 text-[13px] text-mute">{[formatDate(ev.date), ev.start && ev.end ? `${formatTime(ev.start)} – ${formatTime(ev.end)}` : ""].filter(Boolean).join(" · ")}</p>
            <div className="mt-5 grid gap-6 lg:grid-cols-2">
              {groups.map((g) => (
                <div key={g.id}>
                  <p className="label mb-3">{g.title}</p>
                  <div className="space-y-2">
                    {catalogue.services
                      .filter((s) => s.group === g.id && s.enabled)
                      .map((s) => (
                        <ServiceRow
                          key={s.id}
                          service={s}
                          qty={sel[s.id] ?? 0}
                          testId={`ev${i}-${s.id}`}
                          onToggle={() => update((st) => toggleEventService(st, ev.id, s.id))}
                          onQty={(n) => update((st) => setEventServiceQty(st, ev.id, s.id, n))}
                        />
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function ExtrasList({ ids, title, note }: { ids: string[]; title: string; note?: string }) {
  const { state, update } = usePackage();
  return (
    <div>
      <p className="label mb-3">{title}</p>
      {note && <p className="mb-3 text-[13px] text-mute">{note}</p>}
      <div className="space-y-2">
        {ids.map((id) => {
          const s = catalogue.services.find((x) => x.id === id);
          if (!s || !s.enabled) return null;
          return <ServiceRow key={id} service={s} qty={state.extras[id] ?? 0} testId={`x-${id}`} hideQty={s.group === "digital"} onToggle={() => update((st) => toggleExtra(st, id))} onQty={(n) => update((st) => setExtraQty(st, id, n))} />;
        })}
      </div>
    </div>
  );
}
const ids = (pred: (s: (typeof catalogue.services)[number]) => boolean) => catalogue.services.filter((s) => s.enabled && pred(s)).map((s) => s.id);

/* STEP 4 — albums */
export function StepAlbums() {
  return (
    <div className="space-y-8">
      <p className="text-[15px] text-mute">Choose your album size and sheet count. Extra sheets are priced per sheet — set the quantity you need.</p>
      <div className="grid gap-8 lg:grid-cols-2">
        <ExtrasList title="12×18 Album" ids={ids((s) => s.size === "12x18")} />
        <ExtrasList title="12×8 Album" ids={ids((s) => s.size === "12x8")} />
      </div>
      <ExtrasList title="Additional options" ids={ids((s) => s.group === "album" && !s.size)} />
    </div>
  );
}

/* STEP 5 — frames & add-ons */
export function StepFrames() {
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <ExtrasList title="Frames" ids={ids((s) => s.group === "frame")} note="Use the quantity stepper to order more than one." />
      <ExtrasList title="Add-ons" ids={ids((s) => s.group === "addon")} />
    </div>
  );
}

/* STEP 6 — video & digital */
export function StepDigital() {
  return (
    <div>
      <p className="mb-5 text-[15px] text-mute">These deliverables don&apos;t have a configured rate yet. Select what you&apos;re interested in and BCP will send you a quote — they&apos;re not included in the estimated total.</p>
      <ExtrasList title="Video & digital deliverables" ids={ids((s) => s.group === "digital")} />
    </div>
  );
}

/* STEP 7 — customer */
export function StepCustomer({ errors }: { errors: Errors }) {
  const { state, update } = usePackage();
  const c = state.customer;
  const set = (p: Partial<typeof c>) => update((s) => ({ ...s, customer: { ...s.customer, ...p } }));
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Full name" error={errors.name} htmlFor="c-name">
        <input id="c-name" value={c.name} onChange={(e) => set({ name: e.target.value })} autoComplete="name" className={inputCls} aria-invalid={!!errors.name} data-testid="c-name" />
      </Field>
      <Field label="WhatsApp number" error={errors.whatsapp} htmlFor="c-wa">
        <input id="c-wa" type="tel" inputMode="tel" value={c.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} autoComplete="tel" placeholder="98765 43210" className={inputCls} aria-invalid={!!errors.whatsapp} data-testid="c-whatsapp" />
      </Field>
      <Field label="Email" optional error={errors.email} htmlFor="c-email">
        <input id="c-email" type="email" value={c.email} onChange={(e) => set({ email: e.target.value })} autoComplete="email" className={inputCls} aria-invalid={!!errors.email} data-testid="c-email" />
      </Field>
      <Field label="City" error={errors.city} htmlFor="c-city">
        <input id="c-city" value={c.city} onChange={(e) => set({ city: e.target.value })} autoComplete="address-level2" className={inputCls} aria-invalid={!!errors.city} data-testid="c-city" />
      </Field>
      <Field label="Preferred contact method">
        <div className="flex gap-2" role="radiogroup" aria-label="Preferred contact method">
          {(["WhatsApp", "Phone call", "Email"] as const).map((o) => (
            <label key={o} className={`flex h-12 flex-1 cursor-pointer items-center justify-center rounded-[4px] border px-2 text-center text-[13px] transition-colors ${c.contact === o ? "border-flame bg-flame/10" : "border-line bg-paper hover:border-ink/30"}`}>
              <input type="radio" name="contact" className="peer sr-only" checked={c.contact === o} onChange={() => set({ contact: o })} />
              <span className="peer-focus-visible:underline">{o}</span>
            </label>
          ))}
        </div>
      </Field>
      <div className="sm:col-span-2">
        <Field label="Additional notes" optional htmlFor="c-notes">
          <textarea id="c-notes" value={c.notes} onChange={(e) => set({ notes: e.target.value })} rows={3} className="field-box !h-auto w-full py-3" data-testid="c-notes" />
        </Field>
      </div>
    </div>
  );
}

export { Plus };
