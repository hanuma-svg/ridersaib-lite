'use client';

import { useState } from 'react';
import { BadgeCheck, Send, Users } from 'lucide-react';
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
  const parsedCount = Math.max(1, Number(topN) || 1);

  return (
    <section className="rounded-xl bg-white border border-[#e2dfd7] overflow-hidden">
      <div className="px-4 py-3 border-b border-[#e2dfd7] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-bold text-[#1c1917]">Zone rider pool</h2>
          <p className="text-xs text-[#57534e]">
            Available riders in this zone, ranked by rating and tenure.
          </p>
        </div>

        {selectedShiftId && riders.length > 0 && (
          <div className="flex items-center gap-2">
            <label htmlFor="pool-top-n" className="text-xs font-semibold text-[#57534e]">
              Top
            </label>
            <input
              id="pool-top-n"
              type="number"
              min="1"
              max={Math.max(1, riders.length)}
              value={topN}
              onChange={(e) => setTopN(e.target.value)}
              className="w-14 min-h-[40px] rounded-lg border border-[#d6d3cd] px-2 text-xs font-semibold tabular-nums text-center bg-white"
            />
            <button
              type="button"
              disabled={inviting}
              onClick={() => onInviteTopN(selectedShiftId, parsedCount)}
              className="min-h-[40px] px-3.5 rounded-lg bg-[#c2410c] text-white text-xs font-semibold hover:bg-[#9a3412] disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Invite top {parsedCount}
            </button>
          </div>
        )}
      </div>

      {riders.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={Users}
            title="No available riders in this zone"
            description="Riders appear here when they turn on shift availability in their profile."
          />
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[440px] overflow-y-auto">
          <table className="w-full text-left border-collapse tabular-nums">
            <thead className="bg-[#f6f5f2] sticky top-0 text-[11px] uppercase tracking-wider text-[#57534e] border-b border-[#e2dfd7]">
              <tr>
                <th className="py-2.5 pl-4 pr-2 font-semibold text-right w-10">#</th>
                <th className="py-2.5 px-3 font-semibold">Rider</th>
                <th className="py-2.5 px-3 font-semibold text-center w-20">Verified</th>
                <th className="py-2.5 px-3 font-semibold text-right w-20">Rating</th>
                <th className="py-2.5 px-3 font-semibold text-right w-24">Tenure</th>
                <th className="py-2.5 pl-3 pr-4 font-semibold text-right w-24">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2dfd7] text-xs">
              {riders.map((rider, idx) => (
                <tr key={rider.id} className="hover:bg-[#f6f5f2]/60 whitespace-nowrap">
                  <td className="py-2.5 pl-4 pr-2 font-mono text-[#57534e] text-right">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-[#1c1917]">{rider.name}</td>
                  <td className="py-2.5 px-3 text-center">
                    {rider.verified ? (
                      <BadgeCheck
                        className="w-4 h-4 text-emerald-700 inline-block"
                        aria-label="Verified"
                      />
                    ) : (
                      <span className="text-[#57534e]">No</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#1c1917]">
                    {Number(rider.rating).toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#57534e]">
                    {rider.tenure_months} mo
                  </td>
                  <td className="py-2.5 pl-3 pr-4 text-right">
                    <span className="inline-block px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 font-semibold text-[11px]">
                      Ready
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
