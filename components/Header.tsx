"use client";
import Link from "next/link";
import { Heart, ShoppingBag, Menu, X, User, ChevronDown, Package, LogOut } from "lucide-react";
import { useCart } from "@/lib/store/cart";
import { useWishlist } from "@/lib/store/wishlist";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";
import { logoutUser } from "@/lib/logout";
import SearchBox from "./SearchBox";
import MoreMenu from "./MoreMenu";

// Flipkart-style account pill: profile icon + the logged-in user's real name +
// a caret, opening a small dropdown (My Orders / Logout). The name comes from
// the session (stamped onto the JWT by lib/auth.ts). No saved name → generic
// "My Account" label; the email is only used as the hover tooltip, never as
// the displayed name.
function AccountMenu({ isAdmin }: { isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const { data: session } = useSession();
  const boxRef = useRef<HTMLDivElement>(null);
  const displayName = session?.user?.name?.trim() || "My Account";
  const email = session?.user?.email ?? "";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  const itemCls =
    "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm min-h-[44px] text-left transition-colors hover:bg-neutral-100 dark:hover:bg-white/10";

  return (
    <div ref={boxRef} className="relative">
      <button
        aria-label={`Account menu for ${displayName}`}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 transition"
      >
        <span className="w-7 h-7 grid place-items-center rounded-full bg-black text-white dark:bg-white dark:text-black shrink-0" title={email || "Account"}>
          <User size={15} />
        </span>
        <span className="max-w-[110px] truncate text-sm font-semibold">{displayName}</span>
        <ChevronDown size={14} aria-hidden="true" className={`opacity-60 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} aria-hidden="true" />
            <motion.div
              role="menu"
              aria-label="Account options"
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-11 z-50 w-56 max-w-[calc(100vw-2rem)] rounded-2xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-2xl p-2"
            >
              <Link href="/account/orders" role="menuitem" onClick={() => setOpen(false)} className={itemCls}>
                <Package size={16} className="opacity-70 shrink-0" />
                <span className="flex-1 truncate">My Orders</span>
              </Link>
              <button
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  logoutUser();
                }}
                className={`${itemCls} text-red-500`}
              >
                <LogOut size={16} className="opacity-70 shrink-0" />
                <span className="flex-1 truncate">Logout</span>
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [q, setQ] = useState("");
  const items = useCart((s) => s.items);
  const setOpen = useCart((s) => s.setOpen);
  const wishIds = useWishlist((s) => s.ids);
  const router = useRouter();
  const pathname = usePathname();
  const count = items.reduce((a, i) => a + i.qty, 0);
  const { data: session } = useSession();
  const isAdmin = (session?.user as any)?.role === "admin";
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      // Fold away while scrolling down, reveal on any upward scroll.
      if (y > lastY.current && y > 140) setHidden(true);
      else if (y < lastY.current) setHidden(false);
      lastY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setHidden(false);
    lastY.current = window.scrollY;
  }, [pathname]);

  // Auth pages get a clean, distraction-free screen — no store navigation.
  if (pathname === "/login" || pathname === "/register") return null;

  // Transparent only over the black homepage hero; solid everywhere else
  // so white text stays readable on light pages.
  const solid = scrolled || mobileOpen || pathname !== "/";

  return (
    <header
      className="sticky top-0 z-40 text-black dark:text-white transition-transform duration-300 ease-out"
      style={{ transform: hidden && !mobileOpen ? "translateY(-100%)" : "translateY(0)" }}
    >
      <div className="bg-neutral-950 text-white text-center text-[10px] sm:text-[11px] py-1.5 px-4 font-medium tracking-[0.12em]">
        FLAT 50% OFF + EXTRA 20% WITH ZEVNUE20 &nbsp;·&nbsp; FREE SHIPPING OVER ₹499
      </div>
      <div className={`transition-colors duration-300 ${solid ? "bg-white/70 dark:bg-black/70 backdrop-blur-xl border-b border-black/10 dark:border-white/10 shadow-lg" : "bg-transparent border-b border-transparent"}`}>
      <div className="max-w-7xl mx-auto px-3 sm:px-4 h-[88px] flex items-center gap-2 sm:gap-4">
        <button className="lg:hidden p-2 -ml-2" onClick={() => setMobileOpen(!mobileOpen)} aria-label="menu">
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        <Link href="/" className="flex items-center shrink-0 min-w-0 font-display text-2xl sm:text-[28px] font-black tracking-[0.16em]" aria-label="ZEVNUE home">
          ZEVNUE
        </Link>
        <nav className="hidden lg:flex items-center gap-2 text-sm font-medium ml-6">
          <Link href="/" className="px-4 py-2 rounded-xl bg-[#6B6B6B] text-white font-bold">Home</Link>
        </nav>
        <div className="hidden md:block w-44 lg:w-64 shrink-0 ml-4">
          <SearchBox />
        </div>
        <div className="flex-1" />
        <Link href="/wishlist" className="relative w-8 h-8 sm:w-9 sm:h-9 grid place-items-center rounded-full bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20">
          <Heart size={18} />
          {wishIds.length > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 text-[11px] grid place-items-center rounded-full bg-pink-600 text-white font-bold">
              {wishIds.length}
            </span>
          )}
        </Link>
        <button onClick={() => setOpen(true)} className="relative w-8 h-8 sm:w-9 sm:h-9 grid place-items-center rounded-full bg-black dark:bg-white text-white dark:text-black hover:brightness-90">
          <ShoppingBag size={18} />
          {count > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 text-[11px] grid place-items-center rounded-full bg-amber-400 text-black font-bold">
              {count}
            </span>
          )}
        </button>
        {session?.user ? (
          <div className="hidden md:flex items-center gap-2 text-sm">
            {isAdmin && <Link href="/admin" className="px-3 py-1.5 rounded-full bg-amber-400 text-black font-bold text-xs">Admin</Link>}
            <AccountMenu isAdmin={isAdmin} />
          </div>
        ) : (
          <Link href="/login" className="hidden md:block text-sm font-bold px-4 py-2 rounded-full border border-black/30 dark:border-white/30 text-black dark:text-white hover:bg-black/10 dark:hover:bg-white/10">Login</Link>
        )}
        <MoreMenu />
      </div>
      {mobileOpen && (
        <div className="lg:hidden px-4 pb-4 pt-1 flex flex-col gap-3 text-sm font-medium max-h-[70vh] overflow-auto">
          <Link href="/#shop" onClick={() => setMobileOpen(false)}>Shop All</Link>
          <Link href="/?aud=Women#shop" onClick={() => setMobileOpen(false)}>Women</Link>
          <Link href="/?aud=Men#shop" onClick={() => setMobileOpen(false)}>Men</Link>
          <Link href="/" onClick={() => setMobileOpen(false)}>Home</Link>
          <Link href="/cart" onClick={() => setMobileOpen(false)}>Cart ({count})</Link>
          <Link href="/wishlist" onClick={() => setMobileOpen(false)}>Wishlist ({wishIds.length})</Link>
          <Link href="/account/orders" onClick={() => setMobileOpen(false)}>Track Your Order</Link>
          <Link href="/shipping" onClick={() => setMobileOpen(false)} className="opacity-80">Shipping, Returns & Refunds</Link>
          <Link href="/settings" onClick={() => setMobileOpen(false)} className="opacity-80">Settings</Link>
          <Link href="/help" onClick={() => setMobileOpen(false)} className="opacity-80">Help & Support</Link>
          <Link href="/about" onClick={() => setMobileOpen(false)} className="opacity-80">About ZEVNUE</Link>
          <Link href="/privacy" onClick={() => setMobileOpen(false)} className="opacity-80">Privacy Policy</Link>
          <Link href="/terms" onClick={() => setMobileOpen(false)} className="opacity-80">Terms & Conditions</Link>
          {session?.user ? (
            <button onClick={() => { setMobileOpen(false); logoutUser(); }} className="text-left text-red-400 font-bold">Logout</button>
          ) : (
            <>
              <Link href="/login" onClick={() => setMobileOpen(false)} className="font-bold">Login</Link>
              <Link href="/register" onClick={() => setMobileOpen(false)} className="font-bold">Sign Up</Link>
            </>
          )}
        </div>
      )}
      </div>
    </header>
  );
}
