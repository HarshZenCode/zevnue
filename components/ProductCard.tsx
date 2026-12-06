"use client";
import { Product } from "@/lib/data/products";
import { useCart } from "@/lib/store/cart";
import { useWishlist } from "@/lib/store/wishlist";
import { formatINR } from "@/lib/utils";
import { Heart, Star, Plus } from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { stockLabel, stockStatus } from "@/lib/inventory";

export default function ProductCard({ p }: { p: Product }) {
  const add = useCart((s) => s.add);
  const toggle = useWishlist((s) => s.toggle);
  const wished = useWishlist((s) => s.ids.includes(p.id));
  const [hover, setHover] = useState(false);
  const [altReady, setAltReady] = useState(false);
  const off = Math.round(((p.mrp - p.price) / p.mrp) * 100);
  const altSrc = p.images[1];
  const hasAlt = !!altSrc;

  // Preload the hover image on mount: never transition to an unloaded image.
  useEffect(() => {
    if (!altSrc) return;
    const im = new Image();
    im.onload = () => setAltReady(true);
    im.onerror = () => setAltReady(false);
    im.src = altSrc;
  }, [altSrc]);

  const showAlt = hover && hasAlt && altReady;
  // Availability is derived from `stock` only — never rendered by hand, so a
  // 0 or negative quantity can never produce "Only 0 left".
  const status = stockStatus(p.stock, p.lowStockThreshold);
  const soldOut = status === "OUT_OF_STOCK";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card-premium overflow-hidden group"
    >
      <Link
        href={`/product/${p.slug}`}
        className="block relative aspect-[4/5] md:aspect-square overflow-hidden"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
      >
        <img
          src={p.images[0]}
          alt={p.name}
          loading="lazy"
          className={`absolute inset-0 w-full h-full object-cover transition duration-500 group-hover:scale-105 pcard-xfade ${showAlt ? "opacity-0" : "opacity-100"}`}
        />
        {hasAlt && altReady && (
          <img
            src={altSrc}
            alt=""
            aria-hidden="true"
            loading="lazy"
            className={`absolute inset-0 w-full h-full object-cover transition-[opacity,filter] duration-[450ms] ease-out pcard-xfade ${showAlt ? "opacity-100 blur-0" : "opacity-0 blur-[2px]"}`}
          />
        )}
        {p.tag && (
          <span className="absolute top-3 left-3 text-[11px] font-bold px-2.5 py-1 rounded-full bg-black text-white dark:bg-white dark:text-black">
            {p.tag}
          </span>
        )}
        <span className="absolute top-2.5 right-2.5 z-10 px-2 py-[3px] rounded-lg bg-black/60 text-white text-[11px] leading-none font-bold tracking-wide backdrop-blur-[2px] border border-white/25">
          -{off}%
        </span>
      </Link>
      <div className="p-3 md:p-4">
        <div className="text-[11px] uppercase tracking-widest opacity-60">{p.category} • {p.brand}</div>
        <Link href={`/product/${p.slug}`} className="font-semibold text-[14px] md:text-[15px] leading-tight hover:underline line-clamp-1">{p.name}</Link>
        <div className="flex items-center gap-1 text-xs mt-0.5 md:mt-1">
          <Star size={12} className="fill-amber-400 text-amber-400" />
          <span className="font-bold">{p.rating}</span>
          <span className="opacity-60">({p.reviews})</span>
          <span
            className={`ml-auto text-[11px] ${
              status === "OUT_OF_STOCK"
                ? "text-neutral-500 font-bold"
                : status === "LOW_STOCK"
                  ? "text-red-500 font-bold"
                  : "text-green-600"
            }`}
          >
            {stockLabel(p.stock, p.lowStockThreshold)}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-1.5 md:mt-2">
          <span className="font-black text-lg">{formatINR(p.price)}</span>
          <span className="line-through text-sm opacity-50">{formatINR(p.mrp)}</span>
        </div>
        <div className="flex gap-1.5 mt-2 md:gap-2 md:mt-3">
          <button
            type="button"
            disabled={soldOut}
            aria-disabled={soldOut}
            onClick={() => {
              if (soldOut) return;
              add(p);
            }}
            className="flex-1 rounded-full bg-neutral-950 text-white dark:bg-white dark:text-black py-2 md:py-2.5 text-[13px] md:text-sm font-semibold flex items-center justify-center gap-1 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:opacity-40"
          >
            {soldOut ? "Out of stock" : (
              <>
                <Plus size={16} /> Add
              </>
            )}
          </button>
          <Link href={`/product/${p.slug}`} className="px-3 md:px-4 py-2 md:py-2.5 rounded-full border text-[13px] md:text-sm font-semibold">View</Link>
        </div>
      </div>
    </motion.div>
  );
}
