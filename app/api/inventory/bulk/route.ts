import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { clampQty } from "@/lib/inventory";

// POST /api/inventory/bulk
// { op: "increment" | "decrement" | "set", value: number, ids: string[] }
// Admin-only. Clamps every affected row so stock can never go negative, and
// returns the updated rows so the admin table can refresh without a refetch.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "admin") {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const op = String(body?.op || "");
  if (op !== "increment" && op !== "decrement" && op !== "set") {
    return NextResponse.json({ error: "op must be increment, decrement or set" }, { status: 400 });
  }

  const rawIds: unknown[] = Array.isArray(body?.ids) ? body.ids : [];
  const ids = Array.from(new Set(rawIds.filter((x): x is string => typeof x === "string" && x.length > 0))).slice(0, 200);
  if (!ids.length) return NextResponse.json({ error: "Select at least one product" }, { status: 400 });

  const value = clampQty(body?.value);
  if ((op === "increment" || op === "decrement") && !Number.isFinite(Number(body?.value))) {
    return NextResponse.json({ error: "Enter a valid quantity" }, { status: 400 });
  }

  const rows = await prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, stock: true } });
  if (!rows.length) return NextResponse.json({ error: "No matching products" }, { status: 404 });

  // Compute the new value per row, then write. Clamping happens here so a
  // decrement below zero settles at 0 instead of going negative.
  const updates = rows.map((r) => {
    const current = clampQty(r.stock);
    let next: number;
    if (op === "increment") next = current + value;
    else if (op === "decrement") next = current - value;
    else next = value;
    return { id: r.id, next: clampQty(next) };
  });

  await prisma.$transaction(
    updates.map((u) => prisma.product.update({ where: { id: u.id }, data: { stock: u.next } }))
  );

  const fresh = await prisma.product.findMany({
    where: { id: { in: updates.map((u) => u.id) } },
    select: { id: true, name: true, stock: true, lowStockThreshold: true, updatedAt: true },
  });
  const byId = new Map(fresh.map((p) => [p.id, p]));
  return NextResponse.json({
    updated: updates.map((u) => byId.get(u.id)).filter(Boolean),
    clamped: updates.filter((u) => u.next === 0 && u.next !== (op === "set" ? value : clampQty(u.next))).length,
  });
}
