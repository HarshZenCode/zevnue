import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const ADMIN_FLOW = ["PENDING", "CONFIRMED", "PACKING", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

// PATCH /api/orders/[id] {status}
// Admin: any status. User: may only CANCEL own PENDING/CONFIRMED order.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const { status } = await req.json();
  if (!(ADMIN_FLOW as readonly string[]).includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }
  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: { items: true },
  });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const isAdmin = (session.user as any).role === "admin";
  const uid = (session.user as any).id;
  if (!isAdmin) {
    const mine = order.userId && order.userId === uid;
    const cancellable = status === "CANCELLED" && ["PENDING", "CONFIRMED"].includes(order.status);
    if (!mine || !cancellable) {
      return NextResponse.json({ error: "Not allowed" }, { status: 403 });
    }
  }

  // Return stock once per order. Claiming `stockRestoredAt` with a
  // null-guard updateMany makes the check-and-set atomic, so an order that is
  // cancelled -> un-cancelled -> cancelled again cannot inflate inventory
  // beyond what was sold.
  const shouldRestore = status === "CANCELLED" && order.status !== "CANCELLED" && !order.stockRestoredAt;
  const updated = await prisma.order.update({ where: { id: params.id }, data: { status } });

  if (shouldRestore) {
    const claimed = await prisma.order.updateMany({
      where: { id: params.id, stockRestoredAt: null },
      data: { stockRestoredAt: new Date() },
    });
    if (claimed.count === 1) {
      await prisma.$transaction(
        order.items.map((it) =>
          prisma.product.update({
            where: { id: it.productId },
            data: { stock: { increment: it.qty } },
          })
        )
      );
    }
  }
  return NextResponse.json({ id: updated.id, status: updated.status });
}
