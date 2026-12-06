/**
 * Turns an OpenStreetMap reverse-geocode reply (nominatim) into the checkout
 * address fields. Pure + unit-tested so the checkout button stays trivial.
 * Returns null when the payload has no usable address object.
 */
export interface ParsedGeoAddress {
  line: string;
  city: string;
  state: string;
  pin: string;
}

function first(o: unknown, keys: string[]): string {
  const obj = o as Record<string, unknown> | null;
  if (!obj) return "";
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return "";
}

export function parseOsmAddress(data: unknown): ParsedGeoAddress | null {
  const a = (data as { address?: Record<string, unknown> })?.address;
  if (!a || typeof a !== "object") return null;

  let line = [
    first(a, ["house_number"]),
    first(a, ["road"]),
    first(a, ["neighbourhood", "suburb", "quarter", "city_district", "residential"]),
    first(a, ["hamlet", "village", "borough"]),
  ]
    .filter(Boolean)
    .join(", ");
  // Fallback: first two segments of the display name (zoom can lack a road).
  if (!line) {
    const dn = (data as { display_name?: string })?.display_name || "";
    line = dn.split(",").slice(0, 2).join(",").trim();
  }

  const city = first(a, ["city", "town", "village", "municipality", "state_district", "county"]);
  const state = first(a, ["state"]);
  const rawPin = first(a, ["postcode", "pincode"]).replace(/\D/g, "");
  const pin = rawPin.slice(-6); // Indian pincodes are 6 digits

  return { line, city, state, pin };
}

/**
 * Normalises the browser's GPS fix into the compact string we store on the
 * order ("lat,lng", ≤6 decimals — ~11 cm precision, well beyond door level).
 * Returns null when the fix is unusable (missing/non-finite numbers).
 */
export function geoPin(
  coords: { latitude: number; longitude: number; accuracy?: number } | null | undefined
): string | null {
  const lat = Number(coords?.latitude);
  const lng = Number(coords?.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  const f = (n: number) => n.toFixed(6).replace(/\.?0+$/, "");
  return `${f(lat)},${f(lng)}`;
}

/** Google Maps URL that drops the delivery person on the exact pin. */
export function mapsLink(geo: string | null | undefined): string | null {
  if (!geo || !/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(geo)) return null;
  return `https://maps.google.com/?q=${geo}`;
}

/**
 * The address text we hand to courier labels: the customer's own
 * line + the precise Google Maps pin link, so the delivery person can navigate
 * to the exact spot even where text addresses are vague. Capped at 250 chars
 * to stay comfortably within a courier's address field size. Pure + tested.
 */
export function addressWithPin(line: string, geo: string | null | undefined): string {
  const link = mapsLink(geo);
  if (!link) return line;
  const base = line.trim();
  return `${base} | 📍 ${link}`.slice(0, 250);
}
