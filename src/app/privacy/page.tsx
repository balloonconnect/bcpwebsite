import type { Metadata } from "next";
import TextPage from "@/components/TextPage";
import { site } from "@/data/catalog";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Balloon Connect Photography handles your enquiry details, WhatsApp number and browser storage.",
};

export default function Privacy() {
  return (
    <TextPage title="Privacy policy" eyebrow="Policies">
      <p>This page explains what happens to your details when you use the Balloon Connect Photography website. It is written to match how the site works today.</p>
      <h2>What you share with us</h2>
      <p>
        When you use the contact form, the 10% offer, the package builder or the chat, the details you enter (name, email, WhatsApp number, event details and message)
        are put into a WhatsApp message to {site.artist} ({site.phone}) that you send yourself. Nothing is saved on this website&apos;s servers. WhatsApp
        (Meta) handles the message under its own terms and privacy policy.
      </p>
      <h2>How we use it</h2>
      <p>We use your details only to reply to your enquiry, prepare a quotation, confirm availability and manage your booking. We do not sell your details.</p>
      <h2>Stored in your browser</h2>
      <p>
        The site saves a few items in your own browser: your unfinished package, your cookie choice and whether the offer pop-up has been shown. They never leave your device and
        can be cleared by deleting this site&apos;s data in your browser.
      </p>
      <h2>Cookies and analytics</h2>
      <p>
        No analytics or advertising tools are active at the moment. If they are added later, they will load only after you choose “Accept” in the cookie banner. Use
        “Cookie settings” in the footer to change your choice.
      </p>
      <h2>Third-party content</h2>
      <p>Some films and reels are shown from Instagram. Playing them may set cookies from Instagram, under Instagram&apos;s own policies.</p>
      <h2>Your choices</h2>
      <p>To see, correct or delete details you have sent us, message us on WhatsApp or write to <a href={`mailto:${site.email}`}>{site.email}</a>.</p>
    </TextPage>
  );
}
