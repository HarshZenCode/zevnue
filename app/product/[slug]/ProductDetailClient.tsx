"use client";
import { type Product, displayAudience } from "@/lib/data/products";
import { useCart } from "@/lib/store/cart";
import { useWishlist } from "@/lib/store/wishlist";
import { formatINR } from "@/lib/utils";
import { Heart, Star, Minus, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import ProductCard from "@/components/ProductCard";
import Reviews from "@/components/Reviews";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { stockLabel, stockStatus, maxSelectable } from "@/lib/inventory";

export default function ProductDetailClient({ slug }: { slug: string }) {
  const [p, setP] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [missing, setMissing] = useState(false);
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState(0);
  const add = useCart((s) => s.add);
  const toggle = useWishlist((s) => s.toggle);
  const wished = useWishlist((s) => (p ? s.ids.includes(p.id) : false));
  const router = useRouter();

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`/api/products/${slug}`).then((x) => x.json());
        if (r.error || !r.id) return setMissing(true);
        setP(r);
        setActiveImg(0);
        const rel = await fetch(`/api/products?category=${encodeURIComponent(r.category)}`).then((x) => x.json());
        if (Array.isArray(rel.products)) {
          setRelated(rel.products.filter((x: Product) => x.slug !== slug).slice(0, 4));
        }
      } catch {
        setMissing(true);
      }
    })();
  }, [slug]);

  if (missing) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center">
        <div className="text-6xl">🕳️</div>
        <h1 className="font-display text-2xl font-black mt-4">Product not found</h1>
        <button onClick={() => router.push("/#shop")} className="btn-premium mt-6">Back to shop</button>
      </div>
    );
  }

  if (!p) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 grid md:grid-cols-2 gap-8">
        <div className="rounded-[1.5rem] aspect-square bg-neutral-100 dark:bg-white/5 animate-pulse" />
        <div className="flex flex-col gap-3">
          <div className="h-8 rounded bg-neutral-100 dark:bg-white/10 animate-pulse" />
          <div className="h-4 w-1/2 rounded bg-neutral-100 dark:bg-white/10 animate-pulse" />
          <div className="h-24 rounded bg-neutral-100 dark:bg-white/10 animate-pulse" />
        </div>
      </div>
    );
  }

  // Purchase limits come from live stock. soldOut blocks every cart action;
  // maxQty stops the stepper from exceeding what is actually available.
  const soldOut = stockStatus(p.stock, p.lowStockThreshold) === "OUT_OF_STOCK";
  const maxQty = maxSelectable(p.stock);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="grid md:grid-cols-2 gap-8">
        <div>
          <div className="rounded-[1.5rem] overflow-hidden card-premium">
            <img key={activeImg} src={p.images[activeImg] || p.images[0]} alt={p.name} className="w-full aspect-square object-cover" />
          </div>
          {p.images.length > 1 && (
            <div className="flex gap-2 mt-3">
              {p.images.map((src: string, i: number) => (
                <button
                  key={i}
                  onClick={() => setActiveImg(i)}
                  aria-label={`photo ${i + 1}`}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 ${i === activeImg ? "border-fuchsia-600" : "border-transparent opacity-70 hover:opacity-100"}`}
                >
                  <img src={src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          <div className="text-xs uppercase tracking-widest opacity-60">{p.category} • For {displayAudience((p as any).audience)} • ZEVNUE</div>
          <h1 className="font-display text-3xl md:text-4xl font-black mt-1">{p.name}</h1>
          <div className="flex items-center gap-2 mt-2 text-sm">
            <Star size={14} className="fill-amber-400 text-amber-400" />
            <span className="font-bold">{p.rating}</span>
            <span className="opacity-60">{p.reviews} reviews</span>
            <span
              className={`font-semibold ${
                stockStatus(p.stock, p.lowStockThreshold) === "OUT_OF_STOCK"
                  ? "text-neutral-500"
                  : stockStatus(p.stock, p.lowStockThreshold) === "LOW_STOCK"
                    ? "text-red-500"
                    : "text-green-600"
              }`}
            >
              • {stockLabel(p.stock, p.lowStockThreshold)}
            </span>
          </div>
          <div className="flex items-baseline gap-2 mt-3">
            <span className="text-3xl font-black">{formatINR(p.price)}</span>
            <span className="line-through opacity-50">{formatINR(p.mrp)}</span>
            <span className="text-green-600 font-bold text-sm">{Math.round(((p.mrp - p.price) / p.mrp) * 100)}% OFF</span>
          </div>
          <p className="mt-4 opacity-80 text-[15px]">{p.description}</p>
          <div className="flex items-center gap-3 mt-6">
            <div className="flex items-center gap-2 border rounded-full px-2 py-1.5">
              <button
                type="button"
                aria-label="decrease quantity"
                disabled={qty <= 1}
                onClick={() => setQty(Math.max(1, qty - 1))}
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-white/10 grid place-items-center disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Minus size={14} />
              </button>
              <span className="font-bold w-6 text-center">{qty}</span>
              <button
                type="button"
                aria-label="increase quantity"
                disabled={soldOut || qty >= maxQty}
                onClick={() => setQty(Math.min(maxQty, qty + 1))}
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-white/10 grid place-items-center disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Plus size={14} />
              </button>
            </div>
            <button onClick={() => toggle(p.id)} className={`w-11 h-11 grid place-items-center rounded-full border ${wished ? "bg-pink-600 text-white border-pink-600" : ""}`}>
              <Heart size={18} fill={wished ? "currentColor" : "none"} />
            </button>
          </div>
          <div className="flex gap-3 mt-4">
            <button
              type="button"
              disabled={soldOut}
              aria-disabled={soldOut}
              onClick={() => {
                if (soldOut) return;
                add(p, qty);
              }}
              className="flex-1 border rounded-full py-3 font-bold disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {soldOut ? "Out of stock" : "Add to Bag"}
            </button>
            {soldOut ? (
              <span className="flex-1 btn-premium text-center !py-3 opacity-40 cursor-not-allowed" aria-disabled="true">
                Out of stock
              </span>
            ) : (
              <Link href="/checkout" onClick={() => add(p, qty)} className="flex-1 btn-premium text-center !py-3">
                Buy Now
              </Link>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 mt-6 text-center text-xs">
            <div className="rounded-xl bg-neutral-50 dark:bg-white/5 p-3">🚚 Free delivery ₹499+</div>
            <div className="rounded-xl bg-neutral-50 dark:bg-white/5 p-3">💵 COD Available</div>
            <div className="rounded-xl bg-neutral-50 dark:bg-white/5 p-3">↩️ 7-day returns</div>
          </div>
        </div>
      </div>
      <h2 className="font-display text-2xl font-black mt-14 mb-4">You may also like</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {related.map((r) => (
          <ProductCard key={r.id} p={r} />
        ))}
      </div>
      <Reviews slug={slug} />
    </div>
  );
}
