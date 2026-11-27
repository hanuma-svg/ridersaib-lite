export function CardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 animate-pulse">
      <div className="h-4 w-1/3 bg-slate-200 rounded" />
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="h-10 bg-slate-100 rounded-xl" />
      ))}
    </div>
  );
}

export function MapSkeleton() {
  return (
    <div className="w-full h-72 sm:h-80 rounded-2xl border border-slate-200 bg-slate-200/70 animate-pulse flex items-center justify-center text-sm font-medium text-slate-500">
      Loading Bengaluru zone map...
    </div>
  );
}
