import { create } from "zustand";
import { persist } from "zustand/middleware";

type WishState = {
  ids: string[];
  // Which account the local wishlist belongs to (null = guest/unclaimed), same
  // ownership label as the cart store so sync never crosses accounts.
  lastUserId: string | null;
  setOwner: (uid: string | null) => void;
  toggle: (id: string) => void;
  has: (id: string) => boolean;
  clear: () => void;
  setIds: (ids: string[]) => void;
};

export const useWishlist = create<WishState>()(
  persist(
    (set, get) => ({
      ids: [],
      lastUserId: null,
      setOwner: (uid) => set({ lastUserId: uid }),
      toggle: (id) =>
        set((s) => ({
          ids: s.ids.includes(id) ? s.ids.filter((x) => x !== id) : [...s.ids, id],
        })),
      has: (id) => get().ids.includes(id),
      clear: () => set({ ids: [] }),
      setIds: (ids) => set({ ids: Array.from(new Set(ids)) }),
    }),
    { name: "zevnue-wishlist" }
  )
);
