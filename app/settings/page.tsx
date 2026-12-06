"use client";
import { useSession } from "next-auth/react";
import { logoutUser } from "@/lib/logout";
import Link from "next/link";

export default function SettingsPage() {
  const { data: session } = useSession();

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="font-display text-3xl font-black">Settings</h1>

      <h2 className="font-bold mt-8 mb-3">Account</h2>
      <div className="card-premium p-5 flex flex-col gap-2 text-sm">
        {session?.user ? (
          <>
            <div>Signed in as <span className="font-bold">{session.user.email}</span></div>
            <div className="flex gap-2 flex-wrap mt-1">
              <Link href="/account/orders" className="rounded-full border px-4 py-2 font-semibold">My Orders</Link>
              <Link href="/wishlist" className="rounded-full border px-4 py-2 font-semibold">Wishlist</Link>
              <button onClick={() => logoutUser()} className="rounded-full bg-red-500 text-white px-4 py-2 font-bold">Logout</button>
            </div>
          </>
        ) : (
          <div className="flex gap-2 flex-wrap">
            <Link href="/login" className="btn-premium !py-2">Login</Link>
            <Link href="/register" className="rounded-full border px-4 py-2 font-semibold">Sign Up</Link>
          </div>
        )}
      </div>
    </div>
  );
}
