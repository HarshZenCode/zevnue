"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";

const FALLBACKS = [
  "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=1200&q=80",
  "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=1200&q=80",
  "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=1200&q=80",
  "https://images.unsplash.com/photo-1611085583191-a3b181a88401?w=1200&q=80",
  "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=1200&q=80",
  "https://images.unsplash.com/photo-1508296695146-257a814070b4?w=1200&q=80",
];
const HERO_KEYS = [
  "hero_image_1",
  "hero_image_2",
  "hero_image_3",
  "hero_image_4",
  "hero_image_5",
  "hero_image_6",
] as const;
const CACHE_KEY = "zevnue-hero";
const DISPLAY_MS = 4000;
const SLIDE_PX = 60;

type Hero = Partial<Record<(typeof HERO_KEYS)[number], string>>;

function readCache(): Hero | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (typeof d.hero_image_1 === "string") return d;
  } catch {
    /* ignore */
  }
  return null;
}

function preload(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve(); // never block on broken file
    img.src = src;
  });
}

// Homepage banner carousel — change photos from Admin → Homepage photos.
// One banner at a time, auto-rotates with a subtle slide+fade.
// All photos are preloaded before anything appears: no flash, no flicker.
// Controlled by the parent (HeroSection) so the headline text can change
// in sync with every slide, using the same transition language.
export default function HeroImages({
  index,
  direction,
  onNavigate,
}: {
  index: number;
  direction: number;
  onNavigate: (next: [number, number]) => void;
}) {
  const [slides, setSlides] = useState<string[] | null>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();

  // Load settings + preload (same as before — never shows wrong photos)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const cached = readCache();
      // Start from cache (old 2-photo caches still work), fill gaps with defaults
      let urls: Record<string, string> = {};
      HERO_KEYS.forEach((k, i) => {
        urls[k] = (cached?.[k] as string) || FALLBACKS[i];
      });
      try {
        const d = await fetch("/api/settings").then((r) => r.json());
        const fresh: Record<string, string> = {};
        HERO_KEYS.forEach((k, i) => {
          fresh[k] = typeof d[k] === "string" && d[k] ? d[k] : urls[k] || FALLBACKS[i];
        });
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(fresh));
        } catch {
          /* ignore */
        }
        urls = fresh;
      } catch {
        /* offline — use cache or defaults */
      }
      const list = HERO_KEYS.map((k) => urls[k]).filter((u): u is string => typeof u === "string" && u.length > 0);
      await Promise.all(list.map(preload));
      if (!cancelled) {
        setSlides(list);
        setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const count = slides?.length ?? 0;

  const go = useCallback(
    (dir: number) => {
      if (count < 2) return;
      onNavigate([(index + dir + count) % count, dir]);
    },
    [count, index, onNavigate]
  );

  const jump = useCallback(
    (i: number) => {
      if (i === index) return;
      onNavigate([i, i > index ? 1 : -1]);
    },
    [index, onNavigate]
  );

  // Single auto-advance timer; resets on manual nav, pauses on hover.
  useEffect(() => {
    if (!ready || paused || !slides || slides.length < 2) return;
    const id = setInterval(() => go(1), DISPLAY_MS);
    return () => clearInterval(id);
  }, [ready, paused, go, index, slides]);

  if (!ready || !slides) {
    return (
      <div className="w-full" aria-hidden="true">
      <div className="rounded-xl w-full aspect-[1.72/1] bg-black/10 dark:bg-white/20 animate-pulse" />
      </div>
    );
  }

  const fadeOnly = !!reduceMotion;
  const variants = {
    enter: (d: number) => ({ x: fadeOnly ? 0 : SLIDE_PX * d, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: fadeOnly ? 0 : -SLIDE_PX * d, opacity: 0 }),
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured promotions"
      className="relative w-full aspect-[1.72/1] max-h-[78vh] overflow-hidden rounded-xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <AnimatePresence initial={false} custom={direction} mode="sync">
        <motion.img
          key={index}
          src={slides[index]}
          alt={`Featured promotion ${index + 1}`}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: fadeOnly ? 0.25 : 0.65, ease: "easeInOut" }}
          className="absolute inset-0 h-full w-full object-cover object-center"
          draggable={false}
        />
      </AnimatePresence>
      {slides.length > 1 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => jump(i)}
              aria-label={`Go to banner ${i + 1}`}
              aria-current={i === index}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === index ? "w-6 bg-black dark:bg-white" : "w-1.5 bg-black/50 dark:bg-white/50 hover:bg-black/80 dark:hover:bg-white/80"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
