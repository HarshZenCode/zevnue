"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/store/cart";

export default function OrderSuccess({ params }: { params: { id: string } }) {
  const [order, setOrder] = useState<any>(null);
  const clear = useCart((s) => s.clear);

  useEffect(() => {
    const raw = localStorage.getItem("last-order");
    if (raw) {
      setOrder(JSON.parse(raw));
      clear();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center">
      <div className="text-6xl">🎉</div>
      <h1 className="font-display text-3xl font-black mt-4">Order Confirmed!</h1>
      <p className="opacity-70 mt-2">Thanks for shopping ZEVNUE. Your order is on the way.</p>
      <div className="card-premium p-6 mt-6 text-left text-sm">
        <div className="flex justify-between"><span>Order ID</span><span className="font-mono font-bold">{params.id}</span></div>
        <div className="flex justify-between mt-1"><span>Payment</span><span className="font-bold">{order?.method || "Paid"}</span></div>
        <div className="flex justify-between mt-1"><span>Total</span><span className="font-bold">₹{order?.total ?? ""}</span></div>
      </div>
      <div className="flex gap-3 justify-center mt-6">
        <Link href="/#shop" className="btn-premium">Continue Shopping</Link>
        <Link href="/account/orders" className="rounded-full border px-6 py-3 text-sm font-semibold">Track Order</Link>
      </div>
    </div>
  );
}
