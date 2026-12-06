"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

export default function OrdersPage() {
  const [dbOrders, setDbOrders] = useState<any[]>([]);
  const [local, setLocal] = useState<any>(null);
  const { data: session } = useSession();

  useEffect(() => {
    const raw = localStorage.getItem("last-order");
    if (raw) setLocal(JSON.parse(raw));
    fetch("/api/orders")
      .then((r) => r.json())
      .then((d) => setDbOrders(d.orders || []))
      .catch(() => null);
  }, []);

  const cancel = async (id: string) => {
    if (!confirm("Cancel this order?")) return;
    const r = await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "CANCELLED" }),
    }).then((x) => x.json());
    if (r.error) return alert(r.error);
    setDbOrders((os) => os.map((o) => (o.id === id ? { ...o, status: "CANCELLED" } : o)));
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="font-display text-3xl font-black">Your Orders</h1>
      {!session && <p className="text-sm opacity-70 mt-2"><Link href="/login" className="underline font-bold">Login</Link> to sync orders across devices. Guest orders show below.</p>}
      <p className="text-xs opacity-60 mt-2">Need to cancel? Orders can be cancelled free before they ship. Returns open within 7 days of delivery — see <Link href="/shipping" className="underline font-bold">Shipping, Returns &amp; Refunds</Link>.</p>
      <div className="flex flex-col gap-4 mt-6">
        {dbOrders.map((o) => (
          <div key={o.id} className="card-premium p-5">
            <div className="flex justify-between text-sm">
              <span className="font-mono font-bold">{o.id.slice(0, 12)}...</span>
              <span className="text-xs px-2 py-1 rounded-full bg-yellow-100 text-yellow-800 font-bold">{o.status}</span>
            </div>
            <div className="text-sm opacity-70 mt-1">{o.paymentMethod} • ₹{o.total} • {new Date(o.createdAt).toLocaleDateString("en-IN")}</div>
            <div className="mt-2 flex flex-col gap-1">
              {o.items?.map((i: any) => (
                <div key={i.id} className="text-sm">• {i.name} x {i.qty} — ₹{i.price * i.qty}</div>
              ))}
            </div>
            {["PENDING", "CONFIRMED"].includes(o.status) && (
              <button onClick={() => cancel(o.id)} className="mt-3 text-xs font-bold text-red-500 hover:underline">
                Cancel order
              </button>
            )}
          </div>
        ))}
        {dbOrders.length === 0 && local && (
          <div className="card-premium p-6">
            <div className="font-bold">{local.id}</div>
            <div className="text-sm opacity-70">{local.method} • ₹{local.total}</div>
            <div className="mt-3 text-xs inline-block px-2 py-1 rounded-full bg-yellow-100 text-yellow-800 font-bold">Status: PACKING • Arrives in 3–7 days</div>
          </div>
        )}
        {dbOrders.length === 0 && !local && (
          <div className="text-center py-16 opacity-70">
            <p>No orders yet.</p>
            <Link href="/#shop" className="btn-premium inline-block mt-4">Shop Now</Link>
          </div>
        )}
      </div>
    </div>
  );
}
