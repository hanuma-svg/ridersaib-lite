'use client';

import { format } from 'date-fns';
import { Clock, Send, CheckCircle2, Radio } from 'lucide-react';
import type { ShiftResponseStatus, ShiftStatus } from '@/lib/types/database';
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
        description="Use the form above to post a surge shift and invite top-rated riders."
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
          <Radio className="w-4 h-4 text-emerald-500 animate-pulse" />
          Live Shift Fill Rates
        </h2>
        <span className="text-xs text-slate-500">Updates in real time</span>
      </div>

      {shifts.map((shift) => {
        const accepted = shift.shift_responses.filter((r) => r.status === 'accepted').length;
        const invited = shift.shift_responses.filter((r) => r.status === 'invited').length;
        const pct = Math.min(100, Math.round((accepted / Math.max(1, shift.riders_needed)) * 100));
        const isSelected = shift.id === selectedShiftId;
        const remaining = Math.max(1, shift.riders_needed - accepted);

        return (
          <div
            key={shift.id}
            onClick={() => onSelectShift(shift.id)}
            className={`rounded-2xl bg-white p-4 border transition cursor-pointer ${
              isSelected
                ? 'border-orange-500 ring-2 ring-orange-500/20 shadow-sm'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-slate-900 text-orange-400">
                    {shift.store?.brand ?? 'Store'}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {shift.zone?.name ?? 'Bengaluru'}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      shift.status === 'filled' || accepted >= shift.riders_needed
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {accepted >= shift.riders_needed ? 'filled' : shift.status}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-950 mt-1">
                  {shift.store?.name ?? 'Dark Store'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {format(new Date(shift.start_time), 'd MMM, h:mm a')} –{' '}
                  {format(new Date(shift.end_time), 'h:mm a')} ·{' '}
                  <strong className="text-slate-800">₹{shift.hourly_rate_inr}/hr</strong>
                </p>
              </div>

              <div className="flex items-center gap-2">
                {accepted < shift.riders_needed ? (
                  <button
                    type="button"
                    disabled={invitingShiftId === shift.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onInviteTopN(shift.id, remaining);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-950 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 text-orange-400" />
                    Invite top {remaining}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                    <CheckCircle2 className="w-4 h-4" /> Shift Filled
                  </span>
                )}
              </div>
            </div>

            {/* Live Progress Bar */}
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700">
                  Filled: <strong className="text-slate-950">{accepted}/{shift.riders_needed}</strong>{' '}
                  riders
                </span>
                <span className="text-slate-500">
                  {invited} pending invite{invited === 1 ? '' : 's'} · {pct}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    pct >= 100 ? 'bg-emerald-500' : 'bg-orange-500'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
