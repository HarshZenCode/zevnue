"use client";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatINR } from "@/lib/utils";

type Hit = { id: string; name: string; slug: string; price: number; category: string; image: string };

export default function SearchBox() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const router = useRouter();
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Compact icon by default; blooms open on hover/focus/typing.
  // The flex-1 spacer in the header absorbs the width change:
  // neighbours never move, only the gap shrinks.
  // Smoothness: ONE layout animation (outer width, expo-out easing) +
  // GPU-only fade/slide for the text. Padding, icon size/position and
  // justification never change, so nothing snaps mid-transition.
  const grown = hovering || focused || q.trim().length > 0;

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (q.trim().length < 2) {
      setHits([]);
      setOpen(false);
      return;
    }
    timer.current = setTimeout(async () => {
      try {
        const d = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`).then((r) => r.json());
        setHits(d.results || []);
        setOpen(true);
        setActive(-1);
      } catch {
        /* ignore */
      }
    }, 250);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const go = (slug?: string) => {
    setOpen(false);
    if (slug) router.push(`/product/${slug}`);
  };

  return (
    <div
      ref={boxRef}
      className={`hidden md:block relative overflow-hidden shrink-0 transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${grown ? "w-full" : "w-10"}`}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <form
        className="flex items-center bg-[#6B6B6B] border border-white/25 rounded-full h-10 px-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (active >= 0 && hits[active]) go(hits[active].slug);
          else if (hits[0]) go(hits[0].slug);
          setQ("");
        }}
      >
        <button
          type="button"
          aria-label="Search"
          tabIndex={-1}
          onClick={() => inputRef.current?.focus()}
          className="grid place-items-center shrink-0 w-6 h-6 cursor-pointer"
        >
          <Search size={16} className="text-white/80" />
        </button>
        <input
          ref={inputRef}
          value={q}
          aria-label="Search products"
          tabIndex={grown ? 0 : -1}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => {
            setFocused(true);
            if (hits.length) setOpen(true);
          }}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, hits.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, -1));
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          className={`bg-transparent outline-none text-sm text-white placeholder:text-white/60 min-w-0 flex-1 ml-2 transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none ${grown ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-2 pointer-events-none"}`}
        />
      </form>
      {open && hits.length > 0 && (
        <div className="absolute top-11 left-0 right-0 card-premium !rounded-2xl overflow-hidden z-50 bg-white dark:bg-neutral-900">
          {hits.map((h, i) => (
            <button
              key={h.id}
              onClick={() => {
                go(h.slug);
                setQ("");
              }}
              onMouseEnter={() => setActive(i)}
              className={`w-full flex items-center gap-3 p-2.5 text-left ${i === active ? "bg-neutral-100 dark:bg-white/10" : ""}`}
            >
              <img src={h.image} alt="" className="w-10 h-10 rounded-lg object-cover" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold truncate">{h.name}</div>
                <div className="text-[11px] opacity-60">{h.category}</div>
              </div>
              <div className="text-sm font-bold">{formatINR(h.price)}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
