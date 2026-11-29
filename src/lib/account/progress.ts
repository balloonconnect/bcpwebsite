import type { Order } from "./api";

export type StepState = "done" | "current" | "upcoming";
export type Step = { key: string; title: string; note: string; state: StepState };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Parses the dates the portal returns: "dd MMM yyyy", "dd/mm/yyyy" and "yyyy-mm-dd". Returns null for anything else (free text in the sheet). */
export function parseEventDate(s: string): Date | null {
  const t = (s || "").trim();
  let m = /^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})$/.exec(t);
  if (m) {
    const mi = MONTHS.indexOf(m[2].toLowerCase());
    return mi < 0 ? null : new Date(Number(m[3]), mi, Number(m[1]));
  }
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t);
  if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return null;
}

/** Order progress derived only from what the studio's sheet actually records — booking, payments, event date and photo link.
 *  Editing / album stages are not in the sheet, so they are not invented here. */
export function deriveProgress(o: Order, today = new Date()): Step[] {
  const day = parseEventDate(o.eventDate);
  const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const eventDone = day ? day <= t0 : false;
  const advanceDone = o.paid > 0;
  const fullyPaid = o.status === "APPROVED" || (o.total > 0 && o.paid >= o.total);
  const photosReady = o.status === "APPROVED" && !!o.driveUrl;
  const stageDone = o.stage === "Delivered" || photosReady;

  const raw: { key: string; title: string; note: string; done: boolean }[] = [
    { key: "booked", title: "Booking confirmed", note: o.eventType ? `${o.eventType} booked with Balloon Connect Photography.` : "Your booking is with Balloon Connect Photography.", done: true },
    {
      key: "advance",
      title: "Advance received",
      note: advanceDone ? `Verified so far: ₹${o.paid.toLocaleString("en-IN")}.` : "Your booking advance is not recorded yet.",
      done: advanceDone,
    },
    {
      key: "event",
      title: "Event day",
      note: day ? (eventDone ? `Your event was on ${o.eventDate}.` : `Scheduled for ${o.eventDate}.`) : o.eventDate ? `Scheduled: ${o.eventDate}.` : "Date will be confirmed by the studio.",
      done: eventDone,
    },
    {
      key: "production",
      title: "Editing & album",
      note: stageDone ? "Your photos and album work are complete." : o.stage ? `Current stage: ${o.stage}.` : "The studio's progress updates will appear here.",
      done: stageDone,
    },
    {
      key: "payment",
      title: "Full payment verified",
      note: fullyPaid
        ? "Thank you — your payment is fully verified."
        : o.status === "PENDING"
          ? "We are checking the payment you submitted."
          : o.balance > 0
            ? `Balance to pay: ${"₹" + o.balance.toLocaleString("en-IN")}.`
            : "Waiting for verification.",
      done: fullyPaid,
    },
    { key: "photos", title: "Photos ready", note: photosReady ? "Your photo folder is open below." : "Your photos unlock once full payment is verified and the studio shares the folder.", done: photosReady },
  ];

  let currentSet = false;
  return raw.map((s) => {
    if (s.done) return { key: s.key, title: s.title, note: s.note, state: "done" as const };
    if (!currentSet) {
      currentSet = true;
      return { key: s.key, title: s.title, note: s.note, state: "current" as const };
    }
    return { key: s.key, title: s.title, note: s.note, state: "upcoming" as const };
  });
}
