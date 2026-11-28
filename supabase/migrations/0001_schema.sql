-- ════════════════════════════════════════════════════════════════
-- Balloon Connect Photography — website schema
-- Public content (read by anyone when published), business data
-- (staff only), private client galleries (staff + edge function).
-- ════════════════════════════════════════════════════════════════
create extension if not exists pgcrypto with schema extensions;

-- ── Staff & roles ───────────────────────────────────────────────
-- Allow-list by email. A person signs in with Supabase Auth; their
-- confirmed email must appear here to get any admin access.
create table public.staff (
  email text primary key check (email = lower(email)),
  name text,
  role text not null default 'editor' check (role in ('owner','admin','editor','viewer')),
  created_at timestamptz not null default now()
);

create or replace function public.staff_role() returns text
language sql stable security definer set search_path = public as $$
  -- the signed-in user's email must be confirmed and on the allow-list
  select s.role from public.staff s
  join auth.users u on lower(u.email) = s.email
  where u.id = auth.uid() and u.email_confirmed_at is not null
$$;

-- rank: viewer 1 < editor 2 < admin 3 < owner 4
create or replace function public.has_role(min_role text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (array_position(array['viewer','editor','admin','owner'], public.staff_role()))
      >= array_position(array['viewer','editor','admin','owner'], min_role), false)
$$;

-- ── Shared updated_at trigger ───────────────────────────────────
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ── Website content ─────────────────────────────────────────────
create table public.settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now());

create table public.categories (
  slug text primary key, name text not null, sort int not null default 0
);

create table public.collections (
  slug text primary key, title text not null, blurb text, categories text[] not null default '{}',
  tone text default 'sand', image_url text, sort int not null default 0
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  category text references public.categories(slug) on update cascade,
  location text,
  summary text,
  story text,
  cover_url text,
  tone text default 'sand',
  shoot_date date,
  featured boolean not null default false,
  published boolean not null default false,
  sample boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger projects_touch before update on public.projects for each row execute function public.touch_updated_at();

create table public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  url text not null,
  caption text,
  alt text,
  width int, height int,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.project_images (project_id, sort);

create table public.services (
  slug text primary key check (slug ~ '^[a-z0-9-]+$'),
  title text not null, short text, intro text,
  why text[] not null default '{}',
  faqs jsonb not null default '[]',
  categories text[] not null default '{}',
  package_group text,
  hero_url text,
  sort int not null default 0,
  published boolean not null default true
);

create table public.package_groups (slug text primary key, title text not null, sort int not null default 0);

create table public.packages (
  id uuid primary key default gen_random_uuid(),
  group_slug text not null references public.package_groups(slug) on update cascade,
  name text not null,
  duration text, coverage text, edited_photos text, album text, video text,
  frames text, calendar text,
  price numeric(10,2) check (price is null or price >= 0),
  price_note text,
  extras text, terms text,
  featured boolean not null default false,
  published boolean not null default false,
  sort int not null default 0,
  updated_at timestamptz not null default now()
);
create trigger packages_touch before update on public.packages for each row execute function public.touch_updated_at();

create table public.locations (
  slug text primary key, city text not null, headline text, intro text, coverage text,
  highlights text[] not null default '{}', faqs jsonb not null default '[]',
  map_url text, published boolean not null default true, sort int not null default 0
);

create table public.faqs (
  id uuid primary key default gen_random_uuid(), q text not null, a text not null,
  sort int not null default 0, published boolean not null default true
);

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null, event text, quote text not null,
  published boolean not null default false, sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null, excerpt text, body text, cover_url text,
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger posts_touch before update on public.posts for each row execute function public.touch_updated_at();

-- ── Business data ───────────────────────────────────────────────
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null, phone text, email text, city text, notes text,
  created_at timestamptz not null default now()
);

create sequence public.enquiry_seq;
create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  name text not null, phone text not null, email text,
  shoot_type text not null, event_date date, event_location text,
  preferred_date date, budget text, message text,
  status text not null default 'new' check (status in
    ('new','contacted','quotation_sent','follow_up','booking_confirmed','shoot_completed','delivered','closed')),
  notes text,
  customer_id uuid references public.customers(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.enquiries (created_at desc);
create index on public.enquiries (phone, created_at desc);
create trigger enquiries_touch before update on public.enquiries for each row execute function public.touch_updated_at();

create sequence public.booking_seq;
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default ('BCP-B' || to_char(now(), 'YY') || lpad(nextval('public.booking_seq')::text, 4, '0')),
  customer_id uuid references public.customers(id) on delete set null,
  enquiry_id uuid references public.enquiries(id) on delete set null,
  shoot_type text, event_date date, location text,
  package_id uuid references public.packages(id) on delete set null,
  amount numeric(10,2) check (amount is null or amount >= 0),
  status text not null default 'pending_approval' check (status in
    ('pending_approval','confirmed','shoot_completed','editing','delivered','cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger bookings_touch before update on public.bookings for each row execute function public.touch_updated_at();

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  amount numeric(10,2) not null check (amount > 0),
  paid_on date not null default current_date,
  method text, note text,
  created_at timestamptz not null default now()
);

-- ── Private client galleries ────────────────────────────────────
create table public.galleries (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete set null,
  access_ref text not null unique check (access_ref = upper(access_ref)),
  title text not null,
  password_hash text,
  status text not null default 'preparing' check (status in
    ('preparing','ready_for_selection','selection_submitted','editing','delivered')),
  allow_download boolean not null default false,
  watermark_previews boolean not null default true,
  album_limit int check (album_limit is null or album_limit > 0),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger galleries_touch before update on public.galleries for each row execute function public.touch_updated_at();

create table public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  gallery_id uuid not null references public.galleries(id) on delete cascade,
  path text not null,          -- original, in the private "galleries" bucket
  preview_path text,           -- watermarked / resized preview
  filename text, width int, height int,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.gallery_images (gallery_id, sort);

create table public.gallery_selections (
  gallery_id uuid not null references public.galleries(id) on delete cascade,
  image_id uuid not null references public.gallery_images(id) on delete cascade,
  kind text not null check (kind in ('favourite','album')),
  created_at timestamptz not null default now(),
  primary key (image_id, kind)
);

create table public.gallery_login_attempts (
  id bigint generated always as identity primary key,
  access_ref text not null, ok boolean not null, at timestamptz not null default now()
);
create index on public.gallery_login_attempts (access_ref, at desc);

-- ── Normalisation triggers ──────────────────────────────────────
create or replace function public.normalise_staff() returns trigger language plpgsql as $$
begin new.email = lower(trim(new.email)); return new; end $$;
create trigger staff_normalise before insert or update on public.staff for each row execute function public.normalise_staff();

create or replace function public.normalise_gallery() returns trigger language plpgsql as $$
begin new.access_ref = upper(regexp_replace(trim(new.access_ref), '[^A-Za-z0-9-]', '', 'g')); return new; end $$;
create trigger galleries_normalise before insert or update on public.galleries for each row execute function public.normalise_gallery();

create or replace function public.post_publish_date() returns trigger language plpgsql as $$
begin if new.published and new.published_at is null then new.published_at = now(); end if; return new; end $$;
create trigger posts_publish_date before insert or update on public.posts for each row execute function public.post_publish_date();

-- ════════════════════════════════════════════════════════════════
-- Row Level Security
-- ════════════════════════════════════════════════════════════════
alter table public.staff enable row level security;
alter table public.settings enable row level security;
alter table public.categories enable row level security;
alter table public.collections enable row level security;
alter table public.projects enable row level security;
alter table public.project_images enable row level security;
alter table public.services enable row level security;
alter table public.package_groups enable row level security;
alter table public.packages enable row level security;
alter table public.locations enable row level security;
alter table public.faqs enable row level security;
alter table public.testimonials enable row level security;
alter table public.posts enable row level security;
alter table public.customers enable row level security;
alter table public.enquiries enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.galleries enable row level security;
alter table public.gallery_images enable row level security;
alter table public.gallery_selections enable row level security;
alter table public.gallery_login_attempts enable row level security;

-- staff: everyone on staff can see the list; only owners change it
create policy staff_read on public.staff for select to authenticated using (public.has_role('viewer'));
create policy staff_write on public.staff for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));

-- public content: anyone reads published rows, editors write
do $$
declare t text;
begin
  foreach t in array array['settings','categories','collections','package_groups'] loop
    execute format('create policy %1$s_public_read on public.%1$s for select to anon, authenticated using (true)', t);
    execute format('create policy %1$s_editor_write on public.%1$s for all to authenticated using (public.has_role(''editor'')) with check (public.has_role(''editor''))', t);
  end loop;
  foreach t in array array['projects','services','packages','locations','faqs','testimonials','posts'] loop
    execute format('create policy %1$s_public_read on public.%1$s for select to anon, authenticated using (published or public.has_role(''viewer''))', t);
    execute format('create policy %1$s_editor_write on public.%1$s for all to authenticated using (public.has_role(''editor'')) with check (public.has_role(''editor''))', t);
  end loop;
end $$;

create policy project_images_public_read on public.project_images for select to anon, authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and (p.published or public.has_role('viewer'))));
create policy project_images_editor_write on public.project_images for all to authenticated
  using (public.has_role('editor')) with check (public.has_role('editor'));

-- business data: viewers read, admins write
do $$
declare t text;
begin
  foreach t in array array['customers','enquiries','bookings','payments','galleries','gallery_images','gallery_selections'] loop
    execute format('create policy %1$s_staff_read on public.%1$s for select to authenticated using (public.has_role(''viewer''))', t);
    execute format('create policy %1$s_admin_write on public.%1$s for all to authenticated using (public.has_role(''admin'')) with check (public.has_role(''admin''))', t);
  end loop;
end $$;
-- login attempts: no client access at all (edge function uses the service role)

-- the password hash never leaves the database, even for staff
revoke select on public.galleries from anon, authenticated;
grant select (id, booking_id, access_ref, title, status, allow_download, watermark_previews, album_limit, expires_at, created_at, updated_at)
  on public.galleries to authenticated;

-- ════════════════════════════════════════════════════════════════
-- RPCs
-- ════════════════════════════════════════════════════════════════

-- Public enquiry submission: validates, rate-limits, returns the enquiry ref.
create or replace function public.submit_enquiry(
  p_name text, p_phone text, p_email text, p_shoot_type text,
  p_event_date date, p_event_location text, p_preferred_date date,
  p_budget text, p_message text
) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g');
  v_ref text;
begin
  if length(trim(coalesce(p_name, ''))) < 2 or length(p_name) > 120 then raise exception 'invalid_name'; end if;
  if v_phone !~ '^(\+?91)?[6-9][0-9]{9}$' then raise exception 'invalid_phone'; end if;
  if p_email is not null and p_email <> '' and p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email'; end if;
  if length(trim(coalesce(p_shoot_type, ''))) = 0 or length(p_shoot_type) > 80 then raise exception 'invalid_type'; end if;
  if length(coalesce(p_message, '')) > 3000 or length(coalesce(p_event_location, '')) > 200 or length(coalesce(p_budget, '')) > 80 then raise exception 'too_long'; end if;
  if p_event_date is not null and p_event_date < current_date - 1 then raise exception 'invalid_event_date'; end if;
  if (select count(*) from public.enquiries where phone = v_phone and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'rate_limited';
  end if;

  v_ref := 'BCP-' || to_char(now() at time zone 'Asia/Kolkata', 'YYMM') || '-' || lpad(nextval('public.enquiry_seq')::text, 4, '0');
  insert into public.enquiries (ref, name, phone, email, shoot_type, event_date, event_location, preferred_date, budget, message)
  values (v_ref, trim(p_name), v_phone, nullif(lower(trim(p_email)), ''), trim(p_shoot_type), p_event_date,
          nullif(trim(p_event_location), ''), p_preferred_date, nullif(trim(p_budget), ''), nullif(trim(p_message), ''));
  return v_ref;
end $$;
revoke all on function public.submit_enquiry from public;
grant execute on function public.submit_enquiry to anon, authenticated;

-- Admin sets / resets a gallery password (stored as bcrypt).
create or replace function public.set_gallery_password(p_gallery uuid, p_password text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.has_role('admin') then raise exception 'forbidden'; end if;
  if length(coalesce(p_password, '')) < 8 then raise exception 'password_too_short'; end if;
  update public.galleries set password_hash = extensions.crypt(p_password, extensions.gen_salt('bf', 10)) where id = p_gallery;
end $$;
revoke all on function public.set_gallery_password from public;
grant execute on function public.set_gallery_password to authenticated;

-- Used only by the client-gallery edge function (service role).
create or replace function public.verify_gallery(p_ref text, p_password text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare v_id uuid; v_hash text; v_exp timestamptz; v_fails int;
begin
  select count(*) into v_fails from public.gallery_login_attempts
   where access_ref = upper(p_ref) and not ok and at > now() - interval '15 minutes';
  if v_fails >= 8 then raise exception 'locked'; end if;

  select id, password_hash, expires_at into v_id, v_hash, v_exp from public.galleries where access_ref = upper(trim(p_ref));
  if v_id is null or v_hash is null or v_hash <> extensions.crypt(coalesce(p_password, ''), v_hash)
     or (v_exp is not null and v_exp < now()) then
    insert into public.gallery_login_attempts (access_ref, ok) values (upper(coalesce(p_ref, '')), false);
    return null;
  end if;
  insert into public.gallery_login_attempts (access_ref, ok) values (upper(p_ref), true);
  return v_id;
end $$;
revoke all on function public.verify_gallery from public, anon, authenticated;

-- Staff: whoami for the admin UI
create or replace function public.my_staff_role() returns text
language sql stable security definer set search_path = public as $$ select public.staff_role() $$;
grant execute on function public.my_staff_role to authenticated;

-- ════════════════════════════════════════════════════════════════
-- Storage
-- ════════════════════════════════════════════════════════════════
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio', 'portfolio', true, 15728640, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('galleries', 'galleries', false, 52428800, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy portfolio_editor_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio' and public.has_role('editor'));
create policy portfolio_editor_update on storage.objects for update to authenticated
  using (bucket_id = 'portfolio' and public.has_role('editor'));
create policy portfolio_editor_delete on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio' and public.has_role('editor'));

create policy galleries_admin_read on storage.objects for select to authenticated
  using (bucket_id = 'galleries' and public.has_role('admin'));
create policy galleries_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'galleries' and public.has_role('admin'));
create policy galleries_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'galleries' and public.has_role('admin'));
create policy galleries_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'galleries' and public.has_role('admin'));
