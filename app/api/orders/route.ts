import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { priceCart, PricingError } from "@/lib/orderPricing";
import { outOfStockMessage } from "@/lib/inventory";

// POST {items:[{productId,qty}], address, coupon}
// Cash on Delivery only. Totals are ALWAYS recomputed from DB prices — the
// client is never trusted with money.
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const priced = await priceCart(body?.items, body?.coupon);
    const session = await getServerSession(authOptions);
    const a = body?.address || {};
    const str = (v: any, n: number) => (typeof v === "string" ? v.slice(0, n) : null);
    const order = await prisma.$transaction(async (tx) => {
      // Claim stock FIRST with a conditional update. `updateMany` applies the
      // `stock >= qty` guard atomically inside the database, so two customers
      // racing for the last unit cannot both win: the loser's update matches
      // zero rows and the whole transaction rolls back. Reading stock and then
      // decrementing separately (the old way) allowed overselling.
      for (const l of priced.lines) {
        const claimed = await tx.product.updateMany({
          where: { id: l.productId, stock: { gte: l.qty } },
          data: { stock: { decrement: l.qty } },
        });
        if (claimed.count !== 1) {
          const cur = await tx.product.findUnique({
            where: { id: l.productId },
            select: { stock: true },
          });
          throw new PricingError(outOfStockMessage(l.name, cur?.stock));
        }
      }
      const o = await tx.order.create({
        data: {
          userId: (session?.user as any)?.id ?? null,
          total: priced.total,
          status: "PENDING",
          paymentMethod: "COD",
          paymentStatus: "PENDING",
          addressName: str(a?.name, 80),
          addressPhone: str(a?.phone, 15),
          addressLine: str(a?.line, 200),
          addressCity: str(a?.city, 60),
          addressPin: str(a?.pin, 10),
          addressState: str(a?.state, 40),
          addressGeo: str(a?.geo, 50),
          items: { create: priced.lines.map((l) => ({ productId: l.productId, name: l.name, price: l.price, qty: l.qty, image: l.image })) },
        },
        include: { items: true },
      });
      return o;
    });
    return NextResponse.json({ id: order.id, total: order.total, status: order.status, paymentStatus: order.paymentStatus });
  } catch (e: any) {
    if (e instanceof PricingError) return NextResponse.json({ error: e.message }, { status: 400 });
    return NextResponse.json({ error: "Could not place order. Please retry." }, { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ orders: [] });
    const uid = (session.user as any).id;
    const isAdmin = (session.user as any).role === "admin";
    const orders = await prisma.order.findMany({
      where: isAdmin ? {} : { userId: uid },
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json({ orders });
  } catch (e) {
    return NextResponse.json({ orders: [] });
  }
}
