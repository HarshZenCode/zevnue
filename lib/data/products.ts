export type Audience = "Men" | "Women" | "Both";

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  mrp: number;
  images: string[];
  category: "Bracelets" | "Rings" | "Necklaces" | "Earrings" | "Combos" | "Glasses" | "Miscellaneous";
  // "Both" = single row shown in Men AND Women. "Unisex" is a legacy DB alias for "Both".
  audience: Audience | "Unisex";
  brand: string;
  stock: number;
  /** At or below this quantity the UI shows "Only X left". */
  lowStockThreshold?: number;
  rating: number;
  reviews: number;
  tag?: "Bestseller" | "New" | "Limited";
};

// Shop filters — only these three are visible in UI. No Unisex.
export const AUDIENCE_FILTERS = ["All", "Men", "Women"] as const;

// Legacy "Unisex" rows are treated exactly like "Both" (shared).
export function isSharedAudience(a?: string | null): boolean {
  return a === "Both" || a === "Unisex";
}

export function normalizeAudience(a: unknown): Audience {
  if (a === "Men" || a === "Women") return a;
  return "Both";
}

// Display helper — never surfaces "Unisex" in UI.
export function displayAudience(a?: string | null): string {
  if (a === "Men") return "Men";
  if (a === "Women") return "Women";
  return "Men + Women";
}

export function matchesAudience(productAudience: string | null | undefined, filter: string): boolean {
  if (filter === "All") return true;
  if (filter === "Men") return productAudience === "Men" || isSharedAudience(productAudience);
  if (filter === "Women") return productAudience === "Women" || isSharedAudience(productAudience);
  // Backward compat: explicit Both/Unisex filter shows shared only
  if (filter === "Both" || filter === "Unisex") return isSharedAudience(productAudience);
  return (productAudience || "Both") === filter;
}

export const products: Product[] = [
  {
    id: "2",
    name: "Midnight Onyx Ring",
    slug: "midnight-onyx-ring",
    description: "Black onyx statement ring with gold finish. Waterproof, sweatproof, gym-safe.",
    price: 699,
    mrp: 1299,
    images: ["https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&h=1000&q=85&sat=-18&con=4"],
    category: "Rings",
    audience: "Men",
    brand: "ZEVNUE",
    stock: 30,
    rating: 4.9,
    reviews: 205,
    tag: "Limited",
  },
  {
    id: "3",
    name: "Pearl Charm Stack - Set of 3",
    slug: "pearl-charm-stack",
    description: "Set of 3 beaded + pearl bracelets. Coquette / clean girl aesthetic approved.",
    price: 599,
    mrp: 1199,
    images: ["https://images.unsplash.com/photo-1611085583191-a3b181a88401?auto=format&fit=crop&w=800&h=1000&q=85&sat=-18&con=4"],
    category: "Bracelets",
    audience: "Women",
    brand: "ZEVNUE",
    stock: 55,
    rating: 4.7,
    reviews: 418,
    tag: "Bestseller",
  },
  {
    id: "5",
    name: "Y2K Butterfly Necklace",
    slug: "y2k-butterfly-necklace",
    description: "Viral Pinterest butterfly pendant with rhinestones. Perfect for layering.",
    price: 799,
    mrp: 1499,
    images: ["https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&h=1000&q=85&sat=-18&con=4"],
    category: "Necklaces",
    audience: "Women",
    brand: "ZEVNUE",
    stock: 25,
    rating: 4.8,
    reviews: 521,
    tag: "Bestseller",
  },
  {
    id: "6",
    name: "Halo Hoop Earrings",
    slug: "halo-hoop-earrings",
    description: "Lightweight chunky hoops, hypoallergenic. Daily wear, 1-year color warranty.",
    price: 399,
    mrp: 799,
    images: ["https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=800&h=1000&q=85&sat=-18&con=4"],
    category: "Earrings",
    audience: "Women",
    brand: "ZEVNUE",
    stock: 80,
    rating: 4.5,
    reviews: 143,
    tag: "New",
  },
  {
    id: "9",
    name: "Chrome Heart Cross Ring",
    slug: "chrome-heart-cross-ring",
    description: "Streetwear chrome cross ring, goth / opium aesthetic. Unisex.",
    price: 549,
    mrp: 1099,
    images: ["https://images.unsplash.com/photo-1620656798579-1984d9e87df7?auto=format&fit=crop&w=800&h=1000&q=85&sat=-18&con=4"],
    category: "Rings",
    audience: "Men",
    brand: "ZEVNUE",
    stock: 35,
    rating: 4.7,
    reviews: 176,
    tag: "New",
  },
  {
    id: "10",
    name: "Initial Letter Pendant",
    slug: "initial-letter-pendant",
    description: "Custom A-Z letter necklace, gold plated. Best gift for bestie.",
    price: 649,
    mrp: 1299,
    images: ["https://images.unsplash.com/photo-1602173574767-37ac01994b2a?auto=format&fit=crop&w=800&h=1000&q=85&sat=-18&con=4"],
    category: "Necklaces",
    audience: "Women",
    brand: "ZEVNUE",
    stock: 48,
    rating: 4.8,
    reviews: 234,
  },
  {
    id: "14",
    name: "Midnight Black Shades",
    slug: "midnight-black-shades",
    description: "Classic black wayfarer-style shades. Polarized, scratch-resistant, unisex streetwear staple.",
    price: 999,
    mrp: 1999,
    images: ["https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=800&h=1000&q=85&sat=-18&con=4"],
    category: "Glasses",
    audience: "Men",
    brand: "ZEVNUE",
    stock: 32,
    rating: 4.8,
    reviews: 98,
    tag: "Bestseller",
  },
  {
    id: "16",
    name: "Street Snapback Cap",
    slug: "street-snapback-cap",
    description: "Classic black snapback with embroidered ZEVNUE logo. One size, adjustable strap.",
    price: 599,
    mrp: 1199,
    images: ["https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=800&h=1000&q=85&sat=-18&con=4"],
    category: "Miscellaneous",
    audience: "Men",
    brand: "ZEVNUE",
    stock: 38,
    rating: 4.5,
    reviews: 61,
    tag: "New",
  },
  {
    id: "17",
    name: "Y2K Mini Shoulder Bag",
    slug: "y2k-mini-shoulder-bag",
    description: "Glossy mini baguette bag for phone, gloss & cash. The going-out essential.",
    price: 1099,
    mrp: 2199,
    images: ["https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&h=1000&q=85&sat=-18&con=4"],
    category: "Miscellaneous",
    audience: "Women",
    brand: "ZEVNUE",
    stock: 26,
    rating: 4.7,
    reviews: 83,
    tag: "Limited",
  },
];

export const categories = ["All", "Glasses", "Bracelets", "Rings", "Necklaces", "Earrings", "Miscellaneous", "Combos"] as const;

// Broad shop navigation. Specific product types live inside each main
// category — DB `category` values and product data are unchanged.
export const MAIN_CATEGORIES = ["All", "Jewelry", "Accessories", "Eyewear", "Bags", "Combos"] as const;

export const CATEGORY_MAP: Record<string, string[]> = {
  Jewelry: ["Rings", "Bracelets", "Necklaces", "Earrings"],
  Accessories: ["Watches", "Wallets", "Belts", "Miscellaneous"],
  Eyewear: ["Glasses"],
  Bags: ["Bags"],
  Combos: ["Combos"],
};
