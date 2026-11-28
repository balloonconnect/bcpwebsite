import type { Metadata } from "next";
import ClientGallery from "@/components/ClientGallery";

export const metadata: Metadata = {
  title: "Client Gallery",
  description: "Private photo galleries for Balloon Connect Photography clients.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/client-gallery/" },
};

export default function ClientGalleryPage() {
  return <ClientGallery />;
}
