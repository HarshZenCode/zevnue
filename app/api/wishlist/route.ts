import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET: server wishlist ids. POST: {ids: string[]} merge. DELETE ?productId= or all.
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ ids: [] });
  const rows = await prisma.wishlistItem.findMany({ where: { userId: (session.user as any).id } });
  return NextResponse.json({ ids: rows.map((r) => r.productId) });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const uid = (session.user as any).id;
  const { ids } = await req.json();
  if (!Array.isArray(ids)) return NextResponse.json({ error: "ids[] required" }, { status: 400 });
  for (const pid of ids.slice(0, 100)) {
    const exists = await prisma.product.findUnique({ where: { id: pid } });
    if (!exists) continue;
    await prisma.wishlistItem.upsert({
      where: { userId_productId: { userId: uid, productId: pid } },
      update: {},
      create: { userId: uid, productId: pid },
    });
  }
  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const uid = (session.user as any).id;
  const { searchParams } = new URL(req.url);
  const pid = searchParams.get("productId");
  if (pid) {
    await prisma.wishlistItem.deleteMany({ where: { userId: uid, productId: pid } });
  } else {
    await prisma.wishlistItem.deleteMany({ where: { userId: uid } });
  }
  return NextResponse.json({ success: true });
}
