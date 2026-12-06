"use client";
import { Suspense, useEffect, useState } from "react";
import { products as fallbackProducts, type Product } from "@/lib/data/products";
import ProductCard from "@/components/ProductCard";
import HeroImages from "@/components/HeroImages";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, ShieldCheck, Truck, RotateCcw } from "lucide-react";

const TRUST = [
  { t: "Tarnish-Free Promise", d: "Sweat, perfume, rain — 1 year color warranty.", icon: <ShieldCheck size={13} />, tint: "bg-pink-100 dark:bg-pink-500/15 text-pink-600 dark:text-pink-300" },
  { t: "Cash on Delivery", d: "Pay when your order arrives. No online payment needed.", icon: <Truck size={13} />, tint: "bg-amber-100 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300" },
  { t: "7-Day Easy Returns", d: "No Qs asked. Instant refund to source.", icon: <RotateCcw size={13} />, tint: "bg-green-100 dark:bg-green-500/15 text-green-600 dark:text-green-300" },
];

function Shop() {
  const sp = useSearchParams();
  const q = sp.get("aud");
  const [aud, setAud] = useState<string>("All");
  const [list, setList] = useState<Product[]>(fallbackProducts);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (q === "Men" || q === "Women") setAud(q);
  }, [q]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    (async () => {
      try {
        const url = `/api/products?audience=${encodeURIComponent(aud)}&sort=pop`;
        const d = await fetch(url).then((r) => r.json());
        if (live && Array.isArray(d.products)) setList(d.products);
      } catch {
        /* keep last list */
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [aud]);

  return (
    <div id="shop" className="max-w-[1400px] mx-auto px-4 mt-6 md:mt-12">
      <div className="flex flex-wrap items-center gap-2">
        {(["All", "Men", "Women"] as const).map((a) => (
          <button
            key={a}
            onClick={() => setAud(a)}
            className={`px-4 py-2 rounded-full text-sm font-semibold border ${aud === a ? "bg-fuchsia-600 text-white border-fuchsia-600" : "bg-white dark:bg-white/5"}`}
          >
            {a}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4 mt-6">
        {loading
          ? Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="card-premium overflow-hidden">
                <div className="aspect-square bg-neutral-100 dark:bg-white/5 animate-pulse" />
                <div className="p-4 h-16 bg-neutral-50 dark:bg-white/5 animate-pulse" />
              </div>
            ))
          : list.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
      {!loading && list.length === 0 && (
        <div className="text-center py-20">
          <div className="text-5xl">🔍</div>
          <p className="opacity-60 mt-2">No matches for {aud !== "All" ? aud : "these filters"}.</p>
          <button
            onClick={() => {
              setAud("All");
            }}
            className="btn-premium mt-4"
          >
            Clear filter
          </button>
        </div>
      )}
    </div>
  );
}

 // One caption per banner slide — headline + badge change with every
// slideshow photo, using the same slide+fade transition language.
const HERO_COPY = [
  {
    badge: "✨ NEW ARRIVAL",
    title: ["Wear your", "vibe. Own", "the fit."],
    sub: "Bracelets, rings, glasses & combos that survive gym, rain & ex-drama. Tarnish-free from ₹249.",
  },
  {
    badge: "💍 RINGS • WATERPROOF",
    title: ["Stack it.", "Flex it.", "Own it."],
    sub: "Tarnish-free rings from ₹399. Gym, rain & sweat approved.",
  },
  {
    badge: "📿 NECKLACES • Y2K VIBES",
    title: ["Layer up.", "Glow different.", "Every day."],
    sub: "Viral pendants & chains from ₹649. Made for layering.",
  },
  {
    badge: "✨ BRACELETS • BESTSELLERS",
    title: ["Wrist game", "on point.", "Always."],
    sub: "Beaded, charm & cuff stacks from ₹249. Coquette approved.",
  },
  {
    badge: "💎 EARRINGS • DAILY WEAR",
    title: ["Lightweight.", "Hypoallergenic.", "Iconic."],
    sub: "Chunky hoops & studs from ₹399. 1-year color warranty.",
  },
  {
    badge: "🕶️ EYEWEAR • STREET STAPLE",
    title: ["Shade game", "strong.", "Always on."],
    sub: "Polarized, scratch-resistant shades from ₹999.",
  },
];

function HeroSection() {
  const [[index, direction], setIndex] = useState<[number, number]>([0, 0]);
  const [copies, setCopies] = useState(HERO_COPY);
  const reduceMotion = useReducedMotion();
  const copy = copies[index % copies.length];
  const fadeOnly = !!reduceMotion;

  // Captions are editable from Admin → Homepage photos; defaults above apply
  // until saved values load (or if the request fails).
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const d = await fetch("/api/settings").then((r) => r.json());
        if (!live) return;
        setCopies(
          HERO_COPY.map((def, i) => {
            const n = i + 1;
            const badge =
              typeof d[`hero_image_${n}_badge`] === "string" && d[`hero_image_${n}_badge`]
                ? (d[`hero_image_${n}_badge`] as string)
                : def.badge;
            const rawTitle =
              typeof d[`hero_image_${n}_title`] === "string" && d[`hero_image_${n}_title`]
                ? (d[`hero_image_${n}_title`] as string)
                : "";
            const lines = rawTitle
              .split("\n")
              .map((s: string) => s.trim())
              .filter(Boolean)
              .slice(0, 3);
            const sub =
              typeof d[`hero_image_${n}_sub`] === "string" && d[`hero_image_${n}_sub`]
                ? (d[`hero_image_${n}_sub`] as string)
                : def.sub;
            return { badge, title: lines.length ? lines : def.title, sub };
          })
        );
      } catch {
        /* keep defaults */
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  return (
    <section className="bg-white text-black dark:bg-black dark:text-white -mt-20">
      <div className="max-w-[1400px] mx-auto px-4 pt-28 pb-5 md:pt-36 md:pb-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-[0.78fr_1.6fr] gap-6 md:gap-8 items-center">
          <div className="order-2 md:order-none">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={index}
                custom={direction}
                initial={{ x: fadeOnly ? 0 : 40 * direction, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: fadeOnly ? 0 : -40 * direction, opacity: 0 }}
                transition={{ duration: fadeOnly ? 0.2 : 0.45, ease: "easeInOut" }}
              >
                <div className="inline-flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-full bg-black/10 dark:bg-white/10 border border-black/20 dark:border-white/20">
                  {copy.badge}
                </div>
                <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-black leading-[1.05] mt-4">
                  {copy.title.map((line, li) => (
                    <span key={li}>
                      {line}
                      {li < copy.title.length - 1 && <br />}
                    </span>
                  ))}
                </h1>
                <p className="mt-4 opacity-80 max-w-md">{copy.sub}</p>
              </motion.div>
            </AnimatePresence>
            <div className="hidden md:flex gap-2 sm:gap-3 mt-6">
              <Link href="#shop" className="btn-gold inline-flex items-center justify-center gap-1.5 sm:gap-2 flex-1 sm:flex-none whitespace-nowrap !px-4 !py-2.5 !text-xs sm:!px-6 sm:!py-3 sm:!text-sm text-center">Shop Bestsellers <ArrowRight size={16} /></Link>
              <Link href="#shop" className="rounded-full border border-black/30 dark:border-white/30 px-4 py-2.5 text-xs sm:px-6 sm:py-3 sm:text-sm font-semibold flex-1 sm:flex-none whitespace-nowrap text-center">Combos under ₹1299</Link>
            </div>
          </div>
          <div className="order-1 md:order-none">
            <HeroImages index={index} direction={direction} onNavigate={setIndex} />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div>
      <HeroSection />

      <Suspense fallback={null}>
        <Shop />
      </Suspense>

      {/* TRUST */}
      <section className="max-w-7xl mx-auto px-4 mt-8 md:mt-16">
        {/* Mobile: three compact title-only cards in one row */}
        <div className="md:hidden grid grid-cols-3 gap-2">
          {TRUST.map((x) => (
            <div key={x.t} className="card-premium px-2 py-2 min-w-0 grid place-items-center text-center overflow-hidden">
              <div className="font-bold text-[11px] leading-tight break-words min-w-0 w-full">{x.t}</div>
            </div>
          ))}
        </div>
        {/* Desktop: original three cards, unchanged */}
        <div className="hidden md:grid md:grid-cols-3 gap-4">
          {TRUST.map((x) => (
            <div key={x.t} className="card-premium p-6">
              <div className="font-bold">{x.t}</div>
              <div className="text-sm opacity-70 mt-1">{x.d}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
