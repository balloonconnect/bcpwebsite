import type { Metadata } from "next";
import TextPage from "@/components/TextPage";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <TextPage title="Privacy policy" eyebrow="Policies">
      <p>[Placeholder] What personal data is collected (orders, newsletter, contact form), why, how long it&apos;s kept, which processors are used, and how people can access or delete their data.</p>
      <h2>Cookies</h2>
      <p>This demo stores only your cart and cookie choice in your browser. Use “Cookie settings” in the footer to change it.</p>
    </TextPage>
  );
}
