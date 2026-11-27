export function MapSkeleton() {
  return (
    <div className="w-full h-72 sm:h-80 rounded-xl border border-[#e2dfd7] bg-stone-200/70 animate-pulse flex items-center justify-center text-sm font-medium text-[#57534e]">
      Loading map...
    </div>
  );
}

export function FeedSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="rounded-xl border border-[#e2dfd7] bg-white divide-y divide-[#e2dfd7] animate-pulse">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="p-3.5 flex items-center justify-between gap-3">
          <div className="space-y-2 flex-1">
            <div className="h-3.5 w-2/5 bg-stone-200 rounded" />
            <div className="h-3 w-4/5 bg-stone-100 rounded" />
          </div>
          <div className="h-6 w-14 bg-stone-200 rounded-lg" />
        </div>
      ))}
    </div>
  );
}

export function TimerSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-44 rounded-xl bg-white border border-[#e2dfd7]" />
      <div className="h-16 rounded-xl bg-stone-200/70" />
      <FeedSkeleton rows={3} />
    </div>
  );
}

export function StoreConsoleSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
      <div className="lg:col-span-5 space-y-4">
        <div className="h-72 rounded-xl bg-white border border-[#e2dfd7]" />
        <div className="h-40 rounded-xl bg-white border border-[#e2dfd7]" />
      </div>
      <div className="lg:col-span-7 h-[460px] rounded-xl bg-white border border-[#e2dfd7]" />
    </div>
  );
}
