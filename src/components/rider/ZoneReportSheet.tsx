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
          title: 'Could not send report',
          description: data.error ?? 'Check your connection and try again.',
          variant: 'error',
        });
        return;
      }

      pushToast({
        title: 'Report posted to zone feed',
        description: note.trim() || payload.defaultNote,
        variant: 'success',
      });
      setNote('');
      setOpen(false);
      onSubmitted();
    } catch {
      pushToast({
        title: 'Network error',
        description: 'Could not reach the server. Try again.',
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  }

  const effectiveRestId = selectedRestId || restaurants[0]?.id || '';
  const selectedRestName =
    restaurants.find((r) => r.id === effectiveRestId)?.name ?? 'Selected kitchen';

  return (
    <>
      <div className="fixed bottom-[76px] left-0 right-0 z-30 pointer-events-none px-4">
        <div className="max-w-lg mx-auto flex justify-end">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="pointer-events-auto min-h-[48px] px-5 rounded-lg bg-[#c2410c] text-white font-semibold text-sm shadow-lg hover:bg-[#9a3412] inline-flex items-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            Report wait or traffic
          </button>
        </div>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#1c1917]/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-sheet-title"
        >
          <div className="w-full max-w-lg rounded-t-xl bg-white border-t border-[#e2dfd7] p-5 pb-7 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 id="report-sheet-title" className="font-display text-base font-bold text-[#1c1917]">
                  Share zone update
                </h2>
                <p className="text-xs text-[#57534e] mt-0.5">
                  Riders in this zone see your note right away.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-[#f6f5f2] text-[#57534e] cursor-pointer"
                aria-label="Close report sheet"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label
                htmlFor="report-restaurant"
                className="block text-xs font-semibold text-[#1c1917] mb-1.5"
              >
                Restaurant (for wait reports)
              </label>
              <select
                id="report-restaurant"
                value={effectiveRestId}
                onChange={(e) => setSelectedRestId(e.target.value)}
                className="w-full min-h-[48px] rounded-lg border border-[#d6d3cd] px-3 text-sm bg-white"
              >
                {restaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="report-note" className="block text-xs font-semibold text-[#1c1917] mb-1.5">
                Gate note (optional)
              </label>
              <input
                id="report-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Gate closed, use side entrance."
                className="w-full min-h-[48px] rounded-lg border border-[#d6d3cd] px-3 text-sm bg-white"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#1c1917] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#c2410c]" />
                Restaurant wait time
              </p>
              <div className="grid grid-cols-3 gap-2 tabular-nums">
                {[
                  {
                    mins: 10,
                    label: '10 min',
                    color: 'bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100',
                  },
                  {
                    mins: 20,
                    label: '20 min',
                    color: 'bg-amber-50 text-amber-950 border-amber-300 hover:bg-amber-100',
                  },
                  {
                    mins: 30,
                    label: '30+ min',
                    color: 'bg-rose-50 text-rose-950 border-rose-300 hover:bg-rose-100',
                  },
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
                        defaultNote: `Reported ${preset.label} wait at ${selectedRestName}.`,
                      })
                    }
                    className={`min-h-[48px] px-2 rounded-lg border text-sm font-semibold transition disabled:opacity-50 cursor-pointer ${preset.color}`}
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                    ) : (
                      preset.label
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  submitQuickReport({
                    type: 'traffic',
                    valueMinutes: null,
                    restaurantId: null,
                    defaultNote: 'Heavy traffic jam along main road.',
                  })
                }
                className="min-h-[48px] flex items-center justify-center gap-2 px-3 rounded-lg bg-[#1c1917] text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
              >
                <Car className="w-4 h-4 text-amber-400" /> Heavy traffic
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  submitQuickReport({
                    type: 'high_demand',
                    valueMinutes: null,
                    restaurantId: null,
                    defaultNote: 'Orders picking up fast in this block.',
                  })
                }
                className="min-h-[48px] flex items-center justify-center gap-2 px-3 rounded-lg bg-[#c2410c] text-white text-sm font-semibold hover:bg-[#9a3412] disabled:opacity-50 cursor-pointer"
              >
                <Flame className="w-4 h-4" /> High demand
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
