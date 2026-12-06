"use client";
import { useCart, cartTotals } from "@/lib/store/cart";
import { formatINR } from "@/lib/utils";
import { X, Trash2, Plus, Minus, Truck, Check } from "lucide-react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";

export default function CartDrawer() {
  const { items, isOpen, setOpen, setQty, remove } = useCart();
  const coupon = useCart((s) => s.coupon);
  const couponMeta = useCart((s) => s.couponMeta);
  const totals = cartTotals(items, coupon, couponMeta);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/50 z-50"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 h-full w-full max-w-md bg-white dark:bg-neutral-950 z-50 flex flex-col border-l dark:border-white/10"
          >
            <div className="p-4 flex items-center justify-between border-b dark:border-white/10">
              <div className="font-bold">Your Bag ({items.reduce((a, i) => a + i.qty, 0)})</div>
              <button onClick={() => setOpen(false)} aria-label="close"><X /></button>
            </div>
            <div className="flex-1 overflow-auto p-4 flex flex-col gap-3">
              {items.length === 0 && (
                <div className="text-center mt-20 opacity-70">
                  <div className="text-5xl">🛍️</div>
                  <div className="font-display text-xl mt-2 text-black dark:text-white">Your bag is empty</div>
                  <p className="text-sm">Add something to your bag to get started.</p>
                  <button onClick={() => setOpen(false)} className="btn-premium mt-4">Shop Bestsellers</button>
                </div>
              )}
              {items.map(({ product, qty }) => (
                <div key={product.id} className="flex gap-3 card-premium p-3">
                  <img src={product.images[0]} alt={product.name} className="w-20 h-20 rounded-xl object-cover" />
                  <div className="flex-1">
                    <div className="font-semibold text-sm">{product.name}</div>
                    <div className="text-sm font-bold mt-1">{formatINR(product.price)} <span className="line-through opacity-50 font-normal text-xs">{formatINR(product.mrp)}</span></div>
                    <div className="flex items-center gap-2 mt-2">
                      <button onClick={() => setQty(product.id, qty - 1)} className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-white/10 grid place-items-center"><Minus size={14} /></button>
                      <span className="text-sm font-bold">{qty}</span>
                      <button onClick={() => setQty(product.id, qty + 1)} className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-white/10 grid place-items-center"><Plus size={14} /></button>
                      <button onClick={() => remove(product.id)} className="ml-auto opacity-60 hover:opacity-100"><Trash2 size={16} /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {items.length > 0 && (
              <div className="p-4 border-t dark:border-white/10">
                <div className="flex justify-between text-sm mb-1"><span>Subtotal</span><span className="font-bold">{formatINR(totals.subtotal)}</span></div>
                <div className="flex justify-between text-sm mb-1"><span>Shipping</span><span>{totals.shipping === 0 ? "FREE" : formatINR(totals.shipping)}</span></div>
                <div
                  className={
                    "mb-3 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold " +
                    (totals.freeDeliveryUnlocked
                      ? "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300"
                      : "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300")
                  }
                >
                  {totals.freeDeliveryUnlocked ? <Check size={13} className="shrink-0" /> : <Truck size={13} className="shrink-0" />}
                  <span>{totals.freeDeliveryMessage}</span>
                </div>
                <div className="flex gap-2">
                  <Link href="/cart" onClick={() => setOpen(false)} className="flex-1 text-center rounded-full border py-3 text-sm font-semibold">View Cart</Link>
                  <Link href="/checkout" onClick={() => setOpen(false)} className="flex-1 text-center btn-premium !py-3">Checkout • {formatINR(totals.total)}</Link>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
