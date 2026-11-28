"use client";

import { usePathname } from "next/navigation";
import { waLink } from "@/lib/site";
import { WhatsAppIcon } from "./Social";

/** Persistent WhatsApp shortcut on public pages (hidden in admin and client gallery). */
export default function FloatingWhatsApp() {
  const path = usePathname();
  if (path.startsWith("/admin") || path.startsWith("/client-gallery") || path.startsWith("/book")) return null;
  return (
    <a
      href={waLink("Hi BCP, I'd like to enquire about a photoshoot.")}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with BCP on WhatsApp"
      className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#1F8F4E] text-white shadow-[0_12px_30px_-10px_rgba(0,0,0,0.45)] transition-transform duration-300 hover:scale-105 active:scale-95"
    >
      <WhatsAppIcon size={26} />
    </a>
  );
}
