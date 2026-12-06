import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_: Request, { params }: { params: { slug: string } }) {
  try {
    const product = await prisma.product.findUnique({ where: { slug: params.slug } });
    if (!product) return NextResponse.json({ reviews: [], rating: 0, count: 0 });
    const reviews = await prisma.review.findMany({
      where: { productId: product.id },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
    return NextResponse.json({
      reviews: reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        name: r.user.name || "ZEVNUE fan",
        date: r.createdAt,
      })),
      rating: product.rating,
      count: product.numReviews,
    });
  } catch (e) {
    return NextResponse.json({ reviews: [], rating: 0, count: 0 });
  }
}

export async function POST(req: Request, { params }: { params: { slug: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Login to review" }, { status: 401 });
  try {
    const { rating, comment } = await req.json();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return NextResponse.json({ error: "Rating 1-5 required" }, { status: 400 });
    const product = await prisma.product.findUnique({ where: { slug: params.slug } });
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });
    const uid = (session.user as any).id;
    await prisma.review.upsert({
      where: { id: `${uid}_${product.id}` },
      update: { rating, comment: typeof comment === "string" ? comment.slice(0, 500) || null : null },
      create: {
        id: `${uid}_${product.id}`,
        rating,
        comment: typeof comment === "string" ? comment.slice(0, 500) || null : null,
        userId: uid,
        productId: product.id,
      },
    });
    const agg = await prisma.review.aggregate({
      where: { productId: product.id },
      _avg: { rating: true },
      _count: true,
    });
    await prisma.product.update({
      where: { id: product.id },
      data: { rating: Math.round((agg._avg.rating || rating) * 10) / 10, numReviews: agg._count },
    });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: "Could not save review" }, { status: 500 });
  }
}
