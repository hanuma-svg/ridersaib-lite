import { ClipboardList, CheckCircle2, AlertTriangle, Users } from 'lucide-react';
import type { ShiftKpis } from '@/lib/domain/shifts';

export function StoreKpiCards({ kpis }: { kpis: ShiftKpis }) {
  const cards = [
    {
      label: 'Active Shift Requests',
      value: String(kpis.activeShiftRequests),
      sub: `${kpis.totalSlots} total rider slots`,
      icon: ClipboardList,
      accent: 'text-slate-900 bg-slate-100',
    },
    {
      label: 'Slots Filled %',
      value: `${kpis.slotsFilledPct}%`,
      sub: `${kpis.filledSlots} of ${kpis.totalSlots} confirmed`,
      icon: CheckCircle2,
      accent: 'text-emerald-700 bg-emerald-50',
    },
    {
      label: 'Vacancy %',
      value: `${kpis.vacancyPct}%`,
      sub: `${kpis.unfilledSlots} unfilled slots`,
      icon: AlertTriangle,
      accent: kpis.vacancyPct > 30 ? 'text-rose-700 bg-rose-50' : 'text-amber-700 bg-amber-50',
    },
    {
      label: 'Available Riders in Zone',
      value: String(kpis.availableRidersInZone),
      sub: 'Ranked by rating & tenure',
      icon: Users,
      accent: 'text-orange-700 bg-orange-50',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex items-start justify-between gap-3"
          >
            <div>
              <p className="text-xs font-semibold text-slate-500">{card.label}</p>
              <p className="text-3xl font-extrabold text-slate-950 mt-1.5 tracking-tight">
                {card.value}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">{card.sub}</p>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.accent}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
