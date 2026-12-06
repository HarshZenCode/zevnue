// Single source of truth for inventory. Every surface (product card, product
// detail, cart drawer, checkout, admin) derives availability from `stock`
// through these helpers — never by hand. `stock` is the only input; status is
// always derived, so an inconsistent "0 units but IN_STOCK" state is impossible.

export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

// Fallback used when a row has no threshold configured yet.
export const DEFAULT_LOW_STOCK_THRESHOLD = 5;

// Coerce anything (null, undefined, NaN, negative, string) into a whole unit
// count >= 0. Negative stock is treated as 0, never rendered as "Only -3 left".
export function normalizeStock(v: unknown): number {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

export function normalizeThreshold(v: unknown): number {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n) || n < 0) return DEFAULT_LOW_STOCK_THRESHOLD;
  return n;
}

// Status is a pure function of quantity. `0` is always OUT_OF_STOCK, so the
// admin UI can never persist stock=0 with an IN_STOCK label.
export function stockStatus(stock: unknown, threshold?: unknown): StockStatus {
  const s = normalizeStock(stock);
  if (s === 0) return "OUT_OF_STOCK";
  return s <= normalizeThreshold(threshold) ? "LOW_STOCK" : "IN_STOCK";
}

// The only sanctioned way to turn stock into customer-facing text.
// "Only X left" is reachable ONLY when X > 0, so "Only 0 left" cannot occur.
export function stockLabel(stock: unknown, threshold?: unknown): string {
  const s = normalizeStock(stock);
  if (s === 0) return "Out of stock";
  const t = normalizeThreshold(threshold);
  return s <= t ? `Only ${s} left` : "In stock";
}

export function isOutOfStock(stock: unknown): boolean {
  return normalizeStock(stock) === 0;
}

// Largest quantity a customer may select. Never above the live stock, and
// never above the per-line cap the pricing layer enforces.
export function maxSelectable(stock: unknown, hardCap = 10): number {
  const s = normalizeStock(stock);
  if (s === 0) return 0;
  return Math.min(s, hardCap);
}

// Server-side rejection message. Same rule as the label: no "Only 0 left".
export function outOfStockMessage(name: string, stock?: unknown): string {
  const s = normalizeStock(stock);
  if (s === 0) return `${name} is out of stock`;
  return `Only ${s} left for ${name}`;
}

// Clamp an admin-entered quantity into a safe whole unit count.
export function clampQty(v: unknown): number {
  return normalizeStock(v);
}
