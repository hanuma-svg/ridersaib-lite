'use client';

import { useCallback, useEffect, useState } from 'react';
import { Timer, Play, Square, Loader2 } from 'lucide-react';
import type { DeliveryApp, Restaurant, WaitLog } from '@/lib/types/database';
import type { WeeklyWaitLossSummary } from '@/lib/domain/orders';
import { formatInr, formatIstDate, formatIstTime } from '@/lib/format';
import { useToast } from '@/components/ui/ToastProvider';
import { FeedSkeleton, TimerSkeleton } from '@/components/ui/Skeletons';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';

interface ActiveTimerState {
  restaurantId: string;
  restaurantName: string;
  app: DeliveryApp;
  arrivedAt: string;
}

interface WaitLogWithRest extends WaitLog {
  restaurant?: { name: string } | { name: string }[] | null;
}

const STORAGE_KEY = 'ridersaib_active_wait_timer';

function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function WaitTimerClient({ restaurants }: { restaurants: Restaurant[] }) {
  const [selectedRestId, setSelectedRestId] = useState(restaurants[0]?.id ?? '');
  const [selectedApp, setSelectedApp] = useState<DeliveryApp>('swiggy');
  const [activeTimer, setActiveTimer] = useState<ActiveTimerState | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [saving, setSaving] = useState(false);

  const [waitLogs, setWaitLogs] = useState<WaitLogWithRest[]>([]);
  const [weeklySummary, setWeeklySummary] = useState<WeeklyWaitLossSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { pushToast } = useToast();

  const loadWaitLogs = useCallback(async () => {
    try {
      const res = await fetch('/api/wait-logs');
      const data = (await res.json()) as {
        waitLogs?: WaitLogWithRest[];
        weeklySummary?: WeeklyWaitLossSummary;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? 'Could not load wait logs. Try again.');
        return;
      }
      setError(null);
      setWaitLogs(data.waitLogs ?? []);
      setWeeklySummary(data.weeklySummary ?? null);
    } catch {
      setError('Could not load wait logs. Check your connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/wait-logs')
      .then(async (res) => {
        const data = (await res.json()) as {
          waitLogs?: WaitLogWithRest[];
          weeklySummary?: WeeklyWaitLossSummary;
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? 'Could not load wait logs. Try again.');
        } else {
          setError(null);
          setWaitLogs(data.waitLogs ?? []);
          setWeeklySummary(data.weeklySummary ?? null);
        }
      })
      .catch(() => {
        if (active) setError('Could not load wait logs. Check your connection.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as ActiveTimerState;
          if (parsed.arrivedAt && parsed.restaurantId) {
            setActiveTimer(parsed);
            setElapsedMs(Date.now() - new Date(parsed.arrivedAt).getTime());
          }
        }
      } catch {
        // Ignore corrupt timer cache
      }
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activeTimer) return;
    const interval = setInterval(() => {
      setElapsedMs(Date.now() - new Date(activeTimer.arrivedAt).getTime());
    }, 1000);
    return () => clearInterval(interval);
  }, [activeTimer]);

  function handleArrived() {
    const rest = restaurants.find((r) => r.id === selectedRestId) ?? restaurants[0];
    if (!rest) return;
    const next: ActiveTimerState = {
      restaurantId: rest.id,
      restaurantName: rest.name,
      app: selectedApp,
      arrivedAt: new Date().toISOString(),
    };
    setActiveTimer(next);
    setElapsedMs(0);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    pushToast({
      title: `Timer running at ${rest.name}`,
      description: 'Tap Picked up when the order is handed over.',
      variant: 'info',
    });
  }

  async function handlePickedUp() {
    if (!activeTimer) return;
    setSaving(true);
    const pickedUpAt = new Date();
    const waitMinutes = Math.max(
      1,
      Math.round((pickedUpAt.getTime() - new Date(activeTimer.arrivedAt).getTime()) / 60_000),
    );

    try {
      const res = await fetch('/api/wait-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurant_id: activeTimer.restaurantId,
          app: activeTimer.app,
          arrived_at: activeTimer.arrivedAt,
          picked_up_at: pickedUpAt.toISOString(),
          wait_minutes: waitMinutes,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        pushToast({
          title: 'Could not save wait time',
          description: data.error ?? 'Try stopping again.',
          variant: 'error',
        });
        return;
      }

      localStorage.removeItem(STORAGE_KEY);
      setActiveTimer(null);
      setElapsedMs(0);
      pushToast({
        title: `Saved ${waitMinutes} min wait`,
        description: activeTimer.restaurantName,
        variant: 'success',
      });
      await loadWaitLogs();
    } catch {
      pushToast({
        title: 'Network error',
        description: 'Could not reach the server. Try again.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Weekly loss readout */}
      {loading && !weeklySummary ? (
        <TimerSkeleton />
      ) : (
        <>
          <section className="rounded-xl bg-[#1c1917] text-[#f6f5f2] px-4 py-3.5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs text-stone-300">Unpaid wait this week</p>
              <p className="font-display text-2xl font-extrabold text-[#ea580c] tabular-nums mt-0.5">
                {weeklySummary ? formatInr(weeklySummary.estimatedLostInr) : '₹0'}
              </p>
              <p className="text-xs text-stone-300 mt-0.5 tabular-nums">
                {weeklySummary ? `${weeklySummary.totalWaitMinutes} min waited` : '0 min waited'} ·{' '}
                {weeklySummary
                  ? `${formatInr(weeklySummary.earningRatePerMin, true)}/min${
                      weeklySummary.usedFallbackRate ? ' default' : ''
                    }`
                  : '₹4.00/min'}
              </p>
            </div>
            <Timer className="w-7 h-7 text-stone-500 shrink-0" />
          </section>

          {/* Primary timer stage: huge number + huge lower button */}
          <section className="rounded-xl bg-white border border-[#e2dfd7] p-4 space-y-4">
            <div className="text-center py-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#57534e]">
                {activeTimer
                  ? `${activeTimer.restaurantName} · ${activeTimer.app}`
                  : 'Gate wait clock'}
              </p>
              <div className="font-mono text-5xl font-bold tracking-tight text-[#1c1917] tabular-nums mt-1.5">
                {activeTimer ? formatElapsed(elapsedMs) : '00:00'}
              </div>
              <p className="text-xs text-[#57534e] mt-1.5">
                {activeTimer
                  ? 'Timer started when you reached the restaurant.'
                  : 'Pick the restaurant and start the timer when you reach the gate.'}
              </p>
            </div>

            {!activeTimer && (
              <div className="space-y-3 pt-2 border-t border-[#e2dfd7]">
                <div>
                  <label
                    htmlFor="wait-restaurant"
                    className="block text-xs font-semibold text-[#1c1917] mb-1.5"
                  >
                    Restaurant
                  </label>
                  <select
                    id="wait-restaurant"
                    value={selectedRestId}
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
                  <label
                    htmlFor="wait-app"
                    className="block text-xs font-semibold text-[#1c1917] mb-1.5"
                  >
                    Delivery app
                  </label>
                  <select
                    id="wait-app"
                    value={selectedApp}
                    onChange={(e) => setSelectedApp(e.target.value as DeliveryApp)}
                    className="w-full min-h-[48px] rounded-lg border border-[#d6d3cd] px-3 text-sm bg-white"
                  >
                    <option value="swiggy">Swiggy</option>
                    <option value="zomato">Zomato</option>
                    <option value="zepto">Zepto</option>
                    <option value="blinkit">Blinkit</option>
                    <option value="rapido">Rapido</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            )}

            {activeTimer ? (
              <button
                type="button"
                disabled={saving}
                onClick={handlePickedUp}
                className="w-full min-h-[56px] rounded-lg bg-emerald-700 text-white text-base font-bold hover:bg-emerald-800 disabled:opacity-60 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Square className="w-5 h-5 fill-current" />
                )}
                Picked up, save wait
              </button>
            ) : (
              <button
                type="button"
                disabled={!selectedRestId}
                onClick={handleArrived}
                className="w-full min-h-[56px] rounded-lg bg-[#c2410c] text-white text-base font-bold hover:bg-[#9a3412] disabled:opacity-50 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                Start timer
              </button>
            )}
          </section>

          <section className="space-y-2">
            <h1 className="font-display text-sm font-bold text-[#1c1917]">Recent wait logs</h1>

            {error && <ErrorState message={error} onRetry={() => void loadWaitLogs()} />}

            {loading ? (
              <FeedSkeleton rows={3} />
            ) : waitLogs.length === 0 ? (
              <EmptyState
                icon={Timer}
                title="No wait logs yet"
                description="Start the timer when you arrive at a kitchen to track unpaid delays."
              />
            ) : (
              <div className="rounded-xl bg-white border border-[#e2dfd7] divide-y divide-[#e2dfd7]">
                {waitLogs.map((log) => {
                  const restName = Array.isArray(log.restaurant)
                    ? log.restaurant[0]?.name
                    : log.restaurant?.name;
                  return (
                    <div
                      key={log.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1c1917] truncate">
                          {restName ?? 'Restaurant'}
                        </p>
                        <p className="text-xs text-[#57534e] mt-0.5 tabular-nums">
                          <span className="uppercase font-medium">{log.app}</span> ·{' '}
                          {formatIstDate(log.arrived_at)}, {formatIstTime(log.arrived_at)}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg border text-xs font-semibold tabular-nums shrink-0 ${
                          log.wait_minutes >= 20
                            ? 'bg-rose-50 text-rose-900 border-rose-200'
                            : log.wait_minutes >= 10
                              ? 'bg-amber-50 text-amber-900 border-amber-200'
                              : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                        }`}
                      >
                        {log.wait_minutes} min
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
