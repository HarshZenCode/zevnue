"use client";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { logoutUser } from "@/lib/logout";
import { useWishlist } from "@/lib/store/wishlist";
import { AnimatePresence, motion } from "framer-motion";
import {
  MoreVertical,
  User,
  Package,
  Heart,
  Settings,
  LifeBuoy,
  Truck,
  Info,
  ShieldCheck,
  FileText,
  LogIn,
  LogOut,
  X,
  Sun,
  Moon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";

function GroupLabel({ children }: { children: string }) {
  return <div className="px-3 pt-3 pb-1 text-[10px] font-bold tracking-widest opacity-50">{children}</div>;
}

function Item({
  href,
  onClick,
  icon,
  label,
  badge,
  danger,
}: {
  href?: string;
  onClick?: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: number;
  danger?: boolean;
}) {
  const cls = `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm min-h-[44px] text-left transition-colors hover:bg-neutral-100 dark:hover:bg-white/10 ${danger ? "text-red-500" : ""}`;
  const inner = (
    <>
      <span className="opacity-70 shrink-0">{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {typeof badge === "number" && badge > 0 && (
        <span className="min-w-5 h-5 px-1 text-[11px] grid place-items-center rounded-full bg-pink-600 text-white font-bold">
          {badge}
        </span>
      )}
    </>
  );
  if (href) {
    return (
      <Link href={href} role="menuitem" onClick={onClick} className={cls}>
        {inner}
      </Link>
    );
  }
  return (
    <button role="menuitem" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

// Compact "More" menu: theme, account, support + info links.
// Auth-aware: guests see Login/Sign up, members see Profile/Orders/Logout.
export default function MoreMenu() {
  const [open, setOpen] = useState(false);
  const { data: session } = useSession();
  const wishCount = useWishlist((s) => s.ids.length);
  const boxRef = useRef<HTMLDivElement>(null);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const isDark = theme === "dark";

  useEffect(() => setMounted(true), []);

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
  }, [open ]);

  const close = () => setOpen(false);
  const logged = !!session?.user;

  return (
    <div ref={boxRef} className="relative">
      <button
        aria-label="More options"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((o) => !o)}
        className="w-8 h-8 sm:w-9 sm:h-9 grid place-items-center rounded-full bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 transition"
      >
        {open ? <X size={18} /> : <MoreVertical size={18} />}
      </button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40 cursor-default" onClick={close} aria-hidden="true" />
            <motion.div
              role="menu"
              aria-label="More options"
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-11 z-50 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-2xl p-2 max-h-[70vh] overflow-auto"
            >
              <GroupLabel>Account</GroupLabel>
              {logged ? (
                <>
                  <Item href="/account/orders" onClick={close} icon={<User size={16} />} label="Profile" />
                  <Item href="/account/orders" onClick={close} icon={<Package size={16} />} label="My Orders" />
                  <Item href="/wishlist" onClick={close} icon={<Heart size={16} />} label="Wishlist" badge={wishCount} />
                </>
              ) : (
                <>
                  <Item href="/login" onClick={close} icon={<LogIn size={16} />} label="Login" />
                  <Item href="/register" onClick={close} icon={<User size={16} />} label="Sign Up" />
                  <Item href="/wishlist" onClick={close} icon={<Heart size={16} />} label="Wishlist" badge={wishCount} />
                </>
              )}

              <GroupLabel>Preferences</GroupLabel>
              <Item href="/settings" onClick={close} icon={<Settings size={16} />} label="Settings" />
              {mounted && (
                <Item
                  onClick={() => setTheme(isDark ? "light" : "dark")}
                  icon={isDark ? <Sun size={16} /> : <Moon size={16} />}
                  label={isDark ? "Light Mode" : "Dark Mode"}
                />
              )}

              <GroupLabel>Support</GroupLabel>
              <Item href="/help" onClick={close} icon={<LifeBuoy size={16} />} label="Help & Support" />
              <Item href="/shipping" onClick={close} icon={<Truck size={16} />} label="Shipping, Returns & Refunds" />

              <GroupLabel>Information</GroupLabel>
              <Item href="/about" onClick={close} icon={<Info size={16} />} label="About ZEVNUE" />
              <Item href="/privacy" onClick={close} icon={<ShieldCheck size={16} />} label="Privacy Policy" />
              <Item href="/terms" onClick={close} icon={<FileText size={16} />} label="Terms & Conditions" />

              {logged && (
                <>
                  <div className="border-t border-neutral-200 dark:border-white/10 my-1" />
                  <Item onClick={() => { close(); logoutUser(); }} icon={<LogOut size={16} />} label="Logout" danger />
                </>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
