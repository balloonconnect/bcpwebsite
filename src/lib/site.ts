import seed from "@/data/seed.json";

export const WHATSAPP = seed.settings.whatsapp;
export const PHONE = seed.settings.phone;
export const EMAIL = seed.settings.email;

/** wa.me link with an optional prefilled message. */
export const waLink = (text?: string, number: string = WHATSAPP) =>
  `https://wa.me/${number.replace(/[^0-9]/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export const telLink = (phone: string = PHONE) => `tel:${phone.replace(/\s/g, "")}`;

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/portfolio/", label: "Portfolio" },
  { href: "/services/", label: "Services" },
  { href: "/packages/", label: "Packages" },
  { href: "/about/", label: "About" },
  { href: "/journal/", label: "Journal" },
  { href: "/contact/", label: "Contact" },
];

export const POLICIES = [
  { href: "/policies/booking/", label: "Booking Policy" },
  { href: "/policies/cancellation/", label: "Cancellation & Rescheduling" },
  { href: "/policies/photography-terms/", label: "Photography Terms" },
  { href: "/policies/privacy/", label: "Privacy Policy" },
];

export const ENQUIRY_STATUSES = [
  ["new", "New Enquiry"],
  ["contacted", "Contacted"],
  ["quotation_sent", "Quotation Sent"],
  ["follow_up", "Follow-up"],
  ["booking_confirmed", "Booking Confirmed"],
  ["shoot_completed", "Shoot Completed"],
  ["delivered", "Delivered"],
  ["closed", "Closed"],
] as const;

export const BOOKING_STATUSES = [
  ["pending_approval", "Pending approval"],
  ["confirmed", "Confirmed"],
  ["shoot_completed", "Shoot completed"],
  ["editing", "Editing"],
  ["delivered", "Delivered"],
  ["cancelled", "Cancelled"],
] as const;

export const GALLERY_STATUSES = [
  ["preparing", "Preparing"],
  ["ready_for_selection", "Ready for selection"],
  ["selection_submitted", "Selection submitted"],
  ["editing", "Editing"],
  ["delivered", "Delivered"],
] as const;

export const BUDGETS = ["Under ₹15,000", "₹15,000 – ₹30,000", "₹30,000 – ₹60,000", "₹60,000 – ₹1,00,000", "Above ₹1,00,000", "Not sure yet"];

export const inr = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export const fmtDate = (d: string | null | undefined) =>
  d ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(d)) : "—";
