import { prisma } from "@/lib/prisma";
import { normalizeStock, outOfStockMessage } from "@/lib/inventory";

// Single source of truth for order money. Every total on this site is
// recomputed here from DB prices. Client-sent totals are NEVER trusted.
export const FREE_SHIP_THRESHOLD = 499;
export const SHIP_FEE = 75;
export const MAX_QTY = 10;

const LEGACY_COUPONS: Record<string, { kind: string; value: number; minOrder: number }> = {
  SAVE10: { kind: "PERCENT", value: 10, minOrder: 0 },
  FLAT50: { kind: "FLAT", value: 50, minOrder: 0 },
  ZEVNUE20: { kind: "PERCENT", value: 20, minOrder: 0 },
};

export type PricedLine = { productId: string; name: string; price: number; qty: number; image: string | null };

export class PricingError extends Error {
  status = 400;
}

function fail(msg: string): never {
  throw new PricingError(msg);
}

async function resolveCoupon(code: string, subtotal: number) {
  const c = String(code || "").trim().toUpperCase();
  if (!c) return { code: null as string | null, discount: 0 };
  let kind = "";
  let value = 0;
  let minOrder = 0;
  try {
    const row = await prisma.coupon.findUnique({ where: { code: c } });
    if (row && row.active) {
      kind = row.kind;
      value = row.value;
      minOrder = row.minOrder;
    }
  } catch {
    /* DB down, try legacy list below */
  }
  if (!kind && LEGACY_COUPONS[c]) {
    kind = LEGACY_COUPONS[c].kind;
    value = LEGACY_COUPONS[c].value;
    minOrder = LEGACY_COUPONS[c].minOrder;
  }
  if (!kind) fail("Invalid coupon");
  if (subtotal < minOrder) fail("Coupon needs minimum order");
  let discount = 0;
  if (kind === "FLAT") {
    discount = Math.min(Math.max(0, value), subtotal);
  } else {
    const pct = Math.min(Math.max(0, value), 90);
    discount = Math.round((subtotal * pct) / 100);
  }
  return { code: c, discount };
}

export async function priceCart(rawItems: any, couponCode?: string) {
  const list = Array.isArray(rawItems) ? rawItems.slice(0, 50) : [];
  const norm: { productId: string; qty: number }[] = [];
  for (const it of list) {
    const pid = it?.productId || it?.product?.id;
    if (typeof pid !== "string" || !pid) continue;
    const qty = Math.min(Math.max(1, Number(it?.qty) || 1), MAX_QTY);
    norm.push({ productId: pid, qty });
  }
  if (!norm.length) fail("Empty order");
  const rows = await prisma.product.findMany({ where: { id: { in: Array.from(new Set(norm.map((n) => n.productId))) } } });
  const byId = new Map(rows.map((p) => [p.id, p]));
  const lines: PricedLine[] = [];
  for (const n of norm) {
    const p = byId.get(n.productId);
    if (!p) continue;
    const available = normalizeStock(p.stock);
    if (available < n.qty) fail(outOfStockMessage(p.name, available));
    let images: string[] = [];
    try {
      images = JSON.parse(p.images as string);
    } catch {
      images = [];
    }
    lines.push({ productId: p.id, name: p.name, price: p.price, qty: n.qty, image: images[0] ?? null });
  }
  if (!lines.length) fail("Empty order");
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const coupon = await resolveCoupon(couponCode || "", subtotal);
  const shipping = subtotal === 0 || subtotal - coupon.discount > FREE_SHIP_THRESHOLD ? 0 : SHIP_FEE;
  const total = Math.max(0, subtotal - coupon.discount + shipping);
  return { lines, subtotal, discount: coupon.discount, shipping, total, couponCode: coupon.code };
}
