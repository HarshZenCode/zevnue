import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Product } from "@/lib/data/products";
import { maxSelectable } from "@/lib/inventory";

export type CartItem = {
  product: Product;
  qty: number;
};

// Single source of truth for the free-delivery rule. Every surface (hero, cart
// drawer, cart page, checkout) derives its message and shipping fee from here.
export const FREE_DELIVERY_THRESHOLD = 499;
export const SHIPPING_FEE = 75;

// Shipping is decided on the payable amount (subtotal after discount), matching
// the server-side rule in lib/orderPricing.ts.
export function shippingFor(payable: number) {
  return payable <= 0 || payable >= FREE_DELIVERY_THRESHOLD ? 0 : SHIPPING_FEE;
}

// "Add ₹XXX more for free delivery" / "Free delivery unlocked".
export function freeDeliveryMessage(payable: number) {
  if (payable <= 0 || payable >= FREE_DELIVERY_THRESHOLD) {
    return `Free delivery unlocked — on orders ${FREE_DELIVERY_THRESHOLD}+`;
  }
  return `Add ${FREE_DELIVERY_THRESHOLD - payable} more for free delivery`;
}

type CartState = {
  items: CartItem[];
  isOpen: boolean;
  coupon: string | null;
  couponMeta: { kind: string; value: number } | null;
  // Which account the local items belong to (null = guest/unclaimed). Used by
  // CloudSync to decide safe merge vs strict replace so one user's cart can
  // never leak into another user's cart.
  lastUserId: string | null;
  setOwner: (uid: string | null) => void;
  setOpen: (v: boolean) => void;
  add: (p: Product, qty?: number) => void;
  remove: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
  replace: (items: CartItem[]) => void;
  applyCoupon: (code: string, subtotal: number) => Promise<{ ok: boolean; error?: string }>;
  removeCoupon: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      coupon: null,
      couponMeta: null,
      lastUserId: null,
      setOwner: (uid) => set({ lastUserId: uid }),
      setOpen: (v) => set({ isOpen: v }),
      add: (p, qty = 1) =>
        set((s) => {
          // Never let an out-of-stock product into the cart, and never let a
          // line exceed what is actually on hand.
          const cap = maxSelectable(p.stock);
          if (cap <= 0) return {};
          const ex = s.items.find((i) => i.product.id === p.id);
          if (ex) {
            return {
              items: s.items.map((i) =>
                i.product.id === p.id ? { ...i, qty: Math.min(i.qty + qty, cap, 10) } : i
              ),
              isOpen: true,
            };
          }
          return {
            items: [...s.items, { product: p, qty: Math.min(Math.max(1, qty), cap, 10) }],
            isOpen: true,
          };
        }),
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.product.id !== id) })),
      setQty: (id, qty) =>
        set((s) => ({
          items:
            qty <= 0
              ? s.items.filter((i) => i.product.id !== id)
              : s.items.map((i) =>
                  i.product.id === id
                    ? { ...i, qty: Math.min(qty, maxSelectable(i.product.stock), 10) }
                    : i
                ),
        })),
      clear: () => set({ items: [], coupon: null, couponMeta: null }),
      replace: (items) => set({ items }),
      applyCoupon: async (code, subtotal) => {
        const c = code.trim().toUpperCase();
        if (!c) return { ok: false, error: "Enter a code" };
        try {
          const r = await fetch("/api/coupons/validate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code: c, subtotal }),
          }).then((x) => x.json());
          if (!r.valid) return { ok: false, error: r.error || "Invalid coupon" };
          set({ coupon: r.code, couponMeta: { kind: r.kind, value: r.value } });
          return { ok: true };
        } catch {
          return { ok: false, error: "Could not check coupon. Try again." };
        }
      },
      removeCoupon: () => set({ coupon: null, couponMeta: null }),
    }),
    { name: "zevnue-cart" }
  )
);

// Isolation rule: local data may only be merged into a server cart when it
// belongs to the same user, or is an unclaimed guest cart (owner null).
// Anything labelled to another account must be dropped, never merged. An
// undefined label means pre-fix legacy data of unknown ownership, so it is
// discarded (the owner recovers their saved cart from the server instead).
export function mergeableLocal(owner: string | null | undefined, uid: string | null | undefined): boolean {
  if (!uid) return false;
  return owner === uid || owner === null;
}

// Pure merge used by CloudSync (login): server rows wins on identity, then
// local rows raise qty to the max of both. Exported so it can be unit-tested.
export function mergeCarts(server: CartItem[], local: CartItem[]): CartItem[] {
  const map = new Map<string, CartItem>();
  for (const i of server) map.set(i.product.id, i);
  for (const i of local) {
    const ex = map.get(i.product.id);
    map.set(i.product.id, ex ? { ...ex, qty: Math.max(ex.qty, i.qty) } : i);
  }
  return Array.from(map.values());
}

export function cartTotals(items: CartItem[], coupon: string | null, meta?: { kind: string; value: number } | null) {  const subtotal = items.reduce((a, i) => a + i.product.price * i.qty, 0);
  const mrpTotal = items.reduce((a, i) => a + i.product.mrp * i.qty, 0);
  let discount = 0;
  if (coupon && meta) {
    discount = meta.kind === "FLAT" ? Math.min(meta.value, subtotal) : Math.round((subtotal * meta.value) / 100);
  } else if (coupon === "SAVE10") discount = Math.round(subtotal * 0.1);
  else if (coupon === "FLAT50") discount = Math.min(50, subtotal);
  else if (coupon === "ZEVNUE20") discount = Math.round(subtotal * 0.2);
  const shipping = shippingFor(subtotal - discount);
  const tax = Math.round((subtotal - discount) * 0.0); // inclusive
  const total = Math.max(0, subtotal - discount + shipping);
  const payable = subtotal - discount;
  return {
    subtotal,
    mrpTotal,
    discount,
    shipping,
    tax,
    total,
    savings: mrpTotal - subtotal + discount,
    freeDeliveryUnlocked: shippingFor(payable) === 0,
    freeDeliveryMessage: freeDeliveryMessage(payable),
  };
}
