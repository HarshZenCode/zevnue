"use client";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import ProductForm from "@/components/ProductForm";
import HeroEditor from "@/components/HeroEditor";
import InventoryManager from "@/components/InventoryManager";
import { displayAudience } from "@/lib/data/products";

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [nc, setNc] = useState({ code: "", kind: "PERCENT", value: "", minOrder: "" });
  const [nErr, setNErr] = useState("");
  const isAdmin = (session?.user as any)?.role === "admin";

  const reloadCoupons = () => {
    fetch("/api/coupons").then((r) => r.json()).then((d) => setCoupons(d.coupons || []));
  };

  const addCoupon = async () => {
    setNErr("");
    const r = await fetch("/api/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: nc.code, kind: nc.kind, value: Number(nc.value), minOrder: Number(nc.minOrder || 0) }),
    }).then((x) => x.json());
    if (r.error) return setNErr(r.error);
    setCoupons((cs) => [r, ...cs]);
    setNc({ code: "", kind: "PERCENT", value: "", minOrder: "" });
  };

  const toggleCoupon = async (code: string, active: boolean) => {
    const r = await fetch("/api/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, active }),
    }).then((x) => x.json());
    if (!r.error) setCoupons((cs) => cs.map((c) => (c.code === code ? { ...c, active } : c)));
  };

  const delCoupon = async (code: string) => {
    if (!confirm(`Delete coupon ${code}?`)) return;
    const r = await fetch(`/api/coupons?code=${code}`, { method: "DELETE" }).then((x) => x.json());
    if (!r.error) setCoupons((cs) => cs.filter((c) => c.code !== code));
  };

  const reloadProducts = () => {
    fetch("/api/products").then((r) => r.json()).then((d) => setProducts(d.products || []));
  };

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    if (status === "authenticated" && !isAdmin) router.push("/");
    if (isAdmin) {
      fetch("/api/orders").then((r) => r.json()).then((d) => setOrders(d.orders || []));
      fetch("/api/products").then((r) => r.json()).then((d) => setProducts(d.products || []));
      reloadCoupons();
    }
  }, [status, isAdmin, router]);

  if (status === "loading") return <div className="p-10 text-center">Loading...</div>;
  if (!isAdmin) return null;

  const revenue = orders.reduce((a, o) => a + (o.status === "CANCELLED" ? 0 : o.total), 0);

  const removeProduct = async (p: any) => {
    if (!confirm(`Delete "${p.name}" permanently?`)) return;
    const r = await fetch(`/api/products/${p.slug}`, { method: "DELETE" }).then((x) => x.json());
    if (r.error) return alert(r.error);
    setProducts((ps) => ps.filter((x) => x.id !== p.id));
  };

  const setStatus = async (id: string, status: string) => {
    const r = await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }).then((x) => x.json());
    if (r.error) return alert(r.error);
    setOrders((os) => os.map((o) => (o.id === id ? { ...o, status } : o)));
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="font-display text-3xl font-black">Admin Dashboard</h1>
      <div className="grid grid-cols-3 gap-4 mt-6">
        <div className="card-premium p-5"><div className="text-xs opacity-60">Revenue</div><div className="text-2xl font-black">₹{revenue}</div></div>
        <div className="card-premium p-5"><div className="text-xs opacity-60">Orders</div><div className="text-2xl font-black">{orders.length}</div></div>
        <div className="card-premium p-5"><div className="text-xs opacity-60">Products</div><div className="text-2xl font-black">{products.length}</div></div>
      </div>
      <h2 className="font-bold text-lg mt-10 mb-3">Homepage photos</h2>
      <HeroEditor />
      <h2 className="font-bold text-lg mt-10 mb-3">Recent Orders</h2>
      <div className="flex flex-col gap-3">
        {orders.slice(0, 20).map((o) => (
          <div key={o.id} className="card-premium p-4 text-sm flex flex-wrap gap-2 items-center">
            <span className="font-mono text-xs">{o.id.slice(0, 10)}</span>
            <span className="font-bold">₹{o.total}</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-white/10">COD</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-800 font-bold">{o.status}</span>
            <span className="opacity-60 text-xs">{o.addressName} • {o.addressCity} {o.addressPin}</span>
            {(o as any).addressGeo && (
              <a
                href={`https://maps.google.com/?q=${(o as any).addressGeo}`}
                target="_blank"
                rel="noreferrer"
                title="Open the customer's exact GPS pin in Google Maps"
                className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold"
              >
                📍 Map pin
              </a>
            )}
            <select
              value={o.status}
              onChange={(e) => setStatus(o.id, e.target.value)}
              className="ml-auto text-xs font-bold border rounded-full px-2 py-1 bg-transparent"
            >
              {["PENDING", "CONFIRMED", "PACKING", "SHIPPED", "DELIVERED", "CANCELLED"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        ))}
        {orders.length === 0 && <div className="opacity-60 text-sm">No orders yet. Place a test COD order from <Link href="/checkout" className="underline">checkout</Link>.</div>}
      </div>
      <h2 className="font-bold text-lg mt-10 mb-3">Inventory</h2>
      <button onClick={() => { setEditing(null); setShowAdd((s) => !s); }} className="btn-premium !py-2.5 text-sm">
        {showAdd ? "Close" : "➕ Add product"}
      </button>
      {showAdd && (
        <ProductForm
          onSaved={(np) => {
            setProducts((ps) => [np, ...ps]);
            setShowAdd(false);
          }}
          onCancel={() => setShowAdd(false)}
        />
      )}
      <div className="mt-4">
        <InventoryManager
          products={products}
          onChange={(id, patch) => setProducts((ps) => ps.map((x) => (x.id === id ? { ...x, ...patch } : x)))}
          onEdit={(p) => setEditing(editing?.id === p.id ? null : p)}
          onDelete={removeProduct}
        />
      </div>
      {editing && (
        <div className="mt-4">
          <ProductForm
            initial={editing}
            onSaved={(up) => {
              setProducts((ps) => ps.map((x) => (x.id === up.id ? { ...x, ...up, reviews: up.numReviews ?? x.reviews } : x)));
              setEditing(null);
            }}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}
      <h2 className="font-bold text-lg mt-10 mb-3">Coupons 🏷️</h2>
      <div className="card-premium p-5">
        {nErr && <div className="text-sm text-red-500 font-semibold mb-2">{nErr}</div>}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          <input value={nc.code} onChange={(e) => setNc({ ...nc, code: e.target.value.toUpperCase() })} placeholder="CODE" className="border rounded-xl px-3 py-2 text-sm bg-transparent outline-none" />
          <select value={nc.kind} onChange={(e) => setNc({ ...nc, kind: e.target.value })} className="border rounded-xl px-3 py-2 text-sm bg-transparent">
            <option value="PERCENT">% off</option>
            <option value="FLAT">₹ flat off</option>
          </select>
          <input value={nc.value} onChange={(e) => setNc({ ...nc, value: e.target.value })} placeholder={nc.kind === "FLAT" ? "₹ amount" : "% value"} type="number" className="border rounded-xl px-3 py-2 text-sm bg-transparent outline-none" />
          <input value={nc.minOrder} onChange={(e) => setNc({ ...nc, minOrder: e.target.value })} placeholder="Min order ₹ (0 = none)" type="number" className="border rounded-xl px-3 py-2 text-sm bg-transparent outline-none" />
          <button onClick={addCoupon} className="btn-premium !py-2 text-sm">Add</button>
        </div>
        <div className="flex flex-col gap-2 mt-4">
          {coupons.map((c) => (
            <div key={c.code} className="flex items-center gap-3 text-sm border rounded-xl px-3 py-2">
              <span className="font-mono font-bold">{c.code}</span>
              <span className="opacity-70 text-xs">{c.kind === "FLAT" ? `₹${c.value} off` : `${c.value}% off`}{c.minOrder > 0 ? ` • min ₹${c.minOrder}` : ""}</span>
              <span className={`text-[11px] font-bold ${!c.active ? "opacity-50" : "text-green-600"}`}>{c.active ? "ON" : "OFF"}</span>
              <button onClick={() => toggleCoupon(c.code, !c.active)} className="ml-auto text-xs underline">{c.active ? "Disable" : "Enable"}</button>
              <button onClick={() => delCoupon(c.code)} className="text-xs font-bold text-red-500">Delete</button>
            </div>
          ))}
          {coupons.length === 0 && <div className="text-sm opacity-60">No coupons. Add one above.</div>}
        </div>
      </div>
    </div>
  );
}
