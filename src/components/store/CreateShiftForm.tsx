'use client';

import { useState } from 'react';
import { PlusCircle, Loader2 } from 'lucide-react';
import type { Zone } from '@/lib/types/database';
import { useToast } from '@/components/ui/ToastProvider';

function toLocalInputValue(date: Date): string {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function CreateShiftForm({
  zones,
  selectedZoneId,
  onCreated,
}: {
  zones: Zone[];
  selectedZoneId: string;
  onCreated: () => void;
}) {
  const [zoneId, setZoneId] = useState(selectedZoneId || zones[0]?.id || '');
  const [ridersNeeded, setRidersNeeded] = useState('5');
  const [hourlyRate, setHourlyRate] = useState('170');
  const [startTime, setStartTime] = useState(() =>
    toLocalInputValue(new Date(Date.now() + 30 * 60_000)),
  );
  const [endTime, setEndTime] = useState(() =>
    toLocalInputValue(new Date(Date.now() + 4.5 * 3600_000)),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { pushToast } = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          zone_id: zoneId || selectedZoneId,
          riders_needed: Number(ridersNeeded),
          start_time: new Date(startTime).toISOString(),
          end_time: new Date(endTime).toISOString(),
          hourly_rate_inr: Number(hourlyRate),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Failed to create shift request');
        return;
      }

      pushToast({
        title: 'Shift request posted!',
        description: `Seeking ${ridersNeeded} riders at ₹${hourlyRate}/hr`,
        variant: 'success',
      });
      onCreated();
    } catch {
      setError('Network error posting shift request');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-4"
    >
      <div>
        <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
          <PlusCircle className="w-4 h-4 text-orange-600" />
          Post New Shift Request
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Fill dark store surge vacancies from the zone-ready pool
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="shift-zone" className="block text-xs font-semibold text-slate-700 mb-1">
            Zone
          </label>
          <select
            id="shift-zone"
            value={zoneId || selectedZoneId}
            onChange={(e) => setZoneId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="shift-riders"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Riders Needed
          </label>
          <input
            id="shift-riders"
            type="number"
            min="1"
            max="50"
            required
            value={ridersNeeded}
            onChange={(e) => setRidersNeeded(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <div>
          <label htmlFor="shift-rate" className="block text-xs font-semibold text-slate-700 mb-1">
            Hourly Rate (₹/hr)
          </label>
          <input
            id="shift-rate"
            type="number"
            min="50"
            max="2000"
            required
            value={hourlyRate}
            onChange={(e) => setHourlyRate(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="shift-start" className="block text-xs font-semibold text-slate-700 mb-1">
            Start Time
          </label>
          <input
            id="shift-start"
            type="datetime-local"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <div>
          <label htmlFor="shift-end" className="block text-xs font-semibold text-slate-700 mb-1">
            End Time
          </label>
          <input
            id="shift-end"
            type="datetime-local"
            required
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 font-medium">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-orange-600 text-white text-sm font-bold hover:bg-orange-700 disabled:opacity-60 inline-flex items-center justify-center gap-2 transition cursor-pointer"
      >
        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
        Create Shift Request
      </button>
    </form>
  );
}
