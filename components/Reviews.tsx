"use client";
import { Star } from "lucide-react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Review = { id: string; rating: number; comment: string | null; name: string; date: string };

export default function Reviews({ slug }: { slug: string }) {
  const { data: session } = useSession();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    fetch(`/api/products/${slug}/reviews`)
      .then((r) => r.json())
      .then((d) => setReviews(d.reviews || []))
      .catch(() => null);
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async () => {
    setLoading(true);
    setMsg("");
    const r = await fetch(`/api/products/${slug}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating, comment }),
    }).then((x) => x.json());
    setLoading(false);
    if (r.error) return setMsg(r.error);
    setComment("");
    setMsg("Thanks for the love! 💖");
    load();
  };

  return (
    <div className="mt-14">
      <h2 className="font-display text-2xl font-black">Ratings &amp; Reviews</h2>
      <div className="grid md:grid-cols-[320px_1fr] gap-6 mt-4">
        <div className="card-premium p-6 h-fit">
          <div className="font-bold text-sm">Write a review</div>
          {!session ? (
            <p className="text-sm mt-2 opacity-70">
              <Link href="/login" className="underline font-bold">Login</Link> to write a review.
            </p>
          ) : (
            <>
              <div className="flex gap-1 mt-3">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} onClick={() => setRating(s)} onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover(0)} aria-label={`${s} star`}>
                    <Star size={22} className={(hover || rating) >= s ? "fill-amber-400 text-amber-400" : "text-neutral-300"} />
                  </button>
                ))}
              </div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="How's the quality, fit, shine?"
                rows={3}
                className="w-full mt-3 border rounded-xl p-3 text-sm bg-transparent outline-none"
              />
              <button onClick={submit} disabled={loading} className="btn-premium w-full mt-3 !py-2.5 disabled:opacity-50">
                {loading ? "Posting..." : "Post review"}
              </button>
              {msg && <div className="text-xs mt-2 font-semibold">{msg}</div>}
            </>
          )}
        </div>
        <div className="flex flex-col gap-3">
          {reviews.map((r) => (
            <div key={r.id} className="card-premium p-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-fuchsia-500 to-amber-300 grid place-items-center text-white text-xs font-black">
                  {r.name[0]?.toUpperCase()}
                </div>
                <div>
                  <div className="font-bold text-sm">{r.name}</div>
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} size={12} className={r.rating >= s ? "fill-amber-400 text-amber-400" : "text-neutral-300"} />
                    ))}
                  </div>
                </div>
                <span className="ml-auto text-[11px] opacity-50">{new Date(r.date).toLocaleDateString("en-IN")}</span>
              </div>
              {r.comment && <p className="text-sm mt-2 opacity-80">{r.comment}</p>}
            </div>
          ))}
          {reviews.length === 0 && (
            <div className="card-premium p-8 text-center text-sm opacity-60">No reviews yet — be the first to write a review!</div>
          )}
        </div>
      </div>
    </div>
  );
}
