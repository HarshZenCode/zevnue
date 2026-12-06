"use client";
import { signOut } from "next-auth/react";
import { useCart } from "@/lib/store/cart";
import { useWishlist } from "@/lib/store/wishlist";

// Every Logout button calls this instead of signOut() directly.
// 1) Flush the still-authenticated user's cart/wishlist to the server now, so
//    nothing is lost if the debounced sync (1.5s) has not fired yet.
// 2) Clear local state and its ownership label, so the next account or a guest
//    never sees the previous user's items.
// Server-side saved carts are NOT deleted; the user recovers them on next login.
export async function logoutUser() {
  const cart = useCart.getState();
  try {
    if (cart.items.length) {
      await fetch("/api/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.items.map((i) => ({ productId: i.product.id, qty: i.qty })),
        }),
      });
    }
    await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: useWishlist.getState().ids }),
    });
  } catch {
    // Best-effort flush (e.g. offline): server cart may lag by the debounce
    // window, but it is never overwritten with another user's data.
  }
  cart.clear();
  useCart.getState().setOwner(null);
  useWishlist.getState().clear();
  useWishlist.getState().setOwner(null);
  await signOut();
}
