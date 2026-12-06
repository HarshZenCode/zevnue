export const metadata = { title: "About ZEVNUE" };

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="font-display text-3xl font-black">About ZEVNUE</h1>
      <div className="card-premium p-6 mt-6 flex flex-col gap-4 text-[15px] opacity-90">
        <p>
          ZEVNUE is a modern accessories label from India — bracelets, rings, necklaces,
          eyewear and everyday accessories designed to survive gym sessions, rain, and ex-drama.
        </p>
        <p>
          Everything is tarnish-free, waterproof and hypoallergenic, starting at just ₹249.
          No fake luxury markups: honest prices, 7-day easy returns, and cash on delivery.
        </p>
        <p className="font-display text-xl font-bold">Wear your confidence. 🖤</p>
      </div>
    </div>
  );
}
