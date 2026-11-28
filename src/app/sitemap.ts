import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";
import { getCollections, getLocations, getPosts, getProjects, getServices } from "@/lib/content";
import { POLICY_DEFAULTS } from "@/data/policies";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [services, projects, collections, locations, posts] = await Promise.all([getServices(), getProjects(), getCollections(), getLocations(), getPosts()]);
  const u = (path: string, priority = 0.6): MetadataRoute.Sitemap[number] => ({ url: `${SITE_URL}${path}`, changeFrequency: "weekly", priority });
  return [
    u("/", 1),
    u("/portfolio/", 0.9), u("/services/", 0.9), u("/packages/", 0.9), u("/book/", 0.8),
    u("/about/"), u("/how-it-works/"), u("/faq/"), u("/journal/"), u("/contact/", 0.7), u("/locations/", 0.7),
    ...services.map((s) => u(`/services/${s.slug}/`, 0.8)),
    ...locations.map((l) => u(`/locations/${l.slug}/`, 0.8)),
    ...collections.map((c) => u(`/portfolio/collections/${c.slug}/`, 0.7)),
    ...projects.filter((p) => !p.sample).map((p) => u(`/portfolio/${p.slug}/`, 0.6)),
    ...posts.map((p) => u(`/journal/${p.slug}/`, 0.5)),
    ...Object.keys(POLICY_DEFAULTS).map((k) => u(`/policies/${k}/`, 0.3)),
  ];
}
