'use client';

import { useState } from 'react';
import { BadgeCheck, Star, Send, Users } from 'lucide-react';
import type { User } from '@/lib/types/database';
import { EmptyState } from '@/components/ui/EmptyState';

export function RiderPoolTable({
  riders,
  selectedShiftId,
  onInviteTopN,
  inviting,
}: {
  riders: User[];
  selectedShiftId: string | null;
  onInviteTopN: (shiftId: string, topN: number) => void;
  inviting: boolean;
}) {
  const [topN, setTopN] = useState('5');

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-950">Ranked Zone Rider Pool</h2>
          <p className="text-xs text-slate-500">
            Available riders sorted by rating descending, then tenure
          </p>
        </div>

        {selectedShiftId && riders.length > 0 && (
          <div className="flex items-center gap-2">
            <label htmlFor="pool-top-n" className="text-xs font-semibold text-slate-600">
              Top
            </label>
            <input
              id="pool-top-n"
              type="number"
              min="1"
              max={Math.max(1, riders.length)}
              value={topN}
              onChange={(e) => setTopN(e.target.value)}
              className="w-16 rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold text-center"
            />
            <button
              type="button"
              disabled={inviting}
              onClick={() => onInviteTopN(selectedShiftId, Math.max(1, Number(topN) || 1))}
              className="px-3.5 py-2 rounded-xl bg-orange-600 text-white text-xs font-bold hover:bg-orange-700 disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Invite top {Math.max(1, Number(topN) || 1)}
            </button>
          </div>
        )}
      </div>

      {riders.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={Users}
            title="No available riders in this zone"
            description="Riders can toggle their availability ON from their RiderSaib Profile tab."
          />
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 sticky top-0 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">#</th>
                <th className="py-2.5 px-4 font-semibold">Rider</th>
                <th className="py-2.5 px-4 font-semibold">Rating</th>
                <th className="py-2.5 px-4 font-semibold">Tenure</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {riders.map((rider, idx) => (
                <tr key={rider.id} className="hover:bg-slate-50/80">
                  <td className="py-2.5 px-4 font-mono text-slate-400">{idx + 1}</td>
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                      <span>{rider.name}</span>
                      {rider.verified && (
                        <BadgeCheck
                          className="w-4 h-4 text-emerald-600 shrink-0"
                          aria-label="Verified rider"
                        />
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-4">
                    <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      {Number(rider.rating).toFixed(2)}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">{rider.tenure_months} mo</td>
                  <td className="py-2.5 px-4">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[11px]">
                      Ready
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
