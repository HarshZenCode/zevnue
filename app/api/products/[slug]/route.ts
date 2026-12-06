import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { products as staticProducts } from "@/lib/data/products";
import { clampQty, normalizeThreshold } from "@/lib/inventory";

export async function GET(_: Request, { params }: { params: { slug: string } }) {
  try {
    const p = await prisma.product.findUnique({ where: { slug: params.slug } });
    if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const aud = p.audience === "Men" || p.audience === "Women" ? p.audience : "Both";
    return NextResponse.json({
      ...p,
      audience: aud,
      images: JSON.parse(p.images as string),
      reviews: (p as any).numReviews ?? 0,
    });
  } catch (e) {
    const p = staticProducts.find((x) => x.slug === params.slug);
    if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ...p, source: "static" });
  }
}

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "admin") return null;
  return session;
}

// PATCH: admin updates price/stock/details
export async function PATCH(req: Request, { params }: { params: { slug: string } }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  try {
    const b = await req.json();
    const data: any = {};
    if (b.name !== undefined) data.name = String(b.name).slice(0, 100);
    if (b.description !== undefined) data.description = String(b.description).slice(0, 1000);
    if (b.price !== undefined) {
      const price = Math.round(Number(b.price));
      if (!price || price < 1) return NextResponse.json({ error: "Valid price required" }, { status: 400 });
      data.price = price;
    }
    if (b.mrp !== undefined) data.mrp = Math.round(Number(b.mrp));
    // Inventory: clamp to a non-negative whole unit count so the API can never
    // persist a negative quantity that would render as "Only -3 left".
    if (b.stock !== undefined) data.stock = clampQty(b.stock);
    if (b.lowStockThreshold !== undefined) data.lowStockThreshold = normalizeThreshold(b.lowStockThreshold);
    if (b.sku !== undefined) {
      const sku = String(b.sku || "").trim().slice(0, 40) || null;
      if (sku) {
        const clash = await prisma.product.findFirst({ where: { sku, slug: { not: params.slug } } });
        if (clash) return NextResponse.json({ error: "SKU already used by another product" }, { status: 400 });
      }
      data.sku = sku;
    }
    if (b.category !== undefined && ["Bracelets", "Rings", "Necklaces", "Earrings", "Watches", "Wallets", "Belts", "Bags", "Glasses", "Miscellaneous", "Combos"].includes(b.category)) {
      data.category = b.category;
    }
    if (b.audience !== undefined) {
      // "Both" = single row appears in Men AND Women. Legacy "Unisex" normalizes to "Both".
      if (b.audience === "Men" || b.audience === "Women") data.audience = b.audience;
      else if (b.audience === "Both" || b.audience === "Unisex") data.audience = "Both";
    }
    if (b.tag !== undefined) data.tag = ["Bestseller", "New", "Limited"].includes(b.tag) ? b.tag : null;
    if (b.images !== undefined) {
      const okImg = (x: any) => typeof x === "string" && (x.startsWith("http") || x.startsWith("/uploads/"));
      const images: string[] = Array.isArray(b.images)
        ? b.images.filter(okImg)
        : String(b.images).split(",").map((s) => s.trim()).filter((s) => s.startsWith("http") || s.startsWith("/uploads/"));
      if (images.length) data.images = JSON.stringify(images);
    }
    if (data.mrp !== undefined && (data.price === undefined || data.mrp < data.price)) {
      const cur = await prisma.product.findUnique({ where: { slug: params.slug } });
      if (cur && data.mrp < cur.price) return NextResponse.json({ error: "MRP must be >= price" }, { status: 400 });
    }
    const p = await prisma.product.update({ where: { slug: params.slug }, data });
    return NextResponse.json({ ...p, images: JSON.parse(p.images as string) });
  } catch (e) {
    return NextResponse.json({ error: "Could not update product" }, { status: 500 });
  }
}

// DELETE: admin removes product (blocked if it has real orders)
export async function DELETE(_: Request, { params }: { params: { slug: string } }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  try {
    const p = await prisma.product.findUnique({ where: { slug: params.slug } });
    if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const sold = await prisma.orderItem.count({ where: { productId: p.id } });
    if (sold > 0) {
      return NextResponse.json(
        { error: `Sold ${sold} time(s) — set stock to 0 instead of deleting` },
        { status: 400 }
      );
    }
    await prisma.$transaction([
      prisma.review.deleteMany({ where: { productId: p.id } }),
      prisma.cartItem.deleteMany({ where: { productId: p.id } }),
      prisma.wishlistItem.deleteMany({ where: { productId: p.id } }),
      prisma.product.delete({ where: { id: p.id } }),
    ]);
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: "Could not delete product" }, { status: 500 });
  }
}
