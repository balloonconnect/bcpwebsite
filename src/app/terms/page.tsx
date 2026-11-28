import type { Metadata } from "next";
import TextPage from "@/components/TextPage";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <TextPage title="Terms of service" eyebrow="Policies">
      <p>[Placeholder] Terms of sale: prices and taxes, payment, delivery, cancellation rights, copyright in the artworks and reproductions, and governing law.</p>
    </TextPage>
  );
}
