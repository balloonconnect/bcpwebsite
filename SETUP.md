# Going live — setup checklist

The website runs without a database (public pages use the built-in content in `src/data/seed.json`, and forms tell visitors to use WhatsApp). These steps switch on enquiries, the admin panel and client galleries.

## 1. Supabase project
1. Create a project (free tier is fine; region **ap-south-1 / Mumbai**).
2. Run the SQL in order (SQL editor, or `supabase db push`):
   - `supabase/migrations/0001_schema.sql` — tables, roles, row-level security, storage buckets, RPCs
   - `supabase/migrations/0002_seed.sql` — BCP content + owner `balloonconnectcbe@gmail.com`
3. Deploy the edge function `supabase/functions/client-gallery` with **JWT verification off** (it does its own token auth):
   `supabase functions deploy client-gallery --no-verify-jwt`
4. Auth → URL configuration: Site URL = your domain, add `https://<domain>/admin/` to redirect URLs. Keep **email confirmation ON** (admin access depends on a confirmed email).

## 2. Vercel environment variables (Project → Settings → Environment Variables)
| Name | Value | Required |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` | yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the project's anon / publishable key | yes |
| `NEXT_PUBLIC_SITE_URL` | `https://bcpwebsite-two.vercel.app` or your domain | yes (canonical URLs, sitemap) |
| `RESEND_API_KEY` | from resend.com | for admin email alerts on new enquiries |
| `RESEND_FROM` | e.g. `BCP Website <hello@yourdomain>` (verified domain) | with Resend |
| `ENQUIRY_NOTIFY_EMAIL` | defaults to balloonconnectcbe@gmail.com | optional |

Redeploy after setting them.

## 3. First admin login
1. Open `/admin/` → **First-time setup** → sign up with `balloonconnectcbe@gmail.com` → confirm the email.
2. Sign in. Add other staff in Website Settings → Staff & roles (owner / admin / editor / viewer).

## 4. Content to add before launch
- Real photographs: hero (Website Settings), collection covers, portfolio projects (Portfolio → upload images, set cover), service heroes.
- Delete or unpublish the 8 **sample** portfolio projects.
- Packages: add real packages and prices (nothing is invented; empty categories show a WhatsApp prompt).
- Testimonials: add genuine client words only, publish with permission.
- Policies: review the defaults (Website Settings → Content & policies) and add your actual advance / cancellation terms.
- Google Maps links per location (Website Settings → Locations).

## Security model (summary)
- Row-level security on every table. Public visitors can only read published content and submit enquiries via a validated, rate-limited function.
- Staff access = confirmed Supabase Auth email that is on the `staff` allow-list; roles enforced in the database, not just the UI.
- Client photos live in a **private** bucket. Customers authenticate with gallery reference + bcrypt-hashed password (8-attempt lockout); the edge function issues a 12-hour token scoped to one gallery and serves 1-hour signed URLs. Watermarked previews are generated at upload; originals are downloadable only when the admin allows downloads and the gallery is Delivered.
