import type { MetadataRoute } from "next";
import { blogPostPath, getPublishedPosts } from "../lib/blog";
import { BLOG_CATEGORIES, blogCategoryPath } from "../lib/blog-categories";
import { DOCTORS, doctorPath } from "../lib/doctors";
import { SITE_URL } from "../lib/seo";
import { isSeoLandingIndexable } from "../lib/seo-compliance";
import { ALL_SEO_LANDINGS } from "../lib/seo-page-resolver";
import { PL_PROMO_SLUGS } from "../lib/promo-data-pl";
import { PROMO_LOCALE_PAIRS } from "../lib/promo-locale-pairs";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/` },
    { url: `${SITE_URL}/services/` },
    { url: `${SITE_URL}/doctors/` },
    { url: `${SITE_URL}/price/` },
    { url: `${SITE_URL}/about/` },
    { url: `${SITE_URL}/contacts/` },
    { url: `${SITE_URL}/blog/` },
    { url: `${SITE_URL}/booking/` },
    { url: `${SITE_URL}/promo/` },
    { url: `${SITE_URL}/blog/reset-academy/` },
  ];

  const seo: MetadataRoute.Sitemap = ALL_SEO_LANDINGS
    .filter(isSeoLandingIndexable)
    .map((landing) => ({ url: `${SITE_URL}${landing.path}` }));

  const ukrainianWeightPromo: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}${PROMO_LOCALE_PAIRS.biopatid.uk}` },
  ];

  const polishPromo: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/pl/promo/` },
    ...PL_PROMO_SLUGS.map((slug) => ({ url: `${SITE_URL}/pl/promo/${slug}/` })),
  ];

  const doctors: MetadataRoute.Sitemap = DOCTORS.map((doctor) => ({
    url: `${SITE_URL}${doctorPath(doctor)}`,
  }));

  const posts = await getPublishedPosts(1000);

  const categories: MetadataRoute.Sitemap = BLOG_CATEGORIES.map((category) => {
    const categoryPosts = posts.filter((post) => post.category === category.slug);
    const newestUpdate = categoryPosts.reduce((latest, post) => {
      const updatedAt = new Date(post.updated_at).getTime();
      return Number.isFinite(updatedAt) ? Math.max(latest, updatedAt) : latest;
    }, 0);
    return {
      url: `${SITE_URL}${blogCategoryPath(category.slug)}`,
      lastModified: newestUpdate ? new Date(newestUpdate) : undefined,
    };
  });

  const blog: MetadataRoute.Sitemap = posts.map((post) => {
    const updatedAt = new Date(post.updated_at);
    return {
      url: `${SITE_URL}${blogPostPath(post)}`,
      lastModified: Number.isFinite(updatedAt.getTime()) ? updatedAt : undefined,
    };
  });

  // Keep only one entry per canonical URL, even when route inventories overlap.
  const entries = [...base, ...seo, ...ukrainianWeightPromo, ...polishPromo, ...doctors, ...categories, ...blog];
  const unique = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const entry of entries) {
    if (!unique.has(entry.url)) unique.set(entry.url, entry);
  }
  return [...unique.values()];
}
