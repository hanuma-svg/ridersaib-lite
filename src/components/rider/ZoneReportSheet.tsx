'use client';

import { useState } from 'react';
import { Plus, X, Clock, Car, Flame, Loader2 } from 'lucide-react';
import type { Restaurant, ReportType } from '@/lib/types/database';
import { useToast } from '@/components/ui/ToastProvider';

export function ZoneReportSheet({
  zoneId,
  restaurants,
  onSubmitted,
}: {
  zoneId: string;
  restaurants: Restaurant[];
  onSubmitted: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [selectedRestId, setSelectedRestId] = useState<string>(restaurants[0]?.id ?? '');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { pushToast } = useToast();

  async function submitQuickReport(payload: {
    type: ReportType;
    valueMinutes: number | null;
    restaurantId: string | null;
    defaultNote: string;
  }) {
    setSubmitting(true);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          zone_id: zoneId,
          restaurant_id: payload.restaurantId,
          type: payload.type,
          value_minutes: payload.valueMinutes,
          note: note.trim() || payload.defaultNote,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        pushToast({
          title: 'Report failed',
          description: data.error ?? 'Could not submit report',
          variant: 'error',
        });
        return;
      }

      pushToast({
        title: 'Live report shared!',
        description: note.trim() || payload.defaultNote,
        variant: 'success',
      });
      setNote('');
      setOpen(false);
      onSubmitted();
    } catch {
      pushToast({
        title: 'Network error',
        description: 'Could not reach server',
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  }

  const effectiveRestId = selectedRestId || restaurants[0]?.id || '';
  const selectedRestName =
    restaurants.find((r) => r.id === effectiveRestId)?.name ?? 'Selected restaurant';

  return (
    <>
      {/* Floating Action Button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-20 right-4 sm:right-[calc(50%-15rem)] z-40 inline-flex items-center gap-2 px-4 py-3.5 rounded-full bg-orange-600 text-white font-semibold text-sm shadow-xl shadow-orange-600/30 hover:bg-orange-700 active:scale-95 transition cursor-pointer"
      >
        <Plus className="w-5 h-5" />
        Report Pulse
      </button>

      {/* Bottom Sheet */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[1px]">
          <div className="w-full max-w-lg rounded-t-3xl bg-white p-5 pb-8 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-950">One-Tap Zone Report</h2>
                <p className="text-xs text-slate-500">Broadcasts live to all riders in this zone</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500"
                aria-label="Close report sheet"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label
                htmlFor="report-restaurant"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Restaurant (for wait reports)
              </label>
              <select
                id="report-restaurant"
                value={effectiveRestId}
                onChange={(e) => setSelectedRestId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                {restaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="report-note" className="block text-xs font-semibold text-slate-700 mb-1">
                Optional Note
              </label>
              <input
                id="report-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Gate blocked, 6 riders waiting"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            {/* One-tap wait presets */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-orange-600" />
                Restaurant Wait Time
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { mins: 10, label: '10 min wait', color: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100' },
                  { mins: 20, label: '20 min wait', color: 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100' },
                  { mins: 30, label: '30+ min wait', color: 'bg-rose-50 text-rose-900 border-rose-200 hover:bg-rose-100' },
                ].map((preset) => (
                  <button
                    key={preset.mins}
                    type="button"
                    disabled={submitting || !effectiveRestId}
                    onClick={() =>
                      submitQuickReport({
                        type: 'wait_time',
                        valueMinutes: preset.mins,
                        restaurantId: effectiveRestId,
                        defaultNote: `${selectedRestName}: ${preset.label}`,
                      })
                    }
                    className={`py-3 px-2 rounded-xl border text-xs font-bold transition disabled:opacity-50 cursor-pointer ${preset.color}`}
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Traffic & High Demand */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  submitQuickReport({
                    type: 'traffic',
                    valueMinutes: null,
                    restaurantId: null,
                    defaultNote: 'Heavy traffic jam reported in zone',
                  })
                }
                className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                <Car className="w-4 h-4 text-amber-400" /> Heavy Traffic
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  submitQuickReport({
                    type: 'high_demand',
                    valueMinutes: null,
                    restaurantId: null,
                    defaultNote: 'High demand surge here!',
                  })
                }
                className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 disabled:opacity-50 cursor-pointer"
              >
                <Flame className="w-4 h-4" /> High Demand Here
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
