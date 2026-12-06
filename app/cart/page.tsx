"use client";
import { useCart, cartTotals } from "@/lib/store/cart";
import { formatINR } from "@/lib/utils";
import Link from "next/link";
import { useState } from "react";
import { Truck, Check } from "lucide-react";

export default function CartPage() {
  const { items, setQty, remove, clear, coupon, couponMeta, applyCoupon, removeCoupon } = useCart();
  const [code, setCode] = useState("");
  const [applying, setApplying] = useState(false);
  const subtotal = items.reduce((a, i) => a + i.product.price * i.qty, 0);
  const t = cartTotals(items, coupon, couponMeta);

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="font-display text-3xl font-black">Your Bag</h1>
      {items.length === 0 ? (
        <div className="text-center py-20">
          <p className="opacity-70">Empty. Your wrist deserves better.</p>
          <Link href="/#shop" className="btn-premium inline-block mt-4">Shop Now</Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-[1fr_320px] gap-6 mt-6">
          <div className="flex flex-col gap-3">
            {items.map(({ product, qty }) => (
              <div key={product.id} className="card-premium p-4 flex gap-4">
                <img src={product.images[0]} alt={product.name} className="w-24 h-24 rounded-xl object-cover" />
                <div className="flex-1">
                  <div className="font-bold">{product.name}</div>
                  <div className="text-sm opacity-60">{product.category}</div>
                  <div className="font-black mt-1">{formatINR(product.price)}</div>
                  <div className="flex items-center gap-2 mt-2">
                    <button onClick={() => setQty(product.id, qty - 1)} className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-white/10">-</button>
                    <span className="font-bold">{qty}</span>
                    <button onClick={() => setQty(product.id, qty + 1)} className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-white/10">+</button>
                    <button onClick={() => remove(product.id)} className="ml-auto text-sm text-red-500">Remove</button>
                  </div>
                </div>
              </div>
            ))}
            <button onClick={clear} className="text-sm opacity-60 self-start">Clear cart</button>
          </div>
          <div className="card-premium p-6 h-fit sticky top-24">
            <div className="font-bold mb-3">Coupon</div>
            <div className="flex gap-2">
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Try SAVE10" className="flex-1 border rounded-full px-3 py-2 text-sm outline-none bg-transparent" />
              <button
                disabled={applying}
                onClick={async () => {
                  setApplying(true);
                  const r = await applyCoupon(code, subtotal);
                  setApplying(false);
                  if (!r.ok) alert(r.error || "Invalid coupon");
                  else setCode("");
                }}
                className="px-4 py-2 rounded-full bg-neutral-950 text-white dark:bg-white dark:text-black text-sm font-bold disabled:opacity-50"
              >
                {applying ? "..." : "Apply"}
              </button>
            </div>
            {coupon && (
              <div className="text-green-600 text-sm mt-2 font-bold">
                Applied: {coupon}{" "}
                <button onClick={removeCoupon} className="underline font-normal text-xs">remove</button>
              </div>
            )}
            <div className="mt-4 text-sm flex flex-col gap-1">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(t.subtotal)}</span></div>
              <div className="flex justify-between text-green-600"><span>Discount</span><span>-{formatINR(t.discount)}</span></div>
              <div className="flex justify-between"><span>Shipping</span><span>{t.shipping === 0 ? "FREE" : formatINR(t.shipping)}</span></div>
              <div className="flex justify-between font-black text-lg mt-2"><span>Total</span><span>{formatINR(t.total)}</span></div>
              <div className="text-xs text-green-600">You save {formatINR(t.savings)} on MRP 🎉</div>
              <div
                className={
                  "mt-3 flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold " +
                  (t.freeDeliveryUnlocked
                    ? "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300"
                    : "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300")
                }
              >
                {t.freeDeliveryUnlocked ? <Check size={13} className="shrink-0" /> : <Truck size={13} className="shrink-0" />}
                <span>{t.freeDeliveryMessage}</span>
              </div>
            </div>
            <Link href="/checkout" className="btn-premium block text-center mt-4">Checkout →</Link>
          </div>
        </div>
      )}
    </div>
  );
}
