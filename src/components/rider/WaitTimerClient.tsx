'use client';

import { useCallback, useEffect, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Timer, Play, Square, IndianRupee, Loader2, History } from 'lucide-react';
import type { DeliveryApp, Restaurant, WaitLog } from '@/lib/types/database';
import type { WeeklyWaitLossSummary } from '@/lib/domain/orders';
import { useToast } from '@/components/ui/ToastProvider';
import { CardSkeleton } from '@/components/ui/Skeletons';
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
        setError(data.error ?? 'Failed to fetch wait logs');
        return;
      }
      setError(null);
      setWaitLogs(data.waitLogs ?? []);
      setWeeklySummary(data.weeklySummary ?? null);
    } catch {
      setError('Network error loading wait logs');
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
          setError(data.error ?? 'Failed to fetch wait logs');
        } else {
          setError(null);
          setWaitLogs(data.waitLogs ?? []);
          setWeeklySummary(data.weeklySummary ?? null);
        }
      })
      .catch(() => {
        if (active) setError('Network error loading wait logs');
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
        // Ignore malformed localStorage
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
      title: `Wait timer started at ${rest.name}`,
      description: 'Tap Picked Up once order is handed over',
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
          title: 'Failed to save wait log',
          description: data.error ?? 'Please try again',
          variant: 'error',
        });
        return;
      }

      localStorage.removeItem(STORAGE_KEY);
      setActiveTimer(null);
      setElapsedMs(0);
      pushToast({
        title: `Logged ${waitMinutes} min unpaid wait`,
        description: `at ${activeTimer.restaurantName}`,
        variant: 'success',
      });
      await loadWaitLogs();
    } catch {
      pushToast({
        title: 'Network error',
        description: 'Could not save wait log',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Weekly Lost Card */}
      <div className="rounded-3xl bg-slate-950 text-white p-5 shadow-lg border border-slate-800">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-orange-400">
            Unpaid Wait Impact (7 Days)
          </span>
          <IndianRupee className="w-4 h-4 text-orange-400" />
        </div>
        {weeklySummary ? (
          <>
            <p className="text-lg sm:text-xl font-bold mt-2 leading-snug">
              This week you waited{' '}
              <span className="text-orange-400">{weeklySummary.totalWaitMinutes} min</span>, which
              is about{' '}
              <span className="text-rose-400">₹{weeklySummary.estimatedLostInr} lost</span>
            </p>
            <p className="text-xs text-slate-400 mt-1.5">
              Calculated at ₹{weeklySummary.earningRatePerMin}/min{' '}
              {weeklySummary.usedFallbackRate
                ? '(default ₹4/min fallback)'
                : '(based on your logged orders average)'}
            </p>
          </>
        ) : (
          <div className="h-12 mt-2 bg-slate-800 rounded-xl animate-pulse" />
        )}
      </div>

      {/* Active Timer Card */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-base font-bold text-slate-950 flex items-center gap-2">
            <Timer className="w-4 h-4 text-orange-600" />
            Live Pickup Wait Timer
          </h1>
          {activeTimer && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 animate-pulse">
              WAITING
            </span>
          )}
        </div>

        {activeTimer ? (
          <div className="rounded-2xl bg-orange-50 border border-orange-200 p-5 text-center space-y-3">
            <p className="text-xs font-semibold text-orange-900">
              {activeTimer.restaurantName} ·{' '}
              <span className="uppercase">{activeTimer.app}</span>
            </p>
            <div className="text-4xl font-mono font-extrabold text-slate-950 tracking-wider">
              {formatElapsed(elapsedMs)}
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={handlePickedUp}
              className="w-full py-3 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-60 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Square className="w-4 h-4 fill-current" />
              )}
              Picked Up — Stop &amp; Save Wait
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label
                htmlFor="wait-restaurant"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Restaurant / Pickup Hub
              </label>
              <select
                id="wait-restaurant"
                value={selectedRestId}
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
              <label htmlFor="wait-app" className="block text-xs font-semibold text-slate-700 mb-1">
                Delivery App
              </label>
              <select
                id="wait-app"
                value={selectedApp}
                onChange={(e) => setSelectedApp(e.target.value as DeliveryApp)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="swiggy">Swiggy</option>
                <option value="zomato">Zomato</option>
                <option value="zepto">Zepto</option>
                <option value="blinkit">Blinkit</option>
                <option value="rapido">Rapido</option>
                <option value="other">Other</option>
              </select>
            </div>

            <button
              type="button"
              disabled={!selectedRestId}
              onClick={handleArrived}
              className="w-full py-3 rounded-xl bg-orange-600 text-white text-sm font-bold hover:bg-orange-700 disabled:opacity-50 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Arrived at Pickup
            </button>
          </div>
        )}
      </div>

      {/* History */}
      <div className="space-y-2.5">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <History className="w-4 h-4 text-slate-500" />
          Recent Wait Logs
        </h2>

        {error && <ErrorState message={error} onRetry={() => void loadWaitLogs()} />}

        {loading ? (
          <CardSkeleton rows={3} />
        ) : waitLogs.length === 0 ? (
          <EmptyState
            icon={Timer}
            title="No wait logs recorded"
            description="Tap Arrived when you reach a restaurant to track unpaid waiting time."
          />
        ) : (
          waitLogs.map((log) => {
            const restName = Array.isArray(log.restaurant)
              ? log.restaurant[0]?.name
              : log.restaurant?.name;
            return (
              <div
                key={log.id}
                className="rounded-2xl bg-white border border-slate-200 px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {restName ?? 'Restaurant'}
                  </p>
                  <p className="text-[11px] text-slate-500 uppercase mt-0.5">
                    {log.app} ·{' '}
                    <span className="normal-case">
                      {formatDistanceToNow(new Date(log.arrived_at), { addSuffix: true })}
                    </span>
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 ${
                    log.wait_minutes >= 20
                      ? 'bg-rose-100 text-rose-800'
                      : log.wait_minutes >= 10
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {log.wait_minutes} min
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
