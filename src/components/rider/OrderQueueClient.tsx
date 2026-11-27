'use client';

import { useCallback, useEffect, useState } from 'react';
import { ListOrdered, Plus, Info, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import type { DeliveryApp, OrderLog } from '@/lib/types/database';
import type { RankedOrder } from '@/lib/domain/orders';
import { formatInr } from '@/lib/format';
import { useToast } from '@/components/ui/ToastProvider';
import { FeedSkeleton } from '@/components/ui/Skeletons';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';

const APP_LABEL: Record<DeliveryApp, string> = {
  swiggy: 'Swiggy',
  zomato: 'Zomato',
  zepto: 'Zepto',
  blinkit: 'Blinkit',
  rapido: 'Rapido',
  other: 'Other',
};

export function OrderQueueClient() {
  const [rankedOrders, setRankedOrders] = useState<RankedOrder<OrderLog>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTooltip, setShowTooltip] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const [app, setApp] = useState<DeliveryApp>('swiggy');
  const [pickup, setPickup] = useState('');
  const [drop, setDrop] = useState('');
  const [distanceKm, setDistanceKm] = useState('2.4');
  const [payoutInr, setPayoutInr] = useState('73');
  const [waitMinutes, setWaitMinutes] = useState('6');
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
        setError(data.error ?? 'Could not load orders. Try again.');
        return;
      }
      setError(null);
      setRankedOrders(data.rankedOrders ?? []);
    } catch {
      setError('Could not load orders. Check your connection.');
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
          setError(data.error ?? 'Could not load orders. Try again.');
        } else {
          setError(null);
          setRankedOrders(data.rankedOrders ?? []);
        }
      })
      .catch(() => {
        if (active) setError('Could not load orders. Check your connection.');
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
          title: 'Check order details',
          description: data.error ?? 'Enter valid distance, payout, and route.',
          variant: 'error',
        });
        return;
      }

      pushToast({
        title: 'Order added to queue',
        description: 'Ranked by rupees per minute.',
        variant: 'success',
      });
      setPickup('');
      setDrop('');
      setFormOpen(false);
      await loadOrders();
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

  const bestOrder = rankedOrders[0] ?? null;
  const remainingOrders = rankedOrders.slice(1);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-base font-bold text-[#1c1917]">Order queue</h1>
          <p className="text-xs text-[#57534e]">Ranked by rupees earned per minute</p>
        </div>

        <button
          type="button"
          onClick={() => setShowTooltip((prev) => !prev)}
          className="min-h-[44px] px-3 rounded-lg border border-[#e2dfd7] bg-white inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534e] hover:text-[#1c1917] cursor-pointer"
        >
          <Info className="w-4 h-4 text-[#c2410c]" />
          Math
        </button>
      </div>

      {showTooltip && (
        <div className="rounded-xl bg-[#1c1917] text-stone-100 p-3.5 text-xs leading-relaxed">
          Effective ₹/min = payout divided by (ride time at 3 min per km + expected pickup wait).
        </div>
      )}

      {error && <ErrorState message={error} onRetry={() => void loadOrders()} />}

      {loading ? (
        <FeedSkeleton rows={4} />
      ) : rankedOrders.length === 0 ? (
        <EmptyState
          icon={ListOrdered}
          title="No orders logged yet"
          description="Tap Add order below to compare payouts across Swiggy, Zomato, Zepto, Blinkit, and Rapido."
        />
      ) : (
        <div className="space-y-3">
          {/* Best pick highlighted at the top */}
          {bestOrder && (
            <section className="rounded-xl bg-white border-2 border-emerald-700 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold">
                    Take this first
                  </span>
                  <span className="text-xs font-semibold text-[#57534e]">
                    {APP_LABEL[bestOrder.order.app]}
                  </span>
                </div>
                <div className="text-right tabular-nums">
                  <span className="font-display text-xl font-extrabold text-[#1c1917]">
                    {formatInr(bestOrder.effectiveRatePerMin, true)}
                  </span>
                  <span className="text-xs text-[#57534e]">/min</span>
                </div>
              </div>

              <p className="text-sm font-bold text-[#1c1917] leading-snug">
                {bestOrder.order.pickup} to {bestOrder.order.drop}
              </p>

              <p className="text-xs text-[#57534e] tabular-nums">
                {formatInr(bestOrder.order.payout_inr)} payout · {bestOrder.order.distance_km} km (
                {bestOrder.estimatedRideMinutes} min ride) + {bestOrder.order.wait_minutes} min wait
              </p>
            </section>
          )}

          {/* Remaining ranked list */}
          {remainingOrders.length > 0 && (
            <div className="rounded-xl bg-white border border-[#e2dfd7] divide-y divide-[#e2dfd7]">
              {remainingOrders.map((item) => {
                const { order, estimatedRideMinutes, effectiveRatePerMin } = item;
                return (
                  <div key={order.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <span className="inline-block text-xs font-semibold text-[#57534e]">
                        {APP_LABEL[order.app]}
                      </span>
                      <p className="text-sm font-semibold text-[#1c1917] leading-snug">
                        {order.pickup} to {order.drop}
                      </p>
                      <p className="text-xs text-[#57534e] tabular-nums">
                        {formatInr(order.payout_inr)} · {order.distance_km} km (
                        {estimatedRideMinutes}m) + {order.wait_minutes}m wait
                      </p>
                    </div>

                    <div className="text-right tabular-nums shrink-0">
                      <span className="font-display text-base font-bold text-[#1c1917]">
                        {formatInr(effectiveRatePerMin, true)}
                      </span>
                      <span className="block text-[11px] text-[#57534e]">/min</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Collapsible add-order drawer in lower reach */}
      <section className="rounded-xl bg-white border border-[#e2dfd7] overflow-hidden">
        <button
          type="button"
          onClick={() => setFormOpen((prev) => !prev)}
          aria-expanded={formOpen}
          className="w-full min-h-[52px] px-4 flex items-center justify-between text-sm font-semibold text-[#1c1917] hover:bg-[#f6f5f2] transition cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#c2410c]" />
            Add order to compare
          </span>
          {formOpen ? (
            <ChevronUp className="w-4 h-4 text-[#57534e]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#57534e]" />
          )}
        </button>

        {formOpen && (
          <form onSubmit={handleSubmit} className="p-4 pt-3 border-t border-[#e2dfd7] space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="order-app"
                  className="block text-xs font-semibold text-[#1c1917] mb-1"
                >
                  App
                </label>
                <select
                  id="order-app"
                  value={app}
                  onChange={(e) => setApp(e.target.value as DeliveryApp)}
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
              <div>
                <label
                  htmlFor="order-payout"
                  className="block text-xs font-semibold text-[#1c1917] mb-1"
                >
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
                  className="w-full min-h-[48px] rounded-lg border border-[#d6d3cd] px-3 text-sm tabular-nums bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="order-dist"
                  className="block text-xs font-semibold text-[#1c1917] mb-1"
                >
                  Distance (km)
                </label>
                <input
                  id="order-dist"
                  type="number"
                  min="0.1"
                  step="0.1"
                  required
                  value={distanceKm}
                  onChange={(e) => setDistanceKm(e.target.value)}
                  className="w-full min-h-[48px] rounded-lg border border-[#d6d3cd] px-3 text-sm tabular-nums bg-white"
                />
              </div>
              <div>
                <label
                  htmlFor="order-wait"
                  className="block text-xs font-semibold text-[#1c1917] mb-1"
                >
                  Expected wait (min)
                </label>
                <input
                  id="order-wait"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={waitMinutes}
                  onChange={(e) => setWaitMinutes(e.target.value)}
                  className="w-full min-h-[48px] rounded-lg border border-[#d6d3cd] px-3 text-sm tabular-nums bg-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="order-pickup"
                className="block text-xs font-semibold text-[#1c1917] mb-1"
              >
                Pickup point
              </label>
              <input
                id="order-pickup"
                type="text"
                required
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
                placeholder="Udupi Sagar 5th Block"
                className="w-full min-h-[48px] rounded-lg border border-[#d6d3cd] px-3 text-sm bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="order-drop"
                className="block text-xs font-semibold text-[#1c1917] mb-1"
              >
                Drop area
              </label>
              <input
                id="order-drop"
                type="text"
                required
                value={drop}
                onChange={(e) => setDrop(e.target.value)}
                placeholder="HSR Sector 2"
                className="w-full min-h-[48px] rounded-lg border border-[#d6d3cd] px-3 text-sm bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-lg bg-[#c2410c] text-white text-sm font-semibold hover:bg-[#9a3412] disabled:opacity-60 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Add and rank order
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
