import { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { products as staticProducts } from "@/lib/data/products";

// Canonical origin. NEXTAUTH_URL is the deployed domain, but hard-fail to the
// production host rather than shipping a vercel.app sitemap to crawlers.
const base = (process.env.NEXTAUTH_URL || "https://zevnue.com").replace(/\/$/, "");

// Static pages worth indexing. Cart/wishlist/checkout/login are per-session or
// transactional — indexing them adds thin content with no search value.
const STATIC_PATHS = [
  "",
  "/about",
  "/terms",
  "/privacy",
  "/shipping",
  "/help",
];

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  let productRows: { slug: string; updatedAt: Date }[] = [];
  try {
    productRows = await prisma.product.findMany({
      select: { slug: true, updatedAt: true },
    });
  } catch {
    // DB unreachable (e.g. build-time cold start): fall back to the static
    // catalog rather than serving an empty sitemap.
    productRows = staticProducts.map((p) => ({ slug: p.slug, updatedAt: now }));
  }

  return [
    ...STATIC_PATHS.map((path) => ({
      url: `${base}${path}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : 0.6,
    })),
    ...productRows.map((p) => ({
      url: `${base}/product/${p.slug}`,
      lastModified: p.updatedAt ?? now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
