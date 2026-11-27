'use client';

import { useCallback, useEffect, useState } from 'react';
import { ListOrdered, Plus, Sparkles, Info, Loader2 } from 'lucide-react';
import type { DeliveryApp, OrderLog } from '@/lib/types/database';
import type { RankedOrder } from '@/lib/domain/orders';
import { useToast } from '@/components/ui/ToastProvider';
import { CardSkeleton } from '@/components/ui/Skeletons';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';

const APP_BADGE: Record<DeliveryApp, string> = {
  swiggy: 'bg-orange-100 text-orange-800',
  zomato: 'bg-rose-100 text-rose-800',
  zepto: 'bg-purple-100 text-purple-800',
  blinkit: 'bg-amber-100 text-amber-900',
  rapido: 'bg-yellow-100 text-yellow-900',
  other: 'bg-slate-100 text-slate-700',
};

export function OrderQueueClient() {
  const [rankedOrders, setRankedOrders] = useState<RankedOrder<OrderLog>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTooltip, setShowTooltip] = useState(false);

  const [app, setApp] = useState<DeliveryApp>('swiggy');
  const [pickup, setPickup] = useState('');
  const [drop, setDrop] = useState('');
  const [distanceKm, setDistanceKm] = useState('2.5');
  const [payoutInr, setPayoutInr] = useState('75');
  const [waitMinutes, setWaitMinutes] = useState('5');
  const [submitting, setSubmitting] = useState(false);

  const { pushToast } = useToast();

  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch('/api/orders');
      const data = (await res.json()) as {
        rankedOrders?: RankedOrder<OrderLog>[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? 'Failed to load orders');
        return;
      }
      setError(null);
      setRankedOrders(data.rankedOrders ?? []);
    } catch {
      setError('Network error loading order queue');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/orders')
      .then(async (res) => {
        const data = (await res.json()) as {
          rankedOrders?: RankedOrder<OrderLog>[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? 'Failed to load orders');
        } else {
          setError(null);
          setRankedOrders(data.rankedOrders ?? []);
        }
      })
      .catch(() => {
        if (active) setError('Network error loading order queue');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          app,
          pickup,
          drop,
          distance_km: Number(distanceKm),
          payout_inr: Number(payoutInr),
          wait_minutes: Number(waitMinutes),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        pushToast({
          title: 'Invalid order details',
          description: data.error ?? 'Check your inputs',
          variant: 'error',
        });
        return;
      }

      pushToast({
        title: 'Order added & ranked',
        description: 'Queue recalculated by effective ₹/min',
        variant: 'success',
      });
      setPickup('');
      setDrop('');
      await loadOrders();
    } catch {
      pushToast({
        title: 'Network error',
        description: 'Could not save order',
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Add Order Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-3"
      >
        <div className="flex items-center justify-between">
          <h1 className="text-base font-bold text-slate-950 flex items-center gap-2">
            <ListOrdered className="w-4 h-4 text-orange-600" />
            Compare Multi-App Order
          </h1>
          <button
            type="button"
            onClick={() => setShowTooltip((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            aria-label="Explain effective ₹/min formula"
          >
            <Info className="w-4 h-4 text-orange-600" />
            Formula
          </button>
        </div>

        {showTooltip && (
          <div className="rounded-xl bg-slate-900 text-slate-100 p-3 text-xs leading-relaxed">
            <strong className="text-orange-400">Effective ₹/min</strong> ={' '}
            <code>payout ÷ (estimated ride time + expected wait)</code>.
            <br />
            Estimated ride time uses <strong>3 min/km</strong> (~20 km/h Bengaluru city average).
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label htmlFor="order-app" className="block text-[11px] font-semibold text-slate-600 mb-1">
              App
            </label>
            <select
              id="order-app"
              value={app}
              onChange={(e) => setApp(e.target.value as DeliveryApp)}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="swiggy">Swiggy</option>
              <option value="zomato">Zomato</option>
              <option value="zepto">Zepto</option>
              <option value="blinkit">Blinkit</option>
              <option value="rapido">Rapido</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label htmlFor="order-payout" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Payout (₹)
            </label>
            <input
              id="order-payout"
              type="number"
              min="0"
              step="1"
              required
              value={payoutInr}
              onChange={(e) => setPayoutInr(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <div>
            <label htmlFor="order-wait" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Wait (min)
            </label>
            <input
              id="order-wait"
              type="number"
              min="0"
              step="1"
              required
              value={waitMinutes}
              onChange={(e) => setWaitMinutes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-1">
            <label htmlFor="order-dist" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Dist (km)
            </label>
            <input
              id="order-dist"
              type="number"
              min="0.1"
              step="0.1"
              required
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <div className="col-span-1">
            <label htmlFor="order-pickup" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Pickup
            </label>
            <input
              id="order-pickup"
              type="text"
              required
              value={pickup}
              onChange={(e) => setPickup(e.target.value)}
              placeholder="Truffles"
              className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <div className="col-span-1">
            <label htmlFor="order-drop" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Drop
            </label>
            <input
              id="order-drop"
              type="text"
              required
              value={drop}
              onChange={(e) => setDrop(e.target.value)}
              placeholder="HSR Sec 2"
              className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 rounded-xl bg-slate-950 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-60 flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Log &amp; Rank Order
        </button>
      </form>

      {/* Ranked Orders */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Ranked Order Queue</h2>
          <span className="text-[11px] text-slate-500 font-medium">Sorted by ₹/min</span>
        </div>

        {error && <ErrorState message={error} onRetry={() => void loadOrders()} />}

        {loading ? (
          <CardSkeleton rows={3} />
        ) : rankedOrders.length === 0 ? (
          <EmptyState
            icon={ListOrdered}
            title="No orders logged yet"
            description="Add offers from Swiggy, Zomato, Zepto or Blinkit to see which pays best per minute."
          />
        ) : (
          rankedOrders.map((item) => {
            const { order, estimatedRideMinutes, totalMinutes, effectiveRatePerMin, isBest } = item;
            return (
              <div
                key={order.id}
                className={`rounded-2xl p-4 border transition ${
                  isBest
                    ? 'bg-emerald-50/70 border-emerald-400 shadow-sm'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${APP_BADGE[order.app]}`}
                      >
                        {order.app}
                      </span>
                      {isBest && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                          <Sparkles className="w-3 h-3" /> Take this first
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-slate-950 truncate">
                      {order.pickup} → {order.drop}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      ₹{order.payout_inr} · {order.distance_km} km ({estimatedRideMinutes}m ride) +{' '}
                      {order.wait_minutes}m wait = {totalMinutes}m total
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-lg font-extrabold text-slate-950">
                      ₹{effectiveRatePerMin.toFixed(2)}
                    </div>
                    <div className="text-[10px] font-semibold text-slate-500 uppercase">
                      per min
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
