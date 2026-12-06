import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { products as staticProducts } from "@/lib/data/products";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  if (q.length < 2) return NextResponse.json({ results: [] });
  try {
    const rows = await prisma.product.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { category: { contains: q, mode: "insensitive" } },
          { audience: { contains: q, mode: "insensitive" } },
          { description: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 6,
    });
    return NextResponse.json({
      results: rows.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        price: p.price,
        category: p.category,
        image: (JSON.parse(p.images as string) as string[])[0],
      })),
    });
  } catch (e) {
    const list = staticProducts
      .filter((p) => (p.name + p.category + (p.audience || "") + p.description).toLowerCase().includes(q))
      .slice(0, 6)
      .map((p) => ({ id: p.id, name: p.name, slug: p.slug, price: p.price, category: p.category, image: p.images[0] }));
    return NextResponse.json({ results: list });
  }
}
