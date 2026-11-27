'use client';

import { useState } from 'react';
import { Plus, Loader2 } from 'lucide-react';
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
  const [ridersNeeded, setRidersNeeded] = useState('4');
  const [hourlyRate, setHourlyRate] = useState('175');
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
        setError(data.error ?? 'Could not post shift. Check the rider count and times.');
        return;
      }

      pushToast({
        title: 'Shift request posted',
        description: `Looking for ${ridersNeeded} riders at ₹${hourlyRate}/hr.`,
        variant: 'success',
      });
      onCreated();
    } catch {
      setError('Network error. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl bg-white border border-[#e2dfd7] p-5 space-y-4 lg:sticky lg:top-20"
    >
      <div>
        <h2 className="font-display text-sm font-bold text-[#1c1917]">Post shift request</h2>
        <p className="text-xs text-[#57534e] mt-0.5">
          Set the window and hourly rate to invite riders from the zone pool.
        </p>
      </div>

      <div>
        <label htmlFor="shift-zone" className="block text-xs font-semibold text-[#1c1917] mb-1">
          Zone
        </label>
        <select
          id="shift-zone"
          value={zoneId || selectedZoneId}
          onChange={(e) => setZoneId(e.target.value)}
          className="w-full min-h-[44px] rounded-lg border border-[#d6d3cd] px-3 text-sm bg-white"
        >
          {zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="shift-riders"
            className="block text-xs font-semibold text-[#1c1917] mb-1"
          >
            Riders needed
          </label>
          <input
            id="shift-riders"
            type="number"
            min="1"
            max="50"
            required
            value={ridersNeeded}
            onChange={(e) => setRidersNeeded(e.target.value)}
            className="w-full min-h-[44px] rounded-lg border border-[#d6d3cd] px-3 text-sm tabular-nums bg-white"
          />
        </div>

        <div>
          <label htmlFor="shift-rate" className="block text-xs font-semibold text-[#1c1917] mb-1">
            Hourly rate (₹)
          </label>
          <input
            id="shift-rate"
            type="number"
            min="50"
            max="2000"
            required
            value={hourlyRate}
            onChange={(e) => setHourlyRate(e.target.value)}
            className="w-full min-h-[44px] rounded-lg border border-[#d6d3cd] px-3 text-sm tabular-nums bg-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="shift-start" className="block text-xs font-semibold text-[#1c1917] mb-1">
            Start time
          </label>
          <input
            id="shift-start"
            type="datetime-local"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full min-h-[44px] rounded-lg border border-[#d6d3cd] px-3 text-xs tabular-nums bg-white"
          />
        </div>

        <div>
          <label htmlFor="shift-end" className="block text-xs font-semibold text-[#1c1917] mb-1">
            End time
          </label>
          <input
            id="shift-end"
            type="datetime-local"
            required
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full min-h-[44px] rounded-lg border border-[#d6d3cd] px-3 text-xs tabular-nums bg-white"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-300 px-3 py-2 text-xs text-rose-900 font-medium">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full min-h-[44px] px-4 rounded-lg bg-[#c2410c] text-white text-sm font-semibold hover:bg-[#9a3412] disabled:opacity-60 inline-flex items-center justify-center gap-2 transition cursor-pointer"
      >
        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
        Post shift request
      </button>
    </form>
  );
}
