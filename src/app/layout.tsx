import type { Metadata, Viewport } from "next";
import "@fontsource/playfair-display/400.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/inter/600.css";
import "@fontsource/playfair-display/400-italic.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/caveat/500.css";
import "./globals.css";
import { CartProvider } from "@/lib/cart";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import OfferPopup from "@/components/OfferPopup";
import CookieBanner from "@/components/CookieBanner";
import { MotionConfig } from "@/components/MotionConfig";
import { PackageProvider } from "@/lib/package/store";
import FloatingChat from "@/components/chat/FloatingChat";

export const metadata: Metadata = {
  title: { default: "Balloon Connect Photography", template: "%s — Balloon Connect Photography" },
  description: "Demo art portfolio and shop for a fictional painter. All content is placeholder.",
};

export const viewport: Viewport = { themeColor: "#FFFFFF", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        style={
          {
            "--font-display": "'Playfair Display', Georgia, 'Times New Roman', serif",
            "--font-script": "'Caveat', cursive",
            "--font-sans": "'Inter', system-ui, -apple-system, sans-serif",
          } as React.CSSProperties
        }
      >
        <MotionConfig>
          <CartProvider>
            <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
              Skip to content
            </a>
            <PackageProvider>
              <Header />
              <main id="main">{children}</main>
              <Footer />
              <CartDrawer />
              <FloatingChat />
              <OfferPopup />
              <CookieBanner />
            </PackageProvider>
          </CartProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
