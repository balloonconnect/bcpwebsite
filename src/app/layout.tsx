import type { Metadata, Viewport } from "next";
import "@fontsource/playfair-display/400.css";
import "@fontsource/playfair-display/400-italic.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CookieBanner from "@/components/CookieBanner";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";
import { MotionConfig } from "@/components/MotionConfig";
import { SITE_URL } from "@/lib/config";
import seed from "@/data/seed.json";
import { EMAIL, PHONE } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Balloon Connect Photography — Wedding, Maternity & Baby Photographer in Coimbatore & Bangalore",
    template: "%s · Balloon Connect Photography",
  },
  description: seed.settings.description,
  applicationName: "Balloon Connect Photography",
  openGraph: {
    type: "website",
    siteName: "Balloon Connect Photography",
    locale: "en_IN",
    images: [{ url: "/brand/bcp-logo-512.png", width: 512, height: 512, alt: "Balloon Connect Photography logo" }],
  },
  twitter: { card: "summary" },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = { themeColor: "#FBF8F4", width: "device-width", initialScale: 1 };

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": `${SITE_URL}/#business`,
  name: "Balloon Connect Photography",
  alternateName: "BCP",
  slogan: seed.settings.tagline,
  description: seed.settings.description,
  url: SITE_URL,
  logo: `${SITE_URL}/brand/bcp-logo-512.png`,
  image: `${SITE_URL}/brand/bcp-logo-512.png`,
  telephone: PHONE.replace(/\s/g, ""),
  email: EMAIL,
  areaServed: seed.locations.map((l) => ({ "@type": "City", name: l.city })),
  sameAs: seed.settings.instagram.map((i) => i.url),
  knowsAbout: seed.services.map((s) => s.title),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body
        style={
          {
            "--font-display": "'Playfair Display', Georgia, 'Times New Roman', serif",
            "--font-sans": "'Inter', system-ui, -apple-system, sans-serif",
          } as React.CSSProperties
        }
      >
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
        <MotionConfig>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
            Skip to content
          </a>
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <FloatingWhatsApp />
          <CookieBanner />
        </MotionConfig>
      </body>
    </html>
  );
}
