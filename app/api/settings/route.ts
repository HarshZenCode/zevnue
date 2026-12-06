import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const HERO_KEYS = [
  "hero_image_1",
  "hero_image_2",
  "hero_image_3",
  "hero_image_4",
  "hero_image_5",
  "hero_image_6",
] as const;

const HERO_DEFAULTS: Record<string, string> = {
  hero_image_1: "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600&q=80",
  hero_image_2: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=600&q=80",
  hero_image_3: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&q=80",
  hero_image_4: "https://images.unsplash.com/photo-1611085583191-a3b181a88401?w=600&q=80",
  hero_image_5: "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=600&q=80",
  hero_image_6: "https://images.unsplash.com/photo-1508296695146-257a814070b4?w=600&q=80",
};

// Per-slide captions (badge + 3-line headline + subtext), editable from
// Admin → Homepage photos. Title lines are stored joined with "\n".
const CAPTION_DEFAULTS: Record<string, string> = {
  hero_image_1_badge: "✨ NEW DROP • GENZ CERTIFIED",
  hero_image_1_title: "Wear your\nvibe. Own\nthe fit.",
  hero_image_1_sub: "Bracelets, rings, glasses & combos that survive gym, rain & ex-drama. Tarnish-free from ₹249.",
  hero_image_2_badge: "💍 RINGS • WATERPROOF DRIP",
  hero_image_2_title: "Stack it.\nFlex it.\nOwn it.",
  hero_image_2_sub: "Tarnish-free rings from ₹399. Gym, rain & sweat approved.",
  hero_image_3_badge: "📿 NECKLACES • Y2K CERTIFIED",
  hero_image_3_title: "Layer up.\nGlow different.\nEvery day.",
  hero_image_3_sub: "Viral pendants & chains from ₹649. Made for layering.",
  hero_image_4_badge: "✨ BRACELETS • BESTSELLERS",
  hero_image_4_title: "Wrist game\non point.\nAlways.",
  hero_image_4_sub: "Beaded, charm & cuff stacks from ₹249. Coquette approved.",
  hero_image_5_badge: "💎 EARRINGS • DAILY WEAR",
  hero_image_5_title: "Lightweight.\nHypoallergenic.\nIconic.",
  hero_image_5_sub: "Chunky hoops & studs from ₹399. 1-year color warranty.",
  hero_image_6_badge: "🕶️ EYEWEAR • STREET STAPLE",
  hero_image_6_title: "Shade game\nstrong.\nAlways on.",
  hero_image_6_sub: "Polarized, scratch-resistant shades from ₹999.",
};

const CAPTION_LIMIT = (key: string) =>
  key.endsWith("_badge") ? 60 : key.endsWith("_title") ? 150 : 220;

// GET: public hero settings (with defaults if never saved)
export async function GET() {
  try {
    const rows = await prisma.setting.findMany({
      where: { key: { in: [...HERO_KEYS, ...Object.keys(CAPTION_DEFAULTS)] } },
    });
    const map: Record<string, string> = { ...HERO_DEFAULTS, ...CAPTION_DEFAULTS };
    for (const r of rows) map[r.key] = r.value;
    return NextResponse.json(map);
  } catch (e) {
    return NextResponse.json({ ...HERO_DEFAULTS, ...CAPTION_DEFAULTS });
  }
}

// PATCH: admin saves {hero_image_1? … hero_image_6?}
export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "admin") {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  try {
    const b = await req.json();
    const out: Record<string, string> = {};
    for (const key of HERO_KEYS) {
      if (typeof b[key] !== "string") continue;
      const v = b[key].trim();
      if (!v.startsWith("http") && !v.startsWith("/uploads/")) {
        return NextResponse.json({ error: "Photo must be a link or uploaded file" }, { status: 400 });
      }
      await prisma.setting.upsert({
        where: { key },
        update: { value: v.slice(0, 500) },
        create: { key, value: v.slice(0, 500) },
      });
      out[key] = v;
    }
    for (const key of Object.keys(CAPTION_DEFAULTS)) {
      if (typeof b[key] !== "string") continue;
      const v = b[key].trim().slice(0, CAPTION_LIMIT(key));
      if (!v) {
        // cleared → revert to default
        await prisma.setting.deleteMany({ where: { key } });
        continue;
      }
      await prisma.setting.upsert({
        where: { key },
        update: { value: v },
        create: { key, value: v },
      });
      out[key] = v;
    }
    return NextResponse.json({ success: true, ...out });
  } catch (e) {
    return NextResponse.json({ error: "Could not save" }, { status: 500 });
  }
}
