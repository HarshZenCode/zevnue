"use client";
import { useWishlist } from "@/lib/store/wishlist";
import { products as fallbackProducts, type Product } from "@/lib/data/products";
import ProductCard from "@/components/ProductCard";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function WishlistPage() {
  const ids = useWishlist((s) => s.ids);
  const [all, setAll] = useState<Product[]>(fallbackProducts);

  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.products)) setAll(d.products);
      })
      .catch(() => null);
  }, []);

  const list = all.filter((p) => ids.includes(p.id));
  // Product suggestions that fill the empty state: newest live products the
  // customer hasn't saved yet (gracefully falls back to the local data list).
  const suggestions = all
    .filter((p) => !ids.includes(p.id))
    .slice(-8)
    .reverse();
  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <h1 className="font-display text-3xl font-black">Wishlist ({list.length})</h1>
      {list.length === 0 ? (
        <div className="text-center py-8 opacity-70">
          <p className="mt-2">No saves yet. Tap the heart on any product.</p>
          <Link href="/#shop" className="btn-premium inline-block mt-4">Start Shopping</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-6">
          {list.map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
      )}
      {list.length === 0 && suggestions.length > 0 && (
        <h2 className="font-display text-xl font-black mt-10 mb-4">Customer Favorites</h2>
      )}
      {list.length === 0 && suggestions.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {suggestions.map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
      )}
    </div>
  );
}
