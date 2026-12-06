"use client";
import { useSession } from "next-auth/react";
import { useEffect, useRef } from "react";
import { useCart, mergeCarts, mergeableLocal, type CartItem } from "@/lib/store/cart";
import { useWishlist } from "@/lib/store/wishlist";

// Syncs local cart/wishlist with the server when logged in.
// Isolation + persistence rules:
//  - The persisted store is labelled with the owning account (lastUserId).
//  - On login as user X: merge local into server ONLY if the local data belongs
//    to X or is a guest cart (label null). If it belongs to another user Y,
//    drop it and replace with X's server cart — never merge Y into X.
//  - If the server cart cannot be read (network/server error), ABORT the sync:
//    never claim the server cart is empty and never PUT an empty list, so a
//    transient failure cannot erase the user's saved cart.
//  - The user identity is re-checked after every await; a response that arrives
//    after the account changed is discarded, so a delayed response for Account
//    A can never populate or overwrite Account B's cart or server cart.
//  - Pushes are disabled while the local state is unlabelled (guest / cleared
//    on logout), so logout can never schedule an empty-cart write.
//  - On logout (lib/logout.ts) the local copy is cleared after a flush; saved
//    server carts are kept so the same user recovers them on their next login.
export default function CloudSync() {
  const { data: session, status } = useSession();
  const loggedIn = status === "authenticated";
  const uid = ((session?.user as any)?.id ?? undefined) as string | undefined;
  const didMerge = useRef(false);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipNextPush = useRef(false);
  // Mirrors of the live auth state, readable inside async callbacks.
  const uidRef = useRef<string | undefined>(undefined);
  uidRef.current = uid;
  const loggedInRef = useRef(false);
  loggedInRef.current = loggedIn;

  // 1) Merge on login
  useEffect(() => {
    if (!loggedIn || !uid || didMerge.current) return;
    didMerge.current = true;
    const userId = uid;
    // Aborts the sync the moment the session no longer belongs to this user.
    const still = () => loggedInRef.current && uidRef.current === userId;
    (async () => {
      try {
        // --- Cart ---
        const st = useCart.getState();
        const owner = st.lastUserId;
        // mergeable: same user's data, or a guest cart nobody logged in claimed.
        const mergeable = mergeableLocal(owner, userId);
        const localCart = mergeable ? st.items : [];
        // Baseline = the local snapshot this merge starts from. Rows the user
        // adds, edits, or removes WHILE the merge is in flight are intent and
        // must never be rolled back by the merge result.
        const baseline = localCart;
        if (!mergeable) {
          // Local items belong to a different account — they are already saved
          // server-side for that account, so discard them locally and show
          // nothing stale while the fetch is in flight.
          skipNextPush.current = true;
          st.replace([]);
        }
        if (!still()) return;
        const res = await fetch("/api/cart");
        if (!still()) return;
        // A failed read means the server cart state is UNKNOWN: do not refill
        // the UI from an empty fallback and never write an empty cart back.
        if (!res.ok) return;
        const srv = await res.json();
        if (!still()) return;
        const srvItems = ((srv.items || []) as CartItem[]).filter(
          (i: CartItem) => !!i.product && typeof i.product.id === "string"
        );

        // Reconcile at completion. `cur` includes anything the user did during
        // the merge (their intent wins); server rows the user removed (existed
        // in baseline but not cur) are dropped; server-only rows are added.
        const cur = useCart.getState().items;
        const curIds = new Set(cur.map((i) => i.product.id));
        const baseIds = new Set(baseline.map((i) => i.product.id));
        const removedByUser = Array.from(baseIds).filter((id) => !curIds.has(id));
        const display = srvItems.filter((i: CartItem) => !removedByUser.includes(i.product.id));
        const finalItems = mergeCarts(display, cur);
        skipNextPush.current = true;
        useCart.getState().replace(finalItems);
        useCart.getState().setOwner(userId);

        if (mergeable && (baseline.length > 0 || cur.length > 0 || removedByUser.length > 0)) {
          // Push the user's intent ADDITIVELY (server upserts, keeps max qty).
          // A blind full overwrite here can race the previous session's flush
          // and restore stale rows.
          if (cur.length > 0) {
            await fetch("/api/cart", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ items: finalItems.map((i) => ({ productId: i.product.id, qty: i.qty })) }),
            }).catch(() => null);
          }
          for (const pid of removedByUser) {
            await fetch(`/api/cart?productId=${pid}`, { method: "DELETE" }).catch(() => null);
          }
        }

        // --- Wishlist --- (same ownership rules)
        if (!still()) return;
        const w = useWishlist.getState();
        const wMergeable = mergeableLocal(w.lastUserId, userId);
        const wBaseline = wMergeable ? w.ids : [];
        if (!wMergeable) w.setIds([]);
        const resW = await fetch("/api/wishlist");
        if (!still()) return;
        if (!resW.ok) return;
        const srvW = await resW.json();
        if (!still()) return;
        const wCur = useWishlist.getState().ids;
        const srvIds: string[] = Array.isArray(srvW.ids) ? srvW.ids : [];
        const curWIds = new Set(wCur);
        const baseWIds = new Set(wBaseline);
        // Same intent reconciliation as the cart: keep the user's changes made
        // during the merge, include server-only rows, drop user-removed ones.
        const wUnion = Array.from(
          new Set([
            ...srvIds.filter((id) => !baseWIds.has(id) || curWIds.has(id)),
            ...wCur,
          ])
        );
        useWishlist.getState().setIds(wUnion);
        useWishlist.getState().setOwner(userId);
        if (wMergeable && (wBaseline.length > 0 || wUnion.length > 0)) {
          await fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ids: wUnion }),
          }).catch(() => null);
          for (const pid of wBaseline.filter((id) => !curWIds.has(id))) {
            await fetch(`/api/wishlist?productId=${pid}`, { method: "DELETE" }).catch(() => null);
          }
        }
      } catch {
        /* offline — keep current local state; retry happens on next login */
      }
    })();
  }, [loggedIn, uid]);

  // 2) Push cart changes (debounced), skip the merge-triggered replace
  const items = useCart((s) => s.items);
  useEffect(() => {
    if (!loggedIn || !didMerge.current) return;
    if (skipNextPush.current) {
      skipNextPush.current = false;
      return;
    }
    // An unlabelled local cart (guest mode / after logout clearing) must never
    // be pushed: there is no authenticated owner, and a write here would be an
    // empty-cart overwrite or a leak into the next account.
    const owner = useCart.getState().lastUserId;
    if (!owner || owner !== uid) return;
    if (pushTimer.current) clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(() => {
      // Re-check on fire: the account may have switched or logged out while
      // the debounce was pending; never push under a different (or no) owner.
      const cur = useCart.getState();
      if (!cur.lastUserId || cur.lastUserId !== owner) return;
      fetch("/api/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: cur.items.map((i) => ({ productId: i.product.id, qty: i.qty })) }),
      }).catch(() => null);
    }, 1500);
    return () => {
      if (pushTimer.current) clearTimeout(pushTimer.current);
    };
  }, [items, loggedIn, uid]);

  // 3) Push wishlist changes: add new, delete removed
  const ids = useWishlist((s) => s.ids);
  const prevIds = useRef<string[]>([]);
  useEffect(() => {
    if (!loggedIn || !didMerge.current) return;
    // Same owner guard as the cart push.
    const owner = useWishlist.getState().lastUserId;
    if (!owner || owner !== uid) return;
    const prev = prevIds.current;
    prevIds.current = ids;
    if (prev.length === 0 && ids.length === 0) return;
    const removed = prev.filter((x) => !ids.includes(x));
    fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    }).catch(() => null);
    removed.forEach((pid) => fetch(`/api/wishlist?productId=${pid}`, { method: "DELETE" }).catch(() => null));
  }, [ids, loggedIn, uid]);

  useEffect(() => {
    if (!loggedIn) didMerge.current = false;
  }, [loggedIn]);

  // 4) Drop bag/wishlist items whose product was deleted by admin. Filtering
  //    only removes ids matching the product list; it never cross-writes.
  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((d) => {
        if (!Array.isArray(d.products) || d.products.length === 0) return;
        const ids = new Set((d.products as { id: string }[]).map((p) => p.id));
        const cart = useCart.getState();
        const kept = cart.items.filter((i) => ids.has(i.product.id));
        if (kept.length !== cart.items.length) cart.replace(kept);
        const w = useWishlist.getState();
        const wkept = w.ids.filter((id) => ids.has(id));
        if (wkept.length !== w.ids.length) w.setIds(wkept);
      })
      .catch(() => null);
  }, []);

  return null;
}
