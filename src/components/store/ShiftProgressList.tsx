'use client';

import { Clock, Send, CheckCircle2 } from 'lucide-react';
import type { ShiftResponseStatus, ShiftStatus } from '@/lib/types/database';
import { formatInr, formatIstShiftWindow } from '@/lib/format';
import { EmptyState } from '@/components/ui/EmptyState';

export interface StoreShiftItem {
  id: string;
  store_id: string;
  zone_id: string;
  riders_needed: number;
  start_time: string;
  end_time: string;
  hourly_rate_inr: number;
  status: ShiftStatus;
  created_at: string;
  store: { id: string; name: string; brand: string } | null;
  zone: { id: string; name: string } | null;
  shift_responses: Array<{
    id: string;
    rider_id: string;
    status: ShiftResponseStatus;
    responded_at: string | null;
  }>;
}

export function ShiftProgressList({
  shifts,
  selectedShiftId,
  onSelectShift,
  onInviteTopN,
  invitingShiftId,
}: {
  shifts: StoreShiftItem[];
  selectedShiftId: string | null;
  onSelectShift: (shiftId: string) => void;
  onInviteTopN: (shiftId: string, topN: number) => void;
  invitingShiftId: string | null;
}) {
  if (shifts.length === 0) {
    return (
      <EmptyState
        icon={Clock}
        title="No shift requests in this zone"
        description="Post a shift request on the right to start inviting riders."
      />
    );
  }

  return (
    <section className="rounded-xl bg-white border border-[#e2dfd7] overflow-hidden">
      <div className="px-4 py-3 border-b border-[#e2dfd7] flex items-center justify-between">
        <h2 className="font-display text-sm font-bold text-[#1c1917]">Shift fill status</h2>
        <span className="text-xs text-[#57534e]">Live updates</span>
      </div>

      <div className="divide-y divide-[#e2dfd7]">
        {shifts.map((shift) => {
          const accepted = shift.shift_responses.filter((r) => r.status === 'accepted').length;
          const invited = shift.shift_responses.filter((r) => r.status === 'invited').length;
          const pct = Math.min(100, Math.round((accepted / Math.max(1, shift.riders_needed)) * 100));
          const isSelected = shift.id === selectedShiftId;
          const remaining = Math.max(1, shift.riders_needed - accepted);
          const isFilled = shift.status === 'filled' || accepted >= shift.riders_needed;

          return (
            <div
              key={shift.id}
              onClick={() => onSelectShift(shift.id)}
              className={`p-4 transition cursor-pointer ${
                isSelected ? 'bg-[#f6f5f2]/80 border-l-4 border-l-[#c2410c]' : 'hover:bg-[#f6f5f2]/40'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase text-[#1c1917]">
                      {shift.store?.brand ?? 'Store'}
                    </span>
                    <span className="text-xs text-[#57534e]">{shift.zone?.name ?? 'Bengaluru'}</span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg border ${
                        isFilled
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                          : 'bg-amber-50 text-amber-900 border-amber-200'
                      }`}
                    >
                      {isFilled ? 'Filled' : 'Open'}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[#1c1917]">
                    {shift.store?.name ?? 'Dark store'}
                  </h3>
                  <p className="text-xs text-[#57534e] tabular-nums">
                    {formatIstShiftWindow(shift.start_time, shift.end_time)} ·{' '}
                    <strong className="text-[#1c1917]">
                      {formatInr(shift.hourly_rate_inr)}/hr
                    </strong>
                  </p>
                </div>

                {accepted < shift.riders_needed ? (
                  <button
                    type="button"
                    disabled={invitingShiftId === shift.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onInviteTopN(shift.id, remaining);
                    }}
                    className="min-h-[40px] px-3.5 rounded-lg bg-[#1c1917] text-white text-xs font-semibold hover:bg-stone-800 disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 text-[#ea580c]" />
                    Invite top {remaining}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                    <CheckCircle2 className="w-4 h-4" /> Filled
                  </span>
                )}
              </div>

              <div className="mt-3 space-y-1.5 tabular-nums">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#1c1917] font-semibold">
                    {accepted}/{shift.riders_needed} riders
                  </span>
                  <span className="text-[#57534e]">
                    {invited} pending · {pct}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#e2dfd7] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      pct >= 100 ? 'bg-emerald-700' : 'bg-[#c2410c]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
