import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeStock, outOfStockMessage } from "@/lib/inventory";

function toApi(p: any) {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: p.price,
    mrp: p.mrp,
    images: JSON.parse(p.images as string),
    category: p.category,
    brand: p.brand,
    stock: p.stock,
    lowStockThreshold: p.lowStockThreshold ?? undefined,
    rating: p.rating,
    reviews: p.numReviews,
    tag: p.tag ?? undefined,
  };
}

// GET: full server cart. POST: merge [{productId, qty}] (keeps max qty). DELETE ?productId= or all.
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ items: [] });
  const rows = await prisma.cartItem.findMany({
    where: { userId: (session.user as any).id },
    include: { product: true },
  });
  return NextResponse.json({ items: rows.map((r) => ({ product: toApi(r.product), qty: r.qty })) });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const uid = (session.user as any).id;
  const { items } = await req.json();
  if (!Array.isArray(items)) return NextResponse.json({ error: "items[] required" }, { status: 400 });
  const rejected: string[] = [];
  for (const it of items.slice(0, 50)) {
    if (!it.productId) continue;
    const qty = Math.min(Math.max(1, Number(it.qty) || 1), 10);
    const exists = await prisma.product.findUnique({ where: { id: it.productId } });
    if (!exists) continue;
    // Server-side stock guard: the client may hold a stale `stock` from an
    // earlier fetch, so availability is always re-read here.
    const available = normalizeStock(exists.stock);
    if (available === 0) {
      rejected.push(outOfStockMessage(exists.name, 0));
      await prisma.cartItem.deleteMany({ where: { userId: uid, productId: it.productId } });
      continue;
    }
    const prev = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId: uid, productId: it.productId } },
    });
    // Clamp to live stock so a cart can never hold more units than exist.
    const target = Math.min(Math.max(prev?.qty ?? 0, qty), available, 10);
    if (target <= 0) {
      await prisma.cartItem.deleteMany({ where: { userId: uid, productId: it.productId } });
      continue;
    }
    await prisma.cartItem.upsert({
      where: { userId_productId: { userId: uid, productId: it.productId } },
      update: { qty: target },
      create: { userId: uid, productId: it.productId, qty: target },
    });
  }
  return NextResponse.json({ success: true, rejected });
}

// PUT: replace entire server cart with [{productId, qty}]
export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const uid = (session.user as any).id;
  const { items } = await req.json();
  if (!Array.isArray(items)) return NextResponse.json({ error: "items[] required" }, { status: 400 });
  const valid = await prisma.product.findMany({
    where: { id: { in: items.slice(0, 50).map((i: any) => i.productId).filter(Boolean) } },
    select: { id: true, stock: true },
  });
  const stockById = new Map(valid.map((p) => [p.id, normalizeStock(p.stock)]));
  // Drop anything that no longer exists OR that has run out of stock.
  const ok = new Set(valid.filter((p) => stockById.get(p.id)! > 0).map((p) => p.id));
  const rows = items
    .filter((i: any) => ok.has(i.productId))
    .map((i: any) => ({
      userId: uid,
      productId: i.productId,
      qty: Math.min(Math.max(1, Number(i.qty) || 1), stockById.get(i.productId)!, 10),
    }))
    .filter((r) => r.qty > 0);
  await prisma.$transaction([
    prisma.cartItem.deleteMany({ where: { userId: uid } }),
    // skipDuplicates keeps a concurrent PUT from failing on unique (userId,
    // productId) — both writers carry the same intended rows, and one of them
    // landing is correct; a 500 here previously looked like a lost edit.
    prisma.cartItem.createMany({ data: rows, skipDuplicates: true }),
  ]);
  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const uid = (session.user as any).id;
  const { searchParams } = new URL(req.url);
  const pid = searchParams.get("productId");
  if (pid) {
    await prisma.cartItem.deleteMany({ where: { userId: uid, productId: pid } });
  } else {
    await prisma.cartItem.deleteMany({ where: { userId: uid } });
  }
  return NextResponse.json({ success: true });
}

