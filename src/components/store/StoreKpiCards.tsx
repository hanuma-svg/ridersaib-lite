import type { ShiftKpis } from '@/lib/domain/shifts';

export function StoreKpiCards({ kpis }: { kpis: ShiftKpis }) {
  return (
    <dl className="rounded-xl bg-white border border-[#e2dfd7] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#e2dfd7] tabular-nums">
      <div className="px-4 py-3.5 flex items-baseline justify-between gap-2">
        <div>
          <dt className="text-xs font-medium text-[#57534e]">Active shifts</dt>
          <dd className="text-[11px] text-[#57534e] mt-0.5">{kpis.totalSlots} total slots</dd>
        </div>
        <span className="font-display text-2xl font-bold text-[#1c1917]">
          {kpis.activeShiftRequests}
        </span>
      </div>

      <div className="px-4 py-3.5 flex items-baseline justify-between gap-2">
        <div>
          <dt className="text-xs font-medium text-[#57534e]">Slots filled</dt>
          <dd className="text-[11px] text-[#57534e] mt-0.5">
            {kpis.filledSlots} of {kpis.totalSlots} confirmed
          </dd>
        </div>
        <span
          className={`font-display text-2xl font-bold ${
            kpis.slotsFilledPct >= 75 ? 'text-emerald-800' : 'text-[#1c1917]'
          }`}
        >
          {kpis.slotsFilledPct}%
        </span>
      </div>

      <div className="px-4 py-3.5 flex items-baseline justify-between gap-2">
        <div>
          <dt className="text-xs font-medium text-[#57534e]">Vacancy</dt>
          <dd className="text-[11px] text-[#57534e] mt-0.5">{kpis.unfilledSlots} unfilled</dd>
        </div>
        <span
          className={`font-display text-2xl font-bold ${
            kpis.vacancyPct > 30
              ? 'text-rose-700'
              : kpis.vacancyPct > 0
                ? 'text-amber-700'
                : 'text-emerald-800'
          }`}
        >
          {kpis.vacancyPct}%
        </span>
      </div>

      <div className="px-4 py-3.5 flex items-baseline justify-between gap-2">
        <div>
          <dt className="text-xs font-medium text-[#57534e]">Ready in zone</dt>
          <dd className="text-[11px] text-[#57534e] mt-0.5">Available riders</dd>
        </div>
        <span className="font-display text-2xl font-bold text-[#1c1917]">
          {kpis.availableRidersInZone}
        </span>
      </div>
    </dl>
  );
}
