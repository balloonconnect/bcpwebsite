// Public content access. Reads from Supabase (published rows only, enforced by RLS);
// falls back to the built-in seed when the backend isn't connected or a query fails,
// so the public site never breaks.
import seed from "@/data/seed.json";
import { supabasePublic } from "./supabase/public";

export type Faq = { q: string; a: string };
export type Settings = typeof seed.settings & { process: { title: string; text: string }[] };
export type Category = { slug: string; name: string; sort: number };
export type Collection = { slug: string; title: string; blurb: string | null; categories: string[]; tone: string | null; image_url?: string | null };
export type ProjectImage = { id: string; url: string; caption: string | null; alt: string | null; width: number | null; height: number | null };
export type Project = {
  id?: string; slug: string; title: string; category: string | null; location: string | null; summary: string | null;
  story?: string | null; cover_url?: string | null; tone?: string | null; shoot_date?: string | null;
  featured: boolean; sample: boolean; images?: ProjectImage[];
};
export type Service = {
  slug: string; title: string; short: string | null; intro: string | null; why: string[]; faqs: Faq[];
  categories: string[]; package_group: string | null; hero_url?: string | null;
};
export type PackageGroup = { slug: string; title: string };
export type Package = {
  id: string; group_slug: string; name: string; duration: string | null; coverage: string | null; edited_photos: string | null;
  album: string | null; video: string | null; frames: string | null; calendar: string | null; price: number | null;
  price_note: string | null; extras: string | null; terms: string | null; featured: boolean;
};
export type Location = { slug: string; city: string; headline: string | null; intro: string | null; coverage: string | null; highlights: string[]; faqs: Faq[]; map_url?: string | null };
export type Testimonial = { id: string; name: string; event: string | null; quote: string };
export type Post = { slug: string; title: string; excerpt: string | null; body: string | null; cover_url: string | null; published_at: string | null };

async function q<T>(run: (db: NonNullable<ReturnType<typeof supabasePublic>>) => PromiseLike<{ data: T | null; error: unknown }>, fallback: T): Promise<T> {
  const db = supabasePublic();
  if (!db) return fallback;
  try {
    const { data, error } = await run(db);
    if (error || data === null) {
      if (error) console.error("[content]", error);
      return fallback;
    }
    return data;
  } catch (e) {
    console.error("[content]", e);
    return fallback;
  }
}

const seedProjects: Project[] = seed.projects.map((p) => ({ ...p, images: [] }));

export async function getSettings(): Promise<Settings> {
  const rows = await q<{ key: string; value: unknown }[]>((db) => db.from("settings").select("key, value"), []);
  const fromDb = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return { ...seed.settings, process: seed.process, ...fromDb } as Settings;
}

export const getCategories = () => q<Category[]>((db) => db.from("categories").select("slug, name, sort").order("sort"), seed.categories);
export const getCollections = () =>
  q<Collection[]>((db) => db.from("collections").select("slug, title, blurb, categories, tone, image_url").order("sort"), seed.collections);
export async function getCollection(slug: string) {
  return (await getCollections()).find((c) => c.slug === slug) ?? null;
}

const PROJECT_COLS = "id, slug, title, category, location, summary, cover_url, tone, shoot_date, featured, sample";
export async function getProjects(opts: { categories?: string[]; featured?: boolean; limit?: number } = {}): Promise<Project[]> {
  const list = await q<Project[]>((db) => {
    let r = db.from("projects").select(PROJECT_COLS).eq("published", true).order("sort").order("created_at", { ascending: false });
    if (opts.categories?.length) r = r.in("category", opts.categories);
    if (opts.featured) r = r.eq("featured", true);
    if (opts.limit) r = r.limit(opts.limit);
    return r;
  }, seedProjects.filter((p) => (!opts.categories?.length || opts.categories.includes(p.category ?? "")) && (!opts.featured || p.featured)).slice(0, opts.limit ?? 999));
  return list;
}

export async function getProject(slug: string): Promise<Project | null> {
  const db = supabasePublic();
  if (!db) return seedProjects.find((p) => p.slug === slug) ?? null;
  const { data, error } = await db
    .from("projects")
    .select(`${PROJECT_COLS}, story, images:project_images(id, url, caption, alt, width, height, sort)`)
    .eq("slug", slug)
    .eq("published", true)
    .order("sort", { referencedTable: "project_images" })
    .maybeSingle();
  if (error) {
    console.error("[content]", error);
    return seedProjects.find((p) => p.slug === slug) ?? null;
  }
  return (data as Project) ?? null;
}

export const getServices = () =>
  q<Service[]>((db) => db.from("services").select("slug, title, short, intro, why, faqs, categories, package_group, hero_url").eq("published", true).order("sort"), seed.services as Service[]);
export async function getService(slug: string) {
  return (await getServices()).find((s) => s.slug === slug) ?? null;
}

export const getPackageGroups = () => q<PackageGroup[]>((db) => db.from("package_groups").select("slug, title").order("sort"), seed.package_groups);
export const getPackages = (group?: string) =>
  q<Package[]>((db) => {
    let r = db.from("packages").select("id, group_slug, name, duration, coverage, edited_photos, album, video, frames, calendar, price, price_note, extras, terms, featured").eq("published", true).order("sort");
    if (group) r = r.eq("group_slug", group);
    return r;
  }, []);

export const getLocations = () =>
  q<Location[]>((db) => db.from("locations").select("slug, city, headline, intro, coverage, highlights, faqs, map_url").eq("published", true).order("sort"), seed.locations);
export async function getLocation(slug: string) {
  return (await getLocations()).find((l) => l.slug === slug) ?? null;
}

export const getFaqs = () => q<Faq[]>((db) => db.from("faqs").select("q, a").eq("published", true).order("sort"), seed.faqs);
export const getTestimonials = () => q<Testimonial[]>((db) => db.from("testimonials").select("id, name, event, quote").eq("published", true).order("sort"), []);
export const getPosts = () =>
  q<Post[]>((db) => db.from("posts").select("slug, title, excerpt, body, cover_url, published_at").eq("published", true).order("published_at", { ascending: false }), []);
export async function getPost(slug: string) {
  return (await getPosts()).find((p) => p.slug === slug) ?? null;
}

export const categoryName = (cats: Category[], slug: string | null) => cats.find((c) => c.slug === slug)?.name ?? slug ?? "";
