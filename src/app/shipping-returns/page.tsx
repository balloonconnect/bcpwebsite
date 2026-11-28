import type { Metadata } from "next";
import TextPage from "@/components/TextPage";

export const metadata: Metadata = { title: "Shipping & returns" };

export default function ShippingReturns() {
  return (
    <TextPage title="Shipping & returns" eyebrow="Store information">
      <h2>Shipping</h2>
      <p>[Placeholder] Countries you ship to, packaging, carriers, delivery times and costs for originals and prints.</p>
      <h2>Returns</h2>
      <p>[Placeholder] Return window, condition requirements, who pays return shipping and how refunds are issued.</p>
      <h2>Damaged on arrival</h2>
      <p>[Placeholder] What customers should do if a work arrives damaged.</p>
    </TextPage>
  );
}
