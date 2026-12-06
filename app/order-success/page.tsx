"use client";
import Link from "next/link";

// Plain confirmation URL. Real purchases land on /order-success/<order-id>,
// but Google Ads (and customers revisiting the link) need this page to exist.
export default function OrderSuccessIndex() {
  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center">
      <div className="text-6xl">🎉</div>
      <h1 className="font-display text-3xl font-black mt-4">Order Confirmed!</h1>
      <p className="opacity-70 mt-2">Thanks for shopping ZEVNUE. Your order is on the way.</p>
      <p className="opacity-60 text-sm mt-3">You can see your order details and delivery status below.</p>
      <div className="flex gap-3 justify-center mt-6">
        <Link href="/account/orders" className="btn-premium">Track Order</Link>
        <Link href="/#shop" className="rounded-full border px-6 py-3 text-sm font-semibold">Continue Shopping</Link>
      </div>
    </div>
  );
}
