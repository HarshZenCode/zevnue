"use client";
import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

const CANDIDATES = [
  "/uploads/logo.png",
  "/uploads/logo.jpg",
  "/uploads/logo.webp",
  "/uploads/logo.jpeg",
  "/logo.png",
];

function findLogo(): Promise<string | null> {
  return new Promise((resolve) => {
    let i = 0;
    const tryNext = () => {
      if (i >= CANDIDATES.length) return resolve(null);
      const src = CANDIDATES[i++];
      const im = new Image();
      im.onload = () => resolve(src);
      im.onerror = () => tryNext();
      im.src = src;
    };
    tryNext();
  });
}

// Shows your uploaded shop logo (Admin → Homepage photos → Shop logo).
// Falls back to the sparkle icon — a broken-image icon can never appear.
export default function LogoMark({ size = 32 }: { size?: number }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    findLogo().then((s) => {
      if (live) setSrc(s);
    });
    return () => {
      live = false;
    };
  }, []);

  if (!src) {
    return (
      <span
        className="grid place-items-center rounded-full bg-gradient-to-tr from-fuchsia-500 via-purple-500 to-amber-300 text-white shrink-0"
        style={{ width: size, height: size }}
      >
        <Sparkles size={size * 0.5} />
      </span>
    );
  }
  return (
    <img
      src={src}
      alt="ZEVNUE logo"
      className="rounded-full object-cover shrink-0"
      style={{ width: size, height: size }}
    />
  );
}
