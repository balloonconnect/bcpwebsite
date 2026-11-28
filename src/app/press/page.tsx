import type { Metadata } from "next";
import TextPage from "@/components/TextPage";

export const metadata: Metadata = { title: "Press" };

export default function Press() {
  return (
    <TextPage title="Press" eyebrow="Selected features">
      <p>No press is listed yet. Add real features here, each with publication, date and link. Don&apos;t list coverage that hasn&apos;t happened.</p>
      <h2>Press enquiries</h2>
      <p>For interviews, images or exhibition information, use the contact page.</p>
    </TextPage>
  );
}
