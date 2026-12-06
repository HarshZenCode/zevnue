import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET: active coupons (public — codes visible at checkout hints)
export async function GET() {
  try {
    const rows = await prisma.coupon.findMany({ where: { active: true } });
    return NextResponse.json({ coupons: rows });
  } catch (e) {
    return NextResponse.json({ coupons: [] });
  }
}

// POST: admin creates {code, kind: PERCENT|FLAT, value, minOrder}
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "admin") {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  try {
    const b = await req.json();
    const code = String(b.code || "").trim().toUpperCase().slice(0, 20);
    if (!/^[A-Z0-9]{3,20}$/.test(code)) {
      return NextResponse.json({ error: "Code: 3-20 letters/numbers" }, { status: 400 });
    }
    const kind = b.kind === "FLAT" ? "FLAT" : "PERCENT";
    const value = Math.round(Number(b.value));
    if (!value || value < 1 || (kind === "PERCENT" && value > 90) || (kind === "FLAT" && value > 5000)) {
      return NextResponse.json({ error: "Value invalid (1-90% or 1-5000 flat)" }, { status: 400 });
    }
    const minOrder = Math.max(0, Math.round(Number(b.minOrder || 0)));
    const c = await prisma.coupon.create({ data: { code, kind, value, minOrder } });
    return NextResponse.json(c);
  } catch (e) {
    return NextResponse.json({ error: "Code already exists" }, { status: 400 });
  }
}

// PATCH: admin toggles {code, active} — DELETE ?code= removes
export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "admin") {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  const { code, active } = await req.json();
  const c = await prisma.coupon.update({ where: { code }, data: { active: !!active } });
  return NextResponse.json(c);
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "admin") {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  const code = new URL(req.url).searchParams.get("code") || "";
  await prisma.coupon.delete({ where: { code } });
  return NextResponse.json({ success: true });
}
