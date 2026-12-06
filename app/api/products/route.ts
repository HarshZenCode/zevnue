import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { products as staticProducts, CATEGORY_MAP, matchesAudience, normalizeAudience } from "@/lib/data/products";

function toApi(p: any) {
  const raw = p.audience ?? "Both";
  // Never expose legacy "Unisex" — normalize to "Both" (single row, appears in Men + Women)
  const audience = raw === "Men" || raw === "Women" ? raw : "Both";
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: p.price,
    mrp: p.mrp,
    images: typeof p.images === "string" ? JSON.parse(p.images) : p.images,
    category: p.category,
    audience,
    brand: p.brand,
    stock: p.stock,
    lowStockThreshold: p.lowStockThreshold ?? undefined,
    sku: p.sku ?? undefined,
    rating: p.rating,
    reviews: p.numReviews ?? p.reviews ?? 0,
    tag: p.tag ?? undefined,
  };
}

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60) || `product-${Date.now()}`;
}

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "admin") return null;
  return session;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("search") || "").toLowerCase();
  const category = searchParams.get("category") || "All";
  const type = searchParams.get("type") || "All";
  const audience = searchParams.get("audience") || "All";
  const sort = searchParams.get("sort") || "pop";

  // Resolve a main category to its product types. A specific type passed
  // as `category` (old links) still works via the `type` fallback.
  const resolveTypes = (c: string): string[] | null => {
    if (c === "All") return null;
    if (CATEGORY_MAP[c]) return CATEGORY_MAP[c];
    return [c];
  };

  try {
    const where: any = {};
    const types = resolveTypes(category);
    const typeList = type !== "All" ? [type] : types;
    if (typeList) where.category = typeList.length === 1 ? typeList[0] : { in: typeList };
    // Audience model: single row with "Both" (legacy "Unisex") appears in Men AND Women.
    // All = no filter. Men = Men + Both/Unisex. Women = Women + Both/Unisex.
    if (audience === "Men") where.audience = { in: ["Men", "Both", "Unisex"] };
    else if (audience === "Women") where.audience = { in: ["Women", "Both", "Unisex"] };
    else if (audience === "Both" || audience === "Unisex") where.audience = { in: ["Both", "Unisex"] };
    // "All" (or anything else) = no audience filter
    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { category: { contains: q, mode: "insensitive" } },
      ];
    }
    const orderBy: any =
      sort === "low" ? { price: "asc" } : sort === "high" ? { price: "desc" } : sort === "rating" ? { rating: "desc" } : { createdAt: "desc" };

    const rows = await prisma.product.findMany({ where, orderBy });
    return NextResponse.json({ products: rows.map(toApi), total: rows.length, source: "db" });
  } catch (e) {
    // Fallback to static catalog (build without DB), same filters applied
    let list = [...staticProducts];
    const fbTypes = type !== "All" ? [type] : resolveTypes(category);
    if (fbTypes) list = list.filter((p) => fbTypes.includes(p.category));
    if (audience !== "All") list = list.filter((p) => matchesAudience(p.audience, audience));
    if (q) list = list.filter((p) => (p.name + p.description + p.category).toLowerCase().includes(q));
    return NextResponse.json({ products: list, total: list.length, source: "static" });
  }
}

// POST: admin creates a product
export async function POST(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  try {
    const b = await req.json();
    if (!b.name || typeof b.name !== "string") return NextResponse.json({ error: "Name required" }, { status: 400 });
    const price = Math.round(Number(b.price));
    const mrp = Math.round(Number(b.mrp || b.price));
    const stock = Math.max(0, Math.round(Number(b.stock ?? 50)));
    if (!price || price < 1) return NextResponse.json({ error: "Valid price required" }, { status: 400 });
    if (mrp < price) return NextResponse.json({ error: "MRP must be >= price" }, { status: 400 });
    const slug = slugify(b.slug || b.name);
    if (await prisma.product.findUnique({ where: { slug } })) {
      return NextResponse.json({ error: "A product with this name already exists" }, { status: 400 });
    }
    const okImg = (x: any) => typeof x === "string" && (x.startsWith("http") || x.startsWith("/uploads/"));
    const images: string[] = Array.isArray(b.images)
      ? b.images.filter(okImg)
      : typeof b.images === "string"
        ? b.images.split(",").map((s: string) => s.trim()).filter((s: string) => s.startsWith("http") || s.startsWith("/uploads/"))
        : [];
    const p = await prisma.product.create({
      data: {
        name: b.name.slice(0, 100),
        slug,
        description: String(b.description || "New ZEVNUE drip.").slice(0, 1000),
        price,
        mrp,
        images: JSON.stringify(images.length ? images : ["https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=800&q=80"]),
        category: ["Bracelets", "Rings", "Necklaces", "Earrings", "Watches", "Wallets", "Belts", "Bags", "Glasses", "Miscellaneous", "Combos"].includes(b.category) ? b.category : "Miscellaneous",
        audience: normalizeAudience(b.audience === "Unisex" ? "Both" : b.audience),
        brand: String(b.brand || "ZEVNUE").slice(0, 30),
        stock,
        tag: ["Bestseller", "New", "Limited"].includes(b.tag) ? b.tag : null,
      },
    });
    return NextResponse.json(toApi(p));
  } catch (e: any) {
    return NextResponse.json({ error: "Could not create product" }, { status: 500 });
  }
}
