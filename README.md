# Balloon Connect Photography — website

Premium portfolio, services & packages, enquiry/booking pipeline, private client galleries and an admin dashboard for **Balloon Connect Photography** (Coimbatore · Tiruppur · Erode · Bangalore). *Preview. Smile. Refer.*

**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind · Framer Motion · Supabase (Postgres, Auth, Storage, Edge Functions) · Vercel. Playwright for QA.

```bash
npm install
npm run dev                 # http://localhost:3000
npm run build && npm start
npx playwright install chromium && npm run test:e2e   # 36 tests × 5 viewports
node scripts/seed-sql.mjs   # regenerate supabase/migrations/0002_seed.sql from src/data/seed.json
```

Going live: see **[SETUP.md](./SETUP.md)**. Audit of the previous site: **[docs/AUDIT.md](./docs/AUDIT.md)**.

## Map
| Area | Where |
|---|---|
| Public pages | `src/app/*` — home, portfolio (+collections, projects), services (10), packages, locations (4), about, how-it-works, faq, journal, contact, book, policies |
| Client gallery | `/client-gallery` → `src/components/ClientGallery.tsx` + `supabase/functions/client-gallery` |
| Admin | `/admin` → `src/components/admin/*` (12 modules, role-based) |
| Content fallback / seed | `src/data/seed.json`, `src/data/policies.ts` |
| Data access | `src/lib/content.ts` (published content, falls back to seed) |
| Enquiry API | `src/app/api/enquiry/route.ts` |
| Database | `supabase/migrations/*.sql` |
| SEO | `src/app/sitemap.ts`, `src/app/robots.ts`, per-page metadata, JSON-LD (ProfessionalService, FAQPage) |
