import { prisma } from "@/lib/prisma";
import { products } from "@/lib/data/products";

async function main() {
  const count = await prisma.product.count();
  if (count > 0) {
    console.log(`Seed skipped: ${count} products already in DB`);
    return;
  }
  for (const p of products) {
    await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        description: p.description,
        price: p.price,
        mrp: p.mrp,
        images: JSON.stringify(p.images),
        category: p.category,
        audience: p.audience === "Unisex" ? "Both" : p.audience,
        brand: p.brand,
        stock: p.stock,
        rating: p.rating,
        numReviews: p.reviews,
        tag: p.tag ?? null,
      },
    });
  }
  // Demo admin. Override with SEED_ADMIN_PASSWORD in your env before seeding.
  const bcrypt = await import("bcryptjs");
  const password = process.env.SEED_ADMIN_PASSWORD || "admin123";
  const hash = await bcrypt.hash(password, 10);
  await prisma.user.upsert({
    where: { email: "admin@zevnue.in" },
    update: { password: hash },
    create: { name: "ZEVNUE Admin", email: "admin@zevnue.in", password: hash, role: "admin" },
  });
  console.log(`Seeded ${products.length} ZEVNUE products + admin@zevnue.in (demo password: ${password})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
