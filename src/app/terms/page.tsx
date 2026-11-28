import type { Metadata } from "next";
import TextPage from "@/components/TextPage";
import { site } from "@/data/catalog";

export const metadata: Metadata = {
  title: "Terms",
  description: "Booking terms for Balloon Connect Photography: estimates, confirmation, payment schedule and offers.",
};

export default function Terms() {
  return (
    <TextPage title="Booking terms" eyebrow="Policies">
      <p>These terms describe how booking a shoot with {site.artist} works.</p>
      <h2>Estimates and quotations</h2>
      <p>
        Packages and the totals shown by the package builder and the chat are estimates, not a confirmed booking. {site.artist} confirms availability for your date, the final
        price and what is included on WhatsApp before a booking is accepted.
      </p>
      <h2>Payment schedule</h2>
      <p>The estimate shows the payment split — a booking advance (15%), the event-day payment (55%) and the final payment (30%) — so you can plan ahead. The exact amounts and dates are confirmed in your quotation.</p>
      <h2>Offers</h2>
      <p>Website offers, such as the 10% offer, are confirmed by {site.artist} on WhatsApp and may apply only to new bookings. {site.artist} will tell you if any conditions apply.</p>
      <h2>Cancellation, rescheduling and image use</h2>
      <p>Cancellation and rescheduling terms, and how photographs and films may be used and shared, are agreed with {site.artist} when you confirm your booking.</p>
      <h2>Contact</h2>
      <p>Questions about these terms: WhatsApp {site.phone} or <a href={`mailto:${site.email}`}>{site.email}</a>.</p>
    </TextPage>
  );
}
