import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-md mx-auto px-4 py-24 text-center">
      <div className="text-6xl">🕳️</div>
      <h1 className="font-display text-3xl font-black mt-4">Page not found</h1>
      <p className="opacity-70 text-sm mt-2">This page doesn&apos;t exist (anymore).</p>
      <Link href="/#shop" className="btn-premium inline-block mt-6">Shop Bestsellers</Link>
    </div>
  );
}
