export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="rounded-[2rem] h-64 bg-neutral-100 dark:bg-white/5 animate-pulse" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="card-premium overflow-hidden">
            <div className="aspect-square bg-neutral-100 dark:bg-white/5 animate-pulse" />
            <div className="p-4 flex flex-col gap-2">
              <div className="h-3 rounded bg-neutral-100 dark:bg-white/10 animate-pulse" />
              <div className="h-3 w-2/3 rounded bg-neutral-100 dark:bg-white/10 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
