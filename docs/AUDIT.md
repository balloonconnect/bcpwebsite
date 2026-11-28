# Audit of the previous site (28 Nov 2026) and decisions

| Area | Found | Decision |
|---|---|---|
| Framework | Next.js 14 App Router, TypeScript, Tailwind, Framer Motion, `output: "export"` (static) | **Kept** the stack; removed static export so server routes, ISR and image optimisation work on Vercel |
| Identity | Fictional painter "Noa Lindqvist", art-shop copy | Replaced with Balloon Connect Photography branding, logo and content |
| Routes | Home artwall, Work/collections, products, about, contact, account, cart, press, policies | Shop routes removed; old URLs **301-redirect** to the new pages |
| Commerce | Local-storage cart, fake-free checkout, notify form | Removed (brief: no ecommerce). Replaced by enquiry → booking pipeline |
| Integrations / backend | None | Supabase (Postgres, Auth, private Storage, Edge Function) |
| Forms | Contact, newsletter, notify, account — demo only | Real enquiry form (server validation, DB, enquiry ID, admin email, WhatsApp handoff) |
| Images | Generated SVG placeholders, unoptimised | `next/image` with AVIF/WebP, responsive sizes, lazy loading, priority hero; labelled placeholders until real photos are uploaded |
| Design system | Playfair Display + Inter, editorial spacing, reveal animations, sticky header, burger menu | **Kept and re-tuned**: warm white, charcoal, BCP orange from the logo |
| Reused components | AnimationWrapper (Reveal/SplitText), Header/MobileMenu pattern, CookieBanner, PageTransition, MotionConfig, Social | Reused |
| Artwall (draggable home wall) | Heavy, artwork-specific | Retired: the brief asks for a single full-width hero photograph |
| Accessibility | Skip link, focus styles, reduced motion | Kept; added labelled forms, keyboard lightbox, aria-current, alt text fields in admin |
