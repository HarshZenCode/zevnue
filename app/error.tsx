"use client";
import Link from "next/link";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="max-w-md mx-auto px-4 py-24 text-center">
      <div className="text-6xl">😵</div>
      <h1 className="font-display text-3xl font-black mt-4">Oops, something broke</h1>
      <p className="opacity-70 text-sm mt-2">Don&apos;t worry, your bag is safe. Try again.</p>
      <div className="flex gap-3 justify-center mt-6">
        <button onClick={reset} className="btn-premium">Try again</button>
        <Link href="/" className="rounded-full border px-6 py-3 text-sm font-semibold">Home</Link>
      </div>
    </div>
  );
}
