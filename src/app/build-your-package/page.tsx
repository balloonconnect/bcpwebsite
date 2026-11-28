import type { Metadata } from "next";
import PackageExperience from "@/components/package/PackageExperience";

export const metadata: Metadata = {
  title: "Build Your Package",
  description:
    "Build a custom photography package with Balloon Connect Photography — choose events, photography, videography, albums and add-ons, see a live estimate and send it to BCP on WhatsApp.",
};

export default function BuildYourPackagePage() {
  return <PackageExperience />;
}
