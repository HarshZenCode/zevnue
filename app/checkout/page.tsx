"use client";
import { useCart, cartTotals } from "@/lib/store/cart";
import { formatINR } from "@/lib/utils";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Truck, Check, MapPin, Loader2 } from "lucide-react";
import { parseOsmAddress, geoPin as geoPinFromCoords } from "@/lib/geo";

export default function CheckoutPage() {
  const { items, coupon, couponMeta, clear } = useCart();
  const { data: session } = useSession();
  const t = cartTotals(items, coupon, couponMeta);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [address, setAddress] = useState({ name: "", phone: "", line: "", city: "", state: "", pin: "" });
  const [locating, setLocating] = useState(false);
  const [geoMsg, setGeoMsg] = useState<string | null>(null);
  const [mapPin, setMapPin] = useState<string | null>(null);
  const router = useRouter();

  // Restore an address started earlier on this device.
  useEffect(() => {
    try {
      const saved = localStorage.getItem("zevnue-draft-address");
      if (saved) setAddress(JSON.parse(saved));
    } catch {
      /* ignore broken local data */
    }
  }, []);

  const useMyLocation = () => {
    if (locating) return;
    setGeoMsg(null);
    if (!navigator.geolocation) {
      setGeoMsg("Your browser doesn't support location detection — please enter the address manually.");
      return;
    }
    setLocating(true);
    // The browser itself asks the customer for permission right here.
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          // Keep a precise map pin with the order so the delivery person can
          // open an exact location, not just the text address.
          setMapPin(geoPinFromCoords(pos.coords));
          // OpenStreetMap reverse geocoding — free, no key needed.
          const r = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&zoom=18&addressdetails=1`
          );
          const got = parseOsmAddress(await r.json());
          if (!got || (!got.line && !got.city)) {
            setGeoMsg("Found your location but couldn't read a full address — please fill the fields below.");
            return;
          }
          setAddress((a) => ({
            ...a,
            line: got.line || a.line,
            city: got.city || a.city,
            state: got.state || a.state,
            pin: got.pin || a.pin,
          }));
          setGeoMsg(null);
        } catch {
          setGeoMsg("Couldn't read your location right now — please enter the address manually.");
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        console.warn("geolocation error:", err?.code, err?.message);
        setGeoMsg(
          err && err.code === err.PERMISSION_DENIED
            ? "Location access was blocked. Allow location in your browser's site settings, then refresh and try again."
            : "Couldn't get your location — please enter the address manually."
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  };

  const placeOrder = async () => {
    setFormError(null);
    if (items.length === 0) return setFormError("Your cart is empty.");
    if (!address.name || !address.phone || !address.line || !address.city || !address.state || !address.pin)
      return setFormError("Please fill the full delivery address.");
    if (!/^[6-9]\d{9}$/.test(address.phone.replace(/\s/g, ""))) return setFormError("Enter a valid 10-digit mobile number.");
    if (!/^\d{6}$/.test(address.pin.replace(/\s/g, ""))) return setFormError("Enter a valid 6-digit pincode.");
    setLoading(true);
    try {
      // Totals are recomputed on the server from DB prices — nothing sent by
      // the browser is trusted as a price.
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.product.id, qty: i.qty })),
          address: { ...address, geo: mapPin },
          coupon,
          paymentMethod: "COD",
        }),
      }).then((x) => x.json());
      if (r.error) return setFormError(r.error);
      const id = r.id || "ZX" + Date.now();
      localStorage.setItem("zevnue-draft-address", JSON.stringify(address));
      localStorage.setItem(
        "last-order",
        JSON.stringify({ id, total: t.total, method: "COD", items, address })
      );
      clear();
      router.push(`/order-success/${id}?method=COD`);
    } catch {
      setFormError("Could not place the order. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 grid md:grid-cols-[1fr_340px] gap-6">
      <div>
        <h1 className="font-display text-3xl font-black">Checkout</h1>
        <div className="card-premium p-6 mt-6">
          <div className="font-bold mb-3">Delivery Address</div>
          {formError && <div role="alert" className="mb-3 rounded-lg bg-red-50 text-red-600 px-3 py-2 text-xs font-semibold dark:bg-red-500/10 dark:text-red-300">{formError}</div>}
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <button
              type="button"
              onClick={useMyLocation}
              disabled={locating}
              className="flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-white/10 transition disabled:opacity-50"
            >
              {locating ? <Loader2 size={14} className="animate-spin" /> : <MapPin size={14} />}
              {locating ? "Locating…" : "📍 Use current location"}
            </button>
            <span className="text-xs opacity-60">Fills street, city, state &amp; pincode — or enter below manually</span>
          </div>
          {geoMsg && <div className="mb-3 text-xs text-amber-600 dark:text-amber-400">{geoMsg}</div>}
          {!geoMsg && mapPin && (
            <div className="mb-3 text-xs text-emerald-600 dark:text-emerald-400">
              📍 Precise GPS pin attached — the delivery person also gets your exact map location.
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Full name" value={address.name} onChange={(e) => setAddress({ ...address, name: e.target.value })} className="border rounded-xl px-3 py-2.5 text-sm bg-transparent outline-none col-span-2 md:col-span-1" />
            <input placeholder="Phone (10-digit)" value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} className="border rounded-xl px-3 py-2.5 text-sm bg-transparent outline-none" />
            <input placeholder="Address, street, landmark" value={address.line} onChange={(e) => setAddress({ ...address, line: e.target.value })} className="border rounded-xl px-3 py-2.5 text-sm bg-transparent outline-none col-span-2" />
            <input placeholder="City" value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} className="border rounded-xl px-3 py-2.5 text-sm bg-transparent outline-none" />
            <input placeholder="State (e.g., Uttar Pradesh)" value={address.state} onChange={(e) => setAddress({ ...address, state: e.target.value })} className="border rounded-xl px-3 py-2.5 text-sm bg-transparent outline-none" />
            <input placeholder="Pincode" value={address.pin} onChange={(e) => setAddress({ ...address, pin: e.target.value })} className="border rounded-xl px-3 py-2.5 text-sm bg-transparent outline-none" />
          </div>
        </div>
        <div className="card-premium p-6 mt-4">
          <div className="font-bold mb-3">Payment</div>
          <div className="border-2 border-black dark:border-white rounded-2xl p-4 flex items-center gap-3">
            <span className="text-2xl">💵</span>
            <div>
              <div className="font-bold text-sm">Cash on Delivery</div>
              <div className="text-xs opacity-70">Pay cash when your order arrives. No online payment, no fees.</div>
            </div>
          </div>
          <p className="text-xs opacity-60 mt-3">
            {session?.user?.email ? `Order updates will be linked to ${session.user.email}.` : "You're checking out as a guest. Log in to sync orders across devices."}
          </p>
        </div>
      </div>
      <div className="card-premium p-6 h-fit sticky top-24">
        <div className="font-bold">Order Summary ({items.length})</div>
        <div className="text-sm mt-3 flex flex-col gap-1">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(t.subtotal)}</span></div>
          <div className="flex justify-between text-green-600"><span>Discount</span><span>-{formatINR(t.discount)}</span></div>
          <div className="flex justify-between"><span>Shipping</span><span>{t.shipping === 0 ? "FREE" : formatINR(t.shipping)}</span></div>
          <div className="flex justify-between font-black text-lg mt-2"><span>Total</span><span>{formatINR(t.total)}</span></div>
        </div>
        <div
          className={
            "mt-3 flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold " +
            (t.freeDeliveryUnlocked
              ? "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300"
              : "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300")
          }
        >
          {t.freeDeliveryUnlocked ? <Check size={13} className="shrink-0" /> : <Truck size={13} className="shrink-0" />}
          <span>{t.freeDeliveryMessage}</span>
        </div>
        <button disabled={loading} onClick={placeOrder} className="btn-premium w-full mt-4 disabled:opacity-50">
          {loading ? "Processing..." : `Place COD Order • ${formatINR(t.total)}`}
        </button>
        <p className="text-[11px] opacity-60 text-center mt-2">
          By placing this order you agree to our <Link href="/terms" className="underline">Terms</Link>,{" "}
          <Link href="/shipping" className="underline">Shipping, Returns &amp; Refunds</Link> and{" "}
          <Link href="/privacy" className="underline">Privacy Policy</Link>. 7-day easy returns on eligible items.
        </p>
      </div>
    </div>
  );
}
