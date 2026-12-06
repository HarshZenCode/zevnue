import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// POST {code, subtotal} -> {valid, code, kind, value, discount} or {valid:false, error}
export async function POST(req: Request) {
  try {
    const { code, subtotal } = await req.json();
    const c = String(code || "").trim().toUpperCase();
    // DB first
    try {
      const row = await prisma.coupon.findUnique({ where: { code: c } });
      if (row && row.active) {
        const sub = Math.round(Number(subtotal) || 0);
        if (sub < row.minOrder) {
          return NextResponse.json({ valid: false, error: `Needs min order ₹${row.minOrder}` });
        }
        const discount =
          row.kind === "FLAT" ? Math.min(Math.max(0, row.value), sub) : Math.round((sub * Math.min(Math.max(0, row.value), 90)) / 100);
        return NextResponse.json({ valid: true, code: c, kind: row.kind, value: row.value, discount });
      }
    } catch {
      /* DB down — legacy fallback below */
    }
    // Legacy hardcoded fallback (offline safety)
    const sub = Math.round(Number(subtotal) || 0);
    if (c === "SAVE10") return NextResponse.json({ valid: true, code: c, kind: "PERCENT", value: 10, discount: Math.round(sub * 0.1) });
    if (c === "FLAT50") return NextResponse.json({ valid: true, code: c, kind: "FLAT", value: 50, discount: Math.min(50, sub) });
    if (c === "ZEVNUE20") return NextResponse.json({ valid: true, code: c, kind: "PERCENT", value: 20, discount: Math.round(sub * 0.2) });
    return NextResponse.json({ valid: false, error: "Invalid coupon" });
  } catch (e) {
    return NextResponse.json({ valid: false, error: "Try again" });
  }
}
